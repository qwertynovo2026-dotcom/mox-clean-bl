export interface ManifestRow {
  layer: string;
  chosen: string;
  whyChosen: string;
  rejected: string;
  whyRejected: string;
}

export const CARGO_MANIFEST: ManifestRow[] = [
  {
    layer: 'Frontend UI',
    chosen: 'React 19 + TypeScript (strict) + Vite',
    whyChosen:
      'Быстрая сборка, строгий контракт API и полный контроль над бланком #F2EBDD и шириной 375px.',
    rejected: 'Next.js SSR / Redux / @xyflow/react',
    whyRejected:
      'Это одноэкранная интерактивная инспекция без SEO-задач; серверный рендер добавил бы сервер без пользы, а графы плохи на телефоне.',
  },
  {
    layer: 'Backend API',
    chosen: 'Python 3.12 + FastAPI + Pydantic v2',
    whyChosen:
      'Budget Guard и порог уверенности 95% — это бизнес-логика, которую нужно покрывать автотестами pytest.',
    rejected: 'No-code / визуальные ноды (n8n) или микросервисы',
    whyRejected:
      'Сложные условия отсечения галлюцинаций и расчёт лимитов надёжнее держать в тестируемом коде, а не в визуальных нодах.',
  },
  {
    layer: 'Хранилище',
    chosen: 'SQLite (режим WAL + busy_timeout)',
    whyChosen:
      'Один процесс и сотни записей в день — встроенной БД с WAL-журналом достаточно с запасом и без отдельного сервера.',
    rejected: 'Отдельный кластер PostgreSQL',
    whyRejected:
      'Под несколько сотен событий досмотра отдельный сервер БД стал бы лишним контейнером и лишней точкой отказа.',
  },
  {
    layer: 'AI-безопасность',
    chosen: 'Серверный прокси + Budget Guard + Kill Switch',
    whyChosen:
      'API-ключ остаётся только в .env на сервере, каждый вызов проверяет лимит ($1.00 / 60 вызовов) и при отказе отдаёт честный fallback.',
    rejected: 'Прямой вызов LLM из браузера (VITE_*_KEY)',
    whyRejected:
      'Ключ утекает в JS-бандл сразу после сборки, и невозможно остановить списание бюджета.',
  },
  {
    layer: 'База знаний',
    chosen: 'RAG-lite из типизированного facts_kb.py + порог 95%',
    whyChosen:
      '5 чётких блоков фактов о кандидате помещаются в системный промпт целиком — поведение прозрачно и детерминировано.',
    rejected: 'Векторная БД (Pinecone / Qdrant)',
    whyRejected:
      'Для компактной базы фактов векторный поиск создаёт лишнюю инфраструктуру и риск достать нерелевантный фрагмент.',
  },
  {
    layer: 'Деплой',
    chosen: 'Docker Compose (Nginx + FastAPI) на своём VPS',
    whyChosen:
      'Деплой, логи, SSL и kill switch полностью под контролем без холодных стартов и лимитов сторонних облачных шлюзов.',
    rejected: 'Serverless-функции и разрозненный хостинг',
    whyRejected:
      'Зависимость от чужих таймаутов и разброс статики/API по разным доменам.',
  },
];
