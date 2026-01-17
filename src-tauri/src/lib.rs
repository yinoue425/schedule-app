use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

// Database state
struct DbState(Mutex<Connection>);

// Types
#[derive(Debug, Serialize, Deserialize)]
pub struct Schedule {
    pub id: i64,
    pub date: String,
    pub title: String,
    pub start_time: i32,
    pub end_time: i32,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Todo {
    pub id: i64,
    pub date: String,
    pub content: String,
    pub is_completed: i32,
    pub sort_order: i32,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

// Initialize database with migrations
fn init_db(conn: &Connection) -> Result<(), rusqlite::Error> {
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

// Schedule commands
#[tauri::command]
fn get_schedules_by_date(db: State<'_, DbState>, date: String) -> Result<Vec<Schedule>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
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

#[tauri::command]
fn create_schedule(
    db: State<'_, DbState>,
    date: String,
    title: String,
    start_time: i32,
    end_time: i32,
) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
        params![date, title, start_time, end_time],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_schedule(
    db: State<'_, DbState>,
    id: i64,
    title: String,
    start_time: i32,
    end_time: i32,
) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE schedules SET title = ?, start_time = ?, end_time = ?, updated_at = datetime('now') WHERE id = ?",
        params![title, start_time, end_time, id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn delete_schedule(db: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM schedules WHERE id = ?", params![id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

// Todo commands
#[tauri::command]
fn get_todos_by_date(db: State<'_, DbState>, date: String) -> Result<Vec<Todo>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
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

#[tauri::command]
fn create_todo(db: State<'_, DbState>, date: String, content: String) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO todos (date, content) VALUES (?, ?)",
        params![date, content],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn.last_insert_rowid())
}

#[tauri::command]
fn update_todo(
    db: State<'_, DbState>,
    id: i64,
    content: String,
    is_completed: i32,
) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE todos SET content = ?, is_completed = ?, updated_at = datetime('now') WHERE id = ?",
        params![content, is_completed, id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
fn delete_todo(db: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM todos WHERE id = ?", params![id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

// Delete all data for a specific date
#[tauri::command]
fn delete_by_date(db: State<'_, DbState>, date: String) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM schedules WHERE date = ?", params![date])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM todos WHERE date = ?", params![date])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            use tauri::Manager;

            // Get app data directory for database
            let app_data_dir = app.path().app_data_dir()
                .unwrap_or_else(|_| std::path::PathBuf::from("."));
            std::fs::create_dir_all(&app_data_dir).ok();

            let db_path = app_data_dir.join("schedule.db");
            let conn = Connection::open(&db_path).expect("Failed to open database");

            init_db(&conn).expect("Failed to initialize database");

            app.manage(DbState(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_schedules_by_date,
            create_schedule,
            update_schedule,
            delete_schedule,
            get_todos_by_date,
            create_todo,
            update_todo,
            delete_todo,
            delete_by_date,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
