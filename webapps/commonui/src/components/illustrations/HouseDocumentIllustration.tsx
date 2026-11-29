import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

const WINDOWS = [
  { x: 100, delay: 0 },
  { x: 130, delay: 1.5 }
];

export default function HouseDocumentIllustration() {
  return (
    <Illustration>
      <DocumentPage />
      <rect className="fill-il-blue-2" x={134} y={62} width={7} height={14} />
      <path className="fill-il-blue" d="M90 86 L120 60 L150 86 Z" />
      <rect className="fill-il-blue-3" x={96} y={86} width={48} height={36} />
      <rect
        className="fill-il-wood"
        x={114}
        y={104}
        width={12}
        height={18}
        rx={1.5}
      />
      {WINDOWS.map(({ x, delay }) => (
        <g key={x}>
          <rect
            className="fill-il-paper"
            x={x}
            y={92}
            width={10}
            height={9}
            rx={1}
          />
          <rect
            className="animate-il-lit fill-il-amber"
            style={{ animationDelay: `${delay}s` }}
            x={x}
            y={92}
            width={10}
            height={9}
            rx={1}
          />
        </g>
      ))}
      <rect
        className="fill-il-blue-3"
        x={92}
        y={130}
        width={52}
        height={3.5}
        rx={1.75}
      />
      <rect
        className="fill-il-blue-3"
        x={92}
        y={138}
        width={36}
        height={3.5}
        rx={1.75}
      />
      <g className="origin-bottom animate-il-sway transform-fill">
        <rect
          className="fill-il-wood"
          x={182}
          y={116}
          width={6}
          height={32}
          rx={2}
        />
        <circle className="fill-il-leaf" cx={185} cy={104} r={15} />
        <circle className="fill-il-leaf" cx={176} cy={116} r={9} />
        <circle className="fill-il-leaf" cx={194} cy={116} r={9} />
      </g>
    </Illustration>
  );
}
