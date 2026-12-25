# Лабораторная работа № 2. Авторизация средствами Keycloak

## 1. Назначение проекта

Проект демонстрирует организацию авторизации пользователей с использованием Keycloak и протокола OpenID Connect на основе OAuth 2.0.

В приложении реализована схема Backend for Frontend (BFF), при которой взаимодействие с Keycloak выполняется через серверную часть приложения. Для повышения доступности сервиса авторизации используются две реплики Keycloak, запросы к которым распределяются через Nginx.

Проект предназначен для демонстрации:
- авторизации пользователя через Keycloak;
- использования OAuth 2.0 и OpenID Connect;
- интеграции frontend-приложения с серверной частью BFF;
- хранения данных Keycloak в PostgreSQL;
- распределения запросов между двумя репликами Keycloak;
- сохранения доступности авторизации при остановке одной из реплик.

## 2. Архитектура проекта

В состав проекта входят следующие компоненты:

| Компонент | Технология | Назначение |
|---|---|---|
| Frontend | React, Nginx | Пользовательский интерфейс |
| Backend (BFF) | Node.js, Express | Обработка авторизации, управление сессией и взаимодействие с Keycloak |
| Keycloak 1 | Keycloak 26.6 | Первая реплика сервера авторизации |
| Keycloak 2 | Keycloak 26.6 | Вторая реплика сервера авторизации |
| Proxy | Nginx 1.27 | Балансировка запросов между репликами Keycloak |
| Database | PostgreSQL 16 | Хранение данных Keycloak |

### Схема взаимодействия

1. Пользователь открывает frontend-приложение.
2. При необходимости авторизации frontend обращается к BFF.
3. BFF перенаправляет пользователя на страницу авторизации Keycloak.
4. Keycloak выполняет аутентификацию пользователя.
5. После успешной авторизации пользователь возвращается в приложение по callback URL.
6. BFF обрабатывает результат авторизации и управляет пользовательской сессией.
7. Для обращения к Keycloak BFF использует внутренний адрес Nginx proxy.
8. Nginx распределяет запросы между двумя репликами Keycloak.

Все экземпляры Keycloak используют общую базу данных PostgreSQL.

## 3. Используемые технологии

- Docker и Docker Compose — контейнеризация и управление сервисами.
- React — разработка пользовательского интерфейса.
- Node.js и Express — реализация серверной части BFF.
- Keycloak 26.6 — управление пользователями и авторизацией.
- PostgreSQL 16 — хранение данных Keycloak.
- Nginx 1.27 — обратное проксирование и балансировка запросов.

## 4. Требования для запуска

Для запуска проекта необходимы:
- установленный Docker Desktop;
- поддержка Docker Compose;
- доступ к интернету для загрузки Docker-образов;
- свободные порты 8080, 8081 и 5432.

## 5. Запуск проекта

Клонировать репозиторий:

```bash
git clone https://github.com/cyxou-caxap/labs_pcis.git
```

Перейти в каталог второй лабораторной работы:

```bash
cd labs_pcis/lab2-keycloak-ha
```

При наличии файла `.env.example` создать локальный файл `.env` и заполнить необходимые параметры. Реальные пароли и секреты не следует публиковать в репозитории.

Запустить сборку и контейнеры:

```bash
docker compose up -d --build
```

Подтверждение:

<img width="602" height="260" alt="image" src="https://github.com/user-attachments/assets/c8731bac-4329-43e9-a211-479540fd48c5" />


Проверить состояние сервисов:

```bash
docker compose ps
```

Подтверждение:

<img width="706" height="305" alt="image" src="https://github.com/user-attachments/assets/1ac7ac45-200d-4ac1-81b8-0c72b5752503" />


Просмотреть журналы при необходимости:

```bash
docker compose logs -f
```

## 6. Адреса сервисов

| Сервис | Адрес |
|---|---|
| Frontend | http://localhost:8080 |
| Keycloak через Nginx proxy | http://localhost:8081 |
| Keycloak Realm | http://localhost:8081/realms/cloud-demo |
| BFF | Внутренний сервис Docker Compose, порт 3000 |
| PostgreSQL | Внутренний сервис Docker Compose, порт 5432 |

## 7. Настройки Keycloak

В проекте используется Realm `cloud-demo`.

Для интеграции приложения с Keycloak создан клиент `demo-bff`.

Основные параметры взаимодействия:

- Внутренний адрес Keycloak для BFF: `http://proxy`.
- Публичный адрес Keycloak: `http://localhost:8081`.
- Redirect URI: `http://localhost:8080/auth/callback`.
- Идентификатор клиента: `demo-bff`.

Первая реплика Keycloak выполняет импорт конфигурации Realm при первоначальной инициализации. Вторая реплика подключается к той же базе данных и использует общую конфигурацию.

## 8. Проверка работоспособности

### 8.1. Проверка запуска контейнеров

Выполнить:

```bash
docker compose ps
```

Убедиться, что запущены:
- db;
- keycloak1;
- keycloak2;
- proxy;
- backend;
- web.

### 8.2. Проверка доступности Keycloak

Открыть в браузере:

```text
http://localhost:8081/realms/cloud-demo/.well-known/openid-configuration
```

В ответ должен возвращаться JSON с параметрами конфигурации OpenID Connect.

Дополнительно можно проверить доступность каждой реплики из контейнера proxy:

```bash
docker compose exec proxy wget -qO- http://keycloak1:8080/realms/cloud-demo/.well-known/openid-configuration
```

```bash
docker compose exec proxy wget -qO- http://keycloak2:8080/realms/cloud-demo/.well-known/openid-configuration
```

Подтверждение:

<img width="560" height="324" alt="image" src="https://github.com/user-attachments/assets/f585e0c8-9c53-421a-89f1-38b90e5e9fa4" />

<img width="959" height="329" alt="image" src="https://github.com/user-attachments/assets/2be9ec8b-e538-43e5-b451-67806dc62ad3" />

<img width="950" height="129" alt="image" src="https://github.com/user-attachments/assets/69b07a92-d6d9-4c32-8232-5f0ea875a9aa" />




### 8.3. Проверка авторизации пользователя

1. Открыть `http://localhost:8080`.
2. Перейти к авторизации.
3. Выполнить вход с тестовой учетной записью, настроенной в Realm `cloud-demo`.
4. Убедиться, что после успешной авторизации пользователь возвращается в приложение.
5. Проверить получение информации о текущем пользователе через реализованный API BFF.

Подтверждение:

<img width="959" height="494" alt="image" src="https://github.com/user-attachments/assets/d66e3e5f-257e-4216-9093-5b3ca95a703b" />

<img width="959" height="404" alt="image" src="https://github.com/user-attachments/assets/19f7233e-3d2e-4ca7-87e5-3b4527d87e5d" />


### 8.4. Проверка работы при отказе одной реплики Keycloak

Для проверки доступности сервиса авторизации остановить первую реплику:

```bash
docker compose stop keycloak1
```
Подтверждение:

<img width="709" height="76" alt="image" src="https://github.com/user-attachments/assets/334f5182-74d9-4f58-a7fd-7b3c2744271d" />

Проверить доступность конфигурации OpenID Connect через proxy:

```text
http://localhost:8081/realms/cloud-demo/.well-known/openid-configuration
```

Подтверждение: 

<img width="959" height="521" alt="image" src="https://github.com/user-attachments/assets/54be44b0-8569-4405-be5c-08e1564c1173" />

<img width="704" height="197" alt="image" src="https://github.com/user-attachments/assets/c22ab9d9-d793-4a13-81db-fd58b4529825" />

<img width="705" height="216" alt="image" src="https://github.com/user-attachments/assets/2b4d54fd-aa23-410c-99c1-13b8a59ba587" />


Убедиться, что запрос продолжает обрабатываться второй репликой.

Подтверждение повторным входом при отключенном keycloak1:

<img width="959" height="412" alt="image" src="https://github.com/user-attachments/assets/f73232c0-94ce-43e2-886a-8fd56916b19f" />


После проверки восстановить первую реплику:

```bash
docker compose start keycloak1
```

Аналогичную проверку можно выполнить для второй реплики:

```bash
docker compose stop keycloak2
```

Проверяем, отключив keycloak2:

<img width="708" height="316" alt="image" src="https://github.com/user-attachments/assets/e84a13f7-9b0e-46a0-ab4d-a6c4238e7620" />

Вход также прошел успешно:

<img width="959" height="407" alt="image" src="https://github.com/user-attachments/assets/263c980f-b9de-4810-a834-3d907e6126bb" />


После проверки вернуть её:

```bash
docker compose start keycloak2
```

### 8.5. Проверка журналов

Для просмотра журналов Keycloak:

```bash
docker compose logs --tail=100 keycloak1
```

```bash
docker compose logs --tail=100 keycloak2
```

Для просмотра журналов BFF:

```bash
docker compose logs --tail=100 backend
```

## 9. Остановка проекта

Для остановки контейнеров выполнить:

```bash
docker compose down
```

Для остановки контейнеров с удалением томов:

```bash
docker compose down -v
```

Внимание: команда с параметром `-v` удаляет тома Docker, в которых хранятся данные PostgreSQL, включая данные Keycloak.

## 10. Результат выполнения

В результате выполнения лабораторной работы реализовано демонстрационное приложение с авторизацией через Keycloak. Организовано взаимодействие frontend и backend-компонентов по схеме BFF, настроено хранение данных в PostgreSQL и распределение запросов через Nginx между двумя репликами Keycloak.

Проверена доступность обеих реплик, работоспособность пользовательской авторизации и сохранение доступности endpoint OpenID Connect при остановке одной из реплик.

Таким образом, проект демонстрирует применение Keycloak для централизованной авторизации пользователей и использование нескольких экземпляров сервера авторизации для повышения доступности сервиса.
