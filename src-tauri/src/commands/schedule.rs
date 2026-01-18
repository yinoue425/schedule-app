use crate::db::DbState;
use crate::models::Schedule;
use rusqlite::params;
use tauri::State;

#[tauri::command]
pub fn get_schedules_by_date(db: State<'_, DbState>, date: String) -> Result<Vec<Schedule>, String> {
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
pub fn create_schedule(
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
pub fn update_schedule(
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
pub fn delete_schedule(db: State<'_, DbState>, id: i64) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM schedules WHERE id = ?", params![id])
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
    fn test_init_db_creates_tables() {
        let conn = setup_test_db();

        // Check schedules table exists
        let mut stmt = conn
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='schedules'")
            .unwrap();
        let exists: bool = stmt.exists([]).unwrap();
        assert!(exists, "schedules table should exist");

        // Check todos table exists
        let mut stmt = conn
            .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='todos'")
            .unwrap();
        let exists: bool = stmt.exists([]).unwrap();
        assert!(exists, "todos table should exist");
    }

    #[test]
    fn test_schedule_crud() {
        let conn = setup_test_db();

        // Create
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Morning Meeting", 540, 600],
        )
        .unwrap();
        let id = conn.last_insert_rowid();
        assert!(id > 0, "Should return a valid ID");

        // Read
        let mut stmt = conn
            .prepare("SELECT id, date, title, start_time, end_time FROM schedules WHERE id = ?")
            .unwrap();
        let schedule: (i64, String, String, i32, i32) = stmt
            .query_row(params![id], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?))
            })
            .unwrap();
        assert_eq!(schedule.1, "2024-01-15");
        assert_eq!(schedule.2, "Morning Meeting");
        assert_eq!(schedule.3, 540);
        assert_eq!(schedule.4, 600);

        // Update
        conn.execute(
            "UPDATE schedules SET title = ?, start_time = ?, end_time = ? WHERE id = ?",
            params!["Updated Meeting", 600, 660, id],
        )
        .unwrap();
        let updated_title: String = conn
            .query_row("SELECT title FROM schedules WHERE id = ?", params![id], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(updated_title, "Updated Meeting");

        // Delete
        conn.execute("DELETE FROM schedules WHERE id = ?", params![id])
            .unwrap();
        let count: i32 = conn
            .query_row("SELECT COUNT(*) FROM schedules WHERE id = ?", params![id], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(count, 0);
    }

    #[test]
    fn test_get_schedules_by_date() {
        let conn = setup_test_db();

        // Insert test data
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Meeting 1", 540, 600],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Meeting 2", 660, 720],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-16", "Other Day", 540, 600],
        )
        .unwrap();

        // Query by date
        let mut stmt = conn
            .prepare("SELECT id, date, title, start_time, end_time FROM schedules WHERE date = ? ORDER BY start_time")
            .unwrap();
        let schedules: Vec<(i64, String, String, i32, i32)> = stmt
            .query_map(params!["2024-01-15"], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?))
            })
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();

        assert_eq!(schedules.len(), 2);
        assert_eq!(schedules[0].2, "Meeting 1");
        assert_eq!(schedules[1].2, "Meeting 2");
    }

    #[test]
    fn test_schedule_time_ordering() {
        let conn = setup_test_db();

        // Insert in non-sequential order
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Late Meeting", 900, 960],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Early Meeting", 480, 540],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Mid Meeting", 660, 720],
        )
        .unwrap();

        // Query should return ordered by start_time
        let mut stmt = conn
            .prepare("SELECT title FROM schedules WHERE date = ? ORDER BY start_time")
            .unwrap();
        let titles: Vec<String> = stmt
            .query_map(params!["2024-01-15"], |row| row.get(0))
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();

        assert_eq!(titles, vec!["Early Meeting", "Mid Meeting", "Late Meeting"]);
    }

    #[test]
    fn test_timestamps() {
        let conn = setup_test_db();

        conn.execute(
            "INSERT INTO schedules (date, title, start_time, end_time) VALUES (?, ?, ?, ?)",
            params!["2024-01-15", "Meeting", 540, 600],
        )
        .unwrap();
        let id = conn.last_insert_rowid();

        let (created_at, updated_at): (Option<String>, Option<String>) = conn
            .query_row(
                "SELECT created_at, updated_at FROM schedules WHERE id = ?",
                params![id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .unwrap();

        assert!(created_at.is_some(), "created_at should be set");
        assert!(updated_at.is_some(), "updated_at should be set");
    }
}
