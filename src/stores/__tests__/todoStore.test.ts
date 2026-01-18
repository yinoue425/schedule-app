import { describe, it, expect, beforeEach, vi } from "vitest";
import { useTodoStore } from "../todoStore";
import type { Todo } from "../../types";

// Mock the database module
vi.mock("../../lib/database", () => ({
  getTodosByDate: vi.fn(),
  createTodo: vi.fn(),
  updateTodo: vi.fn(),
  deleteTodo: vi.fn(),
}));

import {
  getTodosByDate,
  createTodo,
  updateTodo,
  deleteTodo,
} from "../../lib/database";

const mockGetTodosByDate = vi.mocked(getTodosByDate);
const mockCreateTodo = vi.mocked(createTodo);
const mockUpdateTodo = vi.mocked(updateTodo);
const mockDeleteTodo = vi.mocked(deleteTodo);

const mockTodo: Todo = {
  id: 1,
  date: "2025-01-15",
  content: "Test todo",
  is_completed: 0,
  sort_order: 1,
  created_at: "2025-01-15T00:00:00",
  updated_at: "2025-01-15T00:00:00",
};

describe("todoStore", () => {
  beforeEach(() => {
    // Reset store to initial state
    useTodoStore.setState({
      todos: [],
      loading: false,
    });
    vi.clearAllMocks();
  });

  describe("fetchTodos", () => {
    it("should fetch todos for a given date", async () => {
      const mockTodos: Todo[] = [mockTodo];
      mockGetTodosByDate.mockResolvedValue(mockTodos);

      const store = useTodoStore.getState();
      await store.fetchTodos("2025-01-15");

      const state = useTodoStore.getState();
      expect(mockGetTodosByDate).toHaveBeenCalledWith("2025-01-15");
      expect(state.todos).toEqual(mockTodos);
      expect(state.loading).toBe(false);
    });

    it("should set loading state while fetching", async () => {
      mockGetTodosByDate.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve([]), 100);
          })
      );

      const store = useTodoStore.getState();
      const fetchPromise = store.fetchTodos("2025-01-15");

      expect(useTodoStore.getState().loading).toBe(true);

      await fetchPromise;

      expect(useTodoStore.getState().loading).toBe(false);
    });

    it("should handle fetch error gracefully", async () => {
      mockGetTodosByDate.mockRejectedValue(new Error("Database error"));

      const store = useTodoStore.getState();
      await store.fetchTodos("2025-01-15");

      const state = useTodoStore.getState();
      expect(state.todos).toEqual([]);
      expect(state.loading).toBe(false);
    });
  });

  describe("fetchTodosWithCarryOver", () => {
    it("should fetch todos without carry over if date has todos", async () => {
      const existingTodos: Todo[] = [mockTodo];
      mockGetTodosByDate.mockResolvedValue(existingTodos);

      const store = useTodoStore.getState();
      await store.fetchTodosWithCarryOver("2025-01-15", "2025-01-14");

      expect(mockGetTodosByDate).toHaveBeenCalledWith("2025-01-15");
      expect(mockCreateTodo).not.toHaveBeenCalled();
      expect(useTodoStore.getState().todos).toEqual(existingTodos);
    });

    it("should carry over incomplete todos from previous day", async () => {
      const previousTodos: Todo[] = [
        mockTodo,
        { ...mockTodo, id: 2, content: "Completed todo", is_completed: 1 },
        { ...mockTodo, id: 3, content: "Another incomplete" },
      ];

      const newTodos: Todo[] = [
        {
          ...mockTodo,
          id: 4,
          date: "2025-01-16",
          content: "Test todo",
        },
        {
          ...mockTodo,
          id: 5,
          date: "2025-01-16",
          content: "Another incomplete",
        },
      ];

      // First call returns empty (no todos for new date)
      // Second call returns previous day's todos
      // Third call returns newly created todos
      mockGetTodosByDate
        .mockResolvedValueOnce([]) // First: check new date
        .mockResolvedValueOnce(previousTodos) // Second: get previous day
        .mockResolvedValueOnce(newTodos); // Third: fetch after creating

      mockCreateTodo.mockResolvedValue(4);

      const store = useTodoStore.getState();
      await store.fetchTodosWithCarryOver("2025-01-16", "2025-01-15");

      // Should have created todos for incomplete items only
      expect(mockCreateTodo).toHaveBeenCalledTimes(2);
      expect(mockCreateTodo).toHaveBeenCalledWith("2025-01-16", "Test todo");
      expect(mockCreateTodo).toHaveBeenCalledWith(
        "2025-01-16",
        "Another incomplete"
      );
      expect(useTodoStore.getState().todos).toEqual(newTodos);
    });

    it("should not carry over completed todos", async () => {
      const previousTodos: Todo[] = [
        { ...mockTodo, id: 1, is_completed: 1 },
        { ...mockTodo, id: 2, is_completed: 1 },
      ];

      mockGetTodosByDate
        .mockResolvedValueOnce([]) // New date has no todos
        .mockResolvedValueOnce(previousTodos) // Previous day all completed
        .mockResolvedValueOnce([]); // Final fetch

      const store = useTodoStore.getState();
      await store.fetchTodosWithCarryOver("2025-01-16", "2025-01-15");

      expect(mockCreateTodo).not.toHaveBeenCalled();
    });

    it("should handle carry over error gracefully", async () => {
      mockGetTodosByDate.mockRejectedValue(new Error("Database error"));

      const store = useTodoStore.getState();
      await store.fetchTodosWithCarryOver("2025-01-16", "2025-01-15");

      const state = useTodoStore.getState();
      expect(state.todos).toEqual([]);
      expect(state.loading).toBe(false);
    });
  });

  describe("addTodo", () => {
    it("should create a new todo and refresh the list", async () => {
      mockCreateTodo.mockResolvedValue(2);
      mockGetTodosByDate.mockResolvedValue([
        mockTodo,
        { ...mockTodo, id: 2, content: "New todo" },
      ]);

      const store = useTodoStore.getState();
      await store.addTodo("2025-01-15", "New todo");

      expect(mockCreateTodo).toHaveBeenCalledWith("2025-01-15", "New todo");
      expect(mockGetTodosByDate).toHaveBeenCalledWith("2025-01-15");
      expect(useTodoStore.getState().todos).toHaveLength(2);
    });

    it("should handle create error gracefully", async () => {
      mockCreateTodo.mockRejectedValue(new Error("Create failed"));

      const store = useTodoStore.getState();
      await store.addTodo("2025-01-15", "New todo");

      expect(useTodoStore.getState().todos).toEqual([]);
    });
  });

  describe("editTodo", () => {
    it("should update an existing todo", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockUpdateTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([
        { ...mockTodo, content: "Updated content" },
      ]);

      const store = useTodoStore.getState();
      await store.editTodo(1, "Updated content", 0);

      expect(mockUpdateTodo).toHaveBeenCalledWith(1, "Updated content", 0);
      expect(mockGetTodosByDate).toHaveBeenCalledWith(mockTodo.date);
    });

    it("should delete todo if content is empty", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockDeleteTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([]);

      const store = useTodoStore.getState();
      await store.editTodo(1, "", 0);

      expect(mockDeleteTodo).toHaveBeenCalledWith(1);
      expect(mockUpdateTodo).not.toHaveBeenCalled();
    });

    it("should delete todo if content is whitespace only", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockDeleteTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([]);

      const store = useTodoStore.getState();
      await store.editTodo(1, "   ", 0);

      expect(mockDeleteTodo).toHaveBeenCalledWith(1);
      expect(mockUpdateTodo).not.toHaveBeenCalled();
    });

    it("should not update if todo not found", async () => {
      useTodoStore.setState({ todos: [mockTodo] });

      const store = useTodoStore.getState();
      await store.editTodo(999, "Updated content", 0);

      expect(mockUpdateTodo).not.toHaveBeenCalled();
    });
  });

  describe("toggleTodo", () => {
    it("should toggle incomplete todo to completed", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockUpdateTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([{ ...mockTodo, is_completed: 1 }]);

      const store = useTodoStore.getState();
      await store.toggleTodo(1);

      expect(mockUpdateTodo).toHaveBeenCalledWith(1, "Test todo", 1);
    });

    it("should toggle completed todo to incomplete", async () => {
      const completedTodo = { ...mockTodo, is_completed: 1 };
      useTodoStore.setState({ todos: [completedTodo] });
      mockUpdateTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([{ ...mockTodo, is_completed: 0 }]);

      const store = useTodoStore.getState();
      await store.toggleTodo(1);

      expect(mockUpdateTodo).toHaveBeenCalledWith(1, "Test todo", 0);
    });

    it("should not toggle if todo not found", async () => {
      useTodoStore.setState({ todos: [mockTodo] });

      const store = useTodoStore.getState();
      await store.toggleTodo(999);

      expect(mockUpdateTodo).not.toHaveBeenCalled();
    });
  });

  describe("removeTodo", () => {
    it("should delete a todo and refresh the list", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockDeleteTodo.mockResolvedValue();
      mockGetTodosByDate.mockResolvedValue([]);

      const store = useTodoStore.getState();
      await store.removeTodo(1);

      expect(mockDeleteTodo).toHaveBeenCalledWith(1);
      expect(mockGetTodosByDate).toHaveBeenCalledWith(mockTodo.date);
      expect(useTodoStore.getState().todos).toEqual([]);
    });

    it("should not delete if todo not found", async () => {
      useTodoStore.setState({ todos: [mockTodo] });

      const store = useTodoStore.getState();
      await store.removeTodo(999);

      expect(mockDeleteTodo).not.toHaveBeenCalled();
    });

    it("should handle delete error gracefully", async () => {
      useTodoStore.setState({ todos: [mockTodo] });
      mockDeleteTodo.mockRejectedValue(new Error("Delete failed"));

      const store = useTodoStore.getState();
      await store.removeTodo(1);

      expect(mockDeleteTodo).toHaveBeenCalled();
    });
  });
});
