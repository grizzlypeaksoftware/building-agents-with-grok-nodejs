// Chapter 6 — Building Real Tools
// SQLite database tools: read-only query, guarded write, list tables.
// Requires `better-sqlite3` (already in package.json).

import Database from "better-sqlite3";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";

const DB_PATH = resolve("./agent-workspace/agent.db");
let db;

function getDb() {
  if (!db) {
    mkdirSync(resolve("./agent-workspace"), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
  }
  return db;
}

export const queryDatabaseTool = {
  type: "function",
  function: {
    name: "query_database",
    description:
      "Execute a read-only SQL query against the SQLite database. Returns rows as JSON. Only SELECT statements are allowed.",
    parameters: {
      type: "object",
      properties: {
        sql: {
          type: "string",
          description: "A SELECT SQL query, e.g. 'SELECT * FROM users WHERE age > 30 LIMIT 10'",
        },
      },
      required: ["sql"],
    },
  },
};

export const executeSqlTool = {
  type: "function",
  function: {
    name: "execute_sql",
    description:
      "Execute a write SQL statement (INSERT, UPDATE, DELETE, CREATE TABLE). Returns the number of rows affected.",
    parameters: {
      type: "object",
      properties: {
        sql: {
          type: "string",
          description:
            "SQL statement to execute, e.g. 'INSERT INTO notes (title, content) VALUES (?, ?)'",
        },
        params: {
          type: "array",
          items: { type: "string" },
          description: "Parameters for prepared statement placeholders (?). Pass values in order.",
        },
      },
      required: ["sql"],
    },
  },
};

export const listTablesTool = {
  type: "function",
  function: {
    name: "list_tables",
    description: "List all tables in the database with their column definitions.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
};

export function handleQueryDatabase({ sql }) {
  const trimmed = sql.trim().toUpperCase();
  if (!trimmed.startsWith("SELECT") && !trimmed.startsWith("WITH")) {
    return { error: "Only SELECT queries are allowed. Use execute_sql for write operations." };
  }

  try {
    const database = getDb();
    const rows = database.prepare(sql).all();
    return {
      rows,
      rowCount: rows.length,
      columns: rows.length > 0 ? Object.keys(rows[0]) : [],
    };
  } catch (err) {
    return { error: `Query failed: ${err.message}` };
  }
}

export function handleExecuteSql({ sql, params = [] }) {
  const trimmed = sql.trim().toUpperCase();

  const blocked = ["DROP DATABASE", "DROP TABLE", "TRUNCATE", "ALTER TABLE"];
  for (const keyword of blocked) {
    if (trimmed.includes(keyword)) {
      return { error: `Operation not allowed: ${keyword}` };
    }
  }

  try {
    const database = getDb();
    const result = database.prepare(sql).run(...params);
    return {
      changes: result.changes,
      lastInsertRowid: Number(result.lastInsertRowid),
    };
  } catch (err) {
    return { error: `Execution failed: ${err.message}` };
  }
}

export function handleListTables() {
  try {
    const database = getDb();
    const tables = database
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all();

    const result = tables.map((table) => {
      const columns = database.prepare(`PRAGMA table_info(${table.name})`).all();
      return {
        name: table.name,
        columns: columns.map((col) => ({
          name: col.name,
          type: col.type,
          nullable: !col.notnull,
          primaryKey: !!col.pk,
        })),
      };
    });

    return { tables: result, count: result.length };
  } catch (err) {
    return { error: `Failed to list tables: ${err.message}` };
  }
}
