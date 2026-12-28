type Props = {
  /** The size of the icon, 24px is default to match standard icons */
  size?: number;
};

/** An arrow leaving a tray, for sharing. */
export function ShareIcon({ size = 24 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 14V4.5M8.5 7.5 12 4l3.5 3.5M7 11H6v8h12v-8h-1" />
    </svg>
  );
}
