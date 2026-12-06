export function ScissorTrail() {
  return (
    <div className="cut-track" aria-hidden="true" data-cut-track>
      <svg className="cut-portrait" viewBox="0 0 144 144" focusable="false" data-cut-portrait>
        <circle className="cut-backdrop" cx="72" cy="75" r="51" />
        <path className="cut-cape" d="M23 126Q28 113 44 106L56 101H82L97 108Q109 113 115 126Z" />
        <path className="cut-face" d="M51 101 54 88Q44 80 44 65Q43 44 66 42Q87 36 99 53L102 66 113 79 103 83 102 95Q100 103 89 102L80 100 78 108Q63 112 51 101Z" />
        <path className="cut-hair" d="M39 76C34 71 33 63 36 57C31 52 34 44 40 42C40 36 46 32 52 34C56 27 63 27 68 32C73 27 81 27 86 33C94 30 100 34 101 41C107 43 109 50 104 55C101 59 95 61 90 57C86 61 80 62 76 58C70 63 63 61 59 58C55 62 52 64 49 64L48 76Z" />
        <path className="cut-hair" d="M47 36C42 30 45 22 51 21C56 20 59 23 60 26C64 21 70 22 73 26C76 30 73 34 69 36C62 38 54 37 47 36Z" data-cut-tuft />
        <path className="cut-hair-detail" d="M42 49Q44 43 51 45M56 42Q60 37 66 40M72 41Q77 36 83 40M89 47Q94 42 99 47M55 53Q60 50 65 52M72 52Q76 49 81 51" />
        <path className="cut-face-detail" d="M53 81Q47 78 48 73Q50 68 56 74M92 69H97M89 87Q96 90 102 87M56 106Q65 114 80 110" />
        <g transform="translate(55 33)">
          <circle cx="0" cy="0" r="1" fill="none" data-cut-point />
          <path className="cut-clipping" d="M0-2Q-5-4-4-9" data-cut-clipping />
          <path className="cut-clipping" d="M3-3Q7-6 6-10" data-cut-clipping />
          <path className="cut-clipping" d="M6 1Q12 1 14-3" data-cut-clipping />
        </g>
      </svg>
      <div className="cut-scissors" data-cut-scissors>
        <svg viewBox="0 0 86 66" focusable="false">
          <g transform="translate(39 35)" data-cut-hinge>
            <g data-cut-blade transform="rotate(-16)">
              <path className="cut-blade" d="M-2-3Q18-9 37-3L26 1 0 4Z" />
              <path className="cut-grip" d="M0 0Q-10 7-18 9M-30 18Q-33 23-37 21" />
              <ellipse className="cut-handle" cx="-24" cy="13" rx="8.6" ry="7.2" transform="rotate(-18 -24 13)" />
            </g>
            <g data-cut-blade transform="rotate(16)">
              <path className="cut-blade" d="M-3-1 23-4 37-3Q29 2 0 5Z" />
              <path className="cut-grip" d="M0 0Q-5-12-13-14" />
              <ellipse className="cut-handle" cx="-20" cy="-17" rx="8.6" ry="7.2" transform="rotate(24 -20 -17)" />
            </g>
            <circle className="cut-pivot" r="3.2" />
          </g>
        </svg>
      </div>
    </div>
  );
}
