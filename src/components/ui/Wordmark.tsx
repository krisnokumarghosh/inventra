/** Heavy brand lettering. Set the size with a height class and the colour with a text class. */
export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 74" role="img" aria-label="Inventra" className={`block w-auto ${className}`}>
      <text x="0" y="73" fontSize="100" textLength="520" lengthAdjust="spacingAndGlyphs" className="fill-current font-sans font-black">
        INVENTRA
      </text>
    </svg>
  );
}
