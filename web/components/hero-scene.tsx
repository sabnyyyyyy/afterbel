'use client';

import { useEffect, useRef, useState } from 'react';
import { startMotion } from './hero-motion';

// The stock exchange at the end of a street, rendered in Blender from design/hero.py.
// Its hall is lit while the market is open. Phones get their own framing.
// The plain picture shows first; the canvas, which adds flags and movement, fades in over it.

export function HeroScene({ open, moving }: { open: boolean; moving: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef(moving);
  play.current = moving;
  const [ready, setReady] = useState(false);
  const [tall, setTall] = useState<boolean>();
  const name = open ? 'open' : 'closed';

  useEffect(() => {
    const query = matchMedia('(max-aspect-ratio: 3/5)');
    const update = () => setTall(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (tall === undefined || !canvas.current) return;
    return startMotion(canvas.current, {
      open,
      tall,
      moving: () => play.current,
      onReady: () => setReady(true),
    });
  }, [open, tall]);

  return (
    <div className="scene">
      <picture>
        <source media="(max-aspect-ratio: 3/5)" srcSet={`/hero/${name}-tall.webp`} />
        <img src={`/hero/${name}.webp`} alt="" fetchPriority="high" />
      </picture>
      <canvas ref={canvas} data-ready={ready} aria-hidden />
    </div>
  );
}
