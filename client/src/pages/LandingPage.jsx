import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSearch,
  MessageSquareCode,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    title: 'Resume-to-JD Heuristic Analyzer',
    description:
      'Upload your PDF resume against active campus Job Descriptions to uncover matched strengths, missing skills, and actionable improvements.',
    icon: FileSearch,
  },
  {
    title: 'Role-Based AI Mock Interviews',
    description:
      'Practice 5-turn technical interviews tailored to target roles with instant turn-by-turn scoring and structured feedback.',
    icon: MessageSquareCode,
  },
  {
    title: 'T&P Batch Readiness Analytics',
    description:
      'Placement officers can publish role listings, monitor batch heuristic averages, and identify top missing skills across cohorts.',
    icon: BarChart3,
  },
];

export function LandingPage() {
  const { user, loginAsDemoRole } = useAuth();
  const navigate = useNavigate();

  const [health, setHealth] = useState({
    state: 'checking', // 'checking' | 'online' | 'offline'
    timestamp: null,
    detail: 'Checking /api/health...',
  });

  const checkBackendHealth = useCallback(async () => {
    setHealth({
      state: 'checking',
      timestamp: null,
      detail: 'Checking /api/health...',
    });

    try {
      const response = await api.get('/health');
      const data = response.data || {};
      setHealth({
        state: 'online',
        timestamp: data.timestamp || new Date().toISOString(),
        detail: `API ${data.status || 'ok'}`,
      });
    } catch {
      setHealth({
        state: 'offline',
        timestamp: null,
        detail: 'Offline (Day 2 Mock Mode Active)',
      });
    }
  }, []);

  useEffect(() => {
    checkBackendHealth();
  }, [checkBackendHealth]);

  const handleQuickDemo = (role) => {
    loginAsDemoRole(role);
    navigate(role === 'admin' ? '/admin' : '/student');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700">
            Built for MCA / B.Tech Students &amp; T&amp;P Cells
          </span>

          {/* Live /api/health status badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
            {health.state === 'online' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : health.state === 'offline' ? (
              <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
            ) : (
              <Activity className="h-4 w-4 animate-pulse text-brand-600" aria-hidden="true" />
            )}
            <span>
              Backend <code className="font-mono">/api/health</code>:{' '}
              <strong
                className={
                  health.state === 'online'
                    ? 'text-emerald-700'
                    : health.state === 'offline'
                    ? 'text-amber-700'
                    : 'text-slate-700'
                }
              >
                {health.detail}
              </strong>
            </span>
            <button
              type="button"
              onClick={checkBackendHealth}
              aria-label="Refresh backend health status"
              className="rounded-full p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-8 max-w-3xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Bridge the Campus Skill Gap with{' '}
            <span className="text-brand-600">CampusHire AI</span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Compare your resume against real campus job descriptions, practice
            role-specific technical mock interviews, and help Training &amp;
            Placement officers spot batch-wide skill gaps before placement drives
            begin.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/student'}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                Go to {user.role === 'admin' ? 'Admin Console' : 'Student Dashboard'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                >
                  Sign In
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('student')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
                >
                  Try Demo Student
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
                >
                  Try Demo TPO Admin
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section aria-label="Platform capabilities" className="mt-12 grid gap-6 md:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-200"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {feature.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default LandingPage;
