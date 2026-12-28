type Props = {
  /** The size of the icon, 24px is default to match standard icons */
  size?: number;
  /** The color of the icon, defaults to the current text color */
  color?: string;
  /** Whether the safe area should be removed and have graphic across full size */
  cover?: boolean;
};

export default function OutlineIcon({
  size = 24,
  cover,
  color = "currentColor",
}: Props) {
  return (
    <svg
      fill={color}
      width={size}
      height={size}
      viewBox={cover ? "2 2 20 20" : "0 0 24 24"}
      version="1.1"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 2.5H14.6L20.5 8.4V18A3.5 3.5 0 0 1 17 21.5H7A3.5 3.5 0 0 1 3.5 18V6A3.5 3.5 0 0 1 7 2.5ZM8 8V17H10V11.5L14 17H16V10H14V13.5L10 8Z"
      />
    </svg>
  );
}
