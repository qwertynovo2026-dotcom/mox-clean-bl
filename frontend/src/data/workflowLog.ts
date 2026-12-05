export interface WorklogStage {
  stage: string;
  date: string;
  duration: string;
  tools: string;
  status: 'done' | 'active';
  summary: string;
  humanVsAi: string;
  realFixes: string[];
  verification: string;
}

export const AI_FEATURED_EPISODE = {
  title: 'Эпизод крупным планом: «Зелёные тесты, сломанный прод»',
  promptContext:
    'Задача на Этапе 2: «Собери /api/inspect/custom с системным промптом, примером JSON-выхода и Budget Guard. Прогони pytest».',
  aiOutput:
    'AI сгенерировал SYSTEM_PROMPT_TEMPLATE с одинарными скобками {"answer": "..."} и вызовом .format(facts=...), обернув сетевой вызов в общий except Exception -> fallback. Тесты с пустым ключом прошли (7/7 зелёных).',
  humanDecision:
    'При независимом аудите вскрылось, что .format() всегда падал с KeyError(\'"answer"\') ещё до HTTP-запроса к LLM. Вместо усложнения шаблонизатором заменил на .replace("{facts}", ...), разделил ошибки и добавил MockTransport-тест с реальным ключом.',
  auditTakeaway:
    'Что приняли из аудита: положительный allowlist основ в facts_kb.py, верхний резерв по UTF-8 байтам и снимок акта в sessionStorage. Что отклонили: перенос строк кода на 375px (ломал отступы в Python/TS) и перенос KILL_SWITCH из .env в БД.',
};

export const WORKFLOW_META = {
  totalTime: '~6 часов за 2 дня (04–05.12.2026)',
  toolsUsed: 'Antigravity, Gemini, Claude Opus (концепция), ChatGPT и Codex (3 раунда аудита), встроенный браузерный QA-агент (без внешних MCP)',
  tokensNote:
    'Единый счётчик токенов IDE/чатов на этапе разработки не вёлся; токены и стоимость самого приложения учитываются в SQLite-журнале Budget Guard.',
  nextImprovement:
    'Деплой на поддомен VPS с HTTPS (Let’s Encrypt), прогон с двумя независимыми сетями и 2-минутный тест на телефоне в Telegram.',
};

export const WORKLOG_STAGES: WorklogStage[] = [
  {
    stage: 'Этап 0 · Концепция, макет и выбор стека',
    date: '04.12.2026',
    duration: '~2 ч',
    tools: 'Antigravity, Gemini, Claude Opus',
    status: 'done',
    summary:
      'Разбор скрытых фильтров ТЗ MOX, отбор метафоры морского коносамента под реальный бэкграунд в логистике и формулировка 5 проверяемых оговорок.',
    humanVsAi:
      'AI предложил 3 концепции; человек отобрал «Чистый коносамент», задал реальные факты биографии и урезал лишний скоуп под прохождение за 2–4 минуты.',
    realFixes: [
      'Отвергнуты шаблоны «терминал хакера», «RPG-резюме» и «чат с AI-клоном».',
      'Отвергнут граф @xyflow/react из-за плохой читаемости на телефоне 375px.',
      'Предложенный Claude Opus стек Netlify AI Gateway + Drizzle заменён на FastAPI + SQLite + Docker на собственном VPS.',
    ],
    verification: 'Сверка архитектуры с обязательными требованиями ТЗ MOX.',
  },
  {
    stage: 'Этап 1 · Репозиторий, правила и ISO 6346',
    date: '04.12.2026',
    duration: '~0.5 ч',
    tools: 'Antigravity, Git',
    status: 'done',
    summary:
      'Инициализация репозитория, настройка .gitignore и .env.example, фиксация правил .agent/AGENTS.md и API-контракта docs/ARCHITECTURE.md.',
    humanVsAi:
      'Математически вычислена контрольная цифра контейнера MOXU 202612 0 по стандарту ISO 6346 (сумма 2684 mod 11 = 0).',
    realFixes: [
      'На Windows системный python в PATH вёл в сторонний venv без pip — создано отдельное окружение backend/.venv на Python 3.12.',
    ],
    verification: 'Проверка структуры репозитория и отсутствия секретов.',
  },
  {
    stage: 'Этап 2 · Backend FastAPI + Budget Guard + pytest',
    date: '04.12.2026',
    duration: '~1 ч',
    tools: 'Antigravity, Python 3.12, FastAPI, SQLite, pytest',
    status: 'done',
    summary:
      'Реализованы 5 эндпоинтов (/api/health, /api/budget, /api/inspect/custom, /api/telemetry/event, /api/stats), учёт токенов и стоимости, порог уверенности 95% и база фактов facts_kb.py.',
    humanVsAi:
      'Человек задал лимиты Budget Guard ($1.00 / 60 вызовов в день), порог 0.95 и запрет на секреты в браузере; AI сгенерировал модули и автотесты.',
    realFixes: [
      'Исправлен запуск pytest из корня Windows-проекта: запуск через backend/.venv/Scripts/python.exe -m pytest внутри backend/.',
    ],
    verification: '7 из 7 тестов в backend/tests/test_api.py пройдены успешно.',
  },
  {
    stage: 'Этап 3 · Frontend (React 19 + TS) + Docker Compose',
    date: '04.12.2026',
    duration: '~0.5 ч',
    tools: 'Antigravity, React 19, TypeScript, Vite, Nginx, Docker Compose',
    status: 'done',
    summary:
      'Сборка морского бланка (#F2EBDD, IBM Plex Mono), 6 динамических штампов, 5 оговорок, игры «Найди дефект груза», 3 оригиналов (1/3–3/3) и docker-compose.yml.',
    humanVsAi:
      'Декомпозиция по фичам, адаптация под 375px без горизонтального скролла и интеграция с живым Budget Guard на бэкенде.',
    realFixes: [
      'Табличные раскладки в манифесте и коде дефектов переведены в вертикальные карточки для узких экранов Telegram.',
      'Исправлен конфликт специфичности .nav-tab:hover / .nav-tab--active и перенос состояния игры дефектов в App.tsx.',
    ],
    verification: 'tsc -b && vite build, pytest, docker compose config -q, браузерный прогон 1280×800 и 375×812.',
  },
  {
    stage: 'Этап 4 · Многораундовый аудит (ChatGPT + Codex), фиксы и Docker',
    date: '05.12.2026',
    duration: '~2.5 ч',
    tools: 'ChatGPT + Codex (3 раунда аудита), Antigravity, pytest (MockTransport), Docker Compose',
    status: 'done',
    summary:
      'Проведены три последовательных независимых аудита (по ревизии d88be8f, ed0de51 и итоговому diff), устранены замечания по безопасности, учёту бюджета, порогу 95% и сохранности акта.',
    humanVsAi:
      'Человек провёл внешний аудит в ChatGPT и Codex и отфильтровал лишний оверинжиниринг; агент воспроизвёл дефекты, реализовал фиксы и закрепил их автотестами.',
    realFixes: [
      'Исправлены KeyError в промпте LLM, валидация ответа (null/list/ID фактов), заземление cleared через положительный allowlist основ и сборку ответа из подтверждённых блоков CANDIDATE_FACTS.',
      'Внедрены верхний резерв входных токенов по UTF-8 байтам с округлением USD вверх (_ceil_usd_6), проверка известных тарифов моделей и атомарное резервирование (BEGIN IMMEDIATE) для LLM и телеметрии.',
      'Добавлены дедупликация legacy bl_issued до создания UNIQUE INDEX, сохранение полного снимка акта в sessionStorage между перезагрузками, доверие X-Real-IP за прокси и правка каскада CSS на 375px.',
    ],
    verification: 'Полный прогон pytest (16 тестов с MockTransport, миграцией и конкурентностью), npm run build, docker compose up -d --build и проверка перезагрузки в браузере.',
  },
];
