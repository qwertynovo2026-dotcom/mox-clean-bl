# AI_WORKLOG.md — Журнал разработки проекта «Чистый коносамент»

Фактический журнал работы над тестовым заданием для MOX Creative Studio (`AI-first Developer`).  
Фиксируем только реальные этапы, время, промпты, ошибки AI, ручные правки и способы проверки — строго по этому приложению.

---

## Сводка этапов

| Этап | Дата | Время | Модели и инструменты | Статус |
|---|---|---|---|---|
| 0. Концепция, макет и выбор стека | 04.12.2026 | ~2 ч | Antigravity, Gemini, Claude Opus | Завершён |
| 1. Репозиторий, правила и архитектура | 04.12.2026 | ~0.5 ч | Antigravity | Завершён |
| 2. Backend FastAPI + SQLite + тесты | 04.12.2026 | ~1 ч | Antigravity, Python 3.12, pytest | Завершён |
| 3. Frontend (`React + TS`) и интеграция | 04.12.2026 | ~0.5 ч | Antigravity, React 19, Vite, Nginx | Завершён |
| 4. Двойной аудит кода (ChatGPT + Codex), фиксы P0/P1 и Docker | 05.12.2026 | ~2 ч | ChatGPT, Codex, Antigravity, pytest, Docker Compose | Завершён |

*Токены:* на этапе текстового брейншторма в разных чатах единый подсчёт не вёлся; на этапе работы с кодом объём вызовов и стоимость фиксируются в SQLite-журнале `Budget Guard`.

---

## Этап 0. Концепция и архитектура (04.12.2026, ~2 ч)

- **Ключевые промпты:** разбор скрытых фильтров ТЗ MOX; поиск нешаблонной концепции под реальный профиль; проработка визуала бланка, 6 штампов и текстов без воды.
- **Роли:** AI предложил несколько механик («Адвокат дьявола», «Найди ошибку AI», «Чистый коносамент», детали бланка и штампов); человек отобрал метафору «Чистый коносамент», задал реальные факты биографии и жёстко ограничил объём под 5 дней.
- **Ошибки / слабые предложения AI и что изменили руками:**
  1. Отвергнуты типовые шаблоны LLM («терминал хакера», «RPG-резюме», «чат с AI-клоном»).
  2. Отвергнут визуальный граф на `@xyflow/react` (плохой UX на экране телефона `375px`, лишняя сложность).
  3. Предложенный Claude Opus облачный стек *Netlify AI Gateway + Drizzle* заменён на **Python (FastAPI) + SQLite + Docker** на собственном VPS (профильный стек и полный контроль над секретами).
  4. Сжат перегруженный скоуп: ядром оставили игру «Найди дефект» + живой запрос с `Budget Guard`, остальные проверки сделали компактными (прохождение за 2–4 минуты).
- **Проверка:** сверка архитектуры со всеми 8 пунктами обязательных требований ТЗ.

---

## Этап 1. Репозиторий и правила (04.12.2026, ~0.5 ч)

- **Что сделано:** инициализирован Git (`main`), настроены `.gitignore` и `.env.example`, описаны правила для агентов ([`.agent/AGENTS.md`](.agent/AGENTS.md)), архитектура и API-контракт ([`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)).
- **Деталь среды / ручная правка:** для контейнера `MOXU 202612` математически посчитана реальная контрольная цифра по стандарту ISO 6346 (`MOXU 202612 0`). Также на Windows `python` по PATH вёл в сторонний venv без `pip`, поэтому для проекта создано отдельное окружение на Python 3.12 (`backend/.venv`).

---

## Этап 2. Backend FastAPI + Budget Guard + база фактов (04.12.2026, ~1 ч)

- **Ключевые промпты:** сборка API по контракту из `ARCHITECTURE.md` с учётом токенов, `kill switch` («ДЕМЕРЕДЖ»), порога уверенности 95% и запретом на секреты во фронтенде.
- **Что сделано:**
  - [`backend/app/main.py`](backend/app/main.py) — 5 эндпоинтов (`/api/health`, `/api/budget`, `/api/inspect/custom`, `/api/telemetry/event`, `/api/stats`) и [`Dockerfile`](backend/Dockerfile).
  - [`backend/app/budget_guard.py`](backend/app/budget_guard.py) — подсчёт токенов/стоимости, дневные лимиты и `kill switch`.
  - [`backend/app/facts_kb.py`](backend/app/facts_kb.py) и [`backend/app/inspector_ai.py`](backend/app/inspector_ai.py) — база фактов + вызов LLM по ключу из `.env` + fallback при отсутствии ключа + эскалация в `ПОДЛЕЖИТ ОБСУЖДЕНИЮ НА СОЗВОНЕ` при уверенности `< 0.95`.
  - [`backend/app/storage.py`](backend/app/storage.py) — SQLite-лог вызовов, rate limit по IP и статистика прохождения.
- **Проверка:** написан [`backend/tests/test_api.py`](backend/tests/test_api.py), прогнан `pytest` — **7 из 7 тестов пройдены за 1.82 с** (здоровье API, порог 95%, срабатывание `ДЕМЕРЕДЖ` по лимиту и `kill switch`, статистика, валидация, отсутствие утечек секретов).

---

## Этап 3. Frontend (`React 19 + TS + Vite`) и Docker Compose (04.12.2026, ~0.5 ч)

- **Ключевые промпты:** сборка морского бланка «Чистый коносамент» (`#F2EBDD`, `IBM Plex Mono`), 6 динамических штампов, 5 интерактивных оговорок, игры «Найди дефект груза», «Судового журнала», «Грузового манифеста», 3 оригиналов (`1/3–3/3`) и `docker-compose.yml`.
- **Что сделано:**
  - Каркас и стили бланка: [`frontend/src/styles/maritime.css`](frontend/src/styles/maritime.css), [`frontend/src/components/BillHeader.tsx`](frontend/src/components/BillHeader.tsx) (гильош-рамка, флаги `M-O-X`, контейнер `MOXU 202612 0`), [`frontend/src/components/TerminalHeader.tsx`](frontend/src/components/TerminalHeader.tsx) (липкий `Budget Guard`) и [`frontend/src/components/StampBadge.tsx`](frontend/src/components/StampBadge.tsx).
  - Интерактив 5 оговорок: [`frontend/src/features/clauses/Clause1Production.tsx`](frontend/src/features/clauses/Clause1Production.tsx) .. [`Clause5CustomAI.tsx`](frontend/src/features/clauses/Clause5CustomAI.tsx), 6 раундов игры дефектов в [`frontend/src/data/defects.ts`](frontend/src/data/defects.ts), а также разделы `ShipLogView`, `CargoManifestView` и `CertificateView`.
  - Контейнеризация: [`frontend/Dockerfile`](frontend/Dockerfile), [`frontend/nginx.conf`](frontend/nginx.conf) (прокси `/api/` на `backend:8000`) и [`docker-compose.yml`](docker-compose.yml).
- **Реальные ошибки и правки после прогона:**
  1. На первом `tsc -b` отсутствовал `vite-env.d.ts` — добавлен [`frontend/src/vite-env.d.ts`](frontend/src/vite-env.d.ts).
  2. При живой браузерной проверке вскрылись 4 дефекта UX: конфликт специфичности `.nav-tab:hover` и `.nav-tab--active` (тёмный текст на тёмном фоне при наведении на активную вкладку), опечатка в штампе «СОДЕРЖИМОЕ СООТВЕТСТВУЕТ», сброс прогресса игры дефектов при переключении вкладок (состояние поднято в `App.tsx`) и перенос `VITE_OPENAI_API_KEY` по середине слова на ширине `375px`. Все 4 пункта исправлены и повторно проверены.
  3. По замечанию автора из `facts_kb.py`, документации и UI полностью убраны упоминания действующего юр. лица и стороннего коммерческого бренда/домена (оставлена обезличенная продакшн-архитектура и B2B-кейс).
  4. По результатам кросс-сверки контента: в `backend/app/storage.py` включены `PRAGMA journal_mode = WAL` и `busy_timeout = 5000`; в Оговорке №2 внедрён 4-шаговый диалог брифа клиента; в Оговорке №3 выбор ответа переведён на клик прямо по строке кода (`<= 44` символов, добавлены кейсы `idempotency_key` и fail-open в `Budget Guard`); в `maritime.css` строки кода на `375px` переведены на однострочный рендер внутри контейнера без переносов с отступами.
  5. Добавлены полные реквизиты бланка B/L (`Notify Party`, `Port of Loading/Discharge`, `Description of Goods`, `Gross Weight`, `Freight payable at`), срываемая пломба контейнера (`SEAL № MOX-202612`), кликабельная навигация по флагам `M-O-X`, анимация удара штампов с `mix-blend-mode: multiply` и UTC-метками, красное зачёркивание снятых оговорок, волокна бумаги, водяной знак `ORIGINAL`, линия отрыва и SVG-подпись; в `CertificateView.tsx` добавлен `flexWrap: 'wrap'` в шапке карточек `ОРИГИНАЛ 1/3–3/3` после браузерной проверки на `1280×800`.

---

## Этап 4. Двойной кросс-аудит, устранение P0/P1 и проверка в Docker Compose (05.12.2026, ~2 ч)

- **Что сделано до аудита:**
  - Проведён аудит секретов и первый чистый коммит `d88be8f` на ветке `main` (`51` файл).
  - Собраны и проверены контейнеры в `docker-compose.yml` (`mox-clean-bl-backend` healthy + `mox-clean-bl-frontend` на `:8080`, Nginx-прокси `/api/`).
  - По замечанию автора убраны возраст и цифра `20 лет` из `facts_kb.py`, `billOfLading.ts`, `Clause2BriefSim.tsx` и `docs/ARCHITECTURE.md`.
- **Независимый аудит кода №1 (ChatGPT по ревизии `d88be8f`):**
  1. **P0 №1:** в `backend/app/inspector_ai.py` шаблон `SYSTEM_PROMPT_TEMPLATE` содержал неэкранированные фигурные скобки JSON-примера; `.format(facts=...)` падал с `KeyError('"answer"')` до вызова LLM. Исправлено на `.replace("{facts}", ...)`.
  2. **P0 №2 и №3 + P1:** добавлены атомарное резервирование в SQLite (`BEGIN IMMEDIATE`), `asyncio.to_thread`, `response_model`, валидация телеметрии `score <= max_score`, сброс счёта при перезапуске игры, fallback буфера обмена и кнопка `44px`. Зафиксирован коммит `ed0de51`.
- **Повторный аудит кода №2 (Codex по ревизии `ed0de51`) и закрытые находки:**
  1. **Миграция legacy-базы (`storage.py`):** перед созданием `idx_telemetry_bl_unique` добавлена дедупликация старых записей `bl_issued` (сохраняется первый выпуск сессии), чтобы существующий volume от `d88be8f` не падал с `IntegrityError`.
  2. **Строгое заземление 95% (`facts_kb.py`, `inspector_ai.py`):** введён фильтр `UNSUPPORTED_TOPIC_MARKERS` для вопросов вроде «Какую зарплату вы хотите за работу с Python и Docker?», а подтверждённый ответ в ветке LLM собирается из `FACTS_BY_ID` по проверенным ID (исключает галлюцинации и prompt injection).
  3. **Жёсткий USD-потолок и обработка ответа (`budget_guard.py`, `inspector_ai.py`):** запрещён платный вызов моделей без утверждённого тарифа в `MODEL_PRICING`, резерв входа считается по верхней границе `len(system_prompt) + len(question) + 128`, исправлено `budget.allowed = False` при `demurrage` по остатку, а также добавлена проверка `isinstance(body, dict)` для HTTP 200 с `null`/`[]`.
  4. **Прокси IP, снимок акта и мобильный CSS (`nginx.conf`, `main.py`, `docker-compose.yml`, `CertificateView.tsx`, `App.tsx`, `maritime.css`):** настроены `set_real_ip_from` в Nginx и `TRUSTED_PROXIES` в FastAPI, привязка порта фронтенда в Compose к `127.0.0.1`, rate-limit телеметрии, единый снимок выпущенного акта и корректный порядок `@media (max-width: 480px)` после `.code-window`.
- **Третий раунд аудита (Codex по рабочему дереву поверх `ed0de51`) и закрытые замечания:**
  1. **Положительный allowlist вместо чёрного списка (`facts_kb.py`, `inspector_ai.py`):** вопрос «Какой пиковый RPS выдерживает ваш проект на FastAPI и Docker?» раньше получал `cleared`, так как `RPS` не был в списке исключений. Заменено на `is_question_covered_by_facts`: автоматическое снятие допускается только если все значимые токены вопроса покрыты словарём `SUPPORTED_STEMS`.
  2. **Верхний потолок USD (`budget_guard.py`):** резерв входных токенов переведён на число UTF-8 байт (`len(encode("utf-8")) + 128`), а округление стоимости — строго вверх (`_ceil_usd_6`).
  3. **Сохранность акта после `F5` (`App.tsx`, `CertificateView.tsx`):** полный снимок первого выпуска сохраняется в `sessionStorage` вместе с `session_id` и восстанавливается после перезагрузки (текст акта на экране, в буфере и в `.txt` идентичен); при очищенном `sessionStorage` показываются только подтверждённые сервером вердикт и время.
  4. **Атомарный лимит телеметрии (`storage.py`):** проверка и запись `telemetry_rate_limits` объединены в одной транзакции `BEGIN IMMEDIATE`.
- **Проверка:** прогон [`backend/tests/test_api.py`](backend/tests/test_api.py) (**16 passed**), `npm run build`, пересборка Docker Compose (`http://localhost:8080/`) и живая браузерная проверка перезагрузки акта.

---

## Итог времени, учёт токенов и следующий шаг

- **Суммарное время (Этапы 0–4):** ~6 часов за 2 дня (`04–05.12.2026`).
- **Среды и модели:** `Antigravity` (разработка + встроенный браузерный QA-агент без внешних MCP), `Gemini`, `Claude Opus` (концепция), `ChatGPT` и `Codex` (3 раунда аудита).
- **Доступность статистики токенов:** единый подсчёт токенов самих IDE/чатов в ходе разработки не вёлся (метрика не агрегировалась); расход токенов и USD на запросы в приложении фиксируется в SQLite-журнале `Budget Guard`.
- **Ключевой сквозной эпизод:** на Этапе 2 `SYSTEM_PROMPT_TEMPLATE.format(facts=...)` с неэкранированными скобками JSON-примера падал с `KeyError`, а `7/7` тестов с пустым ключом это скрывали — баг выявлен независимым аудитом, исправлен на `.replace("{facts}", ...)` и добавлен 6-м раундом в игру дефектов.
- **Следующее улучшение (Этап 5):** публикация на тестовом поддомене VPS за HTTPS, проверка с двух клиентских сетей, 2-минутный живой тест на телефоне в Telegram и размещение публичной ссылки в начале `README.md`.
