export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0E131B" stroke="#1E293B" />
      <path d="M8 16h5M19 16h5M16 8v5M16 19v5" stroke="#06B6D4" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.5" fill="#10B981" />
    </svg>
  );
}
