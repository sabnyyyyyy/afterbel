import '@fontsource-variable/libre-franklin';
import { continueRender, delayRender, interpolate } from 'remotion';

const waiting = delayRender('font');
document.fonts.load('700 40px "Libre Franklin Variable"').then(() => continueRender(waiting));

export const FONT = '"Libre Franklin Variable", Arial, sans-serif';
export const GREEN = '#12372a', DEEP = '#0c281e', MIST = '#cfe2d5', BRASS = '#d9a441', SAGE = '#8fb39c', RED = '#e08a6c';
export const FPS = 30;
export const seconds = (n: number) => Math.round(n * FPS);

export const smooth = (u: number) => u * u * (3 - 2 * u);
/** 0 before `from`, 1 after `to`, eased between. */
export const rise = (frame: number, from: number, to: number) =>
  smooth(interpolate(frame, [from, to], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
/** Appears at the start and leaves at the end of a stretch. */
export const present = (frame: number, from: number, to: number, fade = 12) =>
  Math.min(rise(frame, from, from + fade), 1 - rise(frame, to - fade, to));
