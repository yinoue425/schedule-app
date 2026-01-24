use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Todo {
    pub id: i64,
    pub date: String,
    pub content: String,
    pub is_completed: i32,
    pub sort_order: i32,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}
