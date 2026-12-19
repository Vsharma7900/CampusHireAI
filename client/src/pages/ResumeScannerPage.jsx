import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { getJobs } from '../services/jobService.js';
import {
  getMyScans,
  MAX_RESUME_BYTES,
  uploadResumeScan,
} from '../services/scanService.js';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

function getScanJobMeta(scan) {
  if (scan?.jobRoleId && typeof scan.jobRoleId === 'object') {
    return {
      title: scan.jobRoleId.title || scan.jobTitle || 'Job Role',
      company: scan.jobRoleId.company || scan.company || '',
    };
  }
  return {
    title: scan?.jobTitle || 'Job Role',
    company: scan?.company || '',
  };
}

export function ResumeScannerPage() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');

  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [latestResult, setLatestResult] = useState(null);

  const [scans, setScans] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const result = await getJobs({ page: 1, limit: 50, sortBy: 'newest' });
      const activeJobs = result.jobs || [];
      setJobs(activeJobs);
      setSelectedJobId((prev) => {
        if (prev && activeJobs.some((job) => job._id === prev)) return prev;
        return activeJobs[0]?._id || '';
      });
    } catch (err) {
      setJobsError(err.message || 'Unable to load active job roles.');
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await getMyScans();
      setScans(data);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load scan history.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    loadHistory();
  }, [loadJobs, loadHistory]);

  const handleFileChange = (event) => {
    setFileError('');
    setScanError('');
    const picked = event.target.files?.[0] || null;
    if (!picked) {
      setFile(null);
      return;
    }

    const isPdf =
      picked.type === 'application/pdf' ||
      picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setFile(null);
      setFileError('Only PDF files (application/pdf) are accepted.');
      return;
    }

    if (picked.size > MAX_RESUME_BYTES) {
      setFile(null);
      setFileError('Resume size exceeds the 5MB limit.');
      return;
    }

    setFile(picked);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setScanError('');

    if (!selectedJobId) {
      setScanError('Please select a target job role.');
      return;
    }
    if (!file) {
      setFileError('Please select a PDF resume (max 5MB).');
      return;
    }

    setScanning(true);
    try {
      const createdScan = await uploadResumeScan(file, selectedJobId);
      setLatestResult(createdScan);
      setScans((prev) => [createdScan, ...prev]);
      setFile(null);
      const input = document.getElementById('resumePdf');
      if (input) input.value = '';
    } catch (err) {
      setScanError(err.message || 'Failed to analyze resume.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          AI Resume-to-JD Heuristic Scanner
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload your PDF resume against an active job role to evaluate skill
          alignment, gaps, and tailored improvement feedback.
        </p>
      </div>

      {/* Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
      >
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
          aria-hidden="true"
        />
        <span>
          <strong>Heuristic Notice:</strong> AI-generated heuristic assessment,
          not an official corporate ATS score.
        </span>
      </div>

      {/* Upload & Analysis Card */}
      <section
        aria-labelledby="scanner-form-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 id="scanner-form-heading" className="text-lg font-bold text-slate-900">
            Scan Resume Against Job Description
          </h2>
        </div>

        <ErrorBanner message={jobsError} onRetry={loadJobs} className="mt-4" />
        <ErrorBanner message={scanError} className="mt-4" />

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="jobRole"
              className="block text-sm font-medium text-slate-700"
            >
              Target Job Role <span className="text-red-600">*</span>
            </label>
            {jobsLoading ? (
              <Loader size="sm" label="Loading job roles..." className="mt-2" />
            ) : (
              <select
                id="jobRole"
                name="jobRoleId"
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
            )}
          </div>

          <div>
            <label
              htmlFor="resumePdf"
              className="block text-sm font-medium text-slate-700"
            >
              Resume PDF (max 5MB) <span className="text-red-600">*</span>
            </label>
            <label
              htmlFor="resumePdf"
              className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/30"
            >
              <Upload className="h-7 w-7 text-slate-400" aria-hidden="true" />
              <span className="mt-2 text-sm font-semibold text-slate-800">
                {file ? file.name : 'Click to attach your PDF resume'}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                {file
                  ? `${(file.size / 1024).toFixed(1)} KB • Ready to scan`
                  : 'Accepted format: application/pdf up to 5MB'}
              </span>
              <input
                id="resumePdf"
                name="resume"
                type="file"
                accept="application/pdf"
                aria-required="true"
                aria-invalid={Boolean(fileError)}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {fileError ? (
              <p className="mt-1.5 text-xs font-medium text-red-600">{fileError}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={scanning || jobsLoading || !selectedJobId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {scanning ? (
              <Loader
                size="sm"
                label="Analyzing PDF against JD..."
                className="text-white"
              />
            ) : (
              <>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Analyze Resume
              </>
            )}
          </button>
        </form>
      </section>

      {/* Latest Scan Result Card */}
      {latestResult ? (
        <section
          aria-labelledby="latest-result-heading"
          className="rounded-2xl border border-brand-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Latest Heuristic Result
              </p>
              <h2 id="latest-result-heading" className="text-xl font-bold text-slate-900">
                {getScanJobMeta(latestResult).title}
                {getScanJobMeta(latestResult).company
                  ? ` — ${getScanJobMeta(latestResult).company}`
                  : ''}
              </h2>
            </div>

            <span
              className={`rounded-2xl px-4 py-2 text-lg font-extrabold ${
                latestResult.heuristicScore >= 75
                  ? 'bg-emerald-50 text-emerald-700'
                  : latestResult.heuristicScore >= 50
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {latestResult.heuristicScore} / 100
            </span>
          </div>

          {/* 0-100 Progress Bar */}
          <div className="mt-4">
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={latestResult.heuristicScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Heuristic alignment score"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  latestResult.heuristicScore >= 75
                    ? 'bg-emerald-600'
                    : latestResult.heuristicScore >= 50
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${latestResult.heuristicScore}%` }}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Matched Skills ({latestResult.matchedSkills?.length || 0})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {latestResult.matchedSkills?.length ? (
                  latestResult.matchedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None detected</span>
                )}
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-amber-800">
                <XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                Missing Skills ({latestResult.missingSkills?.length || 0})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {latestResult.missingSkills?.length ? (
                  latestResult.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-200"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-medium text-emerald-700">
                    All required skills matched!
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              AI Actionable Feedback
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {latestResult.feedback}
            </p>
          </div>
        </section>
      ) : null}

      {/* My Scan History */}
      <section
        aria-labelledby="my-scan-history-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2
              id="my-scan-history-heading"
              className="text-lg font-bold text-slate-900"
            >
              My Scan History
            </h2>
          </div>
          {!historyLoading ? (
            <span className="text-xs font-medium text-slate-500">
              {scans.length} total
            </span>
          ) : null}
        </div>

        <div className="mt-5">
          {historyError ? (
            <ErrorBanner message={historyError} onRetry={loadHistory} />
          ) : historyLoading ? (
            <Loader variant="skeleton" rows={3} label="Loading scan history..." />
          ) : scans.length === 0 ? (
            <EmptyState
              title="No resume scans yet"
              subtitle="Choose a target job role and upload your PDF resume above to generate your first heuristic skill-gap analysis."
            />
          ) : (
            <div className="space-y-4">
              {scans.map((scan) => {
                const meta = getScanJobMeta(scan);
                return (
                  <article
                    key={scan._id}
                    className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {meta.title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {meta.company ? `${meta.company} • ` : ''}
                          {scan.fileName ? `${scan.fileName} • ` : ''}
                          {new Date(scan.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          scan.heuristicScore >= 75
                            ? 'bg-emerald-50 text-emerald-700'
                            : scan.heuristicScore >= 50
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        Score: {scan.heuristicScore}%
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                      {scan.feedback}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {(scan.matchedSkills || []).map((skill) => (
                        <span
                          key={`m-${skill}`}
                          className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                        >
                          ✓ {skill}
                        </span>
                      ))}
                      {(scan.missingSkills || []).map((skill) => (
                        <span
                          key={`x-${skill}`}
                          className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
                        >
                          Missing: {skill}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default ResumeScannerPage;
