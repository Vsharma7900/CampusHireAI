import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  Clock,
  MessageSquareCode,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { getJobs } from '../services/jobService.js';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService.js';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

const TOTAL_QUESTIONS = 5;

function getRoleMeta(session) {
  const role = session?.jobRoleId;
  if (role && typeof role === 'object') {
    return {
      title: role.title || 'Target Role',
      company: role.company || '',
    };
  }
  return {
    title: 'Target Role',
    company: '',
  };
}

export function MockInterviewPage() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';

  // Available jobs for Start View
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState(initialJobId);

  // Active / inspected InterviewSession
  const [activeSession, setActiveSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');

  // Answer input
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Past sessions list
  const [pastSessions, setPastSessions] = useState([]);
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
      const sessions = await getMyInterviews();
      setPastSessions(sessions);
    } catch (err) {
      setHistoryError(err.message || 'Unable to load past interview sessions.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    loadHistory();
  }, [loadJobs, loadHistory]);

  const upsertPastSession = (updatedSession) => {
    setPastSessions((prev) => {
      const exists = prev.some((item) => item._id === updatedSession._id);
      if (exists) {
        return prev.map((item) =>
          item._id === updatedSession._id ? updatedSession : item
        );
      }
      return [updatedSession, ...prev];
    });
  };

  const handleStartInterview = async (event) => {
    event.preventDefault();
    setSessionError('');
    if (!selectedJobId) {
      setSessionError('Please select a target Job Role to begin.');
      return;
    }

    setStarting(true);
    try {
      const chosenRole = jobs.find((job) => job._id === selectedJobId) || null;
      const created = await startInterview(selectedJobId, chosenRole);
      setActiveSession(created);
      setAnswer('');
      upsertPastSession(created);
    } catch (err) {
      setSessionError(err.message || 'Unable to start mock interview.');
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (event) => {
    event.preventDefault();
    if (!activeSession || activeSession.status !== 'in_progress' || submitting) {
      return;
    }

    setSessionError('');
    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setSessionError('Please write an answer of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await submitAnswer(activeSession._id, trimmed);
      setActiveSession(updated);
      setAnswer('');
      upsertPastSession(updated);
    } catch (err) {
      setSessionError(err.message || 'Unable to submit your answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectSession = async (sessionId) => {
    setSessionError('');
    setLoadingSession(true);
    try {
      const fetched = await getInterviewById(sessionId);
      setActiveSession(fetched);
      setAnswer('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSessionError(err.message || 'Unable to load interview session.');
    } finally {
      setLoadingSession(false);
    }
  };

  const handleStartNew = () => {
    setActiveSession(null);
    setAnswer('');
    setSessionError('');
  };

  const turns = activeSession?.turns || [];
  const isCompleted = activeSession?.status === 'completed';
  const currentTurn =
    !isCompleted && turns.length > 0 ? turns[turns.length - 1] : null;
  const completedTurns = isCompleted
    ? turns
    : turns.slice(0, Math.max(0, turns.length - 1));
  const currentQuestionNumber = Math.min(turns.length, TOTAL_QUESTIONS);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            AI Technical Mock Interview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Practice 5-turn role-based interviews with adaptive questions and
            instant AI scoring.
          </p>
        </div>

        {activeSession ? (
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Start New Interview
          </button>
        ) : null}
      </div>

      <ErrorBanner message={sessionError} />

      {loadingSession ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <Loader label="Loading interview session..." />
        </div>
      ) : !activeSession ? (
        /* Start View */
        <section
          aria-labelledby="start-interview-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex items-center gap-2">
            <MessageSquareCode className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2
              id="start-interview-heading"
              className="text-lg font-bold text-slate-900"
            >
              Choose a Target Job Role
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Questions are tailored to the selected role’s required skills and
            evaluated turn by turn across 5 questions.
          </p>

          <ErrorBanner message={jobsError} onRetry={loadJobs} className="mt-4" />

          <form onSubmit={handleStartInterview} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="jobRole"
                className="block text-sm font-medium text-slate-700"
              >
                Job Role <span className="text-red-600">*</span>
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

            <button
              type="submit"
              disabled={starting || jobsLoading || !selectedJobId}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {starting ? (
                <Loader
                  size="sm"
                  label="Generating first question..."
                  className="text-white"
                />
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start Mock Interview
                </>
              )}
            </button>
          </form>
        </section>
      ) : isCompleted ? (
        /* Completed Summary View */
        <section
          aria-labelledby="completed-summary-heading"
          className="space-y-6"
        >
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2
              id="completed-summary-heading"
              className="mt-4 text-xl font-bold text-slate-900"
            >
              Mock Interview Completed
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {getRoleMeta(activeSession).title}
              {getRoleMeta(activeSession).company
                ? ` — ${getRoleMeta(activeSession).company}`
                : ''}
            </p>

            <p className="mt-4 text-4xl font-extrabold text-brand-600">
              {activeSession.overallScore}{' '}
              <span className="text-lg font-semibold text-slate-500">/ 100</span>
            </p>
            <div
              className="mx-auto mt-3 h-3 max-w-md overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={activeSession.overallScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Overall interview score"
            >
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-500"
                style={{ width: `${activeSession.overallScore}%` }}
              />
            </div>

            <button
              type="button"
              onClick={handleStartNew}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Start New Interview
            </button>
          </div>

          {/* Turn-by-turn breakdown */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Turn-by-Turn Breakdown
            </h3>
            {turns.map((turn, index) => (
              <article
                key={index}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    Question {index + 1} of {TOTAL_QUESTIONS}
                  </p>
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    Score: {turn.score ?? 0} / 10
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {turn.question}
                </p>
                <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-800">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Your Answer:
                  </span>
                  <p className="mt-1 whitespace-pre-wrap">{turn.answer}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                  <span className="font-bold">AI Feedback: </span>
                  {turn.feedback}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        /* Active Session View */
        <section aria-label="Active mock interview session" className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Role
                </p>
                <p className="text-base font-bold text-slate-900">
                  {getRoleMeta(activeSession).title}
                  {getRoleMeta(activeSession).company
                    ? ` — ${getRoleMeta(activeSession).company}`
                    : ''}
                </p>
              </div>
              <div className="w-full sm:w-52">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Progress</span>
                  <span>
                    Question {currentQuestionNumber} of {TOTAL_QUESTIONS}
                  </span>
                </div>
                <div
                  className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={completedTurns.length}
                  aria-valuemin={0}
                  aria-valuemax={TOTAL_QUESTIONS}
                >
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all duration-300"
                    style={{
                      width: `${(completedTurns.length / TOTAL_QUESTIONS) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Previous Completed Turns */}
          {completedTurns.length > 0 ? (
            <div className="space-y-4">
              {completedTurns.map((turn, index) => (
                <div key={index} className="space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Bot className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="rounded-2xl rounded-tl-none border border-slate-200 bg-white p-4 shadow-sm">
                      <p className="text-xs font-semibold text-brand-700">
                        Question {index + 1} of {TOTAL_QUESTIONS}
                      </p>
                      <p className="mt-1 text-sm text-slate-900">
                        {turn.question}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start justify-end gap-3">
                    <div className="max-w-2xl rounded-2xl rounded-tr-none bg-brand-600 p-4 text-sm text-white shadow-sm">
                      <p className="whitespace-pre-wrap">{turn.answer}</p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                      <User className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="ml-12 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        AI Feedback
                      </span>
                      <span className="rounded-lg bg-emerald-700 px-2.5 py-0.5 text-xs font-bold text-white">
                        Score: {turn.score} / 10
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-950">
                      {turn.feedback}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Current Question Card + Answer Form */}
          {currentTurn ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex-1 rounded-2xl rounded-tl-none border border-brand-200 bg-white p-5 shadow-sm">
                  <p className="text-xs font-semibold text-brand-700">
                    Question {currentQuestionNumber} of {TOTAL_QUESTIONS}
                  </p>
                  <p className="mt-1.5 text-base font-medium text-slate-900">
                    {currentTurn.question}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSubmitAnswer}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <label
                  htmlFor="answer"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Your Answer <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="answer"
                  name="answer"
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Explain your approach, core technical concepts, and trade-offs (5–3000 characters)..."
                  aria-required="true"
                  className="mt-2 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {answer.trim().length} / 3000 characters
                  </span>
                  <button
                    type="submit"
                    disabled={submitting || answer.trim().length < 5}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader
                        size="sm"
                        label="Evaluating answer..."
                        className="text-white"
                      />
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        Submit Answer
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </section>
      )}

      {/* Past Sessions List */}
      <section
        aria-labelledby="past-sessions-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2
              id="past-sessions-heading"
              className="text-lg font-bold text-slate-900"
            >
              Past Interview Sessions
            </h2>
          </div>
          {!historyLoading ? (
            <span className="text-xs font-medium text-slate-500">
              {pastSessions.length} total
            </span>
          ) : null}
        </div>

        <div className="mt-4">
          {historyError ? (
            <ErrorBanner message={historyError} onRetry={loadHistory} />
          ) : historyLoading ? (
            <Loader variant="skeleton" rows={3} label="Loading past sessions..." />
          ) : pastSessions.length === 0 ? (
            <EmptyState
              title="No mock interviews yet"
              subtitle="Select a job role above and start your first 5-question AI mock interview."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {pastSessions.map((session) => {
                const roleMeta = getRoleMeta(session);
                const isSelected = activeSession?._id === session._id;
                return (
                  <button
                    key={session._id}
                    type="button"
                    onClick={() => handleInspectSession(session._id)}
                    className={`flex w-full items-center justify-between gap-4 px-3 py-3.5 text-left transition hover:bg-slate-50 ${
                      isSelected ? 'bg-brand-50/50' : ''
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {roleMeta.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {roleMeta.company ? `${roleMeta.company} • ` : ''}
                        {session.turns?.length || 0} / {TOTAL_QUESTIONS} turns •{' '}
                        {new Date(session.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          session.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {session.status === 'completed'
                          ? 'Completed'
                          : 'In Progress'}
                      </span>
                      {session.status === 'completed' ? (
                        <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                          {session.overallScore}%
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default MockInterviewPage;
