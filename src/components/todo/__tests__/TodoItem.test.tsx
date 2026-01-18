import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TodoItem } from "../TodoItem";
import type { Todo } from "../../../types";

// Mock the todoStore
const mockEditTodo = vi.fn();
const mockToggleTodo = vi.fn();

vi.mock("../../../stores/todoStore", () => ({
  useTodoStore: () => ({
    editTodo: mockEditTodo,
    toggleTodo: mockToggleTodo,
  }),
}));

const mockTodo: Todo = {
  id: 1,
  date: "2025-01-15",
  content: "Test todo item",
  is_completed: 0,
  sort_order: 1,
  created_at: "2025-01-15T00:00:00",
  updated_at: "2025-01-15T00:00:00",
};

const completedTodo: Todo = {
  ...mockTodo,
  is_completed: 1,
};

describe("TodoItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render todo content", () => {
    render(<TodoItem todo={mockTodo} />);

    expect(screen.getByText("Test todo item")).toBeInTheDocument();
  });

  it("should show unchecked state for incomplete todo", () => {
    render(<TodoItem todo={mockTodo} />);

    const checkbox = screen.getByRole("button");
    // Should not have checkmark svg
    expect(checkbox.querySelector("svg")).toBeNull();
  });

  it("should show checked state for completed todo", () => {
    render(<TodoItem todo={completedTodo} />);

    const checkbox = screen.getByRole("button");
    // Should have checkmark svg
    expect(checkbox.querySelector("svg")).toBeTruthy();
  });

  it("should apply strikethrough style for completed todo", () => {
    render(<TodoItem todo={completedTodo} />);

    const content = screen.getByText("Test todo item");
    expect(content).toHaveClass("line-through");
  });

  it("should not apply strikethrough style for incomplete todo", () => {
    render(<TodoItem todo={mockTodo} />);

    const content = screen.getByText("Test todo item");
    expect(content).not.toHaveClass("line-through");
  });

  it("should call toggleTodo when checkbox is clicked", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    const checkbox = screen.getByRole("button");
    await user.click(checkbox);

    expect(mockToggleTodo).toHaveBeenCalledWith(1);
  });

  it("should enter edit mode when content is clicked", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("Test todo item");
  });

  it("should focus input and select text when entering edit mode", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    expect(input).toHaveFocus();
  });

  it("should save changes on Enter key", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Updated content{Enter}");

    expect(mockEditTodo).toHaveBeenCalledWith(1, "Updated content", 0);
  });

  it("should save changes on blur", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Updated content");
    await user.tab(); // Blur the input

    expect(mockEditTodo).toHaveBeenCalledWith(1, "Updated content", 0);
  });

  it("should cancel edit on Escape key", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Changed content{Escape}");

    // Should exit edit mode without saving
    await waitFor(() => {
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    // Original content should be displayed
    expect(screen.getByText("Test todo item")).toBeInTheDocument();
  });

  it("should trim whitespace when saving", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={mockTodo} />);

    await user.click(screen.getByText("Test todo item"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "  Trimmed content  {Enter}");

    expect(mockEditTodo).toHaveBeenCalledWith(1, "Trimmed content", 0);
  });

  it("should preserve completion state when editing", async () => {
    const user = userEvent.setup();
    render(<TodoItem todo={completedTodo} />);

    // Find the content element (it's a span, not the button)
    const content = screen.getByText("Test todo item");
    await user.click(content);

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Updated{Enter}");

    expect(mockEditTodo).toHaveBeenCalledWith(1, "Updated", 1);
  });
});
