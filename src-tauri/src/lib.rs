mod commands;
mod models;
mod repository;

use repository::RepositoryState;

#[cfg(feature = "mock-db")]
use repository::MockRepository;

#[cfg(not(feature = "mock-db"))]
use {repository::SqliteRepository, rusqlite::Connection};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            use tauri::Manager;

            // Choose repository based on feature flag
            #[cfg(feature = "mock-db")]
            let repo: Box<dyn repository::Repository> = {
                println!("🧪 Running with MockRepository (E2E mode)");
                Box::new(MockRepository::new())
            };

            #[cfg(not(feature = "mock-db"))]
            let repo: Box<dyn repository::Repository> = {
                // Get app data directory for database
                let app_data_dir = app
                    .path()
                    .app_data_dir()
                    .unwrap_or_else(|_| std::path::PathBuf::from("."));
                std::fs::create_dir_all(&app_data_dir).ok();

                let db_path = app_data_dir.join("schedule.db");
                let conn = Connection::open(&db_path).expect("Failed to open database");

                SqliteRepository::init_tables(&conn).expect("Failed to initialize database");

                Box::new(SqliteRepository::new(conn))
            };

            app.manage(RepositoryState(repo));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::schedule::get_schedules_by_date,
            commands::schedule::create_schedule,
            commands::schedule::update_schedule,
            commands::schedule::delete_schedule,
            commands::todo::get_todos_by_date,
            commands::todo::create_todo,
            commands::todo::update_todo,
            commands::todo::delete_todo,
            commands::todo::delete_by_date,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
