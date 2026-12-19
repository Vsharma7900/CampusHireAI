import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageSquareCode,
  Search,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { getJobs } from '../services/jobService.js';
import { analyzeResume, getMyScans } from '../services/scanService.js';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const PAGE_LIMIT = 5;

export function StudentDashboard() {
  // Job roles state
  const [jobs, setJobs] = useState([]);
  const [jobsMeta, setJobsMeta] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  // Scans state
  const [scans, setScans] = useState([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [scansError, setScansError] = useState('');

  // Heuristic Analyzer state
  const [selectedJobId, setSelectedJobId] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [latestScan, setLatestScan] = useState(null);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const result = await getJobs({
        page,
        limit: PAGE_LIMIT,
        search,
        sortBy,
      });
      setJobs(result.jobs);
      setJobsMeta({
        page: result.page,
        totalPages: result.totalPages,
        total: result.total,
      });
      setSelectedJobId((prev) => prev || result.jobs[0]?._id || '');
    } catch (err) {
      setJobsError(err.message || 'Failed to load active job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, [page, search, sortBy]);

  const loadScans = useCallback(async () => {
    setScansLoading(true);
    setScansError('');
    try {
      const data = await getMyScans();
      setScans(data);
    } catch (err) {
      setScansError(err.message || 'Failed to load resume scan history.');
    } finally {
      setScansLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  const averageHeuristicScore = useMemo(() => {
    if (scans.length === 0) return 0;
    const sum = scans.reduce((acc, item) => acc + item.heuristicScore, 0);
    return Math.round(sum / scans.length);
  }, [scans]);

  const selectedJob = useMemo(
    () => jobs.find((job) => job._id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleSortChange = (event) => {
    setSortBy(event.target.value);
    setPage(1);
  };

  const handleAnalyzeSubmit = async (event) => {
    event.preventDefault();
    setAnalyzeError('');
    setAnalyzing(true);

    try {
      const createdScan = await analyzeResume({
        jobRoleId: selectedJobId,
        file: resumeFile,
        jobRole: selectedJob,
      });
      setLatestScan(createdScan);
      setScans((prev) => [createdScan, ...prev]);
      setResumeFile(null);
      const fileInput = document.getElementById('resume-pdf-input');
      if (fileInput) fileInput.value = '';
    } catch (err) {
      setAnalyzeError(err.message || 'Resume analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Student Placement Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore campus job openings, benchmark your PDF resume, and practice
            role-based mock interviews.
          </p>
        </div>
        <Link
          to="/mock-interview"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <MessageSquareCode className="h-4 w-4" aria-hidden="true" />
          Start Mock Interview
        </Link>
      </div>

      {/* Overview Cards */}
      <section aria-label="Student readiness summary" className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Resume Scans</p>
            <FileText className="h-5 w-5 text-brand-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {scansLoading ? '—' : scans.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Total JD analyses completed</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Average Heuristic Score
            </p>
            <Award className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {scansLoading ? '—' : `${averageHeuristicScore}%`}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across your scanned roles</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">Active Job Roles</p>
            <Briefcase className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {jobsLoading ? '—' : jobsMeta.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">Open campus placements</p>
        </div>
      </section>

      {/* Main Content Grid: Jobs Table + Resume Heuristic Analyzer */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Paginated / Searchable / Sortable Job Roles Table */}
        <section
          aria-labelledby="active-jobs-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="active-jobs-heading" className="text-lg font-bold text-slate-900">
              Active Job Roles
            </h2>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="jobs-search" className="sr-only">
                  Search job roles or skills
                </label>
                <input
                  id="jobs-search"
                  type="search"
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Search title, company, skill..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:w-56"
                />
              </div>

              <div className="relative flex items-center">
                <ArrowUpDown
                  className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <label htmlFor="jobs-sort" className="sr-only">
                  Sort job roles
                </label>
                <select
                  id="jobs-sort"
                  value={sortBy}
                  onChange={handleSortChange}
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

          <div className="mt-5">
            {jobsError ? (
              <ErrorBanner message={jobsError} onRetry={loadJobs} />
            ) : jobsLoading ? (
              <Loader
                variant="skeleton"
                rows={4}
                label="Loading active job roles..."
              />
            ) : jobs.length === 0 ? (
              <EmptyState
                title="No matching job roles"
                subtitle="Try clearing your search filter to view all open campus drives."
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
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 pr-4">Role &amp; Company</th>
                        <th className="py-3 pr-4">Required Skills</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.map((job) => {
                        const isSelected = job._id === selectedJobId;
                        return (
                          <tr
                            key={job._id}
                            className={`transition ${
                              isSelected ? 'bg-brand-50/50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-4 pr-4 align-top">
                              <p className="font-semibold text-slate-900">
                                {job.title}
                              </p>
                              <p className="text-xs font-medium text-brand-700">
                                {job.company}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                {job.description}
                              </p>
                            </td>
                            <td className="py-4 pr-4 align-top">
                              <div className="flex flex-wrap gap-1.5">
                                {job.requiredSkills.map((skill) => (
                                  <span
                                    key={skill}
                                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-4 text-right align-top">
                              <div className="flex flex-col items-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedJobId(job._id)}
                                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                    isSelected
                                      ? 'bg-brand-600 text-white'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  {isSelected ? 'Selected' : 'Analyze Resume'}
                                </button>
                                <Link
                                  to={`/mock-interview?jobId=${job._id}`}
                                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                                >
                                  Mock Interview &rarr;
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <span>
                    Page <strong>{jobsMeta.page}</strong> of{' '}
                    <strong>{jobsMeta.totalPages}</strong> ({jobsMeta.total} roles)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={jobsMeta.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={jobsMeta.page >= jobsMeta.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(jobsMeta.totalPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Right: Resume-to-JD Heuristic Analyzer */}
        <section
          aria-labelledby="analyzer-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 id="analyzer-heading" className="text-lg font-bold text-slate-900">
              Resume-to-JD Heuristic Analyzer
            </h2>
          </div>

          <div
            role="note"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <span>
              <strong>Disclaimer:</strong> AI-generated heuristic assessment, not
              an official corporate ATS score.
            </span>
          </div>

          <ErrorBanner message={analyzeError} className="mt-4" />

          <form onSubmit={handleAnalyzeSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="analyzer-job-select"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role <span className="text-red-600">*</span>
              </label>
              <select
                id="analyzer-job-select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                aria-required="true"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="" disabled>
                  Select an active job role...
                </option>
                {jobs.map((job) => (
                  <option key={job._id} value={job._id}>
                    {job.title} — {job.company}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="resume-pdf-input"
                className="block text-sm font-medium text-slate-700"
              >
                Upload Resume (PDF, max 5MB){' '}
                <span className="text-red-600">*</span>
              </label>
              <label
                htmlFor="resume-pdf-input"
                className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50/30"
              >
                <Upload className="h-6 w-6 text-slate-400" aria-hidden="true" />
                <span className="mt-2 text-sm font-medium text-slate-700">
                  {resumeFile ? resumeFile.name : 'Choose a PDF file to upload'}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  {resumeFile
                    ? `${(resumeFile.size / 1024).toFixed(1)} KB`
                    : 'Only .pdf files up to 5MB'}
                </span>
                <input
                  id="resume-pdf-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  aria-required="true"
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={analyzing || !selectedJobId}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing ? (
                <Loader size="sm" label="Running heuristic analysis..." className="text-white" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Analyze Resume Against JD
                </>
              )}
            </button>
          </form>

          {latestScan ? (
            <div className="mt-6 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                    Latest Scan Result
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {latestScan.jobRoleId?.title || latestScan.jobTitle}
                  </p>
                </div>
                <span className="rounded-xl bg-brand-600 px-3 py-1 text-sm font-extrabold text-white">
                  {latestScan.heuristicScore}%
                </span>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-emerald-800">Matched: </span>
                  <span className="text-slate-700">
                    {latestScan.matchedSkills.join(', ') || 'None'}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-rose-800">Missing: </span>
                  <span className="text-slate-700">
                    {latestScan.missingSkills.join(', ') || 'None — great match!'}
                  </span>
                </div>
                <p className="pt-1 leading-relaxed text-slate-700">
                  {latestScan.feedback}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* Recent Resume Scan History */}
      <section
        aria-labelledby="scan-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="scan-history-heading" className="text-lg font-bold text-slate-900">
          Your Resume Scan History
        </h2>

        <div className="mt-4">
          {scansError ? (
            <ErrorBanner message={scansError} onRetry={loadScans} />
          ) : scansLoading ? (
            <Loader variant="skeleton" rows={3} label="Loading scan history..." />
          ) : scans.length === 0 ? (
            <EmptyState
              title="No resume scans yet"
              subtitle="Select a job role above and upload your PDF resume to get your first skill-gap report."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scans.map((scan) => (
                <article
                  key={scan._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {scan.jobRoleId?.title || scan.jobTitle}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {scan.jobRoleId?.company || scan.company}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          scan.heuristicScore >= 75
                            ? 'bg-emerald-50 text-emerald-700'
                            : scan.heuristicScore >= 55
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {scan.heuristicScore}%
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {scan.feedback}
                    </p>
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                    <div className="flex items-start gap-1.5 text-emerald-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{scan.matchedSkills.join(', ')}</span>
                    </div>
                    {scan.missingSkills.length > 0 ? (
                      <div className="flex items-start gap-1.5 text-rose-700">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Missing: {scan.missingSkills.join(', ')}</span>
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default StudentDashboard;
