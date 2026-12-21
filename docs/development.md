# Локальная разработка

Базовая инструкция на 9 ноября 2026 года. Команды выполняются из корня `receipt-tracker` в PowerShell. Значения секретов не приводятся.

## Окружение

- Node.js: точная версия `26.13.0` закреплена в `.nvmrc`, `package.json` и Dockerfile обоих приложений.
- Пакетный менеджер — pnpm `12.18.0`. Версия закреплена в `package.json` и Dockerfile обоих приложений.
- Целевая версия Node.js — `26.13.0`; локальная среда, GitHub Actions и Docker используют одну версию.
- Для локальной PostgreSQL нужны Docker и Docker Compose.
- Prettier и Oxlint уже указаны в зависимостях проекта.
- Для логирования установлены `pino`, `nestjs-pino` и `pino-http`. `pino-pretty` используется из dev-зависимостей для локального development.

Установка зависимостей:

```powershell
pnpm install
```

Основной `pnpm-lock.yaml` хранится в репозитории.

Если NVM в текущем процессе PowerShell ошибочно не находит установленную Node.js 26.13.0, можно временно добавить её каталог в PATH этого процесса и проверить версии. Глобальные настройки NVM при этом менять не требуется.

```powershell
$env:Path = (Join-Path $env:NVM_HOME 'installs\v26.13.0') + ';' + $env:Path
node --version
pnpm --version
```

## Переменные окружения

Скопируйте шаблоны (если локальные файлы уже существуют, сохраните их настройки):

```powershell
Copy-Item .env.example .env
Copy-Item apps/core/.env.example apps/core/.env.development.local
Copy-Item apps/telegram/.env.example apps/telegram/.env.development.local
```

Замените `replace_with_your_local_password` в корневом `.env` и `apps/core/.env.development.local` одним и тем же локальным паролем. Шаблоны содержат только примеры, реальные секреты в них не записывайте.

### Docker Compose

Создайте корневой `.env` и задайте `POSTGRES_PASSWORD` своим локальным значением. Compose использует эту переменную для контейнера PostgreSQL.

Корневой `.env` не является файлом конфигурации Core: приложение отдельно читает файлы из `apps/core/`.

### Core

Несекретные параметры в `apps/core/.env.development` должны соответствовать текущему Compose:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=5433
DB_NAME=receipt_tracker
DB_USERNAME=receipt_tracker
```

В `apps/core/.env.development.local` задайте `DB_PASSWORD`, совпадающий с паролем PostgreSQL. Не записывайте пароль в коммитируемые примеры.

Порядок файлов Core, от более высокого приоритета к более низкому:

1. Путь из `ENV_FILE_PATH`, если задан.
2. `apps/core/.env.<NODE_ENV>.local`.
3. `apps/core/.env.<NODE_ENV>`.
4. `apps/core/.env`.

При отсутствии `NODE_ENV` для выбора файлов используется `development`. Уже заданные переменные процесса имеют приоритет над значениями файлов.

| Переменная        | Поведение                                                       |
| ----------------- | --------------------------------------------------------------- |
| `PORT`            | HTTP-порт Core, по умолчанию `3000`                             |
| `SWAGGER_ENABLED` | Строка `true` включает Swagger, `false` выключает               |
| `NODE_ENV`        | Выбор окружения; при `production` Swagger по умолчанию выключен |

Если `SWAGGER_ENABLED` не задана, Swagger включён во всех окружениях, кроме `production`.

### Telegram

Читает `apps/telegram/.env.<NODE_ENV>.local`, затем `apps/telegram/.env.<NODE_ENV>`. При отсутствии `NODE_ENV` выбирается `development`.

В `apps/telegram/.env.development` используется `PORT=3001`; это также порт по умолчанию. Переменные БД Telegram не нужны. Для реализованного webhook и запуска grammY требуются `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`, которые задаются в локальном файле окружения.

Telegram проверяет окружение через Zod: `PORT` преобразуется в целое число от `1` до `65535` (по умолчанию `3001`), `NODE_ENV` допускает `development`, `test`, `staging` и `production` (по умолчанию `development`). Некорректные значения останавливают запуск приложения.

### Логирование Core и Telegram

`LOG_LEVEL` — необязательная переменная окружения для каждого приложения. Она проходит общую Zod-валидацию и принимает только `debug`, `log` или `error`. Если переменная отсутствует, используется значение по умолчанию.

| NODE_ENV | LOG_LEVEL по умолчанию | Формат |
| --- | --- | --- |
| `development` | `debug` | pino-pretty |
| `test` | `error` | JSON |
| `staging` | `log` | JSON |
| `production` | `log` | JSON |

| LOG_LEVEL | Какие уровни выводятся |
| --- | --- |
| `debug` | debug, log, error |
| `log` | log, error |
| `error` | error |

В обоих `.env.example` указано `LOG_LEVEL=debug` для локальной разработки. Если копируете шаблон для другого окружения и хотите использовать его значение по умолчанию, оставьте `LOG_LEVEL` незаданной. Переменная процесса имеет приоритет над файлами окружения.

Чтобы временно включить подробные логи для локально запускаемого Core, используйте в PowerShell:

```powershell
$env:LOG_LEVEL = 'debug'
pnpm start:core
```

Для Telegram используйте ту же переменную и `pnpm start:telegram`. Уровень не меняет формат вывода, формат определяется `NODE_ENV`.

Файлы `.env` и `.env.*` игнорируются Git во всех каталогах, кроме `.env.example`. Шаблоны `.env.example` сохраняются в репозитории; не помещайте в них секреты.

## PostgreSQL

После настройки корневого `.env`:

```powershell
docker compose up --wait postgres
docker compose ps
docker compose exec postgres pg_isready -U receipt_tracker -d receipt_tracker
```

- Образ: `postgres:17`; контейнер: `receipt-tracker-postgres`.
- С Windows-хоста: `127.0.0.1:5433`; внутри контейнера: `5432`.
- Данные сохраняются в именованном volume `postgres_data`.
- TypeORM использует `synchronize: false`; миграции пока не настроены.
- SQL-запросы TypeORM выводятся через Pino и `TypeOrmLogger` на уровне `debug`. При штатных настройках этот уровень включён в development. В любом окружении его можно включить через `LOG_LEVEL=debug`. Значения SQL-параметров отдельно не выводятся. Используйте параметризованные запросы, поскольку литералы внутри текста SQL могут быть видны в логах. Ошибки запросов логируются на уровне `error` с кодом SQLSTATE, если он доступен.

Изменение пароля в `.env` не меняет автоматически пароль в уже инициализированной БД. Не удаляйте volume для устранения проблем подключения: это удалит данные.

## Запуск

Чтобы поднять PostgreSQL в Docker и запустить Core на компьютере в watch-режиме, откройте Docker Desktop и выполните:

```powershell
pnpm core:start:dev
```

`precore:start:dev` ждёт готовности PostgreSQL, затем `core:start:dev` через `cross-env` задаёт `NODE_ENV=development` и вызывает `pnpm start:core`. Если Core уже работает в контейнере, сначала выполните `docker compose stop core`, чтобы освободить порт 3000.

Команда `docker compose up --build` запускает PostgreSQL, Core и Telegram в контейнерах. HTTP-сервер Telegram доступен по адресу `http://localhost:3001/`. Compose передаёт ему `HOST=0.0.0.0`, а при локальном запуске используется `localhost`.

Для локального запуска Telegram в watch-режиме сначала остановите его контейнер командой `docker compose stop telegram`, если он работает. Затем в отдельном терминале выполните:

```powershell
pnpm start:telegram
```

`pnpm start:core` и `pnpm start:dev` запускают Core локально в watch-режиме и требуют уже работающий PostgreSQL. `pnpm start:telegram` запускает Telegram в watch-режиме.

При стандартных портах:

- Core: http://localhost:3000/
- Swagger Core: http://localhost:3000/api
- OpenAPI JSON: http://localhost:3000/api-json
- Telegram HTTP: http://localhost:3001/

Корневые маршруты пока возвращают `Hello World!`: они проверяют каркас, а не готовность обработки чеков.

Для проверки общего фильтра Core запросите несуществующий маршрут, например `GET /missing`. Ожидается HTTP 404 с полями `timestamp`, `path`, `message`, `code` (значение `6`) и `extensions` (пустой массив). В production общий фильтр возвращает `path: null` и скрывает подробности ошибок 5xx.

В обоих приложениях включены shutdown hooks. Обычная остановка — `Ctrl+C`; принудительное завершение процесса на Windows может обходить обработчики закрытия.

## Работа с логами

Логи обоих приложений выводятся через Pino в stdout и доступны в терминале или через логи контейнеров. В development уровни отображаются как `LOG`, `DEBUG`, `ERROR`. В JSON используются строковые значения `log`, `debug`, `error`. Поле `service` позволяет различать Core и Telegram.

Если приложение завершилось с кодом 1 при запуске, проверьте поле `stage` в JSON-записи в stderr. При `configuration` проверьте переменные окружения по схеме приложения. При `bootstrap` проверьте доступность зависимостей и свободен ли порт. До успешного запуска буфер NestJS и исходное исключение не выводятся. Аварийная запись всегда имеет уровень `error` и формат JSON, даже в development.

В сервисах и контроллерах используйте штатный Logger NestJS:

```typescript
import { Logger } from '@nestjs/common';

const logger = new Logger('ReceiptService');

logger.log('Операция завершена');
logger.debug('Начата обработка');

try {
  // Выполнение операции.
} catch (error: unknown) {
  logger.error({ err: error }, 'Не удалось выполнить операцию');
}
```

В вызов `error` передавайте исключение структурированно, со стабильным сообщением. Сериализатор исключений оставляет тип, безопасное сообщение и допустимый код, исходные сообщения и стеки скрываются. Не записывайте пароли, токены, необработанные Telegram Update, фотографии и персональные данные в поля или свободный текст. Защита Pino дополняет правила использования логгера.

### HTTP-логи и Request ID

После завершения HTTP-запроса Pino автоматически логирует метод, безопасный путь, HTTP-статус и время выполнения. Успешные ответы 2xx/3xx имеют уровень `debug`, ответы 4xx — `log`, ответы 5xx и ошибки обработки — `error`. Поэтому при `LOG_LEVEL=log` успешные HTTP-запросы в консоль не выводятся.

Проверка после локального запуска обоих приложений:

```powershell
curl.exe -i http://localhost:3000/
curl.exe -i http://localhost:3001/
curl.exe -i http://localhost:3000/missing
```

В ответах должен присутствовать `X-Request-ID` с новым серверным UUID для каждого запроса. Используйте его для поиска итоговой HTTP-записи и прикладных логов этого же запроса. В Core заголовок также доступен браузерным клиентам через CORS.

Пример JSON-записи успешного запроса при `LOG_LEVEL=debug`:

```json
{
  "level": "debug",
  "time": 1797852218030,
  "service": "core",
  "environment": "production",
  "requestId": "61601eb0-19bf-4640-90a0-65387170648c",
  "req": {
    "id": "61601eb0-19bf-4640-90a0-65387170648c",
    "method": "GET",
    "path": "/"
  },
  "res": { "statusCode": 200 },
  "responseTime": 4,
  "msg": "request completed"
}
```

`responseTime` измеряется в миллисекундах. Query-параметры, заголовки и тела запросов в итоговую запись не попадают. Сериализатор разрешает пути `/`, `/telegram/webhook`, `/api` и `/api-json`; неизвестные пути отображаются как `[REDACTED]`. При добавлении маршрутов необходимо оценить, можно ли безопасно выводить новый путь или его шаблон.

Request ID пока связывает только записи одного HTTP-запроса внутри одного приложения. Для связанных вызовов между Telegram и Core сквозная передача ID ещё не настроена.

### Проверка Pino с реальными подключениями

При изменении логирования дополнительно можно проверить оба приложения с локальными файлами окружения и работающим PostgreSQL. Используйте команды запуска из раздела «Запуск». Успешный запуск Telegram подтверждает выполнение `bot.init()` с Telegram API.

- При `LOG_LEVEL=debug` проверьте запуск обоих приложений, SQL-запросы Core и HTTP-записи для ответов 200 и 404. Сверьте `X-Request-ID` ответа с идентификатором в логе.
- Для проверки маскирования используйте вымышленные значения в query-параметрах, заголовках и теле запроса. Например, отправьте запрос на Telegram Webhook с неверным тестовым секретом и убедитесь, что ответ 401 логируется на уровне `log`, а переданные значения отсутствуют в выводе.
- В production с явно заданным `LOG_LEVEL=debug` ожидается JSON. При `LOG_LEVEL=log` SQL и успешные HTTP-запросы скрываются, ответы 4xx продолжают выводиться.
- Проверьте контролируемый сбой запуска на занятом порту. Ожидается завершение процесса с кодом 1 и безопасная JSON-запись в stderr с `stage: bootstrap`.

Все эти сценарии проверены на собранных Core и Telegram с реальным PostgreSQL и Telegram API. В проверенных логах не обнаружены значения пароля БД, токена бота, секрета webhook и тестовых чувствительных данных. Проверка не требует отправки сообщений пользователям Telegram.

## Сборка и проверки

```powershell
pnpm build:core
pnpm build:telegram
pnpm lint
pnpm test
pnpm test:e2e
```

Проверка типов без генерации файлов:

```powershell
pnpm exec tsc -p tsconfig.spec.json --noEmit --incremental false
```

## GitHub Actions

Workflow `.github/workflows/ci.yml` запускается для pull request и push в `main`. Он устанавливает pnpm через `pnpm/action-setup`, выбирает Node.js из `.nvmrc`, использует кэш pnpm и выполняет:

```powershell
pnpm install --frozen-lockfile
pnpm exec tsc -p tsconfig.spec.json --noEmit --incremental false
pnpm build:core
pnpm build:telegram
docker build --file apps/core/Dockerfile --tag receipt-tracker-core:ci .
docker build --file apps/telegram/Dockerfile --tag receipt-tracker-telegram:ci .
```

CI не запускает форматирование, линтер, модульные или e2e-тесты. Docker-образы только собираются для проверки и никуда не публикуются.

### Ручное развёртывание в test

После появления `.github/workflows/deploy.yml` в ветке по умолчанию откройте
**Actions → Deploy → Run workflow**, выберите ветку и сервис
(`core` или `telegram`). В выбранной ветке также должен быть этот workflow.

В GitHub Environment `test` задайте секреты `DOCKERHUB_TOKEN`,
`SSH_PRIVATE_KEY` и `SSH_KNOWN_HOSTS`, а также переменные
`DOCKERHUB_USERNAME`, `SSH_HOST` и `SSH_USER`. По умолчанию используются
SSH-порт `22`, каталог `/home/buho` и файл `docker-compose.production.yml`.
Их можно переопределить через `SSH_PORT`, `DEPLOY_PATH` и `COMPOSE_FILE`.

Workflow собирает образ выбранного сервиса из коммита на момент запуска и
публикует теги `sha-<SHA>` и `latest`. Серверный Compose должен ссылаться на
`<DOCKERHUB_USERNAME>/receipt-tracker-<service>:latest`. Для приватных образов
SSH-пользователю нужен уже настроенный доступ на чтение из Docker Hub.
Workflow скачивает образ, обновляет выбранный сервис вместе с необходимыми
зависимостями и выводит его состояние в лог.

### Тесты Vitest

Vitest запускает тесты в Node.js с `NODE_ENV=test`. Импортируйте функции тестирования из `vitest`.

- `pnpm test` запускает файлы `*.spec.ts` в `apps/*/src` и `libs/*/src`.
- `pnpm test:watch` повторяет проверки при изменениях.
- `pnpm test:cov` собирает покрытие V8 в `coverage/`.
- `pnpm test:debug` ждёт подключения отладчика и запускает файлы последовательно.
- `pnpm test:e2e` запускает только `*.e2e-spec.ts` в `apps/*/test`.

Тесты в `libs/common/src/logging/bootstrap.spec.ts` запускают отдельные процессы и проверяют безопасное завершение при ошибке конфигурации или инициализации NestJS. Тесты в `libs/common/src/logging/logger-security.spec.ts` и `apps/core/src/infrastructure/database/typeorm.logger.spec.ts` проверяют безопасный вывод в обоих приложениях во всех окружениях, сериализацию HTTP и исключений, маскирование тестовых секретов, SQL-логирование без значений параметров и маршрутизацию уровней.

E2E обоих приложений запускают реальные HTTP-модули с Fastify и проверяют статус и тело `GET /`, HTTP-уровни для 2xx/3xx, 4xx и 5xx, один итоговый лог на запрос, фильтрацию по минимальному уровню, генерацию и возврат Request ID, его сохранение при параллельных запросах и защиту чувствительных данных. Дополнительно проверяются CORS-preflight в Core, успешный и отклонённый webhook в Telegram. Общая тестовая конфигурация и проверки находятся в `libs/common/test/http-logging.fixture.ts`.

В Core подменены модули конфигурации и БД, в Telegram — провайдер бота. E2E используют искусственные секреты, включают `debug` в тестовой конфигурации логгера и перехватывают его вывод. Для запуска не нужны PostgreSQL и токен настоящего бота. Эти тесты не проверяют подключения к внешним сервисам. Для будущих проверок с реальной PostgreSQL потребуется отдельная тестовая БД.

## Форматирование и локальные файлы

Проверка без изменений:

```powershell
pnpm exec prettier --check "apps/**/*.ts" "libs/**/*.ts"
```

`pnpm format` форматирует TypeScript в `apps/` и `libs/` с записью изменений. Не запускайте массовое форматирование вне соответствующей задачи.

Локальный `.vscode/settings.json` включает Prettier и Format On Save, но исключён из Git. У другого разработчика этот файл автоматически не появится; для VS Code требуется расширение Prettier.

Также исключены `node_modules`, `dist`, кэш `*.tsbuildinfo` и резервный `pnpm-lock.backup.yaml`. Основной `pnpm-lock.yaml` сохраняется в репозитории.

## Поддержка документации

Обновляйте этот документ при изменении команд, портов, переменных окружения и порядка запуска. Общие правила находятся в корневом `AGENTS.md`, архитектурные решения — в [architecture.md](architecture.md).

//хай
