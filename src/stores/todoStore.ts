import { create } from "zustand";
import type { Todo } from "../types";
import {
  getTodosByDate,
  createTodo,
  updateTodo,
  deleteTodo,
} from "../lib/database";

interface TodoStore {
  todos: Todo[];
  loading: boolean;
  fetchTodos: (date: string) => Promise<void>;
  fetchTodosWithCarryOver: (date: string, previousDate: string) => Promise<void>;
  addTodo: (date: string, content: string) => Promise<void>;
  editTodo: (id: number, content: string, isCompleted: number) => Promise<void>;
  toggleTodo: (id: number) => Promise<void>;
  removeTodo: (id: number) => Promise<void>;
}

export const useTodoStore = create<TodoStore>((set, get) => ({
  todos: [],
  loading: false,
  fetchTodos: async (date: string) => {
    set({ loading: true });
    try {
      const todos = await getTodosByDate(date);
      set({ todos, loading: false });
    } catch (error) {
      console.error("Failed to fetch todos:", error);
      set({ loading: false });
    }
  },
  fetchTodosWithCarryOver: async (date: string, previousDate: string) => {
    set({ loading: true });
    try {
      // Get todos for the new date
      let todos = await getTodosByDate(date);

      // If no todos exist for this date, copy incomplete todos from previous day
      if (todos.length === 0) {
        const previousTodos = await getTodosByDate(previousDate);
        const incompleteTodos = previousTodos.filter((t) => t.is_completed === 0);

        // Create copies for the new date
        for (const todo of incompleteTodos) {
          await createTodo(date, todo.content);
        }

        // Fetch again to get the newly created todos
        todos = await getTodosByDate(date);
      }

      set({ todos, loading: false });
    } catch (error) {
      console.error("Failed to fetch todos with carry over:", error);
      set({ loading: false });
    }
  },
  addTodo: async (date: string, content: string) => {
    try {
      await createTodo(date, content);
      await get().fetchTodos(date);
    } catch (error) {
      console.error("Failed to add todo:", error);
    }
  },
  editTodo: async (id: number, content: string, isCompleted: number) => {
    try {
      const todo = get().todos.find((t) => t.id === id);
      if (todo) {
        if (content.trim() === "") {
          await deleteTodo(id);
        } else {
          await updateTodo(id, content, isCompleted);
        }
        await get().fetchTodos(todo.date);
      }
    } catch (error) {
      console.error("Failed to edit todo:", error);
    }
  },
  toggleTodo: async (id: number) => {
    try {
      const todo = get().todos.find((t) => t.id === id);
      if (todo) {
        const newCompleted = todo.is_completed === 1 ? 0 : 1;
        await updateTodo(id, todo.content, newCompleted);
        await get().fetchTodos(todo.date);
      }
    } catch (error) {
      console.error("Failed to toggle todo:", error);
    }
  },
  removeTodo: async (id: number) => {
    try {
      const todo = get().todos.find((t) => t.id === id);
      if (todo) {
        await deleteTodo(id);
        await get().fetchTodos(todo.date);
      }
    } catch (error) {
      console.error("Failed to remove todo:", error);
    }
  },
}));
