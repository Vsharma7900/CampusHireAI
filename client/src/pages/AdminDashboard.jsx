import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  FileCheck2,
  Plus,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { createJob, getJobs, toggleJobActive } from '../services/jobService.js';
import { getBatchAnalytics } from '../services/scanService.js';
import { assignUserRole, getUsers } from '../services/authService.js';
import { useAuth } from '../context/AuthContext.jsx';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

export function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState('');

  // Create Job Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [description, setDescription] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const data = await getBatchAnalytics();
      setAnalytics(data);
    } catch (err) {
      setAnalyticsError(err.message || 'Failed to load batch analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const loadAllJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const result = await getJobs({
        page: 1,
        limit: 50,
        sortBy: 'newest',
        includeInactive: true,
      });
      setJobs(result.jobs);
    } catch (err) {
      setJobsError(err.message || 'Failed to load job listings.');
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const loadUsersList = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const result = await getUsers();
      setUsers(result.users);
    } catch (err) {
      setUsersError(err.message || 'Failed to load registered users.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
    loadAllJobs();
    loadUsersList();
  }, [loadAnalytics, loadAllJobs, loadUsersList]);

  const validateJobForm = () => {
    const errors = {};
    if (!title.trim()) errors.title = 'Job title is required.';
    if (!company.trim()) errors.company = 'Company name is required.';
    if (!requiredSkills.trim()) {
      errors.requiredSkills = 'Enter at least one required skill (comma-separated).';
    }
    if (!description.trim() || description.trim().length < 15) {
      errors.description = 'Description must be at least 15 characters.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateJob = async (event) => {
    event.preventDefault();
    setCreateError('');
    if (!validateJobForm()) return;

    setCreating(true);
    try {
      const created = await createJob({
        title,
        company,
        requiredSkills,
        description,
      });
      setJobs((prev) => [created, ...prev]);
      setTitle('');
      setCompany('');
      setRequiredSkills('');
      setDescription('');
      setFormErrors({});
      setModalOpen(false);
    } catch (err) {
      setCreateError(err.message || 'Unable to create job role.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (job) => {
    try {
      const updated = await toggleJobActive(job._id, !job.isActive);
      setJobs((prev) =>
        prev.map((item) => (item._id === job._id ? updated : item))
      );
    } catch (err) {
      setJobsError(err.message || 'Failed to update job status.');
    }
  };

  const handleAssignRole = async (targetUserId, nextRole) => {
    setUsersError('');
    setUpdatingUserId(targetUserId);
    try {
      const result = await assignUserRole(targetUserId, nextRole);
      setUsers((prev) =>
        prev.map((item) => (item.id === targetUserId ? result.user : item))
      );
    } catch (err) {
      setUsersError(err.message || 'Failed to update user role.');
    } finally {
      setUpdatingUserId('');
    }
  };

  const activeJobsCount = jobs.filter((job) => job.isActive).length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Placement Officer Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish campus job roles and monitor batch-wide readiness metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Publish Job Role
        </button>
      </div>

      {/* Batch Readiness Summary Cards */}
      {analyticsError ? (
        <ErrorBanner message={analyticsError} onRetry={loadAnalytics} />
      ) : analyticsLoading ? (
        <Loader variant="skeleton" rows={2} label="Loading batch metrics..." />
      ) : analytics ? (
        <>
          <section aria-label="Batch readiness summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total Students</p>
                <Users className="h-5 w-5 text-brand-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics.totalStudents}
              </p>
              <p className="mt-1 text-xs text-slate-500">Registered MCA / B.Tech cohort</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total Resume Scans</p>
                <FileCheck2 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics.totalScans}
              </p>
              <p className="mt-1 text-xs text-slate-500">Completed JD evaluations</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Batch Heuristic Avg
                </p>
                <TrendingUp className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {analytics.averageHeuristicScore}%
              </p>
              <p className="mt-1 text-xs text-slate-500">Mean readiness index</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Active Job Roles</p>
                <Briefcase className="h-5 w-5 text-amber-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {jobsLoading ? analytics.activeJobRoles : activeJobsCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">Visible to students</p>
            </div>
          </section>

          {/* Top Missing Skills Breakdown Bars */}
          <section
            aria-labelledby="skill-gap-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <h2 id="skill-gap-heading" className="text-lg font-bold text-slate-900">
                Top Missing Skills Across Batch
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Percentage of scanned student resumes lacking each high-demand JD skill.
            </p>

            <div className="mt-5 space-y-4">
              {analytics.topMissingSkills.map((item) => (
                <div key={item.skill}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{item.skill}</span>
                    <span className="text-xs font-medium text-slate-600">
                      {item.missingCount} students ({item.percentage}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-rose-500 transition-all duration-500"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      {/* Managed Job Roles Table */}
      <section
        aria-labelledby="manage-jobs-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 id="manage-jobs-heading" className="text-lg font-bold text-slate-900">
          Published Job Roles ({jobs.length})
        </h2>

        <div className="mt-4">
          {jobsError ? (
            <ErrorBanner message={jobsError} onRetry={loadAllJobs} />
          ) : jobsLoading ? (
            <Loader variant="skeleton" rows={4} label="Loading job roles..." />
          ) : jobs.length === 0 ? (
            <EmptyState
              title="No job roles published yet"
              subtitle="Create your first job listing so students can analyze resumes against it."
              actionLabel="Publish Job Role"
              onAction={() => setModalOpen(true)}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Role &amp; Company</th>
                    <th className="py-3 pr-4">Required Skills</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Visibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => (
                    <tr key={job._id} className="hover:bg-slate-50">
                      <td className="py-4 pr-4">
                        <p className="font-semibold text-slate-900">{job.title}</p>
                        <p className="text-xs text-slate-500">{job.company}</p>
                      </td>
                      <td className="py-4 pr-4">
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
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            job.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {job.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(job)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          {job.isActive ? (
                            <>
                              <ToggleRight className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="h-4 w-4 text-slate-400" aria-hidden="true" />
                              Activate
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* User Role Assignment (Google OAuth & Local Accounts) */}
      <section
        aria-labelledby="user-roles-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 id="user-roles-heading" className="text-lg font-bold text-slate-900">
            User Role Assignment
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Assign <code className="font-mono">student</code> or{' '}
          <code className="font-mono">admin</code> authorization roles for Google
          OAuth and local accounts.
        </p>

        <div className="mt-4">
          {usersError ? (
            <ErrorBanner message={usersError} onRetry={loadUsersList} />
          ) : usersLoading ? (
            <Loader variant="skeleton" rows={3} label="Loading users..." />
          ) : users.length === 0 ? (
            <EmptyState
              title="No users found"
              subtitle="Registered student and Google OAuth users will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">User</th>
                    <th className="py-3 pr-4">Auth Provider</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 text-right">Assign Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((item) => {
                    const isSelf = currentUser?.id === item.id;
                    const nextRole = item.role === 'admin' ? 'student' : 'admin';
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.email}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {item.authProvider || 'local'}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              item.role === 'admin'
                                ? 'bg-brand-50 text-brand-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {item.role}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            disabled={isSelf || updatingUserId === item.id}
                            onClick={() => handleAssignRole(item.id, nextRole)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            {isSelf
                              ? 'Current Admin'
                              : updatingUserId === item.id
                              ? 'Updating...'
                              : `Set as ${nextRole}`}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Create Job Role Modal */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="create-job-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Publish New Job Role
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ErrorBanner message={createError} className="mt-4" />

            <form onSubmit={handleCreateJob} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="job-title"
                  className="block text-sm font-medium text-slate-700"
                >
                  Role Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="job-title"
                  type="text"
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.title)}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Associate Software Engineer"
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {formErrors.title ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {formErrors.title}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="job-company"
                  className="block text-sm font-medium text-slate-700"
                >
                  Company Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="job-company"
                  type="text"
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.company)}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g., Atlassian"
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {formErrors.company ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {formErrors.company}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="job-skills"
                  className="block text-sm font-medium text-slate-700"
                >
                  Required Skills (comma-separated){' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="job-skills"
                  type="text"
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.requiredSkills)}
                  value={requiredSkills}
                  onChange={(e) => setRequiredSkills(e.target.value)}
                  placeholder="React, Node.js, MongoDB, Docker"
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {formErrors.requiredSkills ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {formErrors.requiredSkills}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="job-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Job Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="job-description"
                  rows={3}
                  aria-required="true"
                  aria-invalid={Boolean(formErrors.description)}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Outline core responsibilities and expectations..."
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                {formErrors.description ? (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {formErrors.description}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
                >
                  {creating ? 'Publishing...' : 'Publish Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AdminDashboard;
