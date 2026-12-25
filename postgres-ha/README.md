# PostgreSQL HA demo

Учебный стенд: 3 узла Spilo/Patroni, etcd из 3 узлов, HAProxy проверяет REST endpoint `/primary`, React/Nginx и Node.js BFF/API. Это демонстрационная конфигурация; перед использованием замените пароли, проверьте версии образов и настройте TLS/ACL.

## Запуск
1. Установите Docker Engine и Compose v2.
2. Скопируйте `.env.example` в `.env`, задайте уникальные пароли.
3. `docker compose up -d --build`
4. Откройте http://localhost:8080 (приложение), http://localhost:8404 (статистика HAProxy).

## Проверка
`docker compose ps`
`docker compose logs -f pg1 pg2 pg3`
В UI добавьте запись. Проверьте `/api/health` и записи после перезапуска контейнера. Роль `replica` в health означает, что соединение попало на standby; запись должна идти только на primary.

## Отказ primary
Остановите текущий primary, определив его через Patroni REST (например `docker compose exec pg1 patronictl -c /home/postgres/postgres.yml list`; путь зависит от образа). Убедитесь по логам, что Patroni продвинул standby, затем проверьте HAProxy и добавление новой записи. Не удаляйте volumes. Верните узел штатно через Patroni/reinit после проверки его состояния.

## Важные ограничения
Включение init.sql в образ не выполняется автоматически; таблица создаётся приложением при первом старте (см. ниже). Для реального стенда дополните healthcheck, TLS, отдельными ролями БД, резервным архивированием WAL и тестом восстановления. Нельзя считать простое `docker compose up` доказательством отказоустойчивости.
