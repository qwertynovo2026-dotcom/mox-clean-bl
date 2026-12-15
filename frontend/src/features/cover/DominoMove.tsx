import { ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import './domino.css';

type Bone = readonly [number, number];
type Placement = readonly [from: number, to: number, x: number, y: number, angle: number];
type Turn = {
  player: 'Бот' | 'Соперник';
  tile?: Placement;
  end?: 'two' | 'four';
  text: string;
};

// The four chains in the simulated duel start at the central double six.
// Coordinates are multiples of one half-tile. Rotation points from the joint to the free end.
const table: Placement[] = [
  [6, 6, 0, 0, 90],
  [6, 5, -1.5, 0, 180], [5, 3, -3.5, 0, 180], [3, 3, -5, 0, 90],
  [6, 1, 1.5, 0, 0], [1, 2, 3.5, 0, 0], [2, 3, 5.5, 0, 0],
  [3, 1, 7, .5, 90], [1, 0, 7, 2.5, 90], [0, 2, 7, 4.5, 90],
  [2, 6, 5.5, 5, 180], [6, 0, 3.5, 5, 180], [0, 3, 1.5, 5, 180],
  [6, 4, 0, -2, -90], [4, 5, 1.5, -2.5, 0], [5, 5, 3, -2.5, 90], [5, 2, 4.5, -2.5, 0],
  [6, 3, 0, 2, 90], [3, 4, -1.5, 2.5, 180], [4, 1, -3.5, 2.5, 180],
  [1, 5, -5.5, 2.5, 180], [5, 0, -7.5, 2.5, 180], [0, 0, -8, 1, -90], [0, 4, -8, -1, -90],
];
const hands: Record<Turn['player'], Bone[]> = { Бот: [[2, 4], [2, 2]], Соперник: [[4, 4], [1, 1]] };
const doubleTwo: Placement = [2, 2, 6, -2.5, 90];
const doubleFour: Placement = [4, 4, -8, -2.5, 0];

const choices: { label: string; result: string; turns: Turn[] }[] = [
  {
    label: '2–4 к 4', result: 'Бот +5 · лучший ход',
    turns: [
      { player: 'Бот', tile: [4, 2, -8, -3, -90], end: 'four', text: 'Бот закрывает единственную четвёрку. Теперь сопернику некуда положить 4–4.' },
      { player: 'Соперник', text: 'Соперник пасует. Ни 4–4, ни 1–1 поставить некуда. Бот может выйти дублем 2–2.' },
      { player: 'Бот', tile: doubleTwo, end: 'two', text: 'Бот выходит дублем 2–2. У соперника остались 4–4 и 1–1. Это 10 точек и ещё 2 очка боту.' },
    ],
  },
  {
    label: '2–2 к 2', result: 'Бот +4',
    turns: [
      { player: 'Бот', tile: doubleTwo, end: 'two', text: 'Бот сбросил дубль и сможет выйти на 2–4. Четвёрка осталась открытой, так что соперник успеет сыграть 4–4.' },
      { player: 'Соперник', tile: doubleFour, end: 'four', text: 'Соперник выкладывает 4–4. У него остаётся только 1–1. Боту выгоднее поставить 2–4 к четвёрке.' },
      { player: 'Бот', tile: [4, 2, -6, -2.5, 0], end: 'four', text: 'Бот выходит на 2–4. У соперника остался только дубль 1–1. За эти 2 точки бот получает ещё 1 очко.' },
    ],
  },
  {
    label: '2–4 к 2', result: 'Соперник +1',
    turns: [
      { player: 'Бот', tile: [2, 4, 6.5, -2.5, 0], end: 'two', text: 'Бот открыл вторую четвёрку. Его последней костяшке 2–2 больше нет места.' },
      { player: 'Соперник', tile: doubleFour, end: 'four', text: 'После 4–4 оба пасуют. Это «рыба». У соперника на руках 2 точки, у бота 4. Соперник получает 1 очко за разницу в 2 точки.' },
    ],
  },
];

const faces = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

function Tile({ tile: [a, b, x, y, angle], recent }: { tile: Placement; recent?: boolean }) {
  return (
    <g transform={`translate(${x * 20} ${y * 20}) rotate(${angle})`} className={recent ? 'bone bone-new' : 'bone'}>
      <rect x="-19.3" y="-9.3" width="38.6" height="18.6" rx="2.6" />
      <path d="M0 -7V7" stroke="currentColor" opacity=".5" />
      {[a, b].map((face, index) => (
        <g key={index} transform={`translate(${index ? 10 : -10} 0)`} fill="currentColor">
          {faces[face].map(pip => (
            <circle key={pip} cx={(pip % 3 - 1) * 5} cy={(Math.floor(pip / 3) - 1) * 5} r={face === 1 ? 2.2 : 1.75} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Hand({ player, turns }: { player: Turn['player']; turns: Turn[] }) {
  const tiles = hands[player].filter(([a, b]) => !turns.some(({ tile, player: who }) =>
    who === player && tile && Math.min(tile[0], tile[1]) === a && Math.max(tile[0], tile[1]) === b));
  return (
    <div className="domino-hand">
      <span>{player}</span>
      {tiles.map(([a, b]) => (
        <svg key={a + '-' + b} viewBox="-20 -10 40 20" role="img" aria-label={`${a}–${b}`}>
          <Tile tile={[a, b, 0, 0, 0]} />
        </svg>
      ))}
      {!tiles.length && <span>Вышел</span>}
    </div>
  );
}

// Doubles lie across the chain. For the upward branch, align the marker with its upper half.
function rightMarker([, pip, x, y, angle]: Placement) {
  return [x + (angle === 0 ? 1.9 : 1.4), y - (angle === -90 ? .5 : 0), pip];
}

function Table({ turns }: { turns: Turn[] }) {
  const added = turns.flatMap(turn => turn.tile ? [turn.tile] : []);
  const two = turns.find(t => t.end === 'two')?.tile;
  const four = turns.filter(t => t.end === 'four').at(-1)?.tile;
  const ends = [
    [-6.4, 0, 3], [-.4, 5, 3],
    two ? rightMarker(two) : [6.4, -2.5, 2],
    four ? rightMarker(four) : [-8, -2.9, 4],
  ];
  return (
    <div className="domino-table">
      <svg viewBox="-190 -92 380 214" role="img" aria-label={`На столе ${table.length + added.length} костяшек. Открытые концы — ${ends.map(e => e[2]).join(', ')}.`}>
        {table.map((tile, i) => <Tile key={i} tile={tile} />)}
        {added.map((tile, i) => <Tile key={i} tile={tile} recent={tile === turns.at(-1)?.tile} />)}
        {ends.map(([x, y, pip], i) => (
          <g key={i} transform={`translate(${x * 20} ${y * 20})`}>
            <circle r="14" fill="#85ead5" />
            <text textAnchor="middle" y="6" fill="#10273a" fontSize="18" fontWeight="700">{pip}</text>
          </g>
        ))}
      </svg>
      <div className="domino-hands">
        <Hand player="Бот" turns={turns} />
        <Hand player="Соперник" turns={turns} />
      </div>
    </div>
  );
}

export function DominoMove() {
  const [choice, setChoice] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const line = choice === null ? null : choices[choice];
  const turns = line?.turns.slice(0, step) ?? [];
  const turn = turns.at(-1);
  const finished = step === line?.turns.length;
  const tile = turn?.tile;
  const title = tile ? `${turn.player} · ${Math.min(tile[0], tile[1])}–${Math.max(tile[0], tile[1])}`
    : turn ? 'Соперник · пас' : 'До хода';
  function select(index: number | null) {
    setChoice(index);
    setStep(index === null ? 0 : 1);
  }

  return (
    <div className="domino-move">
      <div className="domino-heading">
        <strong aria-live="polite">{title}</strong>
        <button type="button" onClick={() => select(null)} disabled={!line}><RotateCcw size={15} /> Сначала</button>
      </div>
      <Table turns={turns} />
      <div className="domino-choices" role="group" aria-label="Первый ход бота">
        {choices.map(({ label }, index) => (
          <button key={label} type="button" aria-pressed={choice === index} onClick={() => select(index)}>{label}</button>
        ))}
      </div>
      <div className="domino-result" aria-live="polite">
        {line && turn ? (
          <>
            <strong>{finished ? `Итог раунда · ${line.result}` : `Шаг ${step} из ${line.turns.length}`}</strong>
            {finished && turn.player === 'Бот' && (
              <p>На концах 6 + 3 + 4 + 2 = 15 точек. Это 3 очка. Дубли 3–3 и 2–2 считаются целиком.</p>
            )}
            <p>{turn.text}</p>
            {finished && turn.player === 'Бот' && <p>За каждые 5 точек на руках соперника дают 1 очко с округлением вверх.</p>}
          </>
        ) : <p>Цифры в кружках обозначают открытые концы. Выберите первый ход бота.</p>}
      </div>
      {line && !finished && (
        <button type="button" className="domino-next" onClick={() => setStep(step + 1)}>
          {step === 1 ? 'Ответ соперника' : 'Последний ход бота'} <ArrowRight size={17} />
        </button>
      )}
    </div>
  );
}
