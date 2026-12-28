type Props = {
  /** The size of the icon, 24px is default to match standard icons */
  size?: number;
  /** The color of the icon, defaults to the current text color */
  fill?: string;
};

export default function Icon({ size = 24, fill = "currentColor" }: Props) {
  return (
    <svg
      fill={fill}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      version="1.1"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 4C5.34 4 4 5.34 4 7V17C4 18.66 5.34 20 7 20H15L20 15V7C20 5.34 18.66 4 17 4H7ZM7 6H17C17.55 6 18 6.45 18 7V14H15C14.45 14 14 14.45 14 15V18H7C6.45 18 6 17.55 6 17V7C6 6.45 6.45 6 7 6ZM8 9H16V10.5H8V9ZM8 12H12V13.5H8V12Z"
      />
    </svg>
  );
}
