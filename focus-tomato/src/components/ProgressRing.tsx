interface Props {
  progress: number; // 0–1, 1 = full
  mode: 'focus' | 'short' | 'long';
  size?: number;
  strokeWidth?: number;
}

const COLORS = {
  focus: '#ef4444',
  short: '#22d3ee',
  long: '#a78bfa',
};

export function ProgressRing({ progress, mode, size = 240, strokeWidth = 12 }: Props) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, Math.max(0, progress)));
  const color = COLORS[mode];

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      {/* track */}
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="currentColor" strokeWidth={strokeWidth}
        className="text-white/10"
      />
      {/* progress */}
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.5s linear' }}
      />
    </svg>
  );
}
