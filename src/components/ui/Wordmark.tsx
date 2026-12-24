/** Full-width, widely tracked brand lettering used in the hero and footer. */
export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1394 93"
      role="img"
      aria-label="Inventra 360"
      className={`block h-auto w-full overflow-visible ${className}`}
    >
      <text
        x="0"
        y="89"
        fontSize="122"
        textLength="1394"
        lengthAdjust="spacing"
        className="fill-current font-sans font-light"
      >
        INVENTRA+360
      </text>
    </svg>
  );
}
