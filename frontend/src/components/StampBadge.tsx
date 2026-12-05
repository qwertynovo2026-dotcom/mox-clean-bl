import { useState } from 'react';
import { formatMaritimeUtc } from '../lib/maritimeTime';
import type { StampKind } from '../types/inspection';

interface StampBadgeProps {
  kind: StampKind;
  subtitle?: string;
  customMain?: string;
  stampedAt?: string;
  tiltDeg?: number;
}

const STAMP_LABELS: Record<
  StampKind,
  { main: string; defaultSub: string; variant?: 'round' | 'stencil'; defaultTilt: number }
> = {
  opened_matches: {
    main: 'ВСКРЫТО. СОДЕРЖИМОЕ СООТВЕТСТВУЕТ',
    defaultSub: 'said to contain — проверено по узлам продакшн-системы',
    defaultTilt: -2.4,
  },
  open_on_receipt: {
    main: 'ВСКРЫВАТЬ ПРИ ПОЛУЧЕНИИ',
    defaultSub: 'код от AI без досмотра не принимаю',
    variant: 'stencil',
    defaultTilt: -1.1,
  },
  human_verified: {
    main: 'ПРОВЕРЕНО ЧЕЛОВЕКОМ',
    defaultSub: 'Human-in-the-Loop · AI предлагает, человек подписывает',
    variant: 'round',
    defaultTilt: 2.3,
  },
  freight_prepaid: {
    main: 'ФРАХТ ОПЛАЧЕН',
    defaultSub: 'FREIGHT PREPAID · в пределах дневного бюджета',
    defaultTilt: -1.8,
  },
  demurrage: {
    main: 'ДЕМЕРЕДЖ',
    defaultSub: 'лимит токенов исчерпан · kill switch сработал',
    defaultTilt: -4.2,
  },
  subject_to_call: {
    main: 'ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ',
    defaultSub: 'subject to call · уверенность < 95%',
    defaultTilt: 1.4,
  },
  clean_on_board: {
    main: 'CLEAN ON BOARD · ЧИСТЫЙ · ПРИНЯТ НА БОРТ',
    defaultSub: 'в видимом хорошем состоянии и исправности',
    defaultTilt: -2.0,
  },
  with_reservations: {
    main: 'ПРИНЯТ С ОГОВОРКАМИ',
    defaultSub: 'требуются уточнения или досмотр открытых пунктов',
    defaultTilt: 1.6,
  },
};

export function StampBadge({
  kind,
  subtitle,
  customMain,
  stampedAt,
  tiltDeg,
}: StampBadgeProps) {
  const [fallbackTime] = useState<string>(() => formatMaritimeUtc());
  const cfg = STAMP_LABELS[kind];
  const variantClass =
    cfg.variant === 'round' ? 'stamp--round' : cfg.variant === 'stencil' ? 'stamp--stencil' : '';
  const angle = tiltDeg ?? cfg.defaultTilt;

  return (
    <div
      className={`stamp stamp--${kind} ${variantClass}`}
      style={{ '--stamp-tilt': `${angle}deg` } as React.CSSProperties}
      role="status"
    >
      <span className="stamp-main">{customMain ?? cfg.main}</span>
      <span className="stamp-sub">{subtitle ?? cfg.defaultSub}</span>
      <span className="stamp-utc">{stampedAt ?? fallbackTime}</span>
    </div>
  );
}
