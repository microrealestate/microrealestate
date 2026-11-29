import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const TEXT_LINES = [
  { y: 60, width: 52 },
  { y: 70, width: 44 },
  { y: 80, width: 30 },
  { y: 90, width: 26 },
  { y: 100, width: 28 }
];

export default function ShieldDocumentIllustration() {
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
      <circle
        className="origin-center animate-il-halo fill-il-leaf transform-fill"
        cx={150}
        cy={114}
        r={26}
        fillOpacity={0.25}
      />
      <path
        className="fill-il-blue"
        d="M150 88 L170 95 V110 Q170 128 150 138 Q130 128 130 110 V95 Z"
      />
      <path
        className="fill-none stroke-il-paper"
        d="M150 93 L165 98.5 V110 Q165 124.5 150 132.5 Q135 124.5 135 110 V98.5 Z"
        strokeWidth={1.2}
      />
      <path
        className="animate-il-signature fill-none stroke-il-paper"
        d="M141 112 L147 118 L159 104"
        pathLength={1}
        strokeDasharray="1 2"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Illustration>
  );
}
