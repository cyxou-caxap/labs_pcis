
import express from "express";
import pg from "pg";

const app = express();
app.use(express.json());

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000
});

// Не даём разрыву простаивающего соединения
// завершить весь процесс Node.js.
pool.on("error", (err) => {
  console.error("Ошибка неактивного соединения PostgreSQL:", err.message);
});

let schemaReady = false;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Создаём таблицу с повторными попытками.
// Если HAProxy временно направил запрос не на ведущий узел,
// приложение не завершится, а попробует снова.
async function initializeSchema() {
  while (!schemaReady) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS notes (
          id BIGSERIAL PRIMARY KEY,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `);

      schemaReady = true;
      console.log("Таблица notes доступна.");
    } catch (err) {
      console.error("Не удалось подготовить таблицу:", err.message);
      console.log("Повторная попытка через 3 секунды...");
      await sleep(3000);
    }
  }
}

app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        now() AS time,
        pg_is_in_recovery() AS replica
    `);

    res.json({
      ok: true,
      schemaReady,
      ...result.rows[0]
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      error: err.message
    });
  }
});

app.get("/api/notes", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, body, created_at
      FROM notes
      ORDER BY id DESC
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

app.post("/api/notes", async (req, res) => {
  const body = String(req.body.body || "").trim();

  if (!body) {
    return res.status(400).json({ error: "body required" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO notes(body) VALUES($1) RETURNING *",
      [body]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

app.listen(3000, "0.0.0.0", () => {
  console.log("API listening on port 3000");
  initializeSchema();
});
