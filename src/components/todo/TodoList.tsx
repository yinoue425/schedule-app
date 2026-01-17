import { useEffect, useState, useRef } from "react";
import { format, subDays, parse } from "date-fns";
import { TodoItem } from "./TodoItem";
import { useTodoStore } from "../../stores/todoStore";
import { useDateStore } from "../../stores/dateStore";

export function TodoList() {
  const { todos, fetchTodosWithCarryOver, addTodo, loading } = useTodoStore();
  const { dateString } = useDateStore();
  const [newTodoContent, setNewTodoContent] = useState("");
  const previousDateRef = useRef<string | null>(null);

  useEffect(() => {
    // Calculate previous day
    const currentDate = parse(dateString, "yyyy-MM-dd", new Date());
    const previousDate = subDays(currentDate, 1);
    const previousDateString = format(previousDate, "yyyy-MM-dd");

    fetchTodosWithCarryOver(dateString, previousDateString);
    previousDateRef.current = dateString;
  }, [dateString, fetchTodosWithCarryOver]);

  const handleAddTodo = () => {
    if (newTodoContent.trim()) {
      addTodo(dateString, newTodoContent.trim());
      setNewTodoContent("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAddTodo();
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-800">Tasks</h2>
            <p className="text-xs text-gray-500">Click to edit, clear to delete</p>
          </div>
        </div>
      </div>

      {/* Todo list */}
      <div className="flex-1 overflow-auto px-5 py-4">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-3 text-gray-400">
              <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Loading...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {todos.map((todo) => (
              <TodoItem key={todo.id} todo={todo} />
            ))}

            {/* Add todo input - styled as the last list item */}
            <div className="flex items-center gap-4 px-4 py-4 rounded-xl border border-dashed border-gray-300 hover:border-emerald-400 transition-all duration-200 group">
              <div className="w-6 h-6 rounded-full border-2 border-gray-300 group-hover:border-emerald-400 flex items-center justify-center transition-all duration-200 flex-shrink-0">
                <svg className="w-3 h-3 text-gray-400 group-hover:text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <input
                type="text"
                value={newTodoContent}
                onChange={(e) => setNewTodoContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a new task..."
                className="flex-1 bg-transparent text-gray-800 placeholder-gray-400 focus:outline-none text-base"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
