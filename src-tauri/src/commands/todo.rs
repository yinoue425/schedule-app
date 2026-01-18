use crate::db::DbState;
use crate::models::Todo;
use rusqlite::params;
use tauri::State;

#[tauri::command]
pub fn get_todos_by_date(db: State<'_, DbState>, date: String) -> Result<Vec<Todo>, String> {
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
pub fn create_todo(db: State<'_, DbState>, date: String, content: String) -> Result<i64, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO todos (date, content) VALUES (?, ?)",
        params![date, content],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn.last_insert_rowid())
}

#[tauri::command]
pub fn update_todo(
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
pub fn delete_todo(db: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM todos WHERE id = ?", params![id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn delete_by_date(db: State<'_, DbState>, date: String) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM schedules WHERE date = ?", params![date])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM todos WHERE date = ?", params![date])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use crate::db::init_db;
    use rusqlite::{Connection, params};

    fn setup_test_db() -> Connection {
        let conn = Connection::open_in_memory().expect("Failed to create in-memory database");
        init_db(&conn).expect("Failed to initialize test database");
        conn
    }

    #[test]
    fn test_todo_crud() {
        let conn = setup_test_db();

        // Create
        conn.execute(
            "INSERT INTO todos (date, content) VALUES (?, ?)",
            params!["2024-01-15", "Buy groceries"],
        )
        .unwrap();
        let id = conn.last_insert_rowid();
        assert!(id > 0, "Should return a valid ID");

        // Read
        let mut stmt = conn
            .prepare("SELECT id, date, content, is_completed FROM todos WHERE id = ?")
            .unwrap();
        let todo: (i64, String, String, i32) = stmt
            .query_row(params![id], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?))
            })
            .unwrap();
        assert_eq!(todo.1, "2024-01-15");
        assert_eq!(todo.2, "Buy groceries");
        assert_eq!(todo.3, 0); // Default is_completed

        // Update
        conn.execute(
            "UPDATE todos SET content = ?, is_completed = ? WHERE id = ?",
            params!["Buy groceries and milk", 1, id],
        )
        .unwrap();
        let (updated_content, is_completed): (String, i32) = conn
            .query_row(
                "SELECT content, is_completed FROM todos WHERE id = ?",
                params![id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .unwrap();
        assert_eq!(updated_content, "Buy groceries and milk");
        assert_eq!(is_completed, 1);

        // Delete
        conn.execute("DELETE FROM todos WHERE id = ?", params![id])
            .unwrap();
        let count: i32 = conn
            .query_row("SELECT COUNT(*) FROM todos WHERE id = ?", params![id], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(count, 0);
    }

    #[test]
    fn test_get_todos_by_date() {
        let conn = setup_test_db();

        // Insert test data
        conn.execute(
            "INSERT INTO todos (date, content, sort_order) VALUES (?, ?, ?)",
            params!["2024-01-15", "Task 1", 0],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO todos (date, content, sort_order) VALUES (?, ?, ?)",
            params!["2024-01-15", "Task 2", 1],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO todos (date, content, sort_order) VALUES (?, ?, ?)",
            params!["2024-01-16", "Other Day Task", 0],
        )
        .unwrap();

        // Query by date
        let mut stmt = conn
            .prepare("SELECT id, date, content, is_completed, sort_order FROM todos WHERE date = ? ORDER BY sort_order, id")
            .unwrap();
        let todos: Vec<(i64, String, String, i32, i32)> = stmt
            .query_map(params!["2024-01-15"], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?))
            })
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();

        assert_eq!(todos.len(), 2);
        assert_eq!(todos[0].2, "Task 1");
        assert_eq!(todos[1].2, "Task 2");
    }

    #[test]
    fn test_delete_by_date() {
        let conn = setup_test_db();

        // Insert test data for multiple dates
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Meeting", 540, 600],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO todos (date, content) VALUES (?, ?)",
            params!["2024-01-15", "Task"],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-16", "Other Meeting", 540, 600],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO todos (date, content) VALUES (?, ?)",
            params!["2024-01-16", "Other Task"],
        )
        .unwrap();

        // Delete by date
        let date = "2024-01-15";
        conn.execute("DELETE FROM schedules WHERE date = ?", params![date])
            .unwrap();
        conn.execute("DELETE FROM todos WHERE date = ?", params![date])
            .unwrap();

        // Verify deletion
        let schedule_count: i32 = conn
            .query_row(
                "SELECT COUNT(*) FROM schedules WHERE date = ?",
                params!["2024-01-15"],
                |row| row.get(0),
            )
            .unwrap();
        let todo_count: i32 = conn
            .query_row(
                "SELECT COUNT(*) FROM todos WHERE date = ?",
                params!["2024-01-15"],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(schedule_count, 0);
        assert_eq!(todo_count, 0);

        // Verify other date not affected
        let other_schedule_count: i32 = conn
            .query_row(
                "SELECT COUNT(*) FROM schedules WHERE date = ?",
                params!["2024-01-16"],
                |row| row.get(0),
            )
            .unwrap();
        let other_todo_count: i32 = conn
            .query_row(
                "SELECT COUNT(*) FROM todos WHERE date = ?",
                params!["2024-01-16"],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(other_schedule_count, 1);
        assert_eq!(other_todo_count, 1);
    }

    #[test]
    fn test_todo_default_values() {
        let conn = setup_test_db();

        conn.execute(
            "INSERT INTO todos (date, content) VALUES (?, ?)",
            params!["2024-01-15", "New Task"],
        )
        .unwrap();
        let id = conn.last_insert_rowid();

        let (is_completed, sort_order): (i32, i32) = conn
            .query_row(
                "SELECT is_completed, sort_order FROM todos WHERE id = ?",
                params![id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .unwrap();

        assert_eq!(is_completed, 0, "Default is_completed should be 0");
        assert_eq!(sort_order, 0, "Default sort_order should be 0");
    }
}
