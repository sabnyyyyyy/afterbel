import type { ReactNode } from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { LOGO } from '../../web/components/logo-shapes';
import { BRASS, FONT, rise } from './style';

/** A picture of one of the Blender shots made by design/film.sh. */
export const Shot = ({ name, frame, opacity = 1 }: { name: string; frame: number; opacity?: number }) => (
  <AbsoluteFill style={{ opacity }}>
    <Img src={staticFile(`film/${name}/${String(frame).padStart(4, '0')}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </AbsoluteFill>
);

export const Logo = ({ width, sun = BRASS }: { width: number; sun?: string }) => (
  <svg viewBox={LOGO.viewBox} width={width} style={{ display: 'block' }}>
    <path fill="#fff" d={LOGO.ink} />
    <path fill={sun} d={LOGO.sun} />
  </svg>
);

/** Large words over a picture. */
export const Words = ({ children, top, size = 84, opacity = 1 }: { children: ReactNode; top: number; size?: number; opacity?: number }) => (
  <div style={{ position: 'absolute', top, left: 0, right: 0, textAlign: 'center', color: '#fff', opacity, font: `720 ${size}px/1.12 ${FONT}`, letterSpacing: '-0.025em', textShadow: '0 2px 30px rgba(4,20,15,.55)' }}>
    {children}
  </div>
);

export const Opening = () => {
  const f = useCurrentFrame();
  const street = Math.min(239, f - 93);
  return (
    <AbsoluteFill style={{ background: '#04140f' }}>
      {f < 105 && <Shot name="bell" frame={f} />}
      {f >= 93 && <Shot name="street" frame={street} opacity={rise(f, 93, 105)} />}
      <AbsoluteFill style={{ background: 'linear-gradient(#04140fb0, transparent 45%)', opacity: rise(f, 105, 125) }} />
      <Words top={130} opacity={Math.min(rise(f, 125, 143), 1 - rise(f, 208, 220))}>The US stock market closes.</Words>
      <Words top={130} opacity={rise(f, 222, 240)}>Loans on a blockchain never do.</Words>
      <AbsoluteFill style={{ background: '#000', opacity: 1 - rise(f, 0, 14) }} />
    </AbsoluteFill>
  );
};

export const Reveal = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Shot name="night" frame={Math.min(149, f)} />
      <AbsoluteFill style={{ background: 'linear-gradient(#04140fd0, #04140f70 45%, transparent 75%)' }} />
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, display: 'grid', justifyItems: 'center', opacity: rise(f, 8, 30) }}>
        <Logo width={680} />
      </div>
      <Words top={262} size={50} opacity={rise(f, 34, 54)}>Stock-backed loans that keep market hours</Words>
    </AbsoluteFill>
  );
};

export const Ending = () => {
  const f = useCurrentFrame();
  const at = f + 75; // both shots share one camera move
  return (
    <AbsoluteFill>
      {at < 150 && <Shot name="night" frame={at} />}
      {at >= 105 && <Shot name="day" frame={Math.min(269, at)} opacity={rise(at, 105, 148)} />}
      <AbsoluteFill style={{ background: 'linear-gradient(#04140fc0, #04140f60 42%, transparent 70%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(transparent 78%, #04140fd0)', opacity: rise(f, 88, 106) }} />
      <Words top={110} size={72} opacity={1 - rise(f, 62, 74)}>Borrow against your stocks.<br />Sleep when the market does.</Words>
      <div style={{ position: 'absolute', top: 120, left: 0, right: 0, display: 'grid', justifyItems: 'center', opacity: rise(f, 76, 96) }}>
        <Logo width={600} />
      </div>
      <Words top={240} size={38} opacity={rise(f, 88, 106)}>www.afterbell.web.id<br />github.com/sabnyyyyyy/afterbel</Words>
      <div style={{ position: 'absolute', bottom: 44, left: 0, right: 0, textAlign: 'center', color: '#fff', font: `550 26px/1.4 ${FONT}`, textShadow: '0 1px 14px #000a', opacity: rise(f, 88, 106) }}>
        Prototype on Stellar testnet. Test tokens, not real shares. Not audited.
      </div>
      <AbsoluteFill style={{ background: '#000', opacity: rise(f, 224, 239) }} />
    </AbsoluteFill>
  );
};
