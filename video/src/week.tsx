import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { BRASS, DEEP, FONT, MIST, SAGE, present, rise } from './style';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LEFT = 130, WIDTH = 1660, TOP = 560, HEIGHT = 170;
const x = (hour: number) => LEFT + (hour / 168) * WIDTH;

/** One week in hours, with the five trading sessions of 6.5 hours, 9:30 to 16:00 New York time. */
export const Week = () => {
  const f = useCurrentFrame();
  const sweep = 168 * rise(f, 14, 84);
  const second = rise(f, 132, 150);
  const line = (text: string, opacity: number) => (
    <div style={{ position: 'absolute', top: 200, left: LEFT, width: 1500, color: '#fff', font: `720 78px/1.14 ${FONT}`, letterSpacing: '-0.025em', whiteSpace: 'pre-line', opacity }}>{text}</div>
  );
  return (
    <AbsoluteFill style={{ background: DEEP, fontFamily: FONT }}>
      {line('US stocks trade 32.5 hours a week.\nA week has 168.', present(f, 4, 132))}
      {line('In the other 135.5, a loan can still be liquidated, with no open market to check the price.', second)}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <rect x={LEFT} y={TOP} width={(sweep / 168) * WIDTH} height={HEIGHT} fill={second > 0 ? '#1b4a39' : '#1b4a39'} />
        {DAYS.map((day, i) => (
          <text key={day} x={x(i * 24 + 12)} y={TOP + HEIGHT + 48} textAnchor="middle" fill={MIST} fontSize={30} fontWeight={600} opacity={rise(f, 14 + i * 9, 30 + i * 9)}>{day}</text>
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const open = i * 24 + 9.5;
          const shown = Math.max(0, Math.min(6.5, sweep - open));
          return <rect key={i} x={x(open)} y={TOP} width={(shown / 168) * WIDTH} height={HEIGHT} fill={SAGE} opacity={1 - 0.55 * second} />;
        })}
        {[...[0, 1, 2, 3].map((i) => [i * 24 + 16, i * 24 + 33.5]), [112, 168], [0, 9.5]].map(([a, b], i) => (
          <rect key={i} x={x(a) + 2} y={TOP + HEIGHT - 14} width={((b - a) / 168) * WIDTH - 4} height={14} fill={BRASS} opacity={second} />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: LEFT, top: 850, display: 'flex', gap: 44, color: MIST, fontSize: 28, fontWeight: 550 }}>
        <Key color={SAGE} text="Market open" opacity={rise(f, 40, 56)} />
        <Key color={BRASS} text="Market closed" opacity={second} />
      </div>
      <div style={{ position: 'absolute', left: LEFT, bottom: 54, color: SAGE, fontSize: 24 }}>Regular New York sessions. Source: RedStone, Tokenized Stocks 2026.</div>
    </AbsoluteFill>
  );
};

const Key = ({ color, text, opacity }: { color: string; text: string; opacity: number }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 14, opacity }}>
    <i style={{ width: 22, height: 22, borderRadius: 5, background: color }} /> {text}
  </span>
);
