import type {
  ApiProtocolStep,
  BriefStep,
  ClauseId,
  OriginalSheet,
  SystemNode,
} from '../types/inspection';

export const BL_REQUISITES = {
  blNumber: 'GEN-BL-2026-0106',
  containerNo: 'GENU 202601 6',
  sealNumber: 'SEAL № GEN-202601',
  isoBreakdown:
    'ISO 6346: G(17)×1 + E(15)×2 + N(25)×4 + U(32)×8 + 2×16 + 0×32 + 2×64 + 6×128 + 0×256 + 1×512 = 1843; 1843 mod 11 = 6',
  shipperEn: 'SHIPPER / ОТПРАВИТЕЛЬ',
  shipperValue: 'Геннадий Шендеровский · AI-first Developer · опыт в B2B и логистике (Новороссийск, МСК)',
  consigneeEn: 'CONSIGNEE / ПОЛУЧАТЕЛЬ',
  consigneeDefault: 'Посетитель портфолио',
  notifyEn: 'NOTIFY PARTY / ИНСПЕКТОР',
  notifyValue: 'Участник досмотра',
  vesselEn: 'PORTAL / VOYAGE · ИДК / РЕЙС',
  vesselValue: 'CLEAN B/L · X-RAY ИДК · 2026',
  portLoadingEn: 'PORT OF LOADING / БЭКГРАУНД',
  portLoadingValue: 'Портовая и мультимодальная логистика, B2B',
  portDischargeEn: 'PORT OF DISCHARGE / ЦЕЛЬ',
  portDischargeValue: 'AI-first разработка, API и автоматизация (Remote)',
  descriptionEn: 'DESCRIPTION OF GOODS / КОМПЛЕКТАЦИЯ',
  descriptionValue:
    'Архитектура NewLog AI, разбор заявки, игра с проверкой кода, интеграция API и вопросы обо мне.',
  grossWeightEn: 'GROSS WEIGHT / ОПЫТ',
  grossWeightValue: 'Практика B2B, логистики и собственного продакшена',
  freightPayableEn: 'FORMAT / ФОРМАТ РАБОТЫ',
  freightPayableValue: '100% Remote · Full-time или проектный пилот',
  originalsEn: 'NUMBER OF ORIGINAL B/L',
  originalsValue: 'THREE (3) — Оригиналы 1/3, 2/3, 3/3',
};

export const FACT_TITLES: Record<string, string> = {
  F1_EXPERIENCE_HONESTY: 'Честный статус опыта и перехода из логистики',
  F2_PROD_ARCHITECTURE: 'Обезличенный продакшн-опыт на собственном VPS',
  F3_AI_CONTROL: 'Системный контроль AI, безопасность и проверки',
  F4_BUSINESS_B2B: 'B2B-практика и работа в команде',
  F5_STACK_AND_FORMAT: 'Стек, локация и формат работы',
  F6_FRAMECAD: 'FrameCAD AI и расчётное ядро',
  F7_DOMINO: 'Онлайн-домино и стратегия бота',
};

export const CLAUSE_TITLES: Record<ClauseId, { code: string; bay: string; short: string; full: string }> = {
  'clause-1': {
    code: 'BAY 01',
    bay: '01',
    short: 'Архитектура NewLog',
    full: 'Как устроен NewLog AI',
  },
  'clause-2': {
    code: 'BAY 02',
    bay: '02',
    short: 'Бриф клиента',
    full: 'Что уточнить у клиента до разработки',
  },
  'clause-3': {
    code: 'BAY 03',
    bay: '03',
    short: 'Проверка кода',
    full: 'Игра «Найди ошибку»',
  },
  'clause-4': {
    code: 'BAY 04',
    bay: '04',
    short: 'Интеграция API',
    full: 'Как я подключаю новый API',
  },
  'clause-5': {
    code: 'BAY 05',
    bay: '05',
    short: 'Вопросы обо мне',
    full: 'Спросите о моих проектах и опыте',
  },
};

export const PROD_SYSTEM_NODES: SystemNode[] = [
  {
    id: 'nginx',
    code: '01 · EDGE',
    title: 'Nginx + SSL',
    subtitle: 'Ubuntu 24.04 VPS · Let’s Encrypt',
    stack: 'Nginx reverse proxy, TLS, rate limiting',
    purpose:
      'Nginx принимает запросы от браузера и вебхуки внешних сервисов. Внутренние порты закрыты для прямого доступа.',
    incident:
      'Если обработка вебхука занимала больше пяти секунд, внешний сервис отправлял запрос повторно.',
    safeguard:
      'Сократил таймауты прокси. Теперь сервис проверяет HMAC-подпись, ставит запрос в очередь и сразу отвечает 202 Accepted.',
  },
  {
    id: 'n8n',
    code: '02 · ORCH',
    title: 'Сценарии n8n',
    subtitle: 'Заявки и обработка прайсов',
    stack: 'n8n workflows, webhooks, retry policy',
    purpose:
      'Связывает входящие заявки, парсинг прайсов, CRM-события и вызовы AI-агентов с явной обработкой ошибок.',
    incident:
      'Цикл повторных вызовов при ошибке формата от внешнего API чуть не сжёг дневную квоту токенов.',
    safeguard:
      'Собрал вызовы модели в одном шлюзе и ограничил число повторов двумя. Расход контролирует Budget Guard. Вызовы можно отключить в базе данных.',
  },
  {
    id: 'agents',
    code: '03 · AI CORE',
    title: '4 AI-агента',
    subtitle: 'Закупка · КП · Коммуникации · CRM',
    stack: 'LLM Gateway, structured JSON, confidence gate',
    purpose:
      'Четыре узкоспециализированных агента вместо одного «комбайна»: каждый получает только свой контекст и жёсткую JSON-схему.',
    incident:
      'При нестандартном запросе на редкий порт модель пыталась «угадать» несуществующую ставку.',
    safeguard:
      'Если ставки нет в базе или уверенность модели ниже 95%, система останавливает расчёт и передаёт заявку оператору.',
  },
  {
    id: 'postgres',
    code: '04 · DATA',
    title: 'PostgreSQL',
    subtitle: '712 маршрутов · 255 портов · 28 линий',
    stack: 'PostgreSQL, параметризованный SQL, Docker volume',
    purpose:
      'Хранит тарифные сетки, справочник портов и морских линий, историю расчётов КП и аудит вызовов LLM.',
    incident:
      'Дубли названий портов в прайсах разных судоходных линий ломали сопоставление маршрутов.',
    safeguard:
      'Введена нормализация UN/LOCODE, единая таблица алиасов и параметризованные запросы без ручной склейки SQL.',
  },
  {
    id: 'telegram',
    code: '05 · UI / OPS',
    title: 'React UI + Telegram',
    subtitle: 'B2B-пилоты и алерты',
    stack: 'React 19 + TypeScript + Telegram Bot API',
    purpose:
      'Веб-интерфейс для расчёта и управления заявками плюс мгновенные уведомления менеджеру в Telegram по спорным кейсам.',
    incident:
      'Длинные таблицы ставок разъезжались у менеджеров, открывающих ссылку прямо в Telegram на телефоне.',
    safeguard:
      'Переход на адаптивные карточки для ширины 375px и вынесение критичных статусов в верхнюю сводку.',
  },
];

export const BRIEF_STEPS: BriefStep[] = [
  {
    step: 1,
    title: 'Шаг 1. Первый вопрос клиенту',
    options: [
      {
        id: 's1-a',
        key: 'A',
        label: 'GPT или Claude ставим?',
        isRecommended: false,
        feedback: 'Выбор модели — это внутренняя задача разработчика, а не первый вопрос заказчику.',
      },
      {
        id: 's1-b',
        key: 'B',
        label: 'Сколько заявок в день сейчас и сколько теряется?',
        isRecommended: true,
        feedback: 'Верно: без цифры текущих потерь нельзя понять, окупится ли бот и какой эффект он даст.',
      },
      {
        id: 's1-c',
        key: 'C',
        label: 'Какой тон общения и стиль у бота?',
        isRecommended: false,
        feedback: 'Стиль важен на этапе копирайтинга, но он не спасает, если мы не поняли экономику воронки.',
      },
    ],
  },
  {
    step: 2,
    title: 'Шаг 2. Что вычеркнуть из первой версии к выставке',
    options: [
      {
        id: 's2-a',
        key: 'A',
        label: 'Канал Telegram',
        isRecommended: false,
        feedback: 'Telegram как раз закрывает быстрый сбор заявок с выставки на телефоне — вырезать его невыгодно.',
      },
      {
        id: 's2-b',
        key: 'B',
        label: 'Автоматический расчёт точной стоимости ботом',
        isRecommended: true,
        feedback: 'Верно: цена, которую назвал бот, — это обязательство компании. В MVP бот собирает параметры, а цифру подтверждает менеджер.',
      },
      {
        id: 's2-c',
        key: 'C',
        label: 'Ответы по FAQ',
        isRecommended: false,
        feedback: 'FAQ по готовым материалам делается быстро и сразу разгружает менеджеров на стенде.',
      },
    ],
  },
  {
    step: 3,
    title: 'Шаг 3. «Как у конкурентов, только умнее»',
    options: [
      {
        id: 's3-a',
        key: 'A',
        label: 'Молча скопировать все функции конкурента',
        isRecommended: false,
        feedback: 'У конкурента могут быть дорогие неиспользуемые модули, которые сорвут срок в 3 недели.',
      },
      {
        id: 's3-b',
        key: 'B',
        label: '«Покажите одного конкурента и что именно в нём нравится»',
        isRecommended: true,
        feedback: 'Верно: за «как у всех» обычно стоит одна конкретная деталь. Её дешевле найти до сметы, чем после.',
      },
      {
        id: 's3-c',
        key: 'C',
        label: 'Пропустить фразу — это просто эмоции',
        isRecommended: false,
        feedback: 'Если проигнорировать ожидание клиента, на приёмке он скажет «это совсем не то, что я хотел».',
      },
    ],
  },
  {
    step: 4,
    title: 'Шаг 4. Что зафиксировать до первой строки кода',
    options: [
      {
        id: 's4-a',
        key: 'A',
        label: 'Только стек и схему базы данных',
        isRecommended: false,
        feedback: 'Стек важен команде, но для срока в 3 недели критичнее входные данные от заказчика.',
      },
      {
        id: 's4-b',
        key: 'B',
        label: 'Кто и к какому числу передаёт прайс, FAQ и доступ к CRM',
        isRecommended: true,
        feedback: 'Верно: сроки чаще срывает не код, а материалы, которых нет. Это пункт договора, а не просьба в чате.',
      },
      {
        id: 's4-c',
        key: 'C',
        label: 'Сколько раундов правок шрифта включено',
        isRecommended: false,
        feedback: 'Для бота на сайте и в Telegram ключевой риск — отсутствие прайсов и прав в CRM, а не шрифты.',
      },
    ],
  },
];

export const API_PROTOCOL_STEPS: ApiProtocolStep[] = [
  {
    step: 1,
    code: 'STEP 01',
    title: 'Документация API',
    summary:
      'Сначала изучаю документацию и схему OpenAPI. Проверяю авторизацию, лимиты запросов, формат вебхуков и коды ошибок (401, 422, 429).',
    deliverable: 'Список методов API и ограничений для каждого из них.',
  },
  {
    step: 2,
    code: 'STEP 02',
    title: 'Контракт и правила для AI',
    summary:
      'До генерации кода прописываю жёсткие рамки в AGENTS.md и ARCHITECTURE.md: какие файлы трогаем, куда складываем секреты, какой формат ответа ждёт фронт.',
    deliverable: 'AI-ассистент не плодит лишние зависимости и держится контракта проекта.',
    snippet: `# Фрагмент реального .agent/AGENTS.md этого проекта:
- Никаких VITE_*_API_KEY во фронтенде: все вызовы AI идут строго через /api/inspect/custom.
- Каждый серверный вызов LLM обязан проходить через budget_guard до внешнего API.
- Вся работа с API на клиенте — через единый слой src/lib/api.ts.`,
  },
  {
    step: 3,
    code: 'STEP 03',
    title: 'Пробный запрос и сбои',
    summary:
      'Делаю минимальный изолированный клиент с Pydantic-валидацией, таймаутами (15s) и честным fallback при 429/5xx, чтобы UI никогда не падал с пустым экраном.',
    deliverable: 'Тонкий слой интеграции (как backend/app/inspector_ai.py), который легко заменить.',
  },
  {
    step: 4,
    code: 'STEP 04',
    title: 'Автотесты и интерфейс',
    summary:
      'Пишу pytest / Vitest проверку на валидацию, отказ внешнего API и утечку секретов — и только потом подключаю интерфейс и проверяю на телефоне 375px.',
    deliverable: 'Если формат ответа изменится, я увижу это при локальном запуске тестов.',
  },
];

export const ORIGINAL_SHEETS: OriginalSheet[] = [
  {
    number: '1/3',
    engTitle: 'ORIGINAL 1/3 · ENGINEERING CONTROL',
    ruTitle: 'Проверка кода',
    thesis: 'В этом проекте я проверяю код AI на конкретных сбоях.',
    proofs: [
      'Тест с имитацией ответа модели проверяет подготовку запроса.',
      'Для каждого вызова сервер проверяет дневной лимит.',
    ],
    linkedClause: 'clause-3',
  },
  {
    number: '2/3',
    engTitle: 'ORIGINAL 2/3 · B2B & PRODUCT MINDSET',
    ruTitle: 'Разбор заявки',
    thesis: 'До разработки выясняю, где теряются заявки и что нужно успеть к запуску.',
    proofs: [
      'В брифе уточняю объём заявок и сроки передачи прайсов.',
      'В NewLog AI менеджер проверяет ставку и маржу.',
    ],
    linkedClause: 'clause-2',
  },
  {
    number: '3/3',
    engTitle: 'ORIGINAL 3/3 · END-TO-END DELIVERY',
    ruTitle: 'Поддержка сервиса',
    thesis: 'После запуска NewLog AI я разбираю сбои в обработке заявок.',
    proofs: [
      'Чтобы вебхуки не приходили повторно, сервис сразу подтверждает приём.',
      'Названия портов из разных прайсов сверяются по коду UN/LOCODE.',
    ],
    linkedClause: 'clause-1',
  },
];
