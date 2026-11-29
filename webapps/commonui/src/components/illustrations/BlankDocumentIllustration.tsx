import { cn } from '../../utils';
import DocumentPage from './DocumentPage';
import Illustration from './Illustration';

function WrittenLine({ d, className }: { d: string; className: string }) {
  return (
    <path
      className={cn('fill-none stroke-il-blue-2', className)}
      d={d}
      pathLength={1}
      strokeDasharray="1 2"
      strokeWidth={3}
      strokeLinecap="round"
    />
  );
}

export default function BlankDocumentIllustration() {
  return (
    <Illustration>
      <DocumentPage />
      <WrittenLine d="M92 66 H148" className="animate-il-wl0" />
      <WrittenLine d="M92 80 H148" className="animate-il-wl1" />
      <WrittenLine d="M92 94 H148" className="animate-il-wl2" />
      <WrittenLine d="M92 108 H148" className="animate-il-wl3" />
      <WrittenLine d="M92 122 H126" className="animate-il-wl4" />
      <g className="animate-il-writer" transform="translate(150 132)">
        <polygon className="fill-il-amber-2" points="0,0 4,-10 10,-4" />
        <polygon className="fill-il-tool" points="0,0 1.6,-4 4,-1.6" />
        <polygon className="fill-il-amber" points="4,-10 10,-4 36,-30 30,-36" />
        <polygon
          className="fill-il-blue-2"
          points="30,-36 36,-30 42,-36 36,-42"
        />
      </g>
    </Illustration>
  );
}
