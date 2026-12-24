# Публикация Telegram Mini App

## 1. Разместить frontend на Vercel

1. Открой https://vercel.com и войди через GitHub.
2. Нажми Add New → Project и выбери репозиторий `2r28w462ks-rgb/WorldDominance01`.
3. В настройках проекта укажи **Root Directory: frontend**.
4. Framework Preset: **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
5. Нажми Deploy и дождись адреса вида `https://....vercel.app`.

Переменные окружения на этом этапе не нужны.

## 2. Привязать URL к Telegram-боту

1. Открой https://t.me/BotFather.
2. Отправь `/setmenubutton`.
3. Выбери `@Worldhoisdominancebot`.
4. Укажи текст кнопки, например `Играть`.
5. Отправь полный HTTPS URL проекта Vercel.

После этого кнопка запуска Mini App появится в чате с ботом.

## Важно

- Пока это ранний frontend-прототип: выбор страны работает локально в интерфейсе, но сохранение партий, карта и серверная игровая логика ещё не подключены.
- Не отправляй токен бота в чат и не добавляй его в GitHub.
- Telegram initData нужно будет проверять на backend до использования данных пользователя для входа или сохранения прогресса.
