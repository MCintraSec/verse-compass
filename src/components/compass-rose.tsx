const CENTER = 200;
const DEGREES = Array.from({ length: 72 }, (_, i) => i * 5);
const POINTS = Array.from({ length: 8 }, (_, i) => i * 45);

/** The magenta rose printed on nautical charts. Its needle turns while a search runs. */
export function CompassRose({ searching }: { searching: boolean }) {
  return (
    <svg className="rose" viewBox="0 0 400 400" aria-hidden="true" data-searching={searching}>
      <circle cx={CENTER} cy={CENTER} r="190" />
      <circle cx={CENTER} cy={CENTER} r="150" />
      {DEGREES.map((angle) => (
        <line
          key={angle}
          x1={CENTER}
          x2={CENTER}
          y1="10"
          y2={angle % 45 === 0 ? 50 : angle % 15 === 0 ? 30 : 20}
          transform={`rotate(${angle} ${CENTER} ${CENTER})`}
        />
      ))}
      {POINTS.map((angle) => {
        const tip = angle % 90 === 0 ? 62 : 110;
        return (
          <g key={angle} transform={`rotate(${angle} ${CENTER} ${CENTER})`}>
            <path className="rose-dark" d={`M200 ${tip} L200 200 L185 172 Z`} />
            <path className="rose-light" d={`M200 ${tip} L200 200 L215 172 Z`} />
          </g>
        );
      })}
      <g className="needle">
        <path d="M200 22 L207 200 L200 378 L193 200 Z" />
        <circle cx={CENTER} cy={CENTER} r="9" />
      </g>
    </svg>
  );
}
