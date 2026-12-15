import { ArrowDown } from 'lucide-react';
import { useState } from 'react';
import { BL_REQUISITES } from '../../data/billOfLading';
import './projectScanner.css';

function Port() {
  return (
    <>
      <path d="M7 80h56m-48 5h13m7 0h19M16 79l-6-5v-6h36l9-5h11l-9 16Z" />
      <path d="M20 68V55h12v13m-13-9h13m-9-4v-8m-4 3h7M12 73h48M36 68v-6h14m-8 0v6" />
      <path d="M67 80h65V69H67zM72 69l14-42h17l18 42m-43 0 11-37h11l15 37m-34-12h29M85 27l8-21 7 21m-8-20L28 30m65-23 32 20M88 32l18 15H84l17-14" />
      <path d="M26 27h101v5H26zM40 32v12m15-12v12m-18 1h21m50-12v5h9v-5" />
      <path d="M30 30h95" strokeDasharray="1 3" />
      <g stroke="var(--cargo-highlight)">
        <path d="M34 46h27v11H34zM92 59h20v10H92zM70 59h20v10H70z" />
        <path d="M37 48h22M37 51h22M37 54h22M73 61h36M73 64h36M73 67h36" strokeWidth="1.8" strokeDasharray="1 2" />
      </g>
      <path d="M72 74h54m-50 6v6m15-6v6m15-6v6m15-6v6" />
    </>
  );
}

function TimberFrame() {
  return (
    <>
      <path d="M9 65 54 88l76-22-45-21zM16 67V37l42 19v30m66-22V37L58 56M16 37l69-17 39 17" />
      <path d="M17 37 35 23l23 33m-42 9 42-9m0 30 66-49m0 27L58 56M28 73V55l14 7v18" strokeWidth=".85" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} transform={`translate(${i * 11} ${i * -3})`}
          d="M4 39 35 23l30 36M16 37v28m42-9v30" />
      ))}
      <g stroke="var(--cargo-highlight)" strokeWidth="2">
        <path d="M4 39 35 23l30 36m-30-36 66-18 30 36-66 18m-61-20 66-18" />
        <path d="M16 37l42 19 66-19M15 66l43 20 66-21" />
      </g>
      <path d="M66 54v30m17-35v29m11-32v29m16-34v30M24 41v29m24-18v30M20 83l13-4m-13 4-9-5m1-8-1 8m107 0 11-4 4-6" />
    </>
  );
}

const pips = [[-7, -7], [7, -7], [-7, 0], [7, 0], [-7, 7], [7, 7], [0, 0]];
const faces = [[0, 5], [0, 5, 6], [0, 1, 4, 5], [0, 1, 4, 5, 6], [0, 1, 2, 3, 4, 5]];

function DominoTile({ top, bottom, tilt }: { top: number; bottom: number; tilt: string }) {
  return (
    <g transform={tilt}>
      <rect x="-13" y="-25" width="30" height="60" rx="4" fill="var(--cargo-ground)" />
      <rect x="-15" y="-30" width="30" height="60" rx="4" fill="var(--cargo-ground)" />
      <path d="M-15 0h30m-2 29 2 4m0-34 2 6" />
      {[top, bottom].map((face, i) => (
        <g key={i} transform={`translate(0 ${i === 0 ? -15 : 15})`} fill="var(--cargo-highlight)" stroke="none">
          {faces[face].map(pip => <circle key={pip} cx={pips[pip][0]} cy={pips[pip][1]} r="2.5"/>)}
        </g>
      ))}
    </g>
  );
}

function Dominoes() {
  return (
    <>
      <path d="M9 75h26m-10 5h79m-39 4h57m-11-8h21" strokeDasharray="15 4 5 4" />
      <DominoTile top={1} bottom={3} tilt="translate(39 46) rotate(-23)" />
      <DominoTile top={4} bottom={0} tilt="translate(74 42) rotate(-4)" />
      <DominoTile top={2} bottom={3} tilt="translate(103 51) rotate(29)" />
    </>
  );
}

function Workshop() {
  return (
    <>
      <path d="M21 65V16q0-5 5-5h88q5 0 5 5v49L133 77v4H7v-4l14-12zM21 65h98M8 77h124M58 77l2 2h20l2-2" />
      <path d="M26 17h88v43H26zM26 23h88M31 20h8" />
      <path d="M26 68h88M22 71h96m-100 3h104" strokeWidth="1.7" strokeDasharray="4 2"/>
      <g stroke="var(--cargo-highlight)" strokeWidth="2.8">
        <path d="M51 34 40 42l11 8m26-16 11 8-11 8M69 30 59 54M92 51h10"/>
      </g>
    </>
  );
}

function Papers() {
  return (
    <>
      <g transform="rotate(-16 67 46)">
        <path d="M29 9h50v67H29zM34 15h33m-33 5h19m-19 8h26m-26 5h31m-31 6h12m-12 5h15m-15 5h16m-16 9h14m-14 3h12" />
      </g>
      <g transform="rotate(8 80 46)">
        <path d="M48 9h65v74H48z" fill="var(--cargo-ground)" />
        <path d="M52 13h57v66H52zM58 19h27m-27 4h42m-42 7h20v25H58zM83 31h20m-20 5h8m-8 7h20m-20 5h14m-39 14h31m-31 5h26m-26 6h20" />
        <circle cx="68" cy="38" r="4.3" />
        <path d="M61 52q0-8 7-8t7 8Z" />
        <g stroke="var(--cargo-highlight)">
          <circle cx="99" cy="65" r="12" />
          <circle cx="99" cy="65" r="9" strokeDasharray="2 2" />
          <path d="M99 62v9m-4-7h8m-10 2q6 10 12 0" />
          <circle cx="99" cy="60" r="2" />
        </g>
      </g>
    </>
  );
}

const bays = [
  { id: 'newlog', name: 'NewLog AI', Drawing: Port },
  { id: 'framecad', name: 'FrameCAD AI', Drawing: TimberFrame },
  { id: 'domino', name: 'Домино', Drawing: Dominoes },
  { id: 'process', name: 'Как я работаю', Drawing: Workshop },
  { id: 'about', name: 'Обо мне', Drawing: Papers },
];

export function ProjectScanner() {
  const [active, setActive] = useState(0);

  return (
    <nav className="folio-width cargo-map" aria-labelledby="cargo-heading">
      <div className="folio-eyebrow">Контейнер · {BL_REQUISITES.containerNo}</div>
      <div className="cargo-heading">
        <h2 id="cargo-heading">Что внутри</h2>
      </div>
      <div className="cargo-shell">
        <div className="cargo-bays">
          {bays.map(({ id, name, Drawing }, index) => {
            return (
              <a
                key={id}
                href={`#${id}`}
                className={index === active ? 'cargo-bay cargo-lit' : 'cargo-bay'}
                onPointerMove={event => {
                  if (event.pointerType !== 'touch' && index !== active) setActive(index);
                }}
                onPointerDown={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                <svg className="cargo-drawing" viewBox="0 0 140 92" fill="none" stroke="currentColor"
                  strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <Drawing />
                </svg>
                <span className="cargo-link">{name}<ArrowDown size={16} aria-hidden="true" /></span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
