# Concierge Service Poland

Статический многостраничный сайт для консалтингового сервиса в Польше.

## Файлы

- `index.html` — главная страница
- `services.html` — услуги
- `packages.html` — продающая страница пакетов
- `about.html` — личный бренд и доверие
- `contacts.html` — контакты и форма
- `styles.css` — общий стиль
- `script.js` — мобильное меню, формы, ссылки мессенджеров
- `site-config.js` — настройки Telegram, WhatsApp, email и CRM webhook

## Что нужно заменить перед запуском

1. Откройте `site-config.js`
2. Замените:
   - `telegramUsername`
   - `whatsappNumber`
   - `primaryEmail`
   - `crmWebhookUrl`
3. При желании добавьте ваше фото на страницу `about.html`

## CRM

Если `crmWebhookUrl` пустой, тестовые заявки сохраняются в `localStorage`.

Если указать webhook, форма будет отправлять JSON с полями:

- `name`
- `contact`
- `package`
- `service`
- `source`
- `page`
- `note`
- `submittedAt`
