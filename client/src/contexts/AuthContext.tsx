import { createContext, useContext, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  phoneNumber?: string;
  emailVerified: boolean;
  trialStartDate: string;
  trialEndDate: string;
  lastLoginAt?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  
  // Check if user has a valid session token
  const getStoredToken = () => {
    return localStorage.getItem("sessionToken");
  };
  
  const setStoredToken = (token: string) => {
    localStorage.setItem("sessionToken", token);
  };
  
  const removeStoredToken = () => {
    localStorage.removeItem("sessionToken");
  };

  // Query to get current user information
  const { data: currentUser, isLoading, refetch } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const token = getStoredToken();
      if (!token) {
        throw new Error("No session token");
      }
      
      try {
        const response = await apiRequest("GET", "/api/auth/me", undefined, {
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });
        
        return response.json();
      } catch (error: any) {
        // Handle 401 Unauthorized - clear stored token and let query return null
        if (error.message?.includes('401')) {
          removeStoredToken();
          throw new Error("Unauthorized");
        }
        throw error;
      }
    },
    enabled: !!getStoredToken(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Update user state when query data changes
  useEffect(() => {
    if (currentUser?.user) {
      setUser(currentUser.user);
    } else if (!isLoading && !getStoredToken()) {
      setUser(null);
    }
  }, [currentUser, isLoading]);

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", { email, password });
      return response.json();
    },
    onSuccess: (response) => {
      // Handle wrapped response format from server
      const data = response.data || response;
      if (data.sessionToken && data.user) {
        setStoredToken(data.sessionToken);
        setUser(data.user);
        // Force immediate re-fetch to ensure auth state is synced
        queryClient.setQueryData(["/api/auth/me"], { user: data.user });
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      }
    },
    onError: (error) => {
      console.error("Login failed:", error);
      throw error;
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const token = getStoredToken();
      if (token) {
        await apiRequest("POST", "/api/auth/logout", undefined, {
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });
      }
    },
    onSuccess: () => {
      removeStoredToken();
      setUser(null);
      queryClient.clear(); // Clear all cached queries
    },
    onError: (error) => {
      // Even if logout fails on server, clear local session
      console.error("Logout error:", error);
      removeStoredToken();
      setUser(null);
      queryClient.clear();
    },
  });

  const login = async (email: string, password: string) => {
    // Defensive normalization to ensure primitive strings
    const emailStr = typeof email === 'string' ? email : String((email as any)?.value ?? email ?? '');
    const passwordStr = typeof password === 'string' ? password : String((password as any)?.value ?? password ?? '');
    
    await loginMutation.mutateAsync({ email: emailStr, password: passwordStr });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const checkAuth = () => {
    refetch();
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user && !!getStoredToken(),
    login,
    logout,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}