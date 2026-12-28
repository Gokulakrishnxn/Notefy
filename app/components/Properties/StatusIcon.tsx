/** A partly filled circle, for status properties. */
export function StatusIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-6 8a6 6 0 1 1 12 0 6 6 0 0 1-12 0Zm6-4a4 4 0 0 1 0 8V8Z"
      />
    </svg>
  );
}
