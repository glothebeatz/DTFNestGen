import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";
import { 
  Package, 
  TrendingUp, 
  FileText, 
  Clock, 
  CheckCircle, 
  Users, 
  Star, 
  ArrowRight,
  DollarSign,
  Shield,
  Zap,
  Target,
  BarChart3,
  Download
} from "lucide-react";
import { useState, useEffect } from "react";

function StickyMobileCTA() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show sticky CTA after scrolling past hero section (approx 800px)
      setIsVisible(window.scrollY > 800);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-orange-500 text-white p-3 sm:p-4 z-50 shadow-lg md:hidden">
      <div className="flex items-center justify-between max-w-sm mx-auto">
        <div className="flex-1">
          <div className="font-semibold text-sm">Save 25% on Material Costs</div>
          <div className="text-xs opacity-90">14-day free trial • No credit card</div>
        </div>
        <Link href="/register">
          <Button 
            size="sm" 
            className="bg-white text-orange-600 hover:bg-gray-100 font-semibold px-4 py-2 ml-3"
            data-testid="button-sticky-trial"
          >
            Start Free Trial
          </Button>
        </Link>
      </div>
    </div>
  );
}

function HeroSection() {
  return (
    <section className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-indigo-900 py-20">
      <div className="container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 mb-6">
            <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300" data-testid="badge-hero">
              Used by 500+ Print Shops
            </Badge>
            <Badge className="bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 animate-pulse" data-testid="badge-limited-time">
              🔥 Limited Time: 50% Off First Month
            </Badge>
          </div>
          
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-hero">
            Save 25% on DTF Material Costs with{" "}
            <span className="text-orange-500">AI-Powered Nesting</span>
          </h1>
          
          <p className="text-lg sm:text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-8 leading-relaxed" data-testid="text-hero-subtitle">
            Professional auto-nesting software that optimizes your DTF printing layouts in seconds, not hours. 
            Stop wasting expensive film and start maximizing your profits today.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link href="/register">
              <Button 
                size="lg" 
                className="bg-orange-500 hover:bg-orange-600 text-white px-6 sm:px-8 py-4 text-base sm:text-lg font-semibold"
                data-testid="button-start-trial"
              >
                <span className="hidden sm:inline">Start Free Trial - No Credit Card Required</span>
                <span className="sm:hidden">Start Free Trial</span>
                <ArrowRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5" />
              </Button>
            </Link>
            
            <Button 
              variant="outline" 
              size="lg"
              className="border-2 border-gray-300 hover:border-gray-400 px-6 sm:px-8 py-4 text-base sm:text-lg font-semibold"
              data-testid="button-watch-demo"
            >
              Watch Demo
            </Button>
          </div>
          
          <div className="flex flex-col sm:flex-row flex-wrap justify-center items-center gap-4 sm:gap-8 text-sm sm:text-base text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
              <span>500+ happy customers</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
              <span>Setup in under 2 minutes</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProblemSolutionSection() {
  return (
    <section className="py-20 bg-white dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-problem">
              Stop Losing Money on Wasted DTF Film
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              Manual DTF layout wastes 20-30% of your expensive film. Our AI-powered nesting software 
              optimizes every layout to maximize material usage and boost your profits.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center mb-16">
            <div>
              <h3 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-4">
                The Problem: Manual Layout Waste
              </h3>
              <ul className="space-y-3 text-gray-600 dark:text-gray-300">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>20-30% material waste from poor manual placement</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Hours spent manually arranging designs</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Inconsistent results depending on operator skill</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                  <span>Lost profits from inefficient material usage</span>
                </li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-green-600 dark:text-green-400 mb-4">
                The Solution: AI-Powered Optimization
              </h3>
              <ul className="space-y-3 text-gray-600 dark:text-gray-300">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Automatic optimization saves 25% on material costs</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Layouts optimized in under 30 seconds</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Consistent, professional results every time</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Increased profits through maximum efficiency</span>
                </li>
              </ul>
            </div>
          </div>
          
          <div className="bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 rounded-xl p-8">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Calculate Your Monthly Savings
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                See how much money you could save with optimized DTF layouts
              </p>
              <Link href="/register">
                <Button 
                  className="bg-orange-500 hover:bg-orange-600 text-white"
                  data-testid="button-roi-calculator"
                >
                  <BarChart3 className="mr-2 w-5 h-5" />
                  Calculate Your Savings - Start Trial
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureShowcase() {
  const features = [
    {
      icon: <Zap className="w-8 h-8 text-orange-500" />,
      title: "AI-Powered Auto-Nesting",
      description: "Advanced algorithms optimize your DTF layouts in under 30 seconds, maximizing material usage and reducing waste.",
      highlight: "30 seconds"
    },
    {
      icon: <FileText className="w-8 h-8 text-blue-500" />,
      title: "Multi-Format Support",
      description: "Works seamlessly with PNG, JPG, and SVG files. Upload any design format and start optimizing immediately.",
      highlight: "All formats"
    },
    {
      icon: <DollarSign className="w-8 h-8 text-green-500" />,
      title: "Real-Time Cost Tracking",
      description: "Monitor material costs, efficiency rates, and profit margins in real-time with detailed analytics.",
      highlight: "Live tracking"
    },
    {
      icon: <Download className="w-8 h-8 text-purple-500" />,
      title: "Production-Ready Export",
      description: "Generate professional PDF files with cut lines, ready for any DTF printer or workflow system.",
      highlight: "PDF export"
    },
    {
      icon: <Target className="w-8 h-8 text-red-500" />,
      title: "Precision Placement",
      description: "Intelligent spacing and rotation algorithms ensure perfect placement while maintaining design quality.",
      highlight: "Pixel perfect"
    },
    {
      icon: <Package className="w-8 h-8 text-indigo-500" />,
      title: "Universal Compatibility",
      description: "Works with any DTF printer and integrates seamlessly into your existing production workflow.",
      highlight: "Any printer"
    }
  ];

  return (
    <section className="py-20 bg-gray-50 dark:bg-gray-800">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-features">
              Everything You Need to Optimize DTF Production
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              Professional-grade features designed specifically for DTF print shops to maximize efficiency and profits
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="bg-white dark:bg-gray-900 hover:shadow-lg transition-shadow duration-300" data-testid={`card-feature-${index}`}>
                <CardHeader>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      {feature.icon}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {feature.highlight}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SocialProofSection() {
  const testimonials = [
    {
      name: "Sarah Johnson",
      company: "PrintPro Solutions",
      image: "👩‍💼",
      quote: "This software saved us over $2,400 in our first month alone. The automatic nesting is incredible - we're getting 30% more designs per sheet.",
      savings: "$2,400/month saved"
    },
    {
      name: "Mike Rodriguez",
      company: "Custom DTF Works",
      image: "👨‍💻",
      quote: "Setup took 5 minutes and we were optimizing layouts immediately. Our material waste dropped from 25% to under 8%. Game changer!",
      savings: "17% waste reduction"
    },
    {
      name: "Lisa Chen",
      company: "Rapid Print Co.",
      image: "👩‍🔬",
      quote: "The ROI was immediate. We paid for the software in the first week from material savings alone. Now we're more competitive than ever.",
      savings: "1 week payback"
    }
  ];

  return (
    <section className="py-20 bg-white dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-testimonials">
              Trusted by 500+ Print Shops Worldwide
            </h2>
            <div className="flex justify-center items-center gap-8 text-gray-600 dark:text-gray-300 mb-8">
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-500">15,000+</div>
                <div className="text-sm">Designs Optimized Daily</div>
              </div>
              <Separator orientation="vertical" className="h-12" />
              <div className="text-center">
                <div className="text-3xl font-bold text-green-500">25%</div>
                <div className="text-sm">Average Material Savings</div>
              </div>
              <Separator orientation="vertical" className="h-12" />
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-500">30s</div>
                <div className="text-sm">Average Processing Time</div>
              </div>
            </div>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="bg-gray-50 dark:bg-gray-800" data-testid={`card-testimonial-${index}`}>
                <CardHeader>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="text-3xl">{testimonial.image}</div>
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-white">{testimonial.name}</div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">{testimonial.company}</div>
                    </div>
                  </div>
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 dark:text-gray-300 mb-4">"{testimonial.quote}"</p>
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    {testimonial.savings}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center">
            <Button 
              variant="outline" 
              className="border-2 border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
              data-testid="button-case-studies"
            >
              View More Case Studies
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const plans = [
    {
      name: "Free Trial",
      price: "$0",
      period: "14 days",
      description: "Perfect for trying our DTF optimization software",
      features: [
        "Full access to all features",
        "Unlimited design uploads",
        "Auto-nesting optimization", 
        "PDF export with cut lines",
        "Email support",
        "No credit card required"
      ],
      buttonText: "Start Free Trial",
      buttonVariant: "outline" as const,
      popular: false
    },
    {
      name: "Starter",
      price: "$49",
      period: "/month",
      description: "Perfect for small print shops",
      features: [
        "Everything in Free Trial",
        "Up to 1,000 designs/month",
        "Priority email support",
        "Material cost tracking",
        "Basic analytics dashboard",
        "30-day money-back guarantee"
      ],
      buttonText: "Choose Starter",
      buttonVariant: "default" as const,
      popular: false
    },
    {
      name: "Professional",
      price: "$149",
      period: "/month",
      description: "Growing businesses and busy shops",
      features: [
        "Everything in Starter",
        "Unlimited designs per month", 
        "Advanced analytics & reporting",
        "Custom material presets",
        "Phone & email support",
        "Integration with print workflows",
        "Team collaboration tools"
      ],
      buttonText: "Choose Professional",
      buttonVariant: "default" as const,
      popular: true
    },
    {
      name: "Enterprise",
      price: "$299",
      period: "/month",
      description: "High-volume operations",
      features: [
        "Everything in Professional",
        "Multi-location support",
        "Custom integrations",
        "Dedicated account manager",
        "24/7 priority support",
        "Advanced API access",
        "Custom training sessions"
      ],
      buttonText: "Contact Sales",
      buttonVariant: "outline" as const,
      popular: false
    }
  ];

  return (
    <section className="py-20 bg-gray-50 dark:bg-gray-800">
      <div className="container mx-auto px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-pricing">
              Choose the Perfect Plan for Your Print Shop
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-8">
              Start with a 14-day free trial, then choose the plan that fits your volume. 
              All plans include our 30-day money-back guarantee.
            </p>
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 text-sm px-3 py-1">
              <Shield className="w-4 h-4 mr-2" />
              30-Day Money-Back Guarantee
            </Badge>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {plans.map((plan, index) => (
              <Card 
                key={index} 
                className={`relative bg-white dark:bg-gray-900 ${plan.popular ? 'border-2 border-orange-500 shadow-lg' : ''}`}
                data-testid={`card-pricing-${index}`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-orange-500 text-white px-4 py-1">
                      Most Popular
                    </Badge>
                  </div>
                )}
                
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="flex items-baseline justify-center gap-1 my-4">
                    <span className="text-4xl font-bold text-gray-900 dark:text-white">{plan.price}</span>
                    <span className="text-gray-600 dark:text-gray-400">{plan.period}</span>
                  </div>
                  <CardDescription className="text-center">{plan.description}</CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1">
                  <ul className="space-y-3">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                
                <CardFooter>
                  <Link href={plan.name === "Enterprise" ? "/contact" : "/register"}>
                    <Button 
                      className={`w-full ${plan.popular ? 'bg-orange-500 hover:bg-orange-600' : ''}`}
                      variant={plan.buttonVariant}
                      data-testid={`button-plan-${index}`}
                    >
                      {plan.buttonText}
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
          
          <div className="text-center mt-16">
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Need a custom solution? Contact our sales team for enterprise pricing and features.
            </p>
            <Button variant="outline" data-testid="button-enterprise-contact">
              <Users className="mr-2 w-4 h-4" />
              Contact Enterprise Sales
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function FAQSection() {
  const faqs = [
    {
      question: "How much material can I really save?",
      answer: "Our customers typically see 20-30% material savings, with some reporting up to 35% reduction in waste. The exact savings depend on your current manual efficiency, but our AI optimization consistently outperforms manual layouts."
    },
    {
      question: "What file formats do you support?",
      answer: "We support all common design formats including PNG, JPG, JPEG, SVG, and PDF files. Our software automatically processes and optimizes any design format used in DTF printing workflows."
    },
    {
      question: "Do I need special training to use this software?",
      answer: "Not at all! Our software is designed for immediate use. Simply upload your designs, set your material dimensions, and click optimize. Most users are successfully creating optimized layouts within 5 minutes of signup."
    },
    {
      question: "Can I export layouts to my existing workflow?",
      answer: "Yes! We generate production-ready PDF files with cut lines that work with any DTF printer or RIP software. You can seamlessly integrate our optimized layouts into your current production process."
    },
    {
      question: "Is my design data secure and private?",
      answer: "Absolutely. All designs are encrypted in transit and at rest. We never share, sell, or use your designs for any purpose other than optimization. Your intellectual property remains completely private and secure."
    },
    {
      question: "What if I'm not satisfied with the software?",
      answer: "We offer a 30-day money-back guarantee on all paid plans. If you're not completely satisfied with the material savings and efficiency gains, we'll refund your payment, no questions asked."
    },
    {
      question: "How long does optimization take?",
      answer: "Most layouts are optimized in under 30 seconds, regardless of the number of designs. Complex layouts with many different sizes might take up to 60 seconds, but you'll always get results faster than manual placement."
    },
    {
      question: "Can I try it before purchasing?",
      answer: "Yes! We offer a complete 14-day free trial with full access to all features. No credit card required to start. You can optimize real layouts and see actual savings before making any commitment."
    }
  ];

  return (
    <section className="py-20 bg-white dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6" data-testid="heading-faq">
              Frequently Asked Questions
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300">
              Get answers to common questions about DTF optimization and our software
            </p>
          </div>
          
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <Card key={index} className="bg-gray-50 dark:bg-gray-800" data-testid={`card-faq-${index}`}>
                <CardHeader>
                  <CardTitle className="text-lg text-gray-900 dark:text-white">
                    {faq.question}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                    {faq.answer}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center mt-16">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Still have questions?
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Our support team is here to help you get the most out of DTF optimization
            </p>
            <Link href="/register">
              <Button 
                className="bg-orange-500 hover:bg-orange-600 text-white"
                data-testid="button-contact-support"
              >
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <StickyMobileCTA />
      <HeroSection />
      <ProblemSolutionSection />
      <FeatureShowcase />
      <SocialProofSection />
      <PricingSection />
      <FAQSection />
    </div>
  );
}