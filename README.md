# Геннадий Шендеровский · «Чистый коносамент»

[План перехода к портфолио](docs/PORTFOLIO_PLAN.md) · [Журнал разработки](AI_WORKLOG.md)

Личное портфолио разработчика из портовой логистики. На главной можно посмотреть, как в NewLog AI сравнивают ставки, разобрать учебную заявку и покрутить каркас дома из FrameCAD AI. В кейсе домино можно разыграть три варианта первого хода и перейти к игре.

В режиме досмотра сохранились пять интерактивных заданий, игра, ассистент по фактам об авторе и печатный акт. Проект вырос из тестового задания MOX. [Открыть портфолио](https://clean-bl.64-188-93-7.sslip.io/).

## Структура проекта

```text
mox-clean-bl/
├── .agent/
│   └── AGENTS.md            # Единые правила разработки и безопасности для AI-агентов
├── docs/
│   └── ARCHITECTURE.md      # Архитектура, 5 оговорок, API-контракт, план
├── backend/                 # FastAPI + SQLite (WAL) + Budget Guard + pytest
├── frontend/                # React 19 + TypeScript + Vite + Nginx
├── docker-compose.yml       # Продакшн-сборка frontend + backend + volume SQLite
├── AGENTS.md                # Точка входа для IDE/CLI-агентов
├── AI_WORKLOG.md            # Честный пошаговый журнал AI-разработки
├── .env.example             # Шаблон переменных окружения без секретов
└── .gitignore
```

## Быстрый старт (локально)

### 1. Переменные окружения
Скопируйте `.env.example` в `.env` (`.env` добавлен в `.gitignore`, ключи на клиент не передаются):
- Без `LLM_API_KEY` эндпоинт `/api/inspect/custom` работает через детерминированный `local-facts-guard` по базе фактов [backend/app/facts_kb.py](backend/app/facts_kb.py).
- С `LLM_API_KEY` вызывается настроенный OpenAI-совместимый API с учётом токенов в `Budget Guard` и порогом уверенности `0.95`.

### 2. Backend (FastAPI + pytest)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\python.exe -m pip install -r requirements.txt
# Linux/macOS: .venv/bin/pip install -r requirements.txt
.venv/Scripts/python.exe -m pytest -v
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 3. Frontend (React 19 + Vite)
```bash
cd frontend
npm ci
npm run build
npm run dev -- --port 5173
```

## Деплой через Docker Compose (VPS)

1. На сервере создайте `.env` из `.env.example`, задайте `LLM_API_KEY`, `LLM_MODEL` и ваш боевой домен в `ALLOWED_ORIGINS` (например, `https://bl.example.com`).
2. Запустите контейнеры:
```bash
docker compose up -d --build
```
3. Проксируйте внешний HTTPS (Nginx + Let's Encrypt) на `http://127.0.0.1:8080` (или порт `FRONTEND_PORT`). Контейнер `frontend` сам проксирует `/api/` на `backend:8000`, а база SQLite сохраняется в volume `clean_bl_data`.

## Документация

- [Архитектура и API-контракт](docs/ARCHITECTURE.md)
- [Правила разработки для AI-агентов](.agent/AGENTS.md)
- [Журнал AI-разработки (`AI_WORKLOG.md`)](AI_WORKLOG.md)
