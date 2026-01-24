use crate::models::Todo;
use crate::repository::RepositoryState;
use tauri::State;

#[tauri::command]
pub fn get_todos_by_date(repo: State<'_, RepositoryState>, date: String) -> Result<Vec<Todo>, String> {
    repo.0.get_todos_by_date(&date)
}

#[tauri::command]
pub fn create_todo(repo: State<'_, RepositoryState>, date: String, content: String) -> Result<i64, String> {
    repo.0.create_todo(&date, &content)
}

#[tauri::command]
pub fn update_todo(
    repo: State<'_, RepositoryState>,
    id: i64,
    content: String,
    is_completed: i32,
) -> Result<(), String> {
    repo.0.update_todo(id, &content, is_completed)
}

#[tauri::command]
pub fn delete_todo(repo: State<'_, RepositoryState>, id: i64) -> Result<(), String> {
    repo.0.delete_todo(id)
}

#[tauri::command]
pub fn delete_by_date(repo: State<'_, RepositoryState>, date: String) -> Result<(), String> {
    repo.0.delete_by_date(&date)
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
    fn test_todo_crud_via_repository() {
        use crate::repository::Repository;
        let repo = setup_test_repo();

        // Create
        let id = repo.create_todo("2024-01-15", "Buy groceries").unwrap();
        assert!(id > 0);

        // Read
        let todos = repo.get_todos_by_date("2024-01-15").unwrap();
        assert_eq!(todos.len(), 1);
        assert_eq!(todos[0].content, "Buy groceries");
        assert_eq!(todos[0].is_completed, 0);

        // Update
        repo.update_todo(id, "Buy groceries and milk", 1).unwrap();
        let todos = repo.get_todos_by_date("2024-01-15").unwrap();
        assert_eq!(todos[0].content, "Buy groceries and milk");
        assert_eq!(todos[0].is_completed, 1);

        // Delete
        repo.delete_todo(id).unwrap();
        let todos = repo.get_todos_by_date("2024-01-15").unwrap();
        assert!(todos.is_empty());
    }

    #[test]
    fn test_delete_by_date_via_repository() {
        use crate::repository::Repository;
        let repo = setup_test_repo();

        // Create data for two dates
        repo.create_schedule("2024-01-15", "Meeting", 540, 600).unwrap();
        repo.create_todo("2024-01-15", "Task").unwrap();
        repo.create_schedule("2024-01-16", "Other Meeting", 540, 600).unwrap();
        repo.create_todo("2024-01-16", "Other Task").unwrap();

        // Delete by date
        repo.delete_by_date("2024-01-15").unwrap();

        // Verify deletion
        let schedules = repo.get_schedules_by_date("2024-01-15").unwrap();
        let todos = repo.get_todos_by_date("2024-01-15").unwrap();
        assert!(schedules.is_empty());
        assert!(todos.is_empty());

        // Verify other date not affected
        let other_schedules = repo.get_schedules_by_date("2024-01-16").unwrap();
        let other_todos = repo.get_todos_by_date("2024-01-16").unwrap();
        assert_eq!(other_schedules.len(), 1);
        assert_eq!(other_todos.len(), 1);
    }
}
