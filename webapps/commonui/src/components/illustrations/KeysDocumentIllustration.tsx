import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const TEXT_LINES = [
  { y: 60, width: 52 },
  { y: 70, width: 40 },
  { y: 80, width: 48 },
  { y: 90, width: 36 }
];

export default function KeysDocumentIllustration() {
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
      <rect
        className="fill-il-wood"
        x={44}
        y={40}
        width={22}
        height={6}
        rx={2}
      />
      <circle className="fill-il-tool" cx={55} cy={46} r={2.5} />
      <g className="origin-top animate-il-chain transform-fill">
        <circle
          className="fill-none stroke-il-tool"
          cx={55}
          cy={58}
          r={9}
          strokeWidth={2}
        />
        <g transform="rotate(14 50 66)">
          <circle className="fill-il-amber" cx={50} cy={74} r={7} />
          <circle className="fill-il-sky" cx={50} cy={74} r={2.5} />
          <rect
            className="fill-il-amber"
            x={48}
            y={80}
            width={4}
            height={30}
            rx={1}
          />
          <rect className="fill-il-amber" x={52} y={100} width={5} height={3} />
          <rect className="fill-il-amber" x={52} y={105} width={4} height={3} />
        </g>
        <g transform="rotate(-10 60 66)">
          <rect
            className="fill-il-amber-d"
            x={55}
            y={67}
            width={11}
            height={11}
            rx={3}
          />
          <circle className="fill-il-sky" cx={60.5} cy={72.5} r={2} />
          <rect
            className="fill-il-amber-d"
            x={58.5}
            y={78}
            width={4}
            height={24}
            rx={1}
          />
          <rect
            className="fill-il-amber-d"
            x={62.5}
            y={94}
            width={4}
            height={3}
          />
        </g>
        <path
          className="fill-none stroke-il-ink"
          d="M60 64 Q68 76 70 84"
          strokeWidth={1}
        />
        <g transform="rotate(-8 70 84)">
          <rect
            className="fill-il-blue"
            x={64}
            y={84}
            width={14}
            height={20}
            rx={3}
          />
          <circle className="fill-il-paper" cx={71} cy={88} r={1.5} />
          <rect
            className="fill-il-paper"
            x={67}
            y={93}
            width={8}
            height={2}
            rx={1}
          />
          <rect
            className="fill-il-paper"
            x={67}
            y={98}
            width={6}
            height={2}
            rx={1}
          />
        </g>
      </g>
    </Illustration>
  );
}
