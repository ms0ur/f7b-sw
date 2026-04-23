# Notes — PWA с напоминаниями и уведомлениями в реальном времени

Веб-приложение для управления заметками с поддержкой offline-режима, push-уведомлений и синхронизации между вкладками через WebSocket.

## Стек

| Слой | Технологии |
|---|---|
| Фронтенд | Svelte 5, Vite, TypeScript, Service Worker |
| Бэкенд | Elysia, Bun, Socket.IO, web-push |
| Протоколы | WebSocket (Socket.IO), Web Push API |

## Структура проекта

```
f7b-sw/
├── f7b-sw-fe/   # Фронтенд (Svelte + Vite)
│   ├── src/
│   │   ├── lib/
│   │   │   ├── notes.svelte.ts   # Хранилище заметок (localStorage + socket)
│   │   │   ├── socket.ts         # Socket.IO клиент
│   │   │   ├── push.ts           # Web Push: подписка/отписка
│   │   │   ├── HomePage.svelte   # Главная страница
│   │   │   └── NoteItem.svelte   # Компонент заметки
│   │   └── App.svelte
│   └── public/
│       └── sw.js                 # Service Worker (кэш + push)
└── f7b-sw-be/   # Бэкенд (Elysia + Bun)
    └── src/
        └── index.ts              # HTTP + Socket.IO + web-push сервер
```

## Функциональность

### Заметки
- Создание обычных заметок (текст + Ctrl+Enter)
- Создание заметок с напоминанием (текст + дата/время)
- Удаление заметок
- Хранение в `localStorage` (работает offline)

### WebSocket (Socket.IO)
- При добавлении заметки все открытые вкладки мгновенно получают всплывающее сообщение
- Событие `newTask` — обычная заметка
- Событие `newReminder` — заметка с напоминанием (сервер планирует push)

### Push-уведомления
- Подписка через кнопку «Включить уведомления» (Web Push API, VAPID)
- При добавлении обычной заметки все подписчики получают push немедленно
- При добавлении заметки с напоминанием push отправляется в указанное время
- В уведомлении-напоминании есть кнопка «Отложить на 5 минут» (snooze)
- Уведомления работают даже при закрытом приложении (через Service Worker)

### Offline-режим
- Service Worker кэширует оболочку приложения (App Shell)
- Статика (иконки, CSS, JS) — стратегия Cache First
- Навигация — стратегия Network First с fallback на кэш
- Индикатор Online/Offline в шапке

## Запуск

```bash
# Терминал 1 — бэкенд (порт 3001)
cd f7b-sw-be
bun run dev

# Терминал 2 — фронтенд (порт 5173, HTTPS)
cd f7b-sw-fe
bun run dev
```

Открыть: `https://localhost:5173`

> Фронтенд работает на HTTPS (self-signed сертификат). Vite проксирует `/socket.io`, `/subscribe`, `/unsubscribe`, `/snooze`, `/vapid-public` на бэкенд, чтобы избежать блокировки mixed-content.

## API бэкенда

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/subscribe` | Сохранить push-подписку |
| `POST` | `/unsubscribe` | Удалить push-подписку |
| `POST` | `/snooze?reminderId=…` | Отложить напоминание на 5 минут |
| `GET` | `/vapid-public` | Получить публичный VAPID-ключ |

## Socket.IO события

| Событие | Направление | Данные |
|---|---|---|
| `newTask` | клиент → сервер | `{ text, timestamp }` |
| `taskAdded` | сервер → все клиенты | `{ text, timestamp }` |
| `newReminder` | клиент → сервер | `{ id, text, reminderTime }` |
