import { cn } from '../../utils';
import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

function CheckRow({
  y,
  width,
  className
}: {
  y: number;
  width: number;
  className: string;
}) {
  return (
    <>
      <rect
        className="fill-il-paper stroke-il-blue"
        x={92}
        y={y - 5}
        width={10}
        height={10}
        rx={2}
        strokeWidth={1.5}
      />
      <rect
        className="fill-il-blue-3"
        x={108}
        y={y - 1.75}
        width={width}
        height={3.5}
        rx={1.75}
      />
      <path
        className={cn('fill-none stroke-il-leaf', className)}
        d={`M94 ${y} L97 ${y + 3} L103 ${y - 5}`}
        pathLength={1}
        strokeDasharray="1 2"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

export default function ChecklistDocumentIllustration() {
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
      <CheckRow y={68} width={40} className="animate-il-tick0" />
      <CheckRow y={86} width={32} className="animate-il-tick1" />
      <CheckRow y={104} width={38} className="animate-il-tick2" />
      <CheckRow y={122} width={28} className="animate-il-tick3" />
    </Illustration>
  );
}
