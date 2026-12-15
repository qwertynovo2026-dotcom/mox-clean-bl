import { BL_REQUISITES } from '../../data/billOfLading';

const bays = [3, 5, 6, 6, 5, 6, 5, 5, 0, 0, 3];
const ribs = Array.from({ length: 10 }, (_, n) => n);
const paper = 'var(--folio-paper)';
const ink = 'var(--folio-ink)';
const rust = 'var(--folio-red)';

// Two deck axes projected onto the drawing. Only the visible faces of each stack are drawn.
function Stack({ bay, height }: { bay: number; height: number }) {
  const x = 152 + 29 * bay;
  const y = 286 - 7 * bay;
  const h = height * 11;
  const color = (row: number) => {
    if ((bay + row * 3) % 8 === 1) return '#b05740';
    return ['#d6dad1', '#849ba2', '#34556a', '#a8b8b7'][(bay * 3 + row) % 4];
  };
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth=".7">
      <g transform="skewY(32)">
        {Array.from({ length: height }, (_, i) => (
          <g key={i} transform={`translate(0 ${-11 * i - 11})`}>
            <rect x="-96" width="96" height="11" fill={i === 0 ? ink : '#627c88'} />
            <rect x="-96" width="96" height="11" fill="url(#doors)" />
          </g>
        ))}
      </g>
      <g transform="skewY(-13.57)">
        {Array.from({ length: height }, (_, i) => (
          <g key={i} transform={`translate(0 ${-11 * i - 11})`}>
            <rect width="29" height="11" fill={color(i)} />
            <path d="M1 1h27M1 2v8" stroke={paper} opacity=".7" />
            <path d="M3 2v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7m2-7v7" opacity=".6" />
          </g>
        ))}
      </g>
      <g transform={`matrix(1 -.241 -1 -.625 0 ${-h})`}>
        <rect width="29" height="96" fill={paper} />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`translate(0 ${i * 16})`}>
            <rect width="29" height="16" fill={color(i + height - 1)} opacity=".4" />
            <path d="M3 3h23M3 6h23M3 9h23M3 12h23" opacity=".5" strokeWidth=".45" />
          </g>
        ))}
      </g>
    </g>
  );
}

function Bridge() {
  return (
    <g transform="translate(390 226)" fill={paper} strokeWidth="1">
      <path d="M0 0v-83l-79-49v83z" fill="#c0c8bf" />
      <path d="M0 0v-83l33-8v83z" />
      {Array.from({ length: 6 }, (_, i) => (
        <g transform={`translate(0 ${-15 - i * 11})`} key={i}>
          <path d="M-78-49 0 0l32-8" fill="none" />
          <path d="M-76-52 0-5l32-8" fill="none" strokeWidth="3" strokeDasharray="3 4" />
          <path d="M0 1v-1l32-8" strokeWidth="2" />
        </g>
      ))}
      <path d="M-7-84v-10l-32-20v-11l-25-16v11l-20-13v10zM-7-84l50-12v-10l-50 12z"/>
      <path d="M-7-94l50-12-77-49-50 12z"/>
      <path d="M-81-137l73 46 48-12" strokeWidth="5" strokeDasharray="5 1.5" fill="none" />
      <path d="M-76-145v-8l76 47v9l36-9v-8l-75-47-37 8M0-106l36-8" fill="none" opacity=".8" />
      <path d="M-29-131v-48m-15 18h30m-25 10h21m-14-20h7m-17 36 13-27 12 35m-39-16v-25m56 53v-30" fill="none" />
      <path d="M-30-137v-35m-12 11h25m-19 10h16" strokeWidth="2.5" />
      <circle cx="-56" cy="-166" r="4" />
      <circle cx="0" cy="-145" r="3" />
      <path d="M-42-174h26m-16-5h7" strokeWidth="3" />
    </g>
  );
}

function PortSeal() {
  return (
    <g transform="translate(105 100) rotate(-17)" stroke={rust} fill="none" opacity=".83">
      <circle r="63" strokeWidth="2.5" />
      <circle r="59" strokeWidth=".8" />
      <circle r="40" strokeWidth="1" strokeDasharray="80 8 11 2" />
      <path id="seal-top" stroke="none" d="M-47 0a47 47 0 1 1 94 0" />
      <path id="seal-bottom" stroke="none" d="M-52 0a52 52 0 1 0 104 0" />
      <g stroke="none" fill={rust} textAnchor="middle" fontSize="11" letterSpacing="2" fontWeight="700">
        <text><textPath href="#seal-top" startOffset="50%">НОВОРОССИЙСК</textPath></text>
        <text><textPath href="#seal-bottom" startOffset="50%">PORT OF LOADING</textPath></text>
        <circle cx="-50" r="2.5" /><circle cx="50" r="2.5" />
      </g>
      <g strokeWidth="4" strokeLinecap="round">
        <circle cy="-23" r="5" />
        <path d="M0-18V26M-12-11h24M-24 5Q-20 21 0 26 20 21 24 5M-26 14l2-10 8 6M16 10l8-6 2 10" />
      </g>
    </g>
  );
}

export function ShipDiagram() {
  return (
    <figure className="folio-chart" aria-hidden="true">
      <svg viewBox="0 0 526 408" stroke={ink} fill="none" strokeLinejoin="round">
        <defs>
          <pattern id="doors" patternUnits="userSpaceOnUse" width="16" height="11">
            <path d="M0 0h16v11H0zM8 0v11" />
            <path d="M2 1v9m3-9v9m6-9v9m3-9v9" stroke={paper} opacity=".5" />
          </pattern>
          <pattern id="folio-chart-lines" width="58" height="58" patternUnits="userSpaceOnUse">
            <path d="M58 0H0V58" opacity=".2" />
            <path d="M0 4V0h4M54 0h4M0 54v4" opacity=".3" />
          </pattern>
          <pattern id="folio-hull" width="4" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
            <path d="M0 0h4" stroke={paper} opacity=".44" strokeWidth=".8" />
          </pattern>
        </defs>

        <rect x="4" y="12" width="518" height="382" fill="url(#folio-chart-lines)" stroke="none" />
        <g opacity=".62" strokeWidth="1">
          <path d="M230 2V190M16 172h480M172 116H511M404 348H25M464 4v330" strokeDasharray="3 4"/>
          <path d="M0 58h12M6 52v12m452-6h12m-6-6v12M52 348h12m-6-6v12m400-6h12m-6-6v12" />
        </g>
        <path d="M508 37 380 92 243 92 111 221" stroke={rust} strokeWidth="1.6" strokeDasharray="6 5"/>
        <g fill={paper} strokeWidth="2" stroke={rust}>
          <circle cx="380" cy="92" r="4" /><circle cx="243" cy="92" r="4"/>
        </g>
        <PortSeal />

        <g transform="translate(6 7)">
          <g opacity=".78" strokeLinecap="round">
            {Array.from({ length: 19 }, (_, i) => (
              <path key={i} d={`M${20 + i * 4} ${325 + i * 3}l${95 - 4 * i} -6m${(i % 5) * 7} 1l${330 - 9 * i} -78`}
                strokeDasharray="4 3 19 5 7 11 23 5 37 9" strokeWidth={i % 4 === 1 ? 2 : 1}/>
            ))}
          </g>
          <path d="M16 251 Q16 232 56 226L379 148 481 207 152 288Q64 288 16 251Z" fill="#8ca1a7" />
          <path d="M418 201v-87l-26-16v28l-13-8v56z" fill={ink} />
          <path d="M418 201v-87l16-4v86z" fill={rust} />
          <path d="M392 98l16-4 26 16-16 4z" fill={ink} />
          <path d="M391 111l27 17 16-4M391 116l27 17 16-4" stroke={paper} strokeWidth="2" />
          {bays.map((height, bay) => bay === 8 ? <Bridge key={bay} /> : height ? <Stack key={bay} bay={bay} height={height} /> : null).reverse()}

          <g strokeWidth="1.4">
            <path d="M24 247q14-18 29-19l75 45Q63 277 24 247Z" fill={paper} />
            <path d="M25 242l93 29M49 253v-79m-8 22h17m-11-8h8m-23 45 17-44 20 61M54 182l79 89" />
            <path d="M49 246v-58m-4 10h15m-27 43 27-4 18 12-21 6Z" fill={ink} strokeWidth="3" />
            <path d="M13 243Q40 272 152 280L483 201 461 259 146 346Q83 355 79 333L64 324Q49 286 13 243Z" fill={ink} />
            <path d="M13 243Q40 272 152 280L483 201 461 259 146 346Q83 355 79 333L64 324Q49 286 13 243Z" fill="url(#folio-hull)" />
            <path d="M64 324Q97 340 145 334L466 248 461 259 146 346Q83 355 79 333Z" fill={rust} strokeWidth="1" />
            <path d="M25 260Q78 288 152 288L477 210M64 324Q97 340 145 334L466 248" stroke={paper} />
            <path d="M102 283Q112 324 111 341M114 283Q123 324 119 341" opacity=".8" strokeWidth="3" />
            <path d="M31 256Q63 274 140 280L483 200" stroke={paper} strokeWidth="3" strokeDasharray="4 6" />
            <path d="M13 243v-6Q51 266 148 274L483 195v6M13 237Q69 271 148 277L483 198" strokeWidth="1" />
            {ribs.map(n => <path key={n} d={`M${151 + 32 * n} ${274 - 7.6 * n}v7`} />)}
            <ellipse cx="57" cy="287" rx="4" ry="3" stroke={paper} />
          </g>
          <text x="167" y="356" fontSize="10" letterSpacing="1.3" transform="skewY(-14)" stroke="none" fill={paper}>{BL_REQUISITES.containerNo}</text>
          <path d="M14 323l20 3 15-3 15 2 32 12m-78-7 12 2m25 1 14 2m15 6 24 3 14-1 12 3 58-15 13-1 51-14m5-2 31-9" stroke={paper} strokeWidth="3" />
        </g>
      </svg>
      <figcaption>B/L № {BL_REQUISITES.blNumber}</figcaption>
    </figure>
  );
}
