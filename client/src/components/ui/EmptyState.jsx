import { Inbox } from 'lucide-react';

/**
 * Clean empty-state card with title, subtitle, and optional CTA button.
 */
export function EmptyState({
  title = 'No items found',
  subtitle = 'There is nothing to display here yet.',
  icon = Inbox,
  actionLabel,
  onAction,
  className = '',
}) {
  const Icon = icon;
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center ${className}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      {subtitle ? (
        <p className="mt-1 max-w-md text-sm text-slate-600">{subtitle}</p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export default EmptyState;
