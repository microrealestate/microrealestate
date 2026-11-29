import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const ITEM_ROWS = [
  { y: 62, width: 30 },
  { y: 72, width: 24 },
  { y: 82, width: 28 }
];

function Coin({ y, className }: { y: number; className: string }) {
  return (
    <g className={className}>
      <ellipse
        className="fill-il-amber-d"
        cx={196}
        cy={y + 2.5}
        rx={13}
        ry={5}
      />
      <ellipse className="fill-il-amber" cx={196} cy={y} rx={13} ry={5} />
      <ellipse
        className="fill-none stroke-il-amber-d"
        cx={196}
        cy={y}
        rx={8}
        ry={2.8}
        strokeWidth={1}
      />
    </g>
  );
}

export default function ReceiptDocumentIllustration() {
  return (
    <Illustration>
      <DocumentPage />
      <rect
        className="fill-il-blue"
        x={92}
        y={44}
        width={30}
        height={6}
        rx={3}
      />
      {ITEM_ROWS.map(({ y, width }) => (
        <g key={y}>
          <rect
            className="fill-il-blue-3"
            x={92}
            y={y}
            width={width}
            height={3.5}
            rx={1.75}
          />
          <rect
            className="fill-il-blue-3"
            x={136}
            y={y}
            width={12}
            height={3.5}
            rx={1.75}
          />
        </g>
      ))}
      <path
        className="stroke-il-ink"
        d="M92 96 H148"
        strokeWidth={1.2}
        strokeDasharray="2 2"
      />
      <rect
        className="fill-il-blue"
        x={92}
        y={102}
        width={20}
        height={4}
        rx={2}
      />
      <rect
        className="fill-il-deep"
        x={132}
        y={102}
        width={16}
        height={4}
        rx={2}
      />
      <path
        className="animate-il-tick3 fill-none stroke-il-leaf"
        d="M104 124 L112 132 L128 114"
        pathLength={1}
        strokeDasharray="1 2"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Coin y={142} className="animate-il-coin0" />
      <Coin y={136} className="animate-il-coin1" />
      <Coin y={130} className="animate-il-coin2" />
    </Illustration>
  );
}
