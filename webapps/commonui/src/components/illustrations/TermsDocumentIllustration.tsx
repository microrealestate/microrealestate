import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const TEXT_LINES = [
  { y: 60, width: 52 },
  { y: 68, width: 44 },
  { y: 76, width: 50 },
  { y: 88, width: 54 },
  { y: 96, width: 40 },
  { y: 104, width: 48 }
];

export default function TermsDocumentIllustration() {
  return (
    <Illustration>
      <DocumentPage />
      <rect
        className="fill-il-blue"
        x={92}
        y={44}
        width={36}
        height={6}
        rx={3}
      />
      {TEXT_LINES.map(({ y, width }) => (
        <rect
          key={y}
          className="fill-il-blue-3"
          x={92}
          y={y}
          width={width}
          height={3.5}
          rx={1.75}
        />
      ))}
      <path
        className="stroke-il-ink"
        d="M92 132 H136"
        strokeWidth={1.2}
        strokeDasharray="2 2"
      />
      <path
        className="animate-il-signature fill-none stroke-il-deep"
        pathLength={1}
        strokeDasharray="1 2"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M94 128 c3 -9 7 -13 8 -8 c1 5 -5 10 0 9 c4 -1 6 -10 9 -9 c3 1 -2 9 2 9 c4 0 7 -7 10 -6 c2 1 0 5 3 5 c3 0 6 -3 9 -4"
      />
      <g transform="translate(146 120) rotate(-14)">
        <g className="origin-center animate-il-stamp transform-fill">
          <circle
            className="fill-il-blue"
            cx={0}
            cy={0}
            r={16}
            opacity={0.14}
          />
          <circle
            className="fill-none stroke-il-blue"
            cx={0}
            cy={0}
            r={16}
            strokeWidth={2.5}
          />
          <circle
            className="fill-none stroke-il-blue"
            cx={0}
            cy={0}
            r={11.5}
            strokeWidth={1.2}
          />
          <path className="fill-il-blue" d="M-6 5 L-6 -1 L0 -6 L6 -1 L6 5 Z" />
        </g>
      </g>
    </Illustration>
  );
}
