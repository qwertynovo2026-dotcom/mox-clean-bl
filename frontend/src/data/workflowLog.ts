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
  totalTime: '~13 часов (04–06.12.2026 + редизайн ИДК 13.12.2026)',
  toolsUsed: 'Antigravity, Gemini (концепция, редизайн ИДК + аудит), Claude Opus (концепция), ChatGPT и Codex (3 раунда аудита), ds/deepseek-v4.1-flash (прод), встроенный браузерный QA-агент',
  tokensNote:
    'Единый счётчик токенов IDE/чатов на этапе разработки не вёлся; токены и стоимость самого приложения учитываются в SQLite-журнале Budget Guard.',
  nextImprovement:
    'Короткая память диалога на 2–3 реплики в Оговорке №5, вынос фактов/тарифов во внешний JSON/YAML-конфиг и Telegram-уведомление при выпуске коносамента.',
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
      'AI предложил 3 концепции; я выбрал «Чистый коносамент», задал реальные факты биографии и урезал лишний скоуп под прохождение за 2–4 минуты.',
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
      'Я задал лимиты Budget Guard ($1.00 / 60 вызовов в день), порог 0.95 и запрет на секреты в браузере; AI сгенерировал модули и автотесты.',
    realFixes: [
      'Исправлен запуск pytest из корня Windows-проекта: запуск через backend/.venv/Scripts/python.exe -m pytest внутри backend/.',
    ],
    verification: '7 из 7 тестов в backend/tests/test_api.py пройдены успешно.',
  },
  {
    stage: 'Этап 3 · Frontend (React 19 + TS) + Docker Compose',
    date: '04.12.2026',
    duration: '~1.5 ч',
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
    duration: '~2 ч',
    tools: 'ChatGPT + Codex (3 раунда аудита), Antigravity, pytest (MockTransport), Docker Compose',
    status: 'done',
    summary:
      'Проведены три последовательных независимых аудита (по ревизии d88be8f, ed0de51 и итоговому diff), устранены замечания по безопасности, учёту бюджета, порогу 95% и сохранности акта.',
    humanVsAi:
      'Я провёл внешний аудит в ChatGPT и Codex и отфильтровал лишний оверинжиниринг; агент воспроизвёл дефекты, реализовал фиксы и закрепил их автотестами.',
    realFixes: [
      'Исправлены KeyError в промпте LLM, валидация ответа (null/list/ID фактов), заземление cleared через положительный allowlist основ и сборку ответа из подтверждённых блоков CANDIDATE_FACTS.',
      'Внедрены верхний резерв входных токенов по UTF-8 байтам с округлением USD вверх (_ceil_usd_6), проверка известных тарифов моделей и атомарное резервирование (BEGIN IMMEDIATE) для LLM и телеметрии.',
      'Добавлены дедупликация legacy bl_issued до создания UNIQUE INDEX, сохранение полного снимка акта в sessionStorage между перезагрузками, доверие X-Real-IP за прокси и правка каскада CSS на 375px.',
    ],
    verification: 'Полный прогон pytest (16 тестов с MockTransport, миграцией и конкурентностью), npm run build, docker compose up -d --build и проверка перезагрузки в браузере.',
  },
  {
    stage: 'Этап 5 · Продакшн-деплой на VPS, живой LLM и мобильный UX',
    date: '06.12.2026',
    duration: '~2.5 ч',
    tools: 'VPS Nginx + Let’s Encrypt (sslip.io), anymodel.org (ds/deepseek-v4.1-flash), Gemini (финальный аудит), pytest, ручной прогон с телефона',
    status: 'done',
    summary:
      'Публикация на https://clean-bl.64-188-93-7.sslip.io/, подключение реального LLM, перевод Оговорки №5 на живые ответы модели с пост-валидатором, доводка мобильного UX после осмотра с телефона и закрытие находок финального аудита.',
    humanVsAi:
      'По итогам ручного прогона я поймал шаблонные ответы LLM, 403-ошибку первого провайдера, мелкий мобильный шрифт, потерю номеров №1/№4 в быстрых кнопках и предложил стартовую карточку «Итак, куда вы попали»; агент реализовал валидатор, фиксы кэша/URL и правки UX.',
    realFixes: [
      'Отладили подключение живого ключа: пересоздание контейнера, переход с CCode (403 plan_required) на anymodel.org, нормализация /chat/completions и добавление ds/deepseek-v4.1-flash в Budget Guard.',
      'Внедрён пост-валидатор is_grounded_llm_answer в facts_kb.py (блокирует выдуманные числа/бренды) и добавлен предлог «про» в STOPWORDS; на index.html выставлен Cache-Control: no-store.',
      'Добавлена воздушная стартовая карточка «Итак, куда вы попали» (кнопка «Куда я попал?» в шапке, без тёмного канта и внутреннего скроллбара, масштабируется через clamp), все 5 быстрых кнопок №1–№5 под пломбой, увеличены мобильные шрифты и возвращена 2-колоночная таблица бланка.',
      'Закрыты замечания финального аудита (Gemini): «ты»-формы в STOPWORDS facts_kb.py (без ослабления anti-hallucination gate), сворачивание BillHeader на остальных вкладках, контакты Telegram/email/GitHub в сертификате и футере, отключение sticky на мобильной шапке, сброс досмотра и проверка allPending, навигация по раундам дефектов, опечатки и очистка telemetry_rate_limits.',
    ],
    verification: '20/20 pytest, npm run build, живые HTTPS-ответы ds/deepseek-v4.1-flash (Q1 стек cleared, «ты»-вопрос cleared, RPS needs_call), ручная проверка ПК/телефон (без скролла на 1280×680 и 375×812).',
  },
  {
    stage: 'Этап 6 · Личное портфолио, 2-экранный X-Ray ИДК-досмотр и лог визитов',
    date: '13.12.2026',
    duration: '~3.5 ч',
    tools: 'Antigravity, Gemini, React 19, TypeScript, FastAPI, SQLite, pytest, браузерный QA',
    status: 'done',
    summary:
      'Архивация MOX-версии в ветку archive/mox, переупаковка под личное портфолио (GENU 202601 6), двухэкранный X-Ray досмотр цельного 40ft ISO-контейнера с движущейся портальной аркой и журнал визитов в SQLite.',
    humanVsAi:
      'Я сформулировал идею X-Ray сканера контейнера с пошаговым прояснением, предложил 2-экранный сценарий (бланк → экран монитора), поймал узкое поле кода и нереалистичные «вагонные» колёса/торцы по фото-референсу; агент реализовал бэкенд, анимации, CSS и проверки.',
    realFixes: [
      'Добавлены POST /api/visits, защищённый X-Admin-Token эндпоинт GET /api/visits/log, ?to=Компания, витрина кейсов и печать PDF.',
      'Схлопнуты 4 верхние полосы монитора в одну строку 38px — все 10 строк кода Раунда 1 помещаются без скролла на ноутбуке.',
      'Убраны вагонные колёса и ложные торцы; оставлен цельный 40ft контейнер на площадке ИДК с 4 фитингами ISO, угловыми стойками 18px, вертикальным номером GENU2026016 и движущейся портальной аркой.',
    ],
    verification: '23/23 pytest, npm run build (0 ошибок), браузерный QA на 1280×800 и 375×812 (0 консольных ошибок и 0 горизонтального скролла).',
  },
];
