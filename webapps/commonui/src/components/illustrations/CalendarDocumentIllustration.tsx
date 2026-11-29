import Backdrop from './Backdrop';
import Illustration from './Illustration';

const COLUMNS = [82, 98, 114, 130, 146];
const ROWS = [74, 92, 110, 128];
const MARKED = { x: 114, y: 92 };

export default function CalendarDocumentIllustration() {
  return (
    <Illustration>
      <Backdrop />
      <rect
        className="fill-il-blue-3"
        x={75}
        y={47}
        width={96}
        height={104}
        rx={6}
      />
      <rect
        className="fill-il-paper"
        x={72}
        y={44}
        width={96}
        height={104}
        rx={6}
      />
      <path
        className="fill-il-blue"
        d="M78 44 H162 Q168 44 168 50 V64 H72 V50 Q72 44 78 44 Z"
      />
      {[96, 144].map((x) => (
        <rect
          key={x}
          className="fill-il-tool"
          x={x - 2.5}
          y={36}
          width={5}
          height={16}
          rx={2.5}
        />
      ))}
      {ROWS.map((y) =>
        COLUMNS.map((x) => (
          <rect
            key={`${x}-${y}`}
            className={
              x === MARKED.x && y === MARKED.y
                ? 'fill-il-amber-2'
                : 'fill-il-blue-3'
            }
            x={x}
            y={y}
            width={12}
            height={10}
            rx={2}
          />
        ))
      )}
      <circle
        className="animate-il-signature fill-none stroke-il-deep"
        cx={MARKED.x + 6}
        cy={MARKED.y + 5}
        r={11}
        transform={`rotate(-90 ${MARKED.x + 6} ${MARKED.y + 5})`}
        pathLength={1}
        strokeDasharray="1 2"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <g className="origin-bottom animate-il-stamp transform-fill">
        <path
          className="stroke-il-ink"
          d="M128 92 V74"
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        <path className="fill-il-amber" d="M128 74 L140 78 L128 82 Z" />
      </g>
    </Illustration>
  );
}
