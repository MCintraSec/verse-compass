/** The needle turns while a search runs. */
export function CompassMark({ searching }: { searching: boolean }) {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true" data-searching={searching}>
      <circle cx="12" cy="12" r="10.75" />
      <g>
        <path className="mark-north" d="M12 3.5 14.6 12H9.4Z" />
        <path className="mark-south" d="M12 20.5 9.4 12h5.2Z" />
      </g>
    </svg>
  );
}
