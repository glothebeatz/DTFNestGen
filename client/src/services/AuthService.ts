interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthResponse {
  token?: string;
  sessionToken?: string;
  user?: any;
  message?: string;
}

export class AuthService {
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      // CRITICAL: Ensure all data is properly stringified
      const loginPayload = {
        email: String(credentials.email || '').trim().toLowerCase(),
        password: String(credentials.password || '').trim()
      };

      // Validate before sending
      if (!loginPayload.email || !loginPayload.password) {
        throw new Error('Email and password are required');
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(loginPayload.email)) {
        throw new Error('Please enter a valid email address');
      }

      console.log('Login payload:', { email: loginPayload.email, password: '***' }); // Debug log

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(loginPayload)
      });

      const responseText = await response.text();
      console.log('Response status:', response.status); // Debug log

      let data: AuthResponse;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      // Store authentication data
      if (data.token) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user || {}));
      }

      if (data.sessionToken) {
        localStorage.setItem('sessionToken', data.sessionToken);
        localStorage.setItem('user', JSON.stringify(data.user || {}));
      }

      return data;

    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  static async register(userData: {
    email: string;
    password: string;
    name?: string;
    businessName?: string;
    firstName?: string;
    lastName?: string;
    companyName?: string;
  }): Promise<AuthResponse> {
    try {
      // Ensure all data is properly stringified
      const registrationPayload = {
        email: String(userData.email || '').trim().toLowerCase(),
        password: String(userData.password || '').trim(),
        ...(userData.name && { name: String(userData.name).trim() }),
        ...(userData.businessName && { businessName: String(userData.businessName).trim() }),
        ...(userData.firstName && { firstName: String(userData.firstName).trim() }),
        ...(userData.lastName && { lastName: String(userData.lastName).trim() }),
        ...(userData.companyName && { companyName: String(userData.companyName).trim() })
      };

      // Validate required fields
      if (!registrationPayload.email || !registrationPayload.password) {
        throw new Error('Email and password are required');
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(registrationPayload.email)) {
        throw new Error('Please enter a valid email address');
      }

      // Password validation
      if (registrationPayload.password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }

      console.log('Registration payload:', { ...registrationPayload, password: '***' }); // Debug log

      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(registrationPayload)
      });

      const responseText = await response.text();
      console.log('Registration response status:', response.status); // Debug log

      let data: AuthResponse;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      // Store authentication data
      if (data.token) {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user || {}));
      }

      if (data.sessionToken) {
        localStorage.setItem('sessionToken', data.sessionToken);
        localStorage.setItem('user', JSON.stringify(data.user || {}));
      }

      return data;

    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  static logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('user');
  }

  static isAuthenticated(): boolean {
    return !!(localStorage.getItem('authToken') || localStorage.getItem('sessionToken'));
  }

  static getUser(): any {
    const userStr = localStorage.getItem('user');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  }
}