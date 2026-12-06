const track = 'M 40 64 C 110 64 129 30 211 30 S 315 80 392 80 S 504 42 591 42 S 703 81 792 81 S 908 39 993 39 S 1100 64 1160 64';

export function ScissorTrail() {
  return (
    <div className="cut-track" aria-hidden="true" data-cut-track>
      <svg className="cut-line" viewBox="0 0 1200 112" preserveAspectRatio="none" focusable="false">
        <defs>
          <mask id="cut-trail-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="112">
            <path d={track} fill="none" stroke="white" strokeWidth="14" pathLength="1" strokeDasharray="1 1" strokeDashoffset="0" data-cut-mask />
          </mask>
        </defs>
        <path className="cut-guide" d={track} vectorEffect="non-scaling-stroke" data-cut-guide />
        <path className="cut-seam" d={track} vectorEffect="non-scaling-stroke" mask="url(#cut-trail-mask)" />
        <g className="cut-scraps">
          <g transform="translate(335 58)"><path d="m0 0 -10 -13 m22 14 4 -16 m2 28 15 -6" data-cut-scrap /></g>
          <g transform="translate(626 70)"><path d="m0 0 -6 15 m20 -12 4 14 m5 -27 13 5" data-cut-scrap /></g>
          <g transform="translate(942 29)"><path d="m0 0 -7 -12 m19 8 4 -12 m4 19 13 -5" data-cut-scrap /></g>
        </g>
      </svg>
      <div className="cut-scissors" data-cut-scissors>
        <svg viewBox="0 0 82 70" focusable="false">
          <g data-cut-blade>
            <path className="cut-blade" d="M34 35 74 17Q79 15 78 20 77 25 71 29L40 41Z" />
            <path className="cut-grip" d="M37 36 21 50" />
            <circle className="cut-handle" cx="15" cy="54" r="10" />
          </g>
          <g data-cut-blade>
            <path className="cut-blade" d="M34 35 74 53Q79 55 78 50 77 45 71 41L40 29Z" />
            <path className="cut-grip" d="M37 34 21 20" />
            <circle className="cut-handle" cx="15" cy="16" r="10" />
          </g>
          <circle className="cut-pivot" cx="36" cy="35" r="4.1" />
        </svg>
      </div>
    </div>
  );
}
