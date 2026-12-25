# Keycloak HA teaching demo

Стенд содержит два экземпляра Keycloak 26, общую PostgreSQL, Nginx upstream, BFF на Express и React UI. BFF выполняет Authorization Code Flow с PKCE, хранит токены в серверной сессии и обращается к UserInfo. Стенд предназначен для локального обучения, не для production.

## Запуск
1. Docker Engine и Docker Compose v2.
2. `cp .env.example .env` (Windows PowerShell: `Copy-Item .env.example .env`), задайте секреты.
3. `docker compose up -d --build`
4. UI: http://localhost:8080; Keycloak через балансировщик: http://localhost:8081.
5. Вход: student / Student123!

## Проверки
`docker compose ps`
`docker compose logs -f keycloak1 keycloak2`
Войдите через UI; проверьте отображение имени пользователя. Остановите один экземпляр: `docker compose stop keycloak1`; повторите вход/обращение. Затем `docker compose start keycloak1`. Повторите для keycloak2. Проверьте сохранность realm и пользователя после `docker compose restart`.

## Расчёт ресурсов
Пользователи в базе не равны одновременным логинам. Для оценки CPU используйте модель C = R × T / 3600, где R — число password-проверок в час, T — измеренное CPU-время одной проверки в секундах. Пример: 50 000 активных пользователей, 2% логинов/час дают R=1000; при T=0,10 с среднее потребление =0,028 CPU core. Это иллюстрация, не бенчмарк. Argon2id и PBKDF2 имеют разную стоимость; T нужно измерить на целевом CPU и с настройками выбранной версии Keycloak. Дополнительно измеряют p95/p99 и пиковый поток. Начальная лабораторная конфигурация: по 1–2 vCPU и 1.5–2 GiB RAM на каждый Keycloak, БД 2 vCPU/2–4 GiB; производительность не гарантируется.

## Ограничения и безопасность
Для локального стенда используются HTTP, cookie без Secure, секреты из env и стандартный in-memory session store. Это не production-ready. В production нужны HTTPS, secure cookies, Redis/совместимое общее хранилище сессий, секреты из secret manager, проверка JWT audience/issuer/signature, rate limiting, backup БД, health checks и подтверждённая конфигурация кластера. Проверяйте журналы и health endpoint Keycloak для каждой версии. Параметр `jdbc-ping` и clustering behavior нужно подтвердить по официальной документации выбранного релиза.
