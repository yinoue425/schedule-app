import { invoke } from "@tauri-apps/api/core";
import type { Schedule, Todo } from "../types";

// Schedule operations
export async function getSchedulesByDate(date: string): Promise<Schedule[]> {
  return invoke("get_schedules_by_date", { date });
}

export async function createSchedule(
  date: string,
  title: string,
  startTime: number,
  endTime: number,
): Promise<number> {
  return invoke("create_schedule", { date, title, startTime, endTime });
}

export async function updateSchedule(
  id: number,
  title: string,
  startTime: number,
  endTime: number,
): Promise<void> {
  return invoke("update_schedule", { id, title, startTime, endTime });
}

export async function deleteSchedule(id: number): Promise<void> {
  return invoke("delete_schedule", { id });
}

// Todo operations
export async function getTodosByDate(date: string): Promise<Todo[]> {
  return invoke("get_todos_by_date", { date });
}

export async function createTodo(
  date: string,
  content: string,
): Promise<number> {
  return invoke("create_todo", { date, content });
}

export async function updateTodo(
  id: number,
  content: string,
  isCompleted: number,
): Promise<void> {
  return invoke("update_todo", { id, content, isCompleted });
}

export async function deleteTodo(id: number): Promise<void> {
  return invoke("delete_todo", { id });
}

// Delete all schedules and todos for a specific date
export async function deleteByDate(date: string): Promise<void> {
  return invoke("delete_by_date", { date });
}
