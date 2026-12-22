import { medianPath, durationFor } from '../utils/strokeCheck';

const KVG_SCALE = 1024 / 109; // KanjiVG fallback data uses a 109×109 viewBox
const NUM_R = 42;
const NUM_GAP = 46; // how far the badge sits before the stroke's start

/**
 * Where a stroke's number goes: just before its first median point, against the direction the
 * stroke sets off in, so the badge marks the start without covering the line.
 */
function numberPos(pts) {
  const [x0, y0] = pts[0];
  // Direction from the start to the first point ~60 units along (short strokes: the last point)
  const ahead = pts.find(p => Math.hypot(p[0] - x0, p[1] - y0) >= 60) || pts[pts.length - 1];
  const dx = ahead[0] - x0, dy = ahead[1] - y0;
  const len = Math.hypot(dx, dy);
  const clamp = v => Math.min(1024 - NUM_R - 2, Math.max(NUM_R + 2, v));
  if (!len) return [clamp(x0), clamp(y0)];
  return [clamp(x0 - (dx / len) * NUM_GAP), clamp(y0 - (dy / len) * NUM_GAP)];
}

/**
 * SVG content (no <svg> wrapper) of one character in a 1024×1024 box.
 * Strokes before `shown` use `inkClass`, the rest `ghostClass`. Stroke `anim` is being written:
 * a thick brush sweeps along its median, clipped to the stroke outline (AnimCJK technique).
 * `highlight` marks one stroke (e.g. the one the writer should draw next).
 */
export default function StrokeGlyph({
  data, uid, shown, anim = -1, onAnimEnd, numbers = false, highlight = -1,
  inkClass = 'so__ink', ghostClass = 'so__ghost',
}) {
  if (data.f === 'kanjivg') {
    return (
      <g transform={`scale(${KVG_SCALE})`} className="so__kvg">
        {data.s.map((d, i) => (
          <path key={i} d={d}
            className={i < shown || i === anim ? `so__kvg-ink ${i === anim ? 'so__brush-anim' : ''}` : 'so__kvg-ghost'}
            pathLength={i === anim ? 1 : undefined}
            style={i === anim ? { animationDuration: '0.6s' } : undefined}
            onAnimationEnd={i === anim ? () => onAnimEnd?.(i) : undefined} />
        ))}
        {highlight >= 0 && <path d={data.s[highlight]} className="so__kvg-hl" />}
      </g>
    );
  }

  return (
    <>
      {data.s.map((d, i) => <path key={i} d={d} className={i < shown ? inkClass : ghostClass} />)}
      {highlight >= 0 && <path key={`hl${highlight}`} d={data.s[highlight]} className="so__hl" />}
      {anim >= 0 && (
        <g key={anim}>
          <clipPath id={`${uid}c${anim}`}><path d={data.s[anim]} /></clipPath>
          <path className="so__brush so__brush-anim" d={medianPath(data.m[anim])} pathLength={1}
            clipPath={`url(#${uid}c${anim})`}
            style={{ animationDuration: `${durationFor(data.m[anim])}s` }}
            onAnimationEnd={() => onAnimEnd?.(anim)} />
        </g>
      )}
      {numbers && data.m.map((pts, i) => {
        if (!(i < shown || i === anim)) return null;
        const [x, y] = numberPos(pts);
        return (
          <g key={`n${i}`} className="so__num">
            <circle cx={x} cy={y} r={NUM_R} />
            <text x={x} y={y} dy="0.35em">{i + 1}</text>
          </g>
        );
      })}
    </>
  );
}
