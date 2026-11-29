import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const TEXT_LINES = [
  { y: 64, width: 54 },
  { y: 80, width: 48 },
  { y: 96, width: 52 },
  { y: 112, width: 40 },
  { y: 128, width: 46 }
];

export default function MagnifierDocumentIllustration() {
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
          y={y - 1.75}
          width={width}
          height={3.5}
          rx={1.75}
        />
      ))}
      <g className="animate-il-magnify" transform="translate(126 96)">
        <path
          className="stroke-il-amber-d"
          d="M8 8 L20 20"
          strokeWidth={5}
          strokeLinecap="round"
        />
        <circle
          className="fill-il-sky stroke-il-deep"
          cx={0}
          cy={0}
          r={11}
          strokeWidth={3}
          fillOpacity={0.6}
        />
        <rect
          className="fill-il-deep"
          x={-7}
          y={-2.5}
          width={14}
          height={5}
          rx={2.5}
        />
      </g>
    </Illustration>
  );
}
