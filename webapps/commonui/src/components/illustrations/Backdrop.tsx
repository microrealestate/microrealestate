export default function Backdrop() {
  return (
    <>
      <circle className="fill-il-sky" cx={120} cy={94} r={76} />
      <ellipse className="fill-il-ground" cx={120} cy={150} rx={60} ry={5} />
    </>
  );
}
