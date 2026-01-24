use crate::models::Schedule;
use crate::repository::RepositoryState;
use tauri::State;

#[tauri::command]
pub fn get_schedules_by_date(repo: State<'_, RepositoryState>, date: String) -> Result<Vec<Schedule>, String> {
    repo.0.get_schedules_by_date(&date)
}

#[tauri::command]
pub fn create_schedule(
    repo: State<'_, RepositoryState>,
    date: String,
    title: String,
    start_time: i32,
    end_time: i32,
) -> Result<i64, String> {
    repo.0.create_schedule(&date, &title, start_time, end_time)
}

#[tauri::command]
pub fn update_schedule(
    repo: State<'_, RepositoryState>,
    id: i64,
    title: String,
    start_time: i32,
    end_time: i32,
) -> Result<(), String> {
    repo.0.update_schedule(id, &title, start_time, end_time)
}

#[tauri::command]
pub fn delete_schedule(repo: State<'_, RepositoryState>, id: i64) -> Result<(), String> {
    repo.0.delete_schedule(id)
}

#[cfg(test)]
mod tests {
    use crate::repository::SqliteRepository;
    use rusqlite::Connection;

    fn setup_test_repo() -> SqliteRepository {
        let conn = Connection::open_in_memory().expect("Failed to create in-memory database");
        SqliteRepository::init_tables(&conn).expect("Failed to initialize test database");
        SqliteRepository::new(conn)
    }

    #[test]
    fn test_schedule_crud_via_repository() {
        use crate::repository::Repository;
        let repo = setup_test_repo();

        // Create
        let id = repo.create_schedule("2024-01-15", "Morning Meeting", 540, 600).unwrap();
        assert!(id > 0);

        // Read
        let schedules = repo.get_schedules_by_date("2024-01-15").unwrap();
        assert_eq!(schedules.len(), 1);
        assert_eq!(schedules[0].title, "Morning Meeting");

        // Update
        repo.update_schedule(id, "Updated Meeting", 600, 660).unwrap();
        let schedules = repo.get_schedules_by_date("2024-01-15").unwrap();
        assert_eq!(schedules[0].title, "Updated Meeting");

        // Delete
        repo.delete_schedule(id).unwrap();
        let schedules = repo.get_schedules_by_date("2024-01-15").unwrap();
        assert!(schedules.is_empty());
    }

    #[test]
    fn test_schedule_ordering() {
        use crate::repository::Repository;
        let repo = setup_test_repo();

        repo.create_schedule("2024-01-15", "Late", 900, 960).unwrap();
        repo.create_schedule("2024-01-15", "Early", 480, 540).unwrap();
        repo.create_schedule("2024-01-15", "Mid", 660, 720).unwrap();

        let schedules = repo.get_schedules_by_date("2024-01-15").unwrap();
        assert_eq!(schedules[0].title, "Early");
        assert_eq!(schedules[1].title, "Mid");
        assert_eq!(schedules[2].title, "Late");
    }
}
