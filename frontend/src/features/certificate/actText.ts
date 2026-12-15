import { BL_REQUISITES, CLAUSE_TITLES } from '../../data/billOfLading';
import type { ClauseId, ClauseStatus } from '../../types/inspection';

export const CLAUSE_IDS = Object.keys(CLAUSE_TITLES) as ClauseId[];

export function statusText(status: ClauseStatus) {
  if (status === 'cleared') return 'Выполнено';
  if (status === 'needs_call') return 'Обсудить лично';
  return 'Не пройдено';
}

export function formatActPlainText(params: {
  companyName: string;
  timestamp: string;
  preview?: boolean;
  verdict: 'clean' | 'with_reservations';
  clauseStatuses: Record<ClauseId, ClauseStatus>;
  defectScore: number | null;
  defectMaxScore: number;
  customQuestion: string;
  customAnswer: string | null;
}): string {
  const {
    companyName,
    timestamp,
    verdict,
    clauseStatuses,
    defectScore,
    defectMaxScore,
    customQuestion,
    customAnswer,
  } = params;
  const openClauses = CLAUSE_IDS.filter((id) => clauseStatuses[id] !== 'cleared');
  const isClean = verdict === 'clean';
  const consignee = companyName.trim() || BL_REQUISITES.consigneeDefault;

  const lines = [
    `${params.preview ? 'ПРЕДПРОСМОТР · ' : ''}АКТ ДОСМОТРА · ЧИСТЫЙ КОНОСАМЕНТ № ${BL_REQUISITES.blNumber}`,
    `Контейнер (ISO 6346): ${BL_REQUISITES.containerNo}`,
    `Отправитель: ${BL_REQUISITES.shipperValue}`,
    `Получатель: ${consignee}`,
    `Время отметки: ${timestamp}`,
    '',
    `Итоговый статус: ${isClean ? 'CLEAN ON BOARD · ЧИСТЫЙ' : `ПРИНЯТ С ОГОВОРКАМИ (${openClauses.length || 'по факту выпуска'})`}`,
    `Игра «Найди ошибку»: ${defectScore !== null ? `${defectScore} из ${defectMaxScore}` : 'не пройден'}`,
    '',
    'Результаты заданий:',
    ...CLAUSE_IDS.map((id) => `- ${CLAUSE_TITLES[id].full}: [${statusText(clauseStatuses[id])}]`),
  ];

  if (customQuestion) {
    lines.push('', `Вопрос: ${customQuestion}`);
    if (customAnswer) {
      lines.push(`Ответ ассистента: ${customAnswer}`);
    }
  }

  if (!isClean && openClauses.length > 0) {
    lines.push(
      '',
      'Обсудить лично:',
      ...openClauses.map((id) => `* Проверить/обсудить: ${CLAUSE_TITLES[id].short}`),
    );
  }

  return lines.join('\n');
}
