interface ScoreRadarProps {
  dsaScore: number;
  backendCsScore: number;
  communicationScore: number;
  overallRating: number;
}

export function ScoreRadar({
  dsaScore,
  backendCsScore,
  communicationScore,
  overallRating,
}: ScoreRadarProps) {
  const axes = [
    { name: "Problem Solving", score: dsaScore, angle: -90 },
    { name: "Backend & CS", score: backendCsScore, angle: 30 },
    { name: "Communication", score: communicationScore, angle: 150 },
  ];

  const cx = 160;
  const cy = 128;
  const r = 74;

  const coords = (score: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;
    const f = Math.max(0, Math.min(5, score)) / 5;
    return {
      x: cx + Math.cos(rad) * r * f,
      y: cy + Math.sin(rad) * r * f,
    };
  };

  const ring = (level: number) =>
    axes
      .map((a) => {
        const p = coords(level, a.angle);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");

  const dataPoly = axes
    .map((a) => {
      const p = coords(a.score, a.angle);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[260px_1fr]">
      <svg
        viewBox="0 0 320 230"
        className="mx-auto w-full max-w-[260px]"
        role="img"
        aria-label={`Scores: Problem Solving ${dsaScore}/5, Backend & CS ${backendCsScore}/5, Communication ${communicationScore}/5`}
      >
        {[1, 2, 3, 4, 5].map((lvl) => (
          <polygon key={lvl} points={ring(lvl)} fill="none" stroke="#e7e7e4" />
        ))}
        {axes.map((a) => {
          const end = coords(5, a.angle);
          return (
            <line
              key={a.name}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#e7e7e4"
            />
          );
        })}
        <polygon
          points={dataPoly}
          fill="#ff6a1f"
          fillOpacity="0.16"
          stroke="#ff6a1f"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {axes.map((a) => {
          const p = coords(a.score, a.angle);
          const lbl = coords(6.2, a.angle);
          const anchor =
            a.angle === -90 ? "middle" : a.angle === 30 ? "start" : "end";
          return (
            <g key={a.name}>
              <circle
                cx={p.x}
                cy={p.y}
                r="4"
                fill="#ffffff"
                stroke="#ff6a1f"
                strokeWidth="2"
              />
              <text
                x={lbl.x}
                y={lbl.y}
                fontSize="11"
                fill="#6a6e78"
                textAnchor={anchor}
              >
                {a.name}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="space-y-4">
        <div>
          <p className="text-xs font-medium text-mute">Overall Rating</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight text-ink">
            {overallRating}
            <span className="text-lg font-normal text-mute"> / 10</span>
          </p>
        </div>

        <div className="space-y-3">
          {axes.map((a) => (
            <div key={a.name}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-ink">{a.name}</span>
                <span className="tabular-nums text-mute">{a.score} / 5</span>
              </div>
              <div className="h-2 rounded-full bg-fog">
                <div
                  className="h-full rounded-full bg-ember"
                  style={{ width: `${Math.min(100, a.score * 20)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
