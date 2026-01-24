use super::Repository;
use crate::models::{Schedule, Todo};
use rusqlite::{params, Connection};
use std::sync::Mutex;

pub struct SqliteRepository {
    conn: Mutex<Connection>,
}

impl SqliteRepository {
    pub fn new(conn: Connection) -> Self {
        Self {
            conn: Mutex::new(conn),
        }
    }

    pub fn init_tables(conn: &Connection) -> Result<(), rusqlite::Error> {
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS schedules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                title TEXT NOT NULL,
                start_time INTEGER NOT NULL,
                end_time INTEGER NOT NULL,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date);

            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                content TEXT NOT NULL,
                is_completed INTEGER DEFAULT 0,
                sort_order INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_todos_date ON todos(date);
            "#,
        )?;
        Ok(())
    }
}

impl Repository for SqliteRepository {
    fn get_schedules_by_date(&self, date: &str) -> Result<Vec<Schedule>, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare("SELECT id, date, title, start_time, end_time, created_at, updated_at FROM schedules WHERE date = ? ORDER BY start_time")
            .map_err(|e| e.to_string())?;

        let schedules = stmt
            .query_map(params![date], |row| {
                Ok(Schedule {
                    id: row.get(0)?,
                    date: row.get(1)?,
                    title: row.get(2)?,
                    start_time: row.get(3)?,
                    end_time: row.get(4)?,
                    created_at: row.get(5)?,
                    updated_at: row.get(6)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(schedules)
    }

    fn create_schedule(&self, date: &str, title: &str, start_time: i32, end_time: i32) -> Result<i64, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params![date, title, start_time, end_time],
        )
        .map_err(|e| e.to_string())?;

        Ok(conn.last_insert_rowid())
    }

    fn update_schedule(&self, id: i64, title: &str, start_time: i32, end_time: i32) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE schedules SET title = ?, start_time = ?, end_time = ?, updated_at = datetime('now') WHERE id = ?",
            params![title, start_time, end_time, id],
        )
        .map_err(|e| e.to_string())?;

        Ok(())
    }

    fn delete_schedule(&self, id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM schedules WHERE id = ?", params![id])
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    fn get_todos_by_date(&self, date: &str) -> Result<Vec<Todo>, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare("SELECT id, date, content, is_completed, sort_order, created_at, updated_at FROM todos WHERE date = ? ORDER BY sort_order, id")
            .map_err(|e| e.to_string())?;

        let todos = stmt
            .query_map(params![date], |row| {
                Ok(Todo {
                    id: row.get(0)?,
                    date: row.get(1)?,
                    content: row.get(2)?,
                    is_completed: row.get(3)?,
                    sort_order: row.get(4)?,
                    created_at: row.get(5)?,
                    updated_at: row.get(6)?,
                })
            })
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        Ok(todos)
    }

    fn create_todo(&self, date: &str, content: &str) -> Result<i64, String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO todos (date, content) VALUES (?, ?)",
            params![date, content],
        )
        .map_err(|e| e.to_string())?;

        Ok(conn.last_insert_rowid())
    }

    fn update_todo(&self, id: i64, content: &str, is_completed: i32) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute(
            "UPDATE todos SET content = ?, is_completed = ?, updated_at = datetime('now') WHERE id = ?",
            params![content, is_completed, id],
        )
        .map_err(|e| e.to_string())?;

        Ok(())
    }

    fn delete_todo(&self, id: i64) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM todos WHERE id = ?", params![id])
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    fn delete_by_date(&self, date: &str) -> Result<(), String> {
        let conn = self.conn.lock().map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM schedules WHERE date = ?", params![date])
            .map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM todos WHERE date = ?", params![date])
            .map_err(|e| e.to_string())?;

        Ok(())
    }
}
