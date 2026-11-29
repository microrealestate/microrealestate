import { useTranslations } from 'next-intl';
import Illustration from './Illustration';

const WING =
  'M-1 -12 C-4 -20 -10 -26 -18 -27 C-16 -24.5 -17 -24 -15 -22.5 C-16.5 -21.5 -15.5 -20.5 -13 -19.5 C-14 -18 -12 -17.5 -9 -16 C-6 -14 -3 -12 -1 -10 Z';

function Chain({ x }: { x: number }) {
  return (
    <g className="origin-top animate-il-chain transform-fill">
      <circle
        className="fill-none stroke-il-tool"
        cx={x}
        cy={62.6}
        r={1.8}
        strokeWidth={1.4}
      />
      <ellipse
        className="fill-none stroke-il-tool"
        cx={x}
        cy={65.5}
        rx={2}
        ry={2.9}
        strokeWidth={1.3}
      />
      <rect
        className="fill-il-tool"
        x={x - 0.75}
        y={66.7}
        width={1.5}
        height={5.8}
        rx={0.75}
      />
      <ellipse
        className="fill-none stroke-il-tool"
        cx={x}
        cy={73.7}
        rx={2}
        ry={2.9}
        strokeWidth={1.3}
      />
      <rect
        className="fill-il-tool"
        x={x - 0.75}
        y={74.9}
        width={1.5}
        height={5.8}
        rx={0.75}
      />
    </g>
  );
}

export default function EmptyIllustration({
  label,
  hint
}: {
  label?: string;
  hint?: string;
}) {
  const t = useTranslations('common');

  return (
    <div>
      <Illustration label={label || t('No data found')} hint={hint}>
        <circle className="fill-il-sky" cx={120} cy={94} r={76} />
        <ellipse className="fill-il-ground" cx={120} cy={150} rx={80} ry={5} />
        <path className="fill-il-leaf" d="M70 148 q3 -9 5 0 q2 -7 4 0 Z" />
        <path className="fill-il-leaf" d="M160 148 q3 -9 5 0 q2 -7 4 0 Z" />
        <rect
          className="fill-il-wood"
          x={86}
          y={52}
          width={7}
          height={96}
          rx={3}
        />
        <rect
          className="fill-il-wood"
          x={86}
          y={56}
          width={70}
          height={6}
          rx={3}
        />

        <g transform="translate(140 56) scale(0.7)">
          <g className="origin-top-left animate-il-bird-x">
            <g className="origin-top-left animate-il-bird">
              <g className="origin-bottom-right animate-il-wing-far opacity-0 transform-fill">
                <path className="fill-il-deep" opacity={0.55} d={WING} />
              </g>
              <path
                className="origin-right animate-il-tail fill-il-deep transform-fill"
                d="M-11 -8.5 L-20 -12.5 L-21.2 -9.8 L-19.4 -8.2 L-21 -6.4 L-11.5 -5 Z"
              />
              <path
                className="fill-il-blue"
                d="M-13 -9 C-9 -12 -4 -15 1 -15.2 C3 -19 7 -20.3 10 -18.4 C12 -17 12.6 -15 12 -13.5 C11 -10 9 -6 5 -3.5 C2 -1.8 -3 -1.8 -7 -3.6 C-9 -4.6 -11 -6.6 -13 -9 Z"
              />
              <path
                className="fill-il-amber-2"
                d="M11.4 -12.6 C10.8 -8.6 8 -5 4 -3.2 C1 -2 -2 -2.2 -4 -3 C-1 -4 3 -6.2 6 -9.2 C7.8 -11 9.6 -12.4 11.4 -12.6 Z"
              />
              <g className="origin-[20%_90%] animate-il-bird-head transform-fill">
                <path
                  className="fill-il-amber-d"
                  d="M11.7 -15.8 L15.8 -14.3 L11.7 -12.9 Z"
                />
                <path
                  className="stroke-il-deep"
                  d="M12 -14.35 H14.6"
                  strokeWidth={0.5}
                />
                <circle className="fill-il-tool" cx={8.2} cy={-15.3} r={1.35} />
                <circle
                  className="fill-il-paper"
                  cx={8.6}
                  cy={-15.7}
                  r={0.45}
                />
              </g>
              <g className="origin-[50%_80%] animate-il-face opacity-0 transform-fill">
                <circle className="fill-il-blue" cx={7.6} cy={-15.6} r={4.9} />
                <circle className="fill-il-tool" cx={5.6} cy={-16.4} r={1.15} />
                <circle className="fill-il-tool" cx={9.6} cy={-16.4} r={1.15} />
                <circle
                  className="fill-il-paper"
                  cx={5.95}
                  cy={-16.8}
                  r={0.4}
                />
                <circle
                  className="fill-il-paper"
                  cx={9.95}
                  cy={-16.8}
                  r={0.4}
                />
                <path
                  className="fill-il-amber-d"
                  d="M6.8 -14.5 H8.4 L7.6 -12.2 Z"
                />
              </g>
              <g className="animate-il-on-perch">
                <path
                  className="fill-il-deep"
                  d="M-9 -10.5 C-4 -13.5 2.5 -12.8 5 -8.6 C2 -6.2 -3 -5.4 -9.5 -6.3 L-16.5 -8.2 Z"
                />
                <path
                  className="fill-none stroke-il-blue-2"
                  d="M-6 -9.4 C-2 -10 1.5 -9.4 3.4 -8.3 M-8.5 -7.6 L-14.5 -8.1"
                  strokeWidth={0.7}
                  strokeLinecap="round"
                />
                <path
                  className="fill-none stroke-il-amber-d"
                  d="M0 -2.8 L-0.4 0 M3 -3.2 L3 0 M-2 0 H1.4 M1.6 0 H4.6"
                  strokeWidth={0.9}
                  strokeLinecap="round"
                />
              </g>
              <g className="origin-bottom-right animate-il-wing-near opacity-0 transform-fill">
                <path className="fill-il-deep" d={WING} />
                <path
                  className="fill-il-blue-2"
                  d="M-1 -12 C-4 -18 -8 -21 -11.5 -21.6 C-8 -18 -5 -14.2 -1 -10.6 Z"
                />
                <path
                  className="fill-none stroke-il-blue-2"
                  d="M-6 -15.5 L-14 -23.5 M-5 -14 L-12.5 -19.5"
                  strokeWidth={0.6}
                  strokeLinecap="round"
                  opacity={0.7}
                />
              </g>
            </g>
          </g>
        </g>

        <Chain x={108} />
        <Chain x={142} />
        <g className="animate-il-slide">
          <rect
            className="fill-il-paper stroke-il-blue"
            x={98}
            y={80}
            width={54}
            height={36}
            rx={5}
            strokeWidth={2.5}
          />
          <circle
            className="fill-none stroke-il-tool"
            cx={108}
            cy={82.4}
            r={1.8}
            strokeWidth={1.4}
          />
          <circle
            className="fill-none stroke-il-tool"
            cx={142}
            cy={82.4}
            r={1.8}
            strokeWidth={1.4}
          />
          <path
            className="fill-il-blue"
            d="M110 102 L110 94 L118 88 L126 94 L126 102 Z"
          />
          <rect
            className="fill-il-blue-3"
            x={130}
            y={91}
            width={14}
            height={3}
            rx={1.5}
          />
          <rect
            className="fill-il-blue-3"
            x={130}
            y={98}
            width={10}
            height={3}
            rx={1.5}
          />
          <rect
            className="fill-il-amber"
            x={130}
            y={105}
            width={14}
            height={4}
            rx={2}
          />
        </g>
      </Illustration>
    </div>
  );
}
