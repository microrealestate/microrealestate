import Backdrop from './Backdrop';

export default function DocumentPage() {
  return (
    <>
      <Backdrop />
      <path
        className="fill-il-blue-3"
        d="M87 37 H143 L163 57 V149 Q163 153 159 153 H87 Q83 153 83 149 V41 Q83 37 87 37 Z"
      />
      <path
        className="fill-il-paper"
        d="M84 32 H140 L160 52 V144 Q160 148 156 148 H84 Q80 148 80 144 V36 Q80 32 84 32 Z"
      />
      <path className="fill-il-blue-3" d="M140 32 V48 Q140 52 144 52 H160 Z" />
    </>
  );
}
