/** The star shines while a search runs. Same drawing as src/app/icon.svg. */
export function CompassMark({ searching }: { searching: boolean }) {
  return (
    <svg className="mark" viewBox="0 0 256 256" aria-hidden="true" data-searching={searching}>
      <circle cx="128" cy="128" r="124" fill="#12395a" />
      <path className="mark-star" fill="#fff" d="M128 22 144 106 216 122 144 138 128 222 112 138 40 122 112 106Z" />
      <path fill="#f0a477" d="M12.2 172.4Q70.1 147.9 128 166Q187.4 184.6 246.8 163.5A124 124 0 0 1 12.2 172.4Z" />
      <path fill="#c98f7c" d="M32.8 207.4Q86.4 194.2 140 208Q182.6 218.9 216.3 215.1A124 124 0 0 1 32.8 207.4Z" />
    </svg>
  );
}
