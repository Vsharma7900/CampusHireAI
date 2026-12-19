import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  MessageSquareCode,
  Search,
} from 'lucide-react';
import { getJobs } from '../services/jobService.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const PAGE_LIMIT = 6;

export function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getJobs({
        page,
        limit: PAGE_LIMIT,
        search,
        sortBy,
      });
      setJobs(result.jobs || []);
      setMeta({
        page: result.page || 1,
        totalPages: result.totalPages || 1,
        total: result.total || 0,
      });
    } catch (err) {
      setError(err.message || 'Unable to load active job roles.');
    } finally {
      setLoading(false);
    }
  }, [page, search, sortBy]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Active Campus Job Roles
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse open roles and scan your resume against any Job Description.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="jobs-page-search" className="sr-only">
              Search active jobs
            </label>
            <input
              id="jobs-page-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search role, company, skill..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:w-64"
            />
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="jobs-page-sort" className="sr-only">
              Sort jobs
            </label>
            <select
              id="jobs-page-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-800 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title_asc">Title (A–Z)</option>
              <option value="company_asc">Company (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={loadJobs} />
      ) : loading ? (
        <Loader variant="skeleton" rows={4} label="Loading active jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No active job roles found"
          subtitle="Try adjusting your search query or check back once T&P publishes new drives."
          actionLabel={search ? 'Clear Search' : undefined}
          onAction={
            search
              ? () => {
                  setSearch('');
                  setPage(1);
                }
              : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <article
                key={job._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <Briefcase className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Active
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-bold text-slate-900">
                    {job.title}
                  </h2>
                  <p className="text-sm font-semibold text-brand-700">
                    {job.company}
                  </p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {job.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(job.requiredSkills || []).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  <Link
                    to={`/resume-scanner?jobId=${job._id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                  >
                    <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                    Scan Resume
                  </Link>
                  {user ? (
                    <Link
                      to={`/mock-interview?jobId=${job._id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <MessageSquareCode className="h-3.5 w-3.5" aria-hidden="true" />
                      Interview
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span>
              Page <strong>{meta.page}</strong> of{' '}
              <strong>{meta.totalPages}</strong> ({meta.total} active roles)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(meta.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default JobsPage;
