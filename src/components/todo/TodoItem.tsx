import { useState, useRef, useEffect } from "react";
import type { Todo } from "../../types";
import { useTodoStore } from "../../stores/todoStore";

interface TodoItemProps {
  todo: Todo;
}

export function TodoItem({ todo }: TodoItemProps) {
  const { editTodo, toggleTodo } = useTodoStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(todo.content);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleToggle = () => {
    toggleTodo(todo.id);
  };

  const handleClick = () => {
    if (!isEditing) {
      setIsEditing(true);
      setEditContent(todo.content);
    }
  };

  const handleSave = () => {
    editTodo(todo.id, editContent.trim(), todo.is_completed);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setEditContent(todo.content);
    }
  };

  return (
    <div className={`flex items-center gap-4 px-4 py-4 rounded-xl transition-all duration-200 group border ${
      todo.is_completed === 1
        ? "bg-gray-50 border-gray-100"
        : "bg-white border-gray-200 hover:border-emerald-300 hover:shadow-sm"
    }`}>
      <button
        onClick={handleToggle}
        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200 flex-shrink-0 ${
          todo.is_completed === 1
            ? "bg-emerald-500 border-emerald-500"
            : "border-gray-300 hover:border-emerald-400 hover:bg-emerald-50"
        }`}
      >
        {todo.is_completed === 1 && (
          <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="flex-1 px-3 py-2 bg-white border border-emerald-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      ) : (
        <span
          onClick={handleClick}
          className={`flex-1 cursor-pointer transition-all duration-200 text-base ${
            todo.is_completed === 1
              ? "line-through text-gray-400"
              : "text-gray-700 hover:text-gray-900"
          }`}
        >
          {todo.content}
        </span>
      )}
    </div>
  );
}
