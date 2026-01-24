use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Schedule {
    pub id: i64,
    pub date: String,
    pub title: String,
    pub start_time: i32,
    pub end_time: i32,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}
