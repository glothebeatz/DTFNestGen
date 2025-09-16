import React from 'react';
import { Link } from 'wouter';

const BetterStackLanding = () => {
  return (
    <div className="min-h-screen bg-[#0A0E1A] text-white">
      {/* Header */}
      <header className="border-b border-[rgba(148,163,184,0.1)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold">D</span>
              </div>
              <span className="text-xl font-bold">DTF Auto-Nesting Pro</span>
            </div>

            <nav className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-slate-300 hover:text-white transition-colors">Features</a>
              <a href="#pricing" className="text-slate-300 hover:text-white transition-colors">Pricing</a>
              <a href="#about" className="text-slate-300 hover:text-white transition-colors">About</a>
            </nav>

            <div className="flex items-center gap-4">
              <Link href="/login">
                <span className="text-slate-300 hover:text-white transition-colors cursor-pointer">
                  Sign in
                </span>
              </Link>
              <Link href="/register">
                <span className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 px-4 py-2 rounded-lg font-medium transition-all duration-200 transform hover:-translate-y-0.5 cursor-pointer inline-block">
                  Start free trial
                </span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="mb-6">
            <span className="inline-block px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm font-medium">
              Save 25% on material costs
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-b from-white to-slate-400 bg-clip-text text-transparent">
            AI-Powered DTF
            <br />
            Nesting Software
          </h1>

          <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Optimize your DTF printing layouts in seconds, not hours.
            Professional auto-nesting that saves material costs and increases profits.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <Link href="/register">
              <span className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-200 transform hover:-translate-y-1 hover:shadow-2xl cursor-pointer inline-block">
                Start 14-day free trial
              </span>
            </Link>
            <a
              href="#demo"
              className="px-8 py-4 border border-[rgba(148,163,184,0.2)] rounded-lg font-medium text-lg hover:bg-[rgba(148,163,184,0.05)] transition-all duration-200"
            >
              Watch demo
            </a>
          </div>

          <div className="text-sm text-slate-500 mb-12">
            No credit card required • Cancel anytime • 500+ print shops trust us
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Everything you need to optimize DTF printing
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Professional-grade nesting algorithms that maximize material usage and minimize waste.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#131A2B] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8 hover:border-[rgba(148,163,184,0.2)] transition-all duration-200 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6">
                <span className="text-2xl">⚡</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">AI Auto-Nesting</h3>
              <p className="text-slate-400 leading-relaxed">
                Advanced algorithms optimize layouts in under 30 seconds. Try multiple algorithms and pick the best result.
              </p>
            </div>

            <div className="bg-[#131A2B] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8 hover:border-[rgba(148,163,184,0.2)] transition-all duration-200 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mb-6">
                <span className="text-2xl">💰</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">Cost Tracking</h3>
              <p className="text-slate-400 leading-relaxed">
                Real-time material cost calculations. Track savings, waste reduction, and ROI with detailed analytics.
              </p>
            </div>

            <div className="bg-[#131A2B] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8 hover:border-[rgba(148,163,184,0.2)] transition-all duration-200 hover:-translate-y-1">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-6">
                <span className="text-2xl">📄</span>
              </div>
              <h3 className="text-xl font-semibold mb-4">PDF Export</h3>
              <p className="text-slate-400 leading-relaxed">
                Production-ready PDFs with cut lines. Direct integration with your existing printing workflow.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-4 bg-[#131A2B]/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12">Trusted by print shops worldwide</h2>

          <div className="bg-[#1E2A3E] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8 mb-8">
            <blockquote className="text-xl text-slate-300 mb-6 italic">
              "Reduced our material waste by 30% in the first month. Game changer for our print shop."
            </blockquote>
            <div className="flex items-center justify-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                SC
              </div>
              <div className="text-left">
                <div className="font-semibold">Sarah Chen</div>
                <div className="text-slate-400 text-sm">PrintPro Studios</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 opacity-60">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">500+</div>
              <div className="text-slate-400 text-sm">Print Shops</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">25%</div>
              <div className="text-slate-400 text-sm">Avg. Savings</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">15k+</div>
              <div className="text-slate-400 text-sm">Designs Nested</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-400">30s</div>
              <div className="text-slate-400 text-sm">Avg. Process</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Simple, transparent pricing</h2>
            <p className="text-xl text-slate-400">Choose the plan that fits your printing volume</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Starter Plan */}
            <div className="bg-[#131A2B] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8">
              <div className="text-center mb-8">
                <h3 className="text-xl font-semibold mb-2">Starter</h3>
                <div className="text-4xl font-bold mb-2">$49<span className="text-lg text-slate-400">/month</span></div>
                <p className="text-slate-400">Perfect for small print shops</p>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Up to 100 designs/month</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Basic nesting algorithms</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">PDF export with cut lines</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Email support</span>
                </li>
              </ul>

              <Link href="/register?plan=starter">
                <span className="block w-full text-center py-3 px-6 border border-[rgba(148,163,184,0.2)] rounded-lg font-medium hover:bg-[rgba(148,163,184,0.05)] transition-all duration-200 cursor-pointer">
                  Start free trial
                </span>
              </Link>
            </div>

            {/* Professional Plan - Featured */}
            <div className="bg-gradient-to-b from-blue-500/10 to-purple-500/10 rounded-2xl border border-blue-500/20 p-8 relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-gradient-to-r from-blue-500 to-purple-500 px-4 py-1 rounded-full text-sm font-medium">
                  Most Popular
                </span>
              </div>

              <div className="text-center mb-8">
                <h3 className="text-xl font-semibold mb-2">Professional</h3>
                <div className="text-4xl font-bold mb-2">$149<span className="text-lg text-slate-400">/month</span></div>
                <p className="text-slate-400">For growing businesses</p>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Up to 500 designs/month</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Advanced AI algorithms</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Cost analytics & reporting</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Priority support</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Team collaboration</span>
                </li>
              </ul>

              <Link href="/register?plan=professional">
                <span className="block w-full text-center py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg font-medium hover:from-blue-600 hover:to-purple-600 transition-all duration-200 cursor-pointer">
                  Start free trial
                </span>
              </Link>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-[#131A2B] rounded-2xl border border-[rgba(148,163,184,0.1)] p-8">
              <div className="text-center mb-8">
                <h3 className="text-xl font-semibold mb-2">Enterprise</h3>
                <div className="text-4xl font-bold mb-2">$299<span className="text-lg text-slate-400">/month</span></div>
                <p className="text-slate-400">High-volume operations</p>
              </div>

              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Unlimited designs</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Custom algorithms</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">API access</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">Dedicated support</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="text-green-400">✓</span>
                  <span className="text-slate-300">White-label options</span>
                </li>
              </ul>

              <a
                href="/contact"
                className="block w-full text-center py-3 px-6 border border-[rgba(148,163,184,0.2)] rounded-lg font-medium hover:bg-[rgba(148,163,184,0.05)] transition-all duration-200"
              >
                Contact sales
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-t border-[rgba(148,163,184,0.1)]">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to save 25% on material costs?
          </h2>
          <p className="text-xl text-slate-400 mb-12">
            Join 500+ print shops already optimizing their DTF workflows
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <span className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-200 transform hover:-translate-y-1 cursor-pointer inline-block">
                Start your free trial
              </span>
            </Link>
            <a
              href="/contact"
              className="px-8 py-4 border border-[rgba(148,163,184,0.2)] rounded-lg font-medium text-lg hover:bg-[rgba(148,163,184,0.05)] transition-all duration-200"
            >
              Talk to sales
            </a>
          </div>

          <div className="mt-8 text-sm text-slate-500">
            14-day free trial • No credit card required • Cancel anytime
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[rgba(148,163,184,0.1)] py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center gap-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">D</span>
              </div>
              <span className="font-semibold">DTF Auto-Nesting Pro</span>
            </div>

            <div className="flex items-center gap-8 text-sm text-slate-400">
              <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-white transition-colors">Terms</a>
              <a href="/contact" className="hover:text-white transition-colors">Contact</a>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-[rgba(148,163,184,0.1)] text-center text-sm text-slate-500">
            © 2025 DTF Auto-Nesting Pro. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BetterStackLanding;