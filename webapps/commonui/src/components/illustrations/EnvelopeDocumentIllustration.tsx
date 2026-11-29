import Backdrop from './Backdrop';
import Illustration from './Illustration';

const TEXT_LINES = [
  { y: 80, width: 44 },
  { y: 88, width: 52 },
  { y: 96, width: 36 }
];

const FLAP = 'M70 90 L114 54 Q120 49 126 54 L170 90 Z';

export default function EnvelopeDocumentIllustration() {
  return (
    <Illustration>
      <Backdrop />
      <rect
        className="fill-il-blue-3"
        x={70}
        y={90}
        width={100}
        height={58}
        rx={4}
      />
      <path
        className="origin-bottom animate-il-flap-back fill-il-blue-2 transform-fill"
        d={FLAP}
      />
      <g className="animate-il-letter">
        <rect
          className="fill-il-paper"
          x={88}
          y={66}
          width={64}
          height={50}
          rx={3}
        />
        <rect
          className="fill-il-blue"
          x={96}
          y={72}
          width={24}
          height={4}
          rx={2}
        />
        {TEXT_LINES.map(({ y, width }) => (
          <rect
            key={y}
            className="fill-il-blue-3"
            x={96}
            y={y}
            width={width}
            height={3}
            rx={1.5}
          />
        ))}
      </g>
      <path
        className="fill-il-blue"
        d="M70 92 L120 120 L170 92 V144 Q170 148 166 148 H74 Q70 148 70 144 Z"
      />
      <g
        className="origin-bottom animate-il-flap-front transform-fill"
        opacity={0}
      >
        <path
          className="fill-il-blue stroke-il-blue-2"
          d={FLAP}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <circle className="fill-il-amber" cx={120} cy={58} r={6} />
        <circle className="fill-il-paper" cx={120} cy={58} r={2} />
      </g>
    </Illustration>
  );
}
