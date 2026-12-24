/** Chunky plus mark used as the site's recurring accent. */
export default function PlusIcon({ className = "size-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M4 0h4v4h4v4H8v4H4V8H0V4h4z" />
    </svg>
  );
}
