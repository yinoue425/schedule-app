use super::Repository;
use crate::models::{Schedule, Todo};
use std::sync::Mutex;

/// In-memory mock repository for E2E testing
/// - No persistence
/// - Thread-safe with Mutex
/// - Minimal implementation for E2E scenarios
pub struct MockRepository {
    schedules: Mutex<Vec<Schedule>>,
    todos: Mutex<Vec<Todo>>,
    next_schedule_id: Mutex<i64>,
    next_todo_id: Mutex<i64>,
}

impl MockRepository {
    pub fn new() -> Self {
        Self {
            schedules: Mutex::new(Vec::new()),
            todos: Mutex::new(Vec::new()),
            next_schedule_id: Mutex::new(1),
            next_todo_id: Mutex::new(1),
        }
    }

    fn now_string() -> String {
        // Simple timestamp for mock data
        chrono::Utc::now().format("%Y-%m-%d %H:%M:%S").to_string()
    }
}

impl Default for MockRepository {
    fn default() -> Self {
        Self::new()
    }
}

impl Repository for MockRepository {
    fn get_schedules_by_date(&self, date: &str) -> Result<Vec<Schedule>, String> {
        let schedules = self.schedules.lock().map_err(|e| e.to_string())?;
        let mut result: Vec<Schedule> = schedules
            .iter()
            .filter(|s| s.date == date)
            .cloned()
            .collect();
        result.sort_by_key(|s| s.start_time);
        Ok(result)
    }

    fn create_schedule(&self, date: &str, title: &str, start_time: i32, end_time: i32) -> Result<i64, String> {
        let mut schedules = self.schedules.lock().map_err(|e| e.to_string())?;
        let mut next_id = self.next_schedule_id.lock().map_err(|e| e.to_string())?;

        let id = *next_id;
        *next_id += 1;

        let now = Self::now_string();
        schedules.push(Schedule {
            id,
            date: date.to_string(),
            title: title.to_string(),
            start_time,
            end_time,
            created_at: Some(now.clone()),
            updated_at: Some(now),
        });

        Ok(id)
    }

    fn update_schedule(&self, id: i64, title: &str, start_time: i32, end_time: i32) -> Result<(), String> {
        let mut schedules = self.schedules.lock().map_err(|e| e.to_string())?;

        if let Some(schedule) = schedules.iter_mut().find(|s| s.id == id) {
            schedule.title = title.to_string();
            schedule.start_time = start_time;
            schedule.end_time = end_time;
            schedule.updated_at = Some(Self::now_string());
        }

        Ok(())
    }

    fn delete_schedule(&self, id: i64) -> Result<(), String> {
        let mut schedules = self.schedules.lock().map_err(|e| e.to_string())?;
        schedules.retain(|s| s.id != id);
        Ok(())
    }

    fn get_todos_by_date(&self, date: &str) -> Result<Vec<Todo>, String> {
        let todos = self.todos.lock().map_err(|e| e.to_string())?;
        let mut result: Vec<Todo> = todos
            .iter()
            .filter(|t| t.date == date)
            .cloned()
            .collect();
        result.sort_by(|a, b| a.sort_order.cmp(&b.sort_order).then(a.id.cmp(&b.id)));
        Ok(result)
    }

    fn create_todo(&self, date: &str, content: &str) -> Result<i64, String> {
        let mut todos = self.todos.lock().map_err(|e| e.to_string())?;
        let mut next_id = self.next_todo_id.lock().map_err(|e| e.to_string())?;

        let id = *next_id;
        *next_id += 1;

        // Calculate next sort_order for this date
        let max_sort_order = todos
            .iter()
            .filter(|t| t.date == date)
            .map(|t| t.sort_order)
            .max()
            .unwrap_or(-1);

        let now = Self::now_string();
        todos.push(Todo {
            id,
            date: date.to_string(),
            content: content.to_string(),
            is_completed: 0,
            sort_order: max_sort_order + 1,
            created_at: Some(now.clone()),
            updated_at: Some(now),
        });

        Ok(id)
    }

    fn update_todo(&self, id: i64, content: &str, is_completed: i32) -> Result<(), String> {
        let mut todos = self.todos.lock().map_err(|e| e.to_string())?;

        if let Some(todo) = todos.iter_mut().find(|t| t.id == id) {
            todo.content = content.to_string();
            todo.is_completed = is_completed;
            todo.updated_at = Some(Self::now_string());
        }

        Ok(())
    }

    fn delete_todo(&self, id: i64) -> Result<(), String> {
        let mut todos = self.todos.lock().map_err(|e| e.to_string())?;
        todos.retain(|t| t.id != id);
        Ok(())
    }

    fn delete_by_date(&self, date: &str) -> Result<(), String> {
        {
            let mut schedules = self.schedules.lock().map_err(|e| e.to_string())?;
            schedules.retain(|s| s.date != date);
        }
        {
            let mut todos = self.todos.lock().map_err(|e| e.to_string())?;
            todos.retain(|t| t.date != date);
        }
        Ok(())
    }
}

