const SIZE_CLASSES = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-[3px]',
};

/**
 * Accessible loading indicator supporting both spinner and skeleton modes.
 */
export function Loader({
  label = 'Loading...',
  variant = 'spinner',
  size = 'md',
  rows = 3,
  className = '',
}) {
  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`space-y-3 animate-pulse ${className}`}
      >
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-12 w-full rounded-lg bg-slate-200/80"
          />
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  const spinnerSize = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`inline-flex items-center justify-center gap-2.5 text-slate-600 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block animate-spin rounded-full border-brand-600 border-t-transparent ${spinnerSize}`}
      />
      {label ? <span className="text-sm font-medium">{label}</span> : null}
    </div>
  );
}

export default Loader;
