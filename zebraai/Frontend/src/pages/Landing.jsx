import { Shield, Lock, Eye, Activity, ChevronRight, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 lg:px-8 py-6 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Shield className="h-8 w-8 text-blue-600" />
          <span className="text-xl font-bold text-gray-900 tracking-tight">warz connect</span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors pt-2">
            Log in
          </Link>
          <Link to="/login" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-colors">
            Try Live Demo
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative isolate px-6 lg:px-8 pt-24 pb-32 sm:pt-32">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-8 flex justify-center">
            <div className="relative rounded-full px-3 py-1 text-sm leading-6 text-gray-600 ring-1 ring-gray-900/10 hover:ring-gray-900/20">
              Introducing Hackathon MVP v2.0 <Link to="/login" className="font-semibold text-blue-600 ml-2"><span className="absolute inset-0" aria-hidden="true" />Read more <span aria-hidden="true">&rarr;</span></Link>
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
            Secure, observe, and control your LLM applications.
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-600 max-w-2xl mx-auto">
            A lightning-fast proxy gateway that sits between your app and OpenAI/Anthropic. Detect prompt injections, redact PII, block sensitive tool calls, and maintain a tamper-evident audit log in real-time.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link to="/login" className="rounded-md bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Try Live Demo
            </Link>
            <a href="https://github.com" className="text-base font-semibold leading-6 text-gray-900 flex items-center group">
              View Architecture <ChevronRight className="h-5 w-5 ml-1 text-gray-400 group-hover:text-gray-900 transition-colors" />
            </a>
          </div>
        </div>

        {/* Feature grid */}
        <div className="mx-auto max-w-7xl mt-32">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm ring-1 ring-gray-900/5 transition-shadow hover:shadow-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 mb-6">
                <Lock className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Prompt Injection Defense</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Dual-layer detection engine combining zero-latency heuristic patterns with a lightweight LLM classifier to catch sophisticated jailbreaks.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm ring-1 ring-gray-900/5 transition-shadow hover:shadow-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 mb-6">
                <Eye className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Auto-Redaction (DLP)</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Instantly strips PII (emails, SSNs) and leaked secrets (API keys) from user prompts before they reach external LLM providers.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm ring-1 ring-gray-900/5 transition-shadow hover:shadow-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 mb-6">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Tool Call Escalations</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Define strict allow-lists and parameter boundaries for tool calls. Pause sensitive actions (e.g. refunds) for human approval.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
