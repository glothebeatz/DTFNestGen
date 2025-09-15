import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { ArrowLeft, Mail, Phone, MessageCircle, Users, Clock } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4" data-testid="heading-contact">
            Enterprise Sales & Support
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Get in touch with our team for custom solutions and enterprise support
          </p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Enterprise Sales */}
          <Card className="bg-white dark:bg-gray-900">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <Users className="w-6 h-6 text-blue-600" />
                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                  Enterprise
                </Badge>
              </div>
              <CardTitle className="text-2xl">Enterprise Sales</CardTitle>
              <CardDescription>
                Custom solutions for high-volume DTF operations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">Enterprise Features:</h3>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                  <li>• Multi-location support across your print shops</li>
                  <li>• Custom API integrations with your workflow systems</li>
                  <li>• Dedicated account manager and priority support</li>
                  <li>• Volume-based pricing and flexible contracts</li>
                  <li>• Custom training and onboarding sessions</li>
                  <li>• Advanced analytics and reporting dashboards</li>
                </ul>
              </div>
              
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700 mb-3"
                  data-testid="button-schedule-demo"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Schedule Enterprise Demo
                </Button>
                <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                  Typical response time: Same day
                </p>
              </div>
            </CardContent>
          </Card>
          
          {/* Technical Support */}
          <Card className="bg-white dark:bg-gray-900">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <MessageCircle className="w-6 h-6 text-green-600" />
                <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                  Support
                </Badge>
              </div>
              <CardTitle className="text-2xl">Technical Support</CardTitle>
              <CardDescription>
                Get help with DTF optimization and troubleshooting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">We can help with:</h3>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                  <li>• DTF layout optimization questions</li>
                  <li>• Software setup and configuration</li>
                  <li>• PDF export and printing workflow issues</li>
                  <li>• Account and billing support</li>
                  <li>• Feature requests and feedback</li>
                  <li>• Integration with your existing systems</li>
                </ul>
              </div>
              
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-3">
                <Button 
                  className="w-full bg-green-600 hover:bg-green-700"
                  data-testid="button-contact-support"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Email Technical Support
                </Button>
                
                <div className="flex items-center justify-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <Clock className="w-4 h-4" />
                  Response time: Under 2 hours
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Contact Information */}
        <Card className="mt-8 bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/20">
          <CardContent className="p-8">
            <div className="text-center space-y-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Need immediate assistance?
              </h2>
              <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Our team of DTF optimization experts is ready to help you maximize your material efficiency 
                and streamline your printing operations.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
                <Button variant="outline" size="lg" data-testid="button-phone-support">
                  <Phone className="w-4 h-4 mr-2" />
                  Call Sales: (555) 123-4567
                </Button>
                <Button variant="outline" size="lg" data-testid="button-email-support">
                  <Mail className="w-4 h-4 mr-2" />
                  support@dtfpro.com
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Back to Registration CTA */}
        <div className="text-center mt-8">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Ready to get started?
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Try DTF Auto-Nesting Pro free for 14 days
            </p>
            <Link href="/register">
              <Button className="bg-orange-500 hover:bg-orange-600" data-testid="button-start-trial-footer">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}