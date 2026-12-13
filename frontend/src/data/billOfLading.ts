import type {
  ApiProtocolStep,
  BriefStep,
  ClauseId,
  OriginalSheet,
  PortfolioCase,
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
  consigneeDefault: 'Компания-ревьюер · Позиция / Задача: AI-first разработка и автоматизация',
  notifyEn: 'NOTIFY PARTY / ИНСПЕКТОР',
  notifyValue: 'Тимлид, CTO или рекрутер, открывший этот досмотр',
  vesselEn: 'PORTAL / VOYAGE · ИДК / РЕЙС',
  vesselValue: 'CLEAN B/L · X-RAY ИДК · 2026',
  portLoadingEn: 'PORT OF LOADING / БЭКГРАУНД',
  portLoadingValue: 'Портовая и мультимодальная логистика, B2B',
  portDischargeEn: 'PORT OF DISCHARGE / ЦЕЛЬ',
  portDischargeValue: 'AI-first разработка, API и автоматизация (Remote)',
  descriptionEn: 'DESCRIPTION OF GOODS / КОМПЛЕКТАЦИЯ',
  descriptionValue:
    '1 (один) инженер. Внутри контейнера: системный контроль AI, Budget Guard, прод на VPS, бизнес-мышление.',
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
};

export const CLAUSE_TITLES: Record<ClauseId, { code: string; bay: string; short: string; full: string }> = {
  'clause-1': {
    code: 'BAY 01',
    bay: '01',
    short: 'Инфраструктура',
    full: 'Отсек 01 · Продакшн-архитектура на VPS (реальные узлы и инциденты)',
  },
  'clause-2': {
    code: 'BAY 02',
    bay: '02',
    short: 'Экономика и бриф',
    full: 'Отсек 02 · Бизнес-логика из B2B (разбор клиентского брифа до кода)',
  },
  'clause-3': {
    code: 'BAY 03',
    bay: '03',
    short: 'Карантин AI-кода',
    full: 'Отсек 03 (Ядро) · Аудит AI-кода: найдите 6 реальных дефектов и уязвимостей',
  },
  'clause-4': {
    code: 'BAY 04',
    bay: '04',
    short: 'Протокол стека',
    full: 'Отсек 04 · Протокол входа в незнакомый API / CMS (4 инженерных шага)',
  },
  'clause-5': {
    code: 'BAY 05',
    bay: '05',
    short: 'Живой AI-допрос',
    full: 'Отсек 05 (Live AI) · Свободный запрос с Budget Guard и порогом 95%',
  },
};

export const PORTFOLIO_CASES: PortfolioCase[] = [
  {
    id: 'case-b2b-logistics',
    code: 'CARGO 01 · PROD',
    title: 'Мультиагентная B2B-автоматизация в портовой логистике',
    role: 'Архитектор и разработчик (End-to-End)',
    stack: ['Python', 'n8n', 'PostgreSQL', 'React 19', 'TypeScript', 'Docker Compose', 'Nginx'],
    summary:
      'Собственный обезличенный продакшн-проект на VPS: 4 узкоспециализированных AI-агента (закупка, КП, коммуникации, CRM), нормализация 712 маршрутов и 255 портов, единый LLM-шлюз с Budget Guard и порогом 95%.',
    impact: 'Автоматизировал рутину расчёта ставок и контроль маржи без неконтролируемого расхода токенов и галлюцинаций по ставкам.',
  },
  {
    id: 'case-clean-bl',
    code: 'CARGO 02 · LIVE',
    title: '«Чистый коносамент» — интерактивный ИДК-портал и RAG-аудит',
    role: 'Полный цикл: идея, UX, FastAPI + React + VPS',
    stack: ['FastAPI', 'Pydantic v2', 'SQLite WAL', 'React 19', 'TypeScript', 'pytest'],
    summary:
      'Этот самый сайт: X-Ray сканер 5 инженерных отсеков, игра по поиску реальных дефектов AI-кода, атомарный Budget Guard (BEGIN IMMEDIATE), журнал визитов и строгий anti-hallucination пост-валидатор.',
    impact: 'Покрыто 23 автотестами pytest (включая MockTransport и защиту от утечек), работает на 375px без сторонних UI-комбайнов.',
    linkLabel: 'Открыть репозиторий и AI_WORKLOG.md',
    linkUrl: 'https://github.com/qwertynovo2026-dotcom/mox-clean-bl',
  },
  {
    id: 'case-b2b-ops',
    code: 'CARGO 03 · B2B',
    title: 'Оптимизация цепочек поставок и парсинг тарифных сеток',
    role: 'B2B-практика и автоматизация расчётов',
    stack: ['Python', 'REST API', 'Telegram Bot API', 'SQL', 'Webhooks'],
    summary:
      'Перевод хаотичных прайсов судоходных линий и перевозчиков в структурированную БД с UN/LOCODE алиасами, проверкой HMAC-подписей вебхуков и мгновенными алертами менеджеру в Telegram.',
    impact: 'В B2B-практике (2024–2025) системная работа с маршрутами и пулом перевозчиков снизила логистические затраты на 25% и себестоимость на 15%.',
  },
];

export const PROD_SYSTEM_NODES: SystemNode[] = [
  {
    id: 'nginx',
    code: '01 · EDGE',
    title: 'Nginx + SSL',
    subtitle: 'Ubuntu 24.04 VPS · Let’s Encrypt',
    stack: 'Nginx reverse proxy, TLS, rate limiting',
    purpose:
      'Единая точка входа для Web UI и вебхуков без проброса внутренних портов в мир.',
    incident:
      'Обезличенный инцидент: при первом прогоне вебхуков внешний сервис слал повторные запросы при таймауте дольше 5 секунд.',
    safeguard:
      'Вынесены короткие таймауты прокси, асинхронный ответ 202 Accepted и обязательная проверка HMAC-подписи до постановки в обработку.',
  },
  {
    id: 'n8n',
    code: '02 · ORCH',
    title: 'n8n Оркестратор',
    subtitle: 'Сценарный маршрутизатор событий',
    stack: 'n8n workflows, webhooks, retry policy',
    purpose:
      'Связывает входящие заявки, парсинг прайсов, CRM-события и вызовы AI-агентов с явной обработкой ошибок.',
    incident:
      'Обезличенный инцидент: цикл повторных вызовов при ошибке формата от внешнего API чуть не сжёг дневную квоту токенов.',
    safeguard:
      'Добавлен предохранитель: единый шлюз helper-llm-call, лимит повторов (max 2) и таблица Budget Guard с kill switch в БД.',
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
      'Обезличенный инцидент: при нестандартном запросе на редкий порт модель пыталась «угадать» несуществующую ставку.',
    safeguard:
      'Внедрён порог уверенности 95% (Human-in-the-Loop): при сомнении или отсутствии данных в БД расчёт блокируется и уходит оператору.',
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
      'Обезличенный инцидент: дубли названий портов в прайсах разных судоходных линий ломали сопоставление маршрутов.',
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
      'Обезличенный инцидент: длинные таблицы ставок разъезжались у менеджеров, открывающих ссылку прямо в Telegram на телефоне.',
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
    title: 'Разведка документации и схемы',
    summary:
      'За первые 2 часа читаю официальные docs/OpenAPI, модель авторизации, лимиты rate-limit, формат вебхуков и реальные коды ошибок (401, 422, 429).',
    deliverable: 'Зафиксированная карта эндпоинтов и ограничений — без гаданий «по памяти LLM».',
  },
  {
    step: 2,
    code: 'STEP 02',
    title: 'Контракт и правила для агентов в AGENTS.md',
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
    title: 'Изолированный smoke-вызов + обработка отказов',
    summary:
      'Делаю минимальный изолированный клиент с Pydantic-валидацией, таймаутами (15s) и честным fallback при 429/5xx, чтобы UI никогда не падал с пустым экраном.',
    deliverable: 'Тонкий слой интеграции (как backend/app/inspector_ai.py), который легко заменить.',
  },
  {
    step: 4,
    code: 'STEP 04',
    title: 'Автотест-контракт до включения в UI',
    summary:
      'Пишу pytest / Vitest проверку на валидацию, отказ внешнего API и утечку секретов — и только потом подключаю интерфейс и проверяю на телефоне 375px.',
    deliverable: 'Регрессии ловятся за 1–2 секунды локально до деплоя.',
  },
];

export const ORIGINAL_SHEETS: OriginalSheet[] = [
  {
    number: '1/3',
    engTitle: 'ORIGINAL 1/3 · ENGINEERING CONTROL',
    ruTitle: 'AI работает внутри правил, а не вместо них',
    thesis:
      'Код от AI я принимаю как груз от незнакомого отправителя: сначала досмотр, потом подпись.',
    proofs: [
      'Единые правила .agent/AGENTS.md: один серверный шлюз к LLM, проверка HMAC, секреты только в .env',
      'Budget Guard, Kill Switch («ДЕМЕРЕДЖ») и порог уверенности 95% (Human-in-the-Loop)',
      'Автотесты pytest и строгая типизация TypeScript до сборки в продакшн',
    ],
    linkedClause: 'clause-3',
  },
  {
    number: '2/3',
    engTitle: 'ORIGINAL 2/3 · B2B & PRODUCT MINDSET',
    ruTitle: 'Сначала экономика, потом код',
    thesis:
      'Большой опыт в B2B и логистике: сделки, маржа, перевозчики (−25% затрат и −15% себестоимости в B2B-практике). Для студии это смета без сюрпризов.',
    proofs: [
      'Умение задать 4 деловых вопроса до кода и отсечь рискованный функционал во 2-й этап',
      'Функции, за которые клиент действительно платит, вместо раздутого MVP',
      'Нацелен на практику руками (API, боты, автоматизация), без попыток руководить студией',
    ],
    linkedClause: 'clause-2',
  },
  {
    number: '3/3',
    engTitle: 'ORIGINAL 3/3 · END-TO-END DELIVERY',
    ruTitle: 'Довожу до прода и отвечаю после запуска',
    thesis:
      'Работа для меня закончена не на демо, а когда система работает ночью без меня и не тратит лишнего.',
    proofs: [
      'Опыт подъёма и поддержки продакшена: VPS Ubuntu 24.04, Docker Compose, Nginx, PostgreSQL, Telegram-алерты',
      'Этот коносамент собран по полному циклу: FastAPI + SQLite (WAL) + React 19 + Docker Compose',
      'Честный Судовой журнал (AI_WORKLOG.md) с реальными ошибками и ручными правками',
    ],
    linkedClause: 'clause-1',
  },
];
