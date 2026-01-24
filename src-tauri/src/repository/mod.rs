#[cfg_attr(feature = "mock-db", allow(dead_code))]
mod sqlite;
#[cfg(feature = "mock-db")]
mod mock;

use crate::models::{Schedule, Todo};

#[cfg_attr(feature = "mock-db", allow(unused_imports))]
pub use sqlite::SqliteRepository;
#[cfg(feature = "mock-db")]
pub use mock::MockRepository;

/// Repository trait for database operations
/// This allows switching between real DB and mock implementations
pub trait Repository: Send + Sync {
    // Schedule operations
    fn get_schedules_by_date(&self, date: &str) -> Result<Vec<Schedule>, String>;
    fn create_schedule(&self, date: &str, title: &str, start_time: i32, end_time: i32) -> Result<i64, String>;
    fn update_schedule(&self, id: i64, title: &str, start_time: i32, end_time: i32) -> Result<(), String>;
    fn delete_schedule(&self, id: i64) -> Result<(), String>;

    // Todo operations
    fn get_todos_by_date(&self, date: &str) -> Result<Vec<Todo>, String>;
    fn create_todo(&self, date: &str, content: &str) -> Result<i64, String>;
    fn update_todo(&self, id: i64, content: &str, is_completed: i32) -> Result<(), String>;
    fn delete_todo(&self, id: i64) -> Result<(), String>;

    // Batch operations
    fn delete_by_date(&self, date: &str) -> Result<(), String>;
}

/// Wrapper for the repository that can be managed by Tauri
pub struct RepositoryState(pub Box<dyn Repository>);
