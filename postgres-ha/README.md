# Лабораторная работа №1. Отказоустойчивость PostgreSQL

## 1. Описание проекта

Проект представляет собой демонстрационный стенд для изучения механизмов обеспечения высокой доступности PostgreSQL.

В основе решения лежит кластер PostgreSQL, управляемый Patroni. Для координации узлов используется распределённое хранилище etcd, а HAProxy обеспечивает маршрутизацию подключений к текущему основному узлу.

Дополнительно реализовано веб-приложение с пользовательским интерфейсом и серверной частью, взаимодействующей с базой данных.

## 2. Архитектура

Используемые компоненты:

| Компонент | Назначение |
|---|---|
| React | Пользовательский интерфейс |
| Nginx | Публикация frontend |
| Node.js / Express | Backend for Frontend (BFF) |
| PostgreSQL 16 (Spilo) | Хранение данных |
| Patroni | Управление ролями узлов и переключением Primary |
| etcd 3.5 | Хранение состояния кластера и координация |
| HAProxy 3.0 | Маршрутизация подключений к Primary |

Кластер включает три узла PostgreSQL (`pg1`, `pg2`, `pg3`) и три узла etcd (`etcd1`, `etcd2`, `etcd3`).

Patroni контролирует состояние экземпляров PostgreSQL и обеспечивает управление ролями. HAProxy направляет подключения к актуальному основному узлу.

Все компоненты запускаются в Docker Compose.

## 3. Требования

Для запуска необходимы:

- Docker Desktop;
- Docker Compose;
- Git.

## 4. Запуск проекта

Клонировать репозиторий:

```bash
git clone https://github.com/cyxou-caxap/labs_pcis.git
```

Перейти в директорию первой лабораторной работы:

```bash
cd labs_pcis/lab1-postgres-ha
```

Создать файл `.env` на основе `.env.example` и заполнить необходимые параметры подключения и пароли.

Запустить стенд:

```bash
docker compose up -d --build
```

Проверить состояние контейнеров:

```bash
docker compose ps
```

Просмотреть журналы работы компонентов:

```bash
docker compose logs -f
```

## 5. Проверка работоспособности

### 5.1. Проверка контейнеров

```bash
docker compose ps
```

В списке должны присутствовать сервисы:

- `etcd1`, `etcd2`, `etcd3`;
- `pg1`, `pg2`, `pg3`;
- `haproxy`;
- `api`;
- `web`.

Подтверждение:

<img width="609" height="354" alt="image" src="https://github.com/user-attachments/assets/aef5c7b2-af3c-4cd9-bcde-73b33100d919" />

### 5.2. Проверка состояния Patroni

Для просмотра состояния узлов можно использовать:

```bash
docker compose exec pg1 patronictl list
```

Подтверждение:

<img width="476" height="136" alt="image" src="https://github.com/user-attachments/assets/34df655f-33dd-4836-84f0-7558d46162fc" />

В таблице состояния кластера должен определяться один узел с ролью `Leader` и остальные узлы с ролью `Replica`.

### 5.3. Проверка HAProxy

Статистика HAProxy доступна по адресу:

http://localhost:8404

Порт PostgreSQL через HAProxy:

```text
localhost:5432
```

Подтверждение:

<img width="954" height="421" alt="image" src="https://github.com/user-attachments/assets/56b8b5be-0883-4654-8553-f059ee5b7753" />


### 5.4. Проверка приложения

Frontend:

http://localhost:8080

Подтверждение:

<img width="959" height="524" alt="image" src="https://github.com/user-attachments/assets/f97c11f2-590b-41f6-ab67-ef551dbc5c68" />


API доступен через внутреннюю сеть Docker Compose. Проверка его работы выполняется по журналам:

```bash
docker compose logs --tail=100 api
```
Подтверждение:

<img width="448" height="164" alt="image" src="https://github.com/user-attachments/assets/aa68fac9-dff2-443e-8e52-98f5069bb039" />

Необходимо убедиться, что API успешно устанавливает соединение с базой данных и выполняет запросы.

## 6. Проверка отказоустойчивости

Для проверки автоматического переключения можно смоделировать отказ текущего основного узла.

Сначала определить текущий Primary:

```bash
docker compose exec pg1 patronictl list
```

Подтверждение:

<img width="489" height="149" alt="image" src="https://github.com/user-attachments/assets/2d4b9a9c-113c-49f0-a23f-7fb6c011b069" />


После определения ведущего узла остановить соответствующий контейнер. Например, если Primary — `pg1`:

```bash
docker compose stop pg1
```

Подтверждение:

<img width="616" height="71" alt="image" src="https://github.com/user-attachments/assets/778a4874-ec22-4594-8bcb-e7aafd3ea7c1" />

Проверить состояние кластера:

```bash
docker compose exec pg2 patronictl list
```

Подтверждение:

<img width="614" height="117" alt="image" src="https://github.com/user-attachments/assets/66b9462b-1e3d-49d8-b81d-36594798b2e6" />

<img width="957" height="424" alt="image" src="https://github.com/user-attachments/assets/cb80c65f-97b9-4149-9510-ea0772871ddb" />

<img width="575" height="438" alt="image" src="https://github.com/user-attachments/assets/8244979c-242f-4c2f-9d9e-1ac3c097ee4a" />



При корректной работе Patroni один из оставшихся узлов должен получить роль `Leader`.

После переключения необходимо проверить:

- доступность PostgreSQL через HAProxy;
- возможность выполнения операций записи;
- доступность API;
- сохранность ранее записанных данных.

Проверка записи:

<img width="532" height="448" alt="image" src="https://github.com/user-attachments/assets/e9c5d8df-6ecf-46ac-ad81-f864e1bd9362" />

Отключаем pg3, новый лидер - pg2, добавляем запись

Подтверждение:

<img width="596" height="320" alt="image" src="https://github.com/user-attachments/assets/01763a75-61a4-40fc-86ec-384f55db5c9b" />

<img width="959" height="443" alt="image" src="https://github.com/user-attachments/assets/83e36b0d-f301-4ba5-8bae-ee22ed0db341" />

<img width="959" height="514" alt="image" src="https://github.com/user-attachments/assets/06f43ace-55a6-4077-b02a-f3027f2d8c9b" />



Восстановить остановленный узел:

```bash
docker compose start pg1
```

Подтверждение:

<img width="598" height="301" alt="image" src="https://github.com/user-attachments/assets/553c337c-a364-4459-908d-be91c2fd129a" />

После восстановления проверить, что узел вернулся в состав кластера в качестве реплики.



## 7. Остановка проекта

Остановить контейнеры:

```bash
docker compose down
```

Для остановки с удалением томов и данных используется:

```bash
docker compose down -v
```

Последнюю команду следует применять только при необходимости полного сброса стенда.

## 8. Результат

В рамках лабораторной работы разработан демонстрационный стенд отказоустойчивой инфраструктуры PostgreSQL с использованием Patroni, etcd и HAProxy.

Решение позволяет изучать управление ролями узлов, потоковую репликацию, маршрутизацию подключений и автоматическое переключение основного узла при отказе.
