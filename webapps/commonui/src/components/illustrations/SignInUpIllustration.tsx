import { cn } from '../../utils';
import Illustration from './Illustration';

interface Door {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Pane {
  x: number;
  y: number;
  w: number;
  h: number;
  lit: boolean;
  litAtRest: boolean;
  delay: number;
}

interface Building {
  x: number;
  top: number;
  w: number;
  back: boolean;
  panes: Pane[];
}

const HOUSE_DOOR: Door = { x: 45.5, y: 130.5, w: 13, h: 17.5 };

const SKYLINE = buildSkyline();

function buildSkyline() {
  let index = 0;

  function building(
    x: number,
    top: number,
    w: number,
    back: boolean,
    door?: Door
  ): Building {
    const [paneW, paneH, stepX, stepY] = back ? [3, 4, 6, 8] : [4, 5, 7, 9];
    const panes: Pane[] = [];
    for (let y = top + 6; y + paneH <= 140; y += stepY) {
      for (let x2 = x + 4; x2 + paneW <= x + w - 3; x2 += stepX) {
        const touchesDoor =
          door &&
          x2 < door.x + door.w + 1.5 &&
          x2 + paneW > door.x - 1.5 &&
          y + paneH > door.y - 1.5;
        if (touchesDoor) continue;
        const k = index++;
        panes.push({
          x: x2,
          y,
          w: paneW,
          h: paneH,
          lit: k % (back ? 9 : 6) === 1,
          litAtRest: k % 3 === 0,
          delay: Number(((k * 0.83) % 8).toFixed(2))
        });
      }
    }
    return { x, top, w, back, panes };
  }

  return {
    back: [
      building(40, 72, 24, true),
      building(62, 54, 22, true),
      building(86, 64, 30, true),
      building(118, 44, 24, true),
      building(144, 60, 28, true),
      building(172, 78, 28, true)
    ],
    house: building(36, 98, 32, false, HOUSE_DOOR),
    front: [building(152, 94, 28, false), building(178, 108, 24, false)]
  };
}

const SUN_RAYS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index * Math.PI) / 4;
  const at = (radius: number) => ({
    x: Number((194 + radius * Math.cos(angle)).toFixed(2)),
    y: Number((40 + radius * Math.sin(angle)).toFixed(2))
  });
  return { index, from: at(12), to: at(16) };
});

function SkylineBuilding({ building }: { building: Building }) {
  const { x, top, w, back, panes } = building;
  return (
    <g>
      <rect
        className={back ? 'fill-il-blue-3' : 'fill-il-blue-2'}
        x={x}
        y={top}
        width={w}
        height={148 - top}
        rx={2}
      />
      {panes.map((pane) => (
        <g key={`${pane.x}-${pane.y}`}>
          <rect
            className={back ? 'fill-il-sky' : 'fill-il-paper'}
            x={pane.x}
            y={pane.y}
            width={pane.w}
            height={pane.h}
            rx={1}
          />
          {pane.lit && (
            <rect
              className={cn(
                'animate-il-lit fill-il-amber',
                !pane.litAtRest && 'opacity-0'
              )}
              style={{ animationDelay: `${pane.delay}s` }}
              x={pane.x}
              y={pane.y}
              width={pane.w}
              height={pane.h}
              rx={1}
            />
          )}
        </g>
      ))}
    </g>
  );
}

export default function SignInUpIllustration() {
  return (
    <Illustration className="h-full">
      <circle className="fill-il-sky" cx={120} cy={94} r={78} />
      <g className="animate-il-cloud-a">
        <rect
          className="fill-il-cloud"
          x={38}
          y={30}
          width={40}
          height={12}
          rx={6}
        />
        <circle className="fill-il-cloud" cx={54} cy={30} r={9} />
        <circle className="fill-il-cloud" cx={66} cy={33} r={6} />
      </g>
      <g className="animate-il-cloud-b">
        <rect
          className="fill-il-cloud"
          x={136}
          y={20}
          width={30}
          height={10}
          rx={5}
        />
        <circle className="fill-il-cloud" cx={150} cy={20} r={7} />
      </g>
      <g
        className="origin-center animate-il-halo stroke-il-amber transform-fill"
        strokeWidth={2.5}
        strokeLinecap="round"
      >
        {SUN_RAYS.map(({ index, from, to }) => (
          <line key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
        ))}
      </g>
      <circle className="fill-il-amber" cx={194} cy={40} r={9} />
      <ellipse className="fill-il-ground" cx={120} cy={150} rx={96} ry={5} />

      <rect
        className="fill-il-blue-3"
        x={129.25}
        y={34}
        width={1.5}
        height={10}
      />
      {SKYLINE.back.map((building) => (
        <SkylineBuilding key={building.x} building={building} />
      ))}
      <polygon className="fill-il-blue" points="33,99 52,85 71,99" />
      <SkylineBuilding building={SKYLINE.house} />
      <rect
        className="fill-il-blue"
        x={HOUSE_DOOR.x}
        y={HOUSE_DOOR.y}
        width={HOUSE_DOOR.w}
        height={HOUSE_DOOR.h}
        rx={1.5}
      />
      <rect className="fill-il-deep" x={47} y={132} width={10} height={16} />
      <rect
        className="fill-il-blue"
        x={48.5}
        y={133.5}
        width={7}
        height={5.5}
        rx={0.8}
        opacity={0.5}
      />
      <rect
        className="fill-il-blue"
        x={48.5}
        y={140.5}
        width={7}
        height={6}
        rx={0.8}
        opacity={0.5}
      />
      <circle className="fill-il-amber" cx={55.3} cy={141} r={0.8} />
      <rect
        className="fill-il-blue-3"
        x={43}
        y={147.2}
        width={18}
        height={1.6}
        rx={0.8}
      />
      {SKYLINE.front.map((building) => (
        <SkylineBuilding key={building.x} building={building} />
      ))}

      <g className="origin-bottom animate-il-helper transform-fill">
        <g transform="translate(112.8 114.7) scale(0.6)">
          <path
            className="fill-il-blue stroke-il-blue"
            d="M13 51 L13 27.5 L21 16 L32 29 L43 16 L51 27.5 L51 51 Z"
            strokeWidth={12}
            strokeLinejoin="round"
          />
          <path
            className="fill-il-paper stroke-il-paper"
            d="M13 51 L13 27.5 L21 16 L32 29 L43 16 L51 27.5 L51 51 Z"
            strokeWidth={9}
            strokeLinejoin="round"
          />
          <g className="origin-center animate-il-wink transform-fill">
            <rect
              className="origin-center animate-il-blink fill-il-amber transform-fill"
              x={17}
              y={28}
              width={8}
              height={11}
              rx={4}
            />
          </g>
          <rect
            className="origin-center animate-il-blink fill-il-blue transform-fill"
            x={39}
            y={28}
            width={8}
            height={11}
            rx={4}
          />
          <path
            className="fill-none stroke-il-blue"
            d="M21 43 Q32 51.5 43 43"
            strokeWidth={4}
            strokeLinecap="round"
          />
        </g>
      </g>
    </Illustration>
  );
}
