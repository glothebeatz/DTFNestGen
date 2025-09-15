import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Package, 
  Clock,
  Calendar,
  Download,
  Filter,
  RefreshCw
} from "lucide-react";

function MetricsOverview() {
  const metrics = [
    {
      title: "Total Material Saved",
      value: "$2,480",
      change: "+15%",
      period: "this month",
      icon: <DollarSign className="w-6 h-6 text-green-500" />,
      positive: true
    },
    {
      title: "Layouts Optimized", 
      value: "127",
      change: "+23%",
      period: "this month",
      icon: <Package className="w-6 h-6 text-blue-500" />,
      positive: true
    },
    {
      title: "Average Efficiency",
      value: "87.3%",
      change: "+5.2%",
      period: "vs last month",
      icon: <TrendingUp className="w-6 h-6 text-purple-500" />,
      positive: true
    },
    {
      title: "Time Saved",
      value: "42 hrs",
      change: "+18%",
      period: "this month", 
      icon: <Clock className="w-6 h-6 text-orange-500" />,
      positive: true
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((metric, index) => (
        <Card key={index} className="bg-white dark:bg-gray-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
              {metric.title}
            </CardTitle>
            <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
              {metric.icon}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {metric.value}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Badge 
                className={`text-xs ${metric.positive ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'}`}
              >
                {metric.change}
              </Badge>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {metric.period}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RecentProjects() {
  const projects = [
    {
      name: "Summer Collection 2024",
      layouts: 15,
      efficiency: "89.2%",
      saved: "$125",
      date: "2 days ago"
    },
    {
      name: "Corporate Merchandise", 
      layouts: 8,
      efficiency: "92.1%",
      saved: "$89",
      date: "1 week ago"
    },
    {
      name: "Holiday Campaign",
      layouts: 22,
      efficiency: "85.7%", 
      saved: "$198",
      date: "2 weeks ago"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>Your latest DTF optimization projects</CardDescription>
          </div>
          <Button variant="outline" size="sm" data-testid="button-view-all-projects">
            View All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {projects.map((project, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900 dark:text-white">
                  {project.name}
                </h4>
                <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 dark:text-gray-400">
                  <span>{project.layouts} layouts</span>
                  <span>•</span>
                  <span>{project.efficiency} efficient</span>
                  <span>•</span>
                  <span className="text-green-600 dark:text-green-400 font-medium">
                    {project.saved} saved
                  </span>
                </div>
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {project.date}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white" data-testid="heading-reports">
            Analytics & Reports
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Track your DTF optimization performance and material savings
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" data-testid="button-refresh-data">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" data-testid="button-filter-reports">
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
          <Button size="sm" className="bg-orange-500 hover:bg-orange-600" data-testid="button-export-report">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <Calendar className="w-4 h-4 text-gray-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Showing data for the last 30 days
        </span>
      </div>
      
      <MetricsOverview />
      
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RecentProjects />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-orange-500" />
                Efficiency Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">
                    Detailed analytics charts coming soon
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Material Usage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Total Used</span>
                  <span className="font-medium">1,247 sq ft</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Waste Saved</span>
                  <span className="font-medium text-green-600">312 sq ft</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Efficiency</span>
                  <span className="font-medium">87.3%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}