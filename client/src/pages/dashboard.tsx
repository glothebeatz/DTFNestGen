import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Package, 
  Briefcase, 
  TrendingUp, 
  Clock, 
  User, 
  Settings,
  FileText,
  BarChart3,
  CheckCircle,
  Zap,
  DollarSign,
  Calendar
} from "lucide-react";

function WelcomeSection() {
  // Mock user data - in real app, this would come from authentication context
  const user = {
    fullName: "John Smith",
    companyName: "PrintPro Solutions",
    email: "john@printpro.com",
    trialDaysLeft: 12,
    memberSince: "December 2024"
  };

  return (
    <Card className="bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 border-orange-200 dark:border-orange-800">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl text-gray-900 dark:text-white">
              Welcome back, {user.fullName}!
            </CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-300">
              {user.companyName} • Member since {user.memberSince}
            </CardDescription>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
              <Clock className="w-4 h-4 mr-2" />
              {user.trialDaysLeft} days left in trial
            </Badge>
            {user.trialDaysLeft <= 3 && (
              <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 animate-pulse">
                ⚡ Upgrade Now - Save 50%
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="text-center p-3 sm:p-4 bg-white dark:bg-gray-800 rounded-lg">
            <Zap className="w-6 h-6 sm:w-8 sm:h-8 text-orange-500 mx-auto mb-2" />
            <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">24</div>
            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Layouts Optimized</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-white dark:bg-gray-800 rounded-lg">
            <DollarSign className="w-6 h-6 sm:w-8 sm:h-8 text-green-500 mx-auto mb-2" />
            <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">$180</div>
            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Material Saved</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-white dark:bg-gray-800 rounded-lg">
            <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500 mx-auto mb-2" />
            <div className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">23%</div>
            <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Efficiency Gain</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickActionsSection() {
  const actions = [
    {
      title: "Start New Project",
      description: "Upload designs and create optimized DTF layouts",
      icon: <Package className="w-6 h-6 text-orange-500" />,
      href: "/app",
      primary: true,
      testId: "button-new-project"
    },
    {
      title: "Manage Jobs",
      description: "View and organize your print job queue",
      icon: <Briefcase className="w-6 h-6 text-blue-500" />,
      href: "/jobs",
      primary: false,
      testId: "button-manage-jobs"
    },
    {
      title: "View Reports", 
      description: "Analyze your material savings and efficiency",
      icon: <BarChart3 className="w-6 h-6 text-green-500" />,
      href: "/reports",
      primary: false,
      testId: "button-view-reports"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-orange-500" />
          Quick Actions
        </CardTitle>
        <CardDescription>
          Jump right into your most common tasks
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {actions.map((action, index) => (
            <Link key={index} href={action.href}>
              <Card className="hover:shadow-md transition-shadow duration-200 cursor-pointer h-full">
                <CardContent className="p-4 sm:p-6 text-center">
                  <div className="flex justify-center mb-3">
                    <div className="p-2 sm:p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      {action.icon}
                    </div>
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2 text-sm sm:text-base">
                    {action.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-3 sm:mb-4">
                    {action.description}
                  </p>
                  <Button 
                    variant={action.primary ? "default" : "outline"}
                    size="sm"
                    className={action.primary ? "bg-orange-500 hover:bg-orange-600 w-full text-xs sm:text-sm" : "w-full text-xs sm:text-sm"}
                    data-testid={action.testId}
                  >
                    {action.primary ? "Get Started" : "Open"}
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivitySection() {
  const activities = [
    {
      type: "optimization",
      title: "Summer Collection Designs",
      description: "Optimized 12 designs, saved $45 in material",
      time: "2 hours ago",
      icon: <CheckCircle className="w-5 h-5 text-green-500" />
    },
    {
      type: "project", 
      title: "Holiday Campaign Layout",
      description: "Created new DTF project with 8 designs",
      time: "1 day ago",
      icon: <Package className="w-5 h-5 text-blue-500" />
    },
    {
      type: "export",
      title: "Corporate Orders Batch",
      description: "Exported 15 layouts as production PDFs",
      time: "3 days ago", 
      icon: <FileText className="w-5 h-5 text-purple-500" />
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-500" />
          Recent Activity
        </CardTitle>
        <CardDescription>
          Your latest DTF optimization projects
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={index} className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
              <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg flex-shrink-0">
                {activity.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-gray-900 dark:text-white">
                  {activity.title}
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {activity.description}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {activity.time}
                </p>
              </div>
            </div>
          ))}
        </div>
        
        <Separator className="my-4" />
        
        <div className="text-center">
          <Button variant="ghost" size="sm" data-testid="button-view-all-activity">
            View All Activity
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AccountSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="w-5 h-5 text-gray-600" />
          Account & Billing
        </CardTitle>
        <CardDescription>
          Manage your subscription and account settings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
          <div className="text-center mb-3">
            <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 mb-2">
              🔥 Limited Time: 50% Off All Plans
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white">Free Trial</h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">Expires in 12 days</p>
            </div>
            <div className="text-center">
              <Button size="sm" className="bg-orange-500 hover:bg-orange-600 font-semibold" data-testid="button-upgrade-now">
                Upgrade Now - Save 50%
              </Button>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Offer expires in 48 hours
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" size="sm" className="justify-start" data-testid="button-account-settings">
            <Settings className="w-4 h-4 mr-2" />
            Account Settings
          </Button>
          <Button variant="outline" size="sm" className="justify-start" data-testid="button-billing-info">
            <Calendar className="w-4 h-4 mr-2" />
            Billing Info
          </Button>
        </div>
        
        <Separator />
        
        <div className="text-sm text-gray-600 dark:text-gray-300">
          <p>Need help? <Link href="/contact" className="text-orange-600 hover:text-orange-700">Contact support</Link></p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white" data-testid="heading-dashboard">
            Dashboard
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            Welcome to your DTF optimization control center
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            <Clock className="w-3 h-3 mr-1" />
            Trial Account
          </Badge>
        </div>
      </div>
      
      <WelcomeSection />
      
      <div className="grid lg:grid-cols-3 gap-4 lg:gap-6">
        <div className="lg:col-span-2 space-y-4 lg:space-y-6">
          <QuickActionsSection />
          <RecentActivitySection />
        </div>
        <div className="space-y-4 lg:space-y-6">
          <AccountSection />
        </div>
      </div>
    </div>
  );
}