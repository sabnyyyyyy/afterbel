import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { DEEP, FONT, FPS, GREEN, MIST, rise, smooth } from './style';

export type Clip = {
  name: string;
  scene: string;
  /** Height of the page when it is 1440 wide. 810 when left out. */
  height?: number;
  frames: { t: number; file: string }[];
  pointer: { t: number; x: number; y: number; click?: boolean }[];
  marks: { t: number; name: string; text?: string; hash?: string }[];
};

/** What part of the page to show: its middle, in the page's own pixels, and how much larger. */
type View = [x: number, y: number, zoom: number];
export type Step = { clip: Clip; from: number; to: number; speed?: number; title: string; view?: View; say?: string };

const WIDTH = 1440, HEIGHT = 810;
const BOX = { left: 200, top: 158, width: 1520, height: 855 };
const WHOLE: View = [WIDTH / 2, HEIGHT / 2, 1];

export const lengthOf = (s: Step) => Math.max(1, Math.round(((s.to - s.from) / (s.speed ?? 1)) * FPS));
export const lengthOfAll = (steps: Step[]) => steps.reduce((sum, s) => sum + lengthOf(s), 0);
export const at = (clip: Clip, name: string) => {
  const found = clip.marks.find((m) => m.name === name);
  if (!found) throw new Error(`${clip.name} has no moment called "${name}"`);
  return found.t;
};

/** The last entry at or before a time. */
function before<T extends { t: number }>(list: T[], t: number) {
  let lo = 0, hi = list.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (list[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function pointerAt(clip: Clip, t: number) {
  const i = before(clip.pointer, t);
  const a = clip.pointer[i], b = clip.pointer[i + 1];
  if (!a || a.t > t) return undefined;
  if (!b || b.t - a.t > 0.2) return a;
  const u = (t - a.t) / (b.t - a.t);
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

export const Recording = ({ steps, note }: { steps: Step[]; note: string }) => {
  const frame = useCurrentFrame();
  let start = 0, index = 0;
  while (index < steps.length - 1 && frame >= start + lengthOf(steps[index])) start += lengthOf(steps[index++]);
  const step = steps[index], { clip } = step;
  const PAGE = { width: WIDTH, height: clip.height ?? HEIGHT };
  const height = Math.round((BOX.width * PAGE.height) / PAGE.width);
  const box = { ...BOX, height, top: BOX.top + (BOX.height - height) / 2 };
  const inside = frame - start;
  const t = Math.min(step.to, step.from + (inside / FPS) * (step.speed ?? 1));

  const earlier = steps[index - 1];
  const now = step.view ?? WHOLE, last = earlier && earlier.clip !== clip ? now : earlier?.view ?? WHOLE;
  const u = rise(inside, 0, 22);
  const [x, y, zoom] = now.map((v, i) => last[i] + (v - last[i]) * u) as unknown as View;
  const scale = (BOX.width / PAGE.width) * zoom;
  const clamp = (v: number, size: number, box: number) => Math.min(0, Math.max(box - size * scale, box / 2 - v * scale));
  const left = clamp(x, PAGE.width, BOX.width), top = clamp(y, PAGE.height, height);

  const cursor = pointerAt(clip, t);
  const press = clip.pointer.findLast((p) => p.click && p.t <= t && t - p.t < 0.55);
  const changed = steps[index - 1]?.title !== step.title;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${GREEN}, ${DEEP})`, fontFamily: FONT }}>
      <div style={{ position: 'absolute', top: 50, left: BOX.left, width: BOX.width, color: '#fff', font: `700 52px/1.15 ${FONT}`, letterSpacing: '-0.02em', opacity: changed ? rise(inside, 0, 10) : 1 }}>
        {step.title}
      </div>
      <div style={{ position: 'absolute', ...box, borderRadius: 16, overflow: 'hidden', background: '#eef2ed', boxShadow: '0 30px 80px #0006, 0 0 0 1px #ffffff24' }}>
        <div style={{ position: 'absolute', left, top, width: PAGE.width, height: PAGE.height, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <Img src={staticFile(`clips/${clip.name}/${clip.frames[before(clip.frames, t)].file}`)} style={{ width: PAGE.width, height: PAGE.height, display: 'block' }} />
          {press && <Ripple x={press.x} y={press.y} age={(t - press.t) / 0.55} />}
          {cursor && (
            <svg width={26} height={30} viewBox="0 0 26 30" style={{ position: 'absolute', left: cursor.x - 3, top: cursor.y - 2 }}>
              <path d="M3 2v21l5.500-5 3.600 8.600 4-1.700-3.600-8.400H20z" fill="#15211b" stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
            </svg>
          )}
        </div>
      </div>
      <div style={{ position: 'absolute', bottom: 20, left: BOX.left, width: BOX.width, color: MIST, fontSize: 23, fontWeight: 500 }}>{note}</div>
    </AbsoluteFill>
  );
};

const Ripple = ({ x, y, age }: { x: number; y: number; age: number }) => {
  const r = 8 + 26 * smooth(Math.min(1, age));
  return <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: '3px solid #d9a441', opacity: 1 - age }} />;
};
