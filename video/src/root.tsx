import type { ReactNode } from 'react';
import { Audio } from '@remotion/media';
import { AbsoluteFill, Composition, Sequence, staticFile } from 'remotion';
import { Ending, Opening, Reveal } from './film';
import { Recording, at, lengthOf, lengthOfAll, type Clip, type Step } from './recording';
import { FPS, rise } from './style';
import { Week } from './week';

type Props = { clips: { product: string; wallet: string; repaid: string; margin: string; landing: string; explorer: string }; loaded?: Record<keyof Props['clips'], Clip>; lengths?: Record<string, number> };

const settled = (clip: Clip, name: string) => (at(clip, `${name}: done`) - at(clip, `${name}: pressed`)).toFixed(0);

/** The steps of each recorded part. Waits for the network play up to three times as fast. */
function parts({ product: p, wallet: w, repaid: r, margin: m, landing: l, explorer: e }: NonNullable<Props['loaded']>) {
  const wait = (name: string) => {
    const [from, to] = [at(p, `${name}: pressed`), at(p, `${name}: done`)];
    return { clip: p, from, to, speed: Math.max(1, Math.min(3, (to - from) / 2.2)) };
  };
  const ticker = p.scene === 'product' ? 'TSLA' : 'SIM';
  const product: Step[] = [
    { clip: p, from: 0, to: at(p, 'connected') + 1, say: 'connect', title: 'Connect a wallet' },
    { clip: p, from: at(p, 'faucet: pressed') - 1.2, to: at(p, 'faucet: pressed'), say: 'shares', title: `Get ${ticker} test shares`, view: [1100, 560, 1.35] },
    { ...wait('faucet'), title: `Get ${ticker} test shares`, view: [1100, 560, 1.35] },
    { clip: p, from: at(p, 'faucet: done'), to: at(p, 'borrow'), title: `Get ${ticker} test shares` },
    { clip: p, from: at(p, 'borrow'), to: at(p, 'borrow') + 1.9, say: 'form', title: 'Lock shares, choose how much to borrow' },
    { clip: p, from: at(p, 'borrow') + 1.9, to: at(p, 'terms shown') - 2.4, speed: 1.25, title: 'Lock shares, choose how much to borrow', view: [440, 400, 1.3] },
    { clip: p, from: at(p, 'terms shown') - 2.4, to: at(p, 'terms shown') + 0.6, title: 'See the fee, the due date and the risky prices first', view: [1010, 330, 1.45] },
    { clip: p, from: at(p, 'terms shown') + 0.6, to: at(p, 'loan: pressed'), say: 'sign', title: 'One signature: shares go in, dollars come out' },
    { ...wait('loan'), title: 'One signature: shares go in, dollars come out' },
    { clip: p, from: at(p, 'loan: done') + 0.2, to: at(p, 'repay') - 0.8, title: `Done on Stellar in ${settled(p, 'loan')} seconds` },
    { clip: p, from: at(p, 'repay'), to: at(p, 'repaid: pressed'), say: 'repay', title: 'Repay any time, even when the market is closed' },
    { ...wait('repaid'), title: 'Repay any time, even when the market is closed' },
    { clip: p, from: at(p, 'repaid: done'), to: at(p, 'trade'), title: 'All shares come back' },
    { clip: p, from: at(p, 'trade'), to: at(p, 'bought: pressed'), speed: 1.3, say: 'trade', title: 'Buy or sell shares, settled in one transaction' },
    { ...wait('bought'), title: 'Buy or sell shares, settled in one transaction' },
    { clip: p, from: at(p, 'bought: done'), to: at(p, 'lend'), title: 'Buy or sell shares, settled in one transaction' },
    { clip: p, from: at(p, 'lend'), to: at(p, 'deposited: pressed'), speed: 1.3, say: 'lend', title: 'Or lend dollars and earn the fees' },
    { ...wait('deposited'), title: 'Or lend dollars and earn the fees' },
    { clip: p, from: at(p, 'deposited: done'), to: at(p, 'deposited: done') + 1.8, title: 'Or lend dollars and earn the fees' },
  ];
  // Times in these two were read off the screen recording.
  const real: Step[] = [
    { clip: w, from: 56.4, to: 66.6, speed: 1.8, say: 'wallet', title: 'The same loan, with a MetaMask wallet' },
    { clip: w, from: 66.6, to: 68.4, title: 'The same loan, with a MetaMask wallet' },
    { clip: w, from: 68.4, to: 69.2, speed: 0.25, say: 'approve', title: 'You approve the contract call yourself', view: [1262, 344, 1.35] },
    { clip: r, from: 0, to: 1.4, speed: 0.36, say: 'back', title: 'Repaid a minute later. The shares are back', view: [535, 460, 1.34] },
  ];
  const example: Step[] = [
    { clip: l, from: at(l, 'example') - 1.2, to: at(l, 'Friday afternoon'), say: 'example', title: 'If the price falls, a margin call gives you time' },
    { clip: l, from: at(l, 'Friday afternoon'), to: at(l, 'Christmas Eve'), say: 'friday', title: 'Called on Friday afternoon? You have until Monday', view: [720, 420, 1.15] },
    { clip: l, from: at(l, 'Christmas Eve'), to: at(l, 'Christmas Eve') + 2.8, title: 'Closing time stops the clock, holidays too', view: [720, 420, 1.15] },
  ];
  const call: Step[] = [
    { clip: m, from: 0, to: at(m, 'healthy') + 1.5, say: 'falls', title: 'A healthy loan, then the price drops 27.5%' },
    { clip: m, from: at(m, 'healthy') + 1.5, to: at(m, 'call shown') - 0.6, speed: Math.max(1, (at(m, 'call shown') - at(m, 'healthy')) / 4), title: 'A healthy loan, then the price drops 27.5%', view: [440, 440, 1.4] },
    { clip: m, from: at(m, 'call shown') - 0.6, to: at(m, 'call shown') + 2.2, say: 'call', title: 'A margin call starts. Add shares to fix it', view: [440, 440, 1.4] },
    { clip: m, from: at(m, 'call shown') + 2.2, to: at(m, 'fixed: pressed'), title: 'A margin call starts. Add shares to fix it', view: [900, 440, 1.3] },
    { clip: m, from: at(m, 'fixed: pressed'), to: at(m, 'fixed: done'), speed: 2.6, title: 'A margin call starts. Add shares to fix it', view: [900, 440, 1.3] },
    { clip: m, from: at(m, 'fixed: done'), to: at(m, 'end'), say: 'healthy', title: 'The margin call is over', view: [440, 440, 1.4] },
  ];
  const proof: Step[] = [{ clip: e, from: at(e, 'page'), to: e.marks.at(-1)!.t + 5, say: 'proof', title: 'The first loan in this video, on a public explorer' }];
  return { product, real, example, call, proof };
}

function timeline(loaded: NonNullable<Props['loaded']>) {
  const { product, real, example, call, proof } = parts(loaded);
  const live = loaded.product.scene === 'product';
  const scenes: { name: string; length: number; body: ReactNode; steps?: Step[]; say?: [frame: number, id: string] }[] = [
    { name: 'Opening', length: 330, say: [100, 'closes'], body: <Opening /> },
    { name: 'Problem', length: 285, say: [6, 'week'], body: <Week /> },
    { name: 'Reveal', length: 130, say: [14, 'name'], body: <Reveal /> },
    {
      name: 'Product', length: lengthOfAll(product), steps: product,
      body: <Recording steps={product} note={live
        ? 'Recorded on Stellar testnet with real stock prices and test tokens. Signed by a test wallet. Some waits are shortened.'
        : 'REHEARSAL: simulated prices on Stellar testnet.'} />,
    },
    { name: 'Real wallet', length: lengthOfAll(real), steps: real, body: <Recording steps={real} note="Recorded on www.afterbell.web.id with MetaMask, on Stellar testnet. Test tokens. Waits are cut." /> },
    { name: 'Example', length: lengthOfAll(example), steps: example, body: <Recording steps={example} note="Recorded from the website." /> },
    { name: 'Margin call', length: lengthOfAll(call), steps: call, body: <Recording steps={call} note="Simulated prices and shorter times, on a separate testnet copy. The transactions are real. Some waits are sped up." /> },
    { name: 'Proof', length: lengthOfAll(proof), steps: proof, body: <Recording steps={proof} note="stellar.expert, Stellar testnet." /> },
    { name: 'Ending', length: 240, say: [6, 'ending'], body: <Ending /> },
  ];
  let from = 0;
  return scenes.map((s) => ({ ...s, from: (from += s.length) - s.length }));
}

/** When each spoken line starts and ends, in frames. A line waits until the one before it is finished. */
export function spoken(scenes: ReturnType<typeof timeline>, lengths: Record<string, number>) {
  const wanted = scenes.flatMap((s) => {
    if (s.say) return [{ id: s.say[1], from: s.from + s.say[0] }];
    let from = s.from;
    return (s.steps ?? []).flatMap((step) => {
      const start = from + 8;
      from += lengthOf(step);
      return step.say ? [{ id: step.say, from: start }] : [];
    });
  });
  let free = 0;
  return wanted.map(({ id, from }) => {
    const start = Math.max(from, free), end = start + Math.ceil(lengths[id] * FPS);
    free = end + 9;
    return { id, from: start, end, late: start - from };
  });
}

const Demo = ({ loaded, lengths }: Props) => {
  const scenes = timeline(loaded!);
  const ending = scenes.at(-1)!.from;
  const lines = spoken(scenes, lengths!);
  /** The music steps back while someone speaks. */
  const music = (frame: number) =>
    (1 - rise(frame, ending + 210, ending + 239)) * (1 - 0.55 * Math.max(0, ...lines.map((l) => Math.min(rise(frame, l.from - 10, l.from), 1 - rise(frame, l.end, l.end + 14)))));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {scenes.map((s) => (
        <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.length}>{s.body}</Sequence>
      ))}
      <Audio src={staticFile('sound/pad.wav')} volume={music} />
      {lines.map((l) => (
        <Sequence key={l.id} from={l.from} name={`Voice: ${l.id}`}><Audio src={staticFile(`voice/${l.id}.wav`)} /></Sequence>
      ))}
      <Sequence name="Closing bell"><Audio src={staticFile('sound/closing-bell.wav')} /></Sequence>
      <Sequence from={ending + 128} name="Opening bell"><Audio volume={(f) => 1 - rise(f, 75, 111)} src={staticFile('sound/opening-bell.wav')} /></Sequence>
    </AbsoluteFill>
  );
};

export const Root = () => (
  <Composition
    id="Demo"
    component={Demo}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={1}
    defaultProps={{ clips: { product: 'product', wallet: 'wallet', repaid: 'wallet-repay', margin: 'margin', landing: 'landing', explorer: 'explorer' } } as Props}
    calculateMetadata={async ({ props }) => {
      const loaded = Object.fromEntries(
        await Promise.all(
          Object.entries(props.clips).map(async ([part, name]) => {
            const response = await fetch(staticFile(`clips/${name}/clip.json`));
            if (!response.ok) throw new Error(`Record the ${name} clip first: node video/record.mjs`);
            return [part, { name, ...(await response.json()) }];
          }),
        ),
      ) as NonNullable<Props['loaded']>;
      const { lengths } = await (await fetch(staticFile('voice/lengths.json'))).json();
      const scenes = timeline(loaded), last = scenes.at(-1)!;
      return { durationInFrames: last.from + last.length, props: { ...props, loaded, lengths } };
    }}
  />
);
