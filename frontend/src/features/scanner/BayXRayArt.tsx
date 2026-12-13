import type { ClauseId, ClauseStatus } from '../../types/inspection';

interface BayXRayArtProps {
  bayId: ClauseId;
  clarity: number;
  status: ClauseStatus;
  /** BAY 01: visited node count 0..5 */
  nodesVisited: number;
  /** BAY 02: brief correct/answered progress 0..4 */
  briefProgress: number;
  /** BAY 03: per-round results (true=found, false=missed, undefined=unanswered) */
  defectResults: (boolean | undefined)[];
  /** BAY 04: protocol steps visited 0..4 */
  protocolVisited: number;
  /** BAY 05: AI confidence 0..100 or null */
  aiConfidence: number | null;
  aiScanning: boolean;
}

export function BayXRayArt({
  bayId,
  clarity,
  status,
  nodesVisited,
  briefProgress,
  defectResults,
  protocolVisited,
  aiConfidence,
  aiScanning,
}: BayXRayArtProps) {
  if (bayId === 'clause-1') {
    const nodes = [
      { x: 42, y: 66, label: 'NGX' },
      { x: 102, y: 44, label: 'N8N' },
      { x: 162, y: 78, label: '4xAI' },
      { x: 222, y: 46, label: 'PG' },
      { x: 278, y: 68, label: 'TG' },
    ];
    return (
      <svg className="bay-art-svg" viewBox="0 0 320 144" aria-hidden="true">
        {/* Server rack wireframes in background */}
        <rect x="16" y="18" width="54" height="106" className="xr-dim" />
        <line x1="22" y1="34" x2="64" y2="34" className="xr-dim" />
        <line x1="22" y1="50" x2="64" y2="50" className="xr-dim" />
        <line x1="22" y1="92" x2="64" y2="92" className="xr-dim" />
        <line x1="22" y1="108" x2="64" y2="108" className="xr-dim" />
        <rect x="248" y="24" width="54" height="96" className="xr-dim" />
        <line x1="254" y1="42" x2="296" y2="42" className="xr-dim" />
        <line x1="254" y1="100" x2="296" y2="100" className="xr-dim" />

        {/* Data links between 5 nodes */}
        {nodes.slice(0, -1).map((n, i) => {
          const next = nodes[i + 1];
          const activeLink = i + 1 < nodesVisited || status === 'cleared';
          return (
            <line
              key={n.label}
              x1={n.x}
              y1={n.y}
              x2={next.x}
              y2={next.y}
              className={activeLink ? 'xr-line-bright' : 'xr-line-dashed'}
            />
          );
        })}

        {/* 5 architecture nodes */}
        {nodes.map((n, idx) => {
          const checked = idx < nodesVisited || status === 'cleared';
          return (
            <g key={n.label}>
              <rect
                x={n.x - 19}
                y={n.y - 16}
                width="38"
                height="32"
                rx="3"
                className={checked ? 'xr-box-ok' : 'xr-box-warn'}
              />
              <circle
                cx={n.x + 12}
                cy={n.y - 9}
                r="2.8"
                className={checked ? 'xr-dot-ok' : 'xr-dot-warn'}
              />
              <text x={n.x} y={n.y + 4} textAnchor="middle" className="xr-label">
                {n.label}
              </text>
            </g>
          );
        })}
        <text x="160" y="132" textAnchor="middle" className="xr-sub">
          VPS NODE TOPOLOGY · {Math.min(nodesVisited, 5)}/5 VERIFIED
        </text>
      </svg>
    );
  }

  if (bayId === 'clause-2') {
    // Container center-of-gravity beam levels out from -11deg to 0deg as brief steps are answered
    const tiltDeg = status === 'cleared' ? 0 : Math.max(0, 11 - briefProgress * 2.75);
    const balanced = status === 'cleared' || briefProgress >= 4;
    return (
      <svg className="bay-art-svg" viewBox="0 0 320 144" aria-hidden="true">
        {/* Horizon reference line */}
        <line x1="26" y1="84" x2="294" y2="84" className="xr-dim" strokeDasharray="3 4" />
        {/* Fulcrum triangle */}
        <polygon points="160,86 144,114 176,114" className="xr-line-bright" fill="none" />
        <line x1="120" y1="114" x2="200" y2="114" className="xr-line-bright" />

        {/* Tilting cargo balance beam */}
        <g transform={`rotate(${-tiltDeg} 160 84)`}>
          <line x1="48" y1="84" x2="272" y2="84" className={balanced ? 'xr-line-bright' : 'xr-line-warn'} />
          {/* Left crate: Scope / MVP */}
          <rect x="54" y="42" width="66" height="38" rx="2" className={balanced ? 'xr-box-ok' : 'xr-box-warn'} />
          <line x1="54" y1="54" x2="120" y2="54" className="xr-dim" />
          <text x="87" y="68" textAnchor="middle" className="xr-label">
            MVP 3W
          </text>

          {/* Right crate: Cost & Risk */}
          <rect x="200" y="42" width="66" height="38" rx="2" className={balanced ? 'xr-box-ok' : 'xr-box-warn'} />
          <line x1="200" y1="54" x2="266" y2="54" className="xr-dim" />
          <text x="233" y="68" textAnchor="middle" className="xr-label">
            -25% COST
          </text>
        </g>

        {/* Center gravity reticle */}
        <circle cx="160" cy="84" r="6" className={balanced ? 'xr-dot-ok' : 'xr-dot-warn'} />
        <text x="160" y="24" textAnchor="middle" className="xr-sub">
          {balanced ? 'CARGO TRIM: 0.0° · BALANCED' : `LOAD IMBALANCE: ${tiltDeg.toFixed(1)}°`}
        </text>
        <text x="160" y="132" textAnchor="middle" className="xr-sub">
          BRIEF CALIBRATION · {briefProgress}/4 STEPS
        </text>
      </svg>
    );
  }

  if (bayId === 'clause-3') {
    // 6 cargo crates with glowing customs anomaly reticles that clear as each code bug is caught
    const slots = [
      { x: 34, y: 24, code: 'R1' },
      { x: 126, y: 24, code: 'R2' },
      { x: 218, y: 24, code: 'R3' },
      { x: 34, y: 74, code: 'R4' },
      { x: 126, y: 74, code: 'R5' },
      { x: 218, y: 74, code: 'R6' },
    ];
    const clearedCnt = defectResults.filter((v) => v !== undefined).length;

    return (
      <svg className="bay-art-svg" viewBox="0 0 320 144" aria-hidden="true">
        {slots.map((slot, idx) => {
          const res = defectResults[idx];
          const isInspected = res !== undefined || status === 'cleared';
          const isOk = res === true || status === 'cleared';
          return (
            <g key={slot.code}>
              <rect
                x={slot.x}
                y={slot.y}
                width="68"
                height="40"
                rx="2"
                className={isInspected ? (isOk ? 'xr-box-ok' : 'xr-box-warn') : 'xr-box-anomaly'}
              />
              {/* Code lines inside crate */}
              <line x1={slot.x + 8} y1={slot.y + 13} x2={slot.x + 42} y2={slot.y + 13} className="xr-dim" />
              <line x1={slot.x + 8} y1={slot.y + 21} x2={slot.x + 54} y2={slot.y + 21} className="xr-dim" />
              <line x1={slot.x + 8} y1={slot.y + 29} x2={slot.x + 34} y2={slot.y + 29} className="xr-dim" />

              {!isInspected ? (
                <>
                  <circle cx={slot.x + 52} cy={slot.y + 20} r="9" className="xr-anomaly-ring" />
                  <circle cx={slot.x + 52} cy={slot.y + 20} r="3.2" className="xr-dot-anomaly" />
                </>
              ) : (
                <text
                  x={slot.x + 54}
                  y={slot.y + 24}
                  textAnchor="middle"
                  className={isOk ? 'xr-check-ok' : 'xr-check-warn'}
                >
                  {isOk ? '✓' : '!'}
                </text>
              )}

              <text x={slot.x + 12} y={slot.y + 36} className="xr-tiny">
                {slot.code}
              </text>
            </g>
          );
        })}
        <text x="160" y="132" textAnchor="middle" className="xr-sub">
          CODE QUARANTINE · ANOMALIES CHECKED: {clearedCnt}/6
        </text>
      </svg>
    );
  }

  if (bayId === 'clause-4') {
    const layers = [
      { label: '01 · DOCS / OPENAPI', y: 24 },
      { label: '02 · AGENTS.MD RULES', y: 48 },
      { label: '03 · ISOLATED SMOKE', y: 72 },
      { label: '04 · PYTEST CONTRACT', y: 96 },
    ];
    return (
      <svg className="bay-art-svg" viewBox="0 0 320 144" aria-hidden="true">
        {layers.map((layer, idx) => {
          const locked = idx < protocolVisited || status === 'cleared';
          const driftX = locked ? 0 : (idx % 2 === 0 ? -16 : 16);
          return (
            <g key={layer.label} transform={`translate(${driftX}, 0)`}>
              <rect
                x="58"
                y={layer.y}
                width="204"
                height="20"
                rx="2"
                className={locked ? 'xr-box-ok' : 'xr-box-warn'}
              />
              <text x="160" y={layer.y + 13.5} textAnchor="middle" className="xr-label">
                {layer.label}
              </text>
            </g>
          );
        })}
        <text x="160" y="132" textAnchor="middle" className="xr-sub">
          API ONBOARDING STACK · {Math.min(protocolVisited, 4)}/4 LOCKED
        </text>
      </svg>
    );
  }

  // BAY 05: Live AI Core + 95% Confidence Gate Gauge
  const confPct = aiConfidence !== null ? Math.round(aiConfidence) : status === 'cleared' ? 96 : Math.round(clarity);
  const arcLen = 157; // semicircle r=50 -> pi*50 ~= 157
  const filledLen = Math.round((Math.min(100, Math.max(0, confPct)) / 100) * arcLen);
  const isPass = status === 'cleared' || (aiConfidence !== null && aiConfidence >= 95);
  const isCall = status === 'needs_call';

  return (
    <svg className="bay-art-svg" viewBox="0 0 320 144" aria-hidden="true">
      {/* Left vault: facts_kb */}
      <rect x="22" y="34" width="76" height="72" rx="3" className="xr-box-ok" />
      <text x="60" y="64" textAnchor="middle" className="xr-label">
        FACTS_KB
      </text>
      <text x="60" y="80" textAnchor="middle" className="xr-tiny">
        5 BLOCKS
      </text>
      <line x1="98" y1="70" x2="146" y2="70" className={aiScanning ? 'xr-line-scan' : 'xr-line-bright'} />

      {/* Right confidence gate gauge */}
      <path
        d="M 164 96 A 52 52 0 0 1 268 96"
        fill="none"
        className="xr-dim"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M 164 96 A 52 52 0 0 1 268 96"
        fill="none"
        className={isPass ? 'xr-arc-ok' : isCall ? 'xr-arc-call' : 'xr-arc-warn'}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={`${filledLen} ${arcLen}`}
      />
      {/* 95% threshold tick */}
      <line x1="258" y1="68" x2="270" y2="62" className="xr-line-warn" />
      <text x="275" y="60" className="xr-tiny">
        95%
      </text>

      <text x="216" y="84" textAnchor="middle" className="xr-big-num">
        {aiScanning ? 'SCAN' : aiConfidence !== null ? `${confPct}%` : 'WAIT'}
      </text>
      <text x="216" y="102" textAnchor="middle" className="xr-tiny">
        CONFIDENCE GATE
      </text>

      <text x="160" y="132" textAnchor="middle" className="xr-sub">
        {aiScanning
          ? 'LIVE QUERY · CHECKING BUDGET GUARD & FACTS...'
          : isPass
            ? 'FREIGHT PREPAID · VERIFIED BY FACTS'
            : isCall
              ? 'BELOW 95% · ESCALATED TO CALL'
              : 'LIVE LLM · READY FOR INSPECTION'}
      </text>
    </svg>
  );
}
