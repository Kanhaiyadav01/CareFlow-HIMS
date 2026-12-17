// Each wing uses the same pair of isometric axes for walls, windows and roof.
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
function Block({
  x,
  y,
  w,
  d,
  h,
  floors = 0,
  sign = false,
  glass = false,
}: {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  floors?: number;
  sign?: boolean;
  glass?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      stroke="var(--outline)"
      strokeWidth="1.3"
      strokeLinejoin="round"
    >
      {[w, d].map((width, i) => (
        <g key={i} transform={`matrix(${i ? 1 : -1} -.48 0 1 0 0)`}>
          <rect
            y={-h}
            width={width}
            height={h}
            fill={glass ? "var(--glass)" : i ? "var(--shade)" : "var(--wall)"}
          />
          {floors > 0 && (
            <>
              <rect y={-h + 6} width={width} height={5} fill="var(--aqua)" />
              {range(floors).map((f) => (
                <g key={f} transform={`translate(0 ${-h + 22 + f * 31})`}>
                  {range(Math.floor((width - 16) / 21)).map((j) => (
                    <g key={j}>
                      <rect
                        x={11 + 21 * j}
                        width={16}
                        height={17}
                        rx="1"
                        fill={i ? "var(--darkpane)" : "var(--pane)"}
                      />
                      <path
                        d={`M${12 + j * 21} 14l12 -12`}
                        stroke="var(--shine)"
                        strokeWidth="3"
                      />
                    </g>
                  ))}
                </g>
              ))}
              <path d={`M0 -8H${width}`} stroke="var(--aqua)" strokeWidth={6} />
            </>
          )}
          {sign && i === 0 && (
            <path
              transform={`translate(${width / 2} ${-h + 45})`}
              fill="var(--teal)"
              d="M-8-24h16v16h16V8H8v16H-8V8h-16V-8h16Z"
            />
          )}
          {glass &&
            range(Math.floor(width / 13)).map((j) => (
              <path
                key={j}
                d={`M${j * 13} 0v-${h}`}
                stroke="var(--wall)"
                strokeWidth={2}
              />
            ))}
        </g>
      ))}
      <path
        d={`M0 ${-h}l${-w} ${-0.48 * w} ${d} ${-0.48 * d} ${w} ${0.48 * w}Z`}
        fill="var(--white)"
      />
      {floors > 0 && (
        <path
          transform={`translate(0 ${-h - 8})`}
          d={`M0 0l${8 - w} ${-0.48 * (w - 8)} ${d - 8} ${-0.48 * (d - 8)} ${w - 8} ${0.48 * (w - 8)}Z`}
          fill="var(--roof)"
        />
      )}
    </g>
  );
}
function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke="var(--outline)"
      strokeWidth={1.4}
    >
      <ellipse rx={19} ry={8} fill="var(--shade)" stroke="none" />
      <rect x="-16" y="-67" width="32" height="55" rx="16" fill="var(--leaf)" />
      <path d="M0 0v-48m0 23-9-12m9 5 8-11" fill="none" strokeWidth={2} />
    </g>
  );
}
export default function Hospital() {
  return (
    <svg
      className="hospital"
      viewBox="0 0 640 510"
      role="img"
      aria-label="Illustration of the CareFlow hospital campus"
    >
      <g fill="none" stroke="var(--grid)" strokeWidth={1.2}>
        {range(11).map((i) => (
          <path
            key={i}
            d={`M10 ${132 + 26 * i}l620 298M10 ${430 + 26 * i}l620 -298`}
          />
        ))}
      </g>
      <Block x={315} y={488} w={278} d={288} h={12} />
      <path fill="var(--roof)" d="m315 469-264-127 275-132 262 126Z" />
      <path
        fill="none"
        stroke="var(--white)"
        strokeWidth={29}
        d="M174 409l235-112M365 438l-132-64"
      />
      {[86, 122, 510, 548].map((x, i) => (
        <Tree key={i} x={x} y={i < 2 ? 332 - i * 17 : 324 + (i - 2) * 20} />
      ))}
      <Block x={349} y={356} w={122} d={128} h={223} floors={6} />
      <Block x={354} y={102} w={60} d={54} h={14} />
      <Block x={222} y={372} w={112} d={112} h={132} floors={3} />
      <Block x={438} y={382} w={110} d={85} h={127} floors={3} />
      <Block x={348} y={406} w={91} d={66} h={192} sign />
      <Block x={343} y={414} w={80} d={15} h={83} glass />
      <Block x={353} y={375} w={104} d={27} h={8} />
      <Block x={347} y={426} w={101} d={18} h={6} />
      <Block x={347} y={420} w={101} d={18} h={5} />
      {[
        [128, 370],
        [164, 386],
        [219, 370],
        [408, 411],
        [454, 391],
        [493, 374],
      ].map(([x, y], i) => (
        <Tree key={i} x={x} y={y} s={i % 2 ? 0.72 : 0.9} />
      ))}
    </svg>
  );
}
