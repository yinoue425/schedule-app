import { useState, useRef, useEffect } from "react";
import type { Schedule } from "../../types";
import { useScheduleStore } from "../../stores/scheduleStore";

const START_HOUR = 7;
const END_HOUR = 24;
const HOUR_HEIGHT = 60;
const SNAP_MINUTES = 15;

interface ScheduleBlockProps {
  schedule: Schedule;
  gridRef: React.RefObject<HTMLDivElement | null>;
  columnIndex: number;
  totalColumns: number;
}

type DragType = "move" | "resize-top" | "resize-bottom" | null;

export function ScheduleBlock({ schedule, gridRef, columnIndex, totalColumns }: ScheduleBlockProps) {
  const { editSchedule, removeSchedule } = useScheduleStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(schedule.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const [dragType, setDragType] = useState<DragType>(null);
  const [dragStartY, setDragStartY] = useState(0);
  const [originalStart, setOriginalStart] = useState(schedule.start_time);
  const [originalEnd, setOriginalEnd] = useState(schedule.end_time);
  const [previewStart, setPreviewStart] = useState(schedule.start_time);
  const [previewEnd, setPreviewEnd] = useState(schedule.end_time);

  const startMinutesFromGridStart = previewStart - START_HOUR * 60;
  const durationMinutes = previewEnd - previewStart;

  const top = (startMinutesFromGridStart / 60) * HOUR_HEIGHT;
  const height = (durationMinutes / 60) * HOUR_HEIGHT;

  // Calculate position for overlapping schedules
  const leftOffset = 64; // 16 * 4 = left-16 in pixels
  const rightOffset = 8; // right-2 in pixels
  const columnWidth = `calc((100% - ${leftOffset + rightOffset}px) / ${totalColumns})`;
  const leftPosition = `calc(${leftOffset}px + (100% - ${leftOffset + rightOffset}px) * ${columnIndex} / ${totalColumns})`;

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
  };

  const snapToGrid = (minutes: number): number => {
    const snapped = Math.round(minutes / SNAP_MINUTES) * SNAP_MINUTES;
    return Math.max(START_HOUR * 60, Math.min(END_HOUR * 60, snapped));
  };

  useEffect(() => {
    setPreviewStart(schedule.start_time);
    setPreviewEnd(schedule.end_time);
  }, [schedule.start_time, schedule.end_time]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!dragType) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!gridRef.current) return;

      const deltaY = e.clientY - dragStartY;
      const deltaMinutes = (deltaY / HOUR_HEIGHT) * 60;

      if (dragType === "move") {
        const newStart = snapToGrid(originalStart + deltaMinutes);
        const duration = originalEnd - originalStart;
        const newEnd = newStart + duration;

        if (newEnd <= END_HOUR * 60) {
          setPreviewStart(newStart);
          setPreviewEnd(newEnd);
        }
      } else if (dragType === "resize-top") {
        const newStart = snapToGrid(originalStart + deltaMinutes);
        if (newStart < originalEnd - SNAP_MINUTES) {
          setPreviewStart(newStart);
        }
      } else if (dragType === "resize-bottom") {
        const newEnd = snapToGrid(originalEnd + deltaMinutes);
        if (newEnd > originalStart + SNAP_MINUTES) {
          setPreviewEnd(newEnd);
        }
      }
    };

    const handleMouseUp = () => {
      if (previewStart !== schedule.start_time || previewEnd !== schedule.end_time) {
        editSchedule(schedule.id, schedule.title, previewStart, previewEnd);
      }
      setDragType(null);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragType, dragStartY, originalStart, originalEnd, previewStart, previewEnd, schedule, editSchedule, gridRef]);

  const handleDragStart = (e: React.MouseEvent, type: DragType) => {
    if (isEditing) return;
    e.stopPropagation();
    e.preventDefault();
    setDragType(type);
    setDragStartY(e.clientY);
    setOriginalStart(schedule.start_time);
    setOriginalEnd(schedule.end_time);
    setPreviewStart(schedule.start_time);
    setPreviewEnd(schedule.end_time);
  };

  const handleTitleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditTitle(schedule.title);
  };

  const handleSave = () => {
    if (editTitle.trim()) {
      editSchedule(schedule.id, editTitle.trim(), schedule.start_time, schedule.end_time);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setEditTitle(schedule.title);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeSchedule(schedule.id);
  };

  // Emerald-based colors for schedules
  const colors = [
    "bg-emerald-500 hover:bg-emerald-600",
    "bg-teal-500 hover:bg-teal-600",
    "bg-cyan-500 hover:bg-cyan-600",
    "bg-green-500 hover:bg-green-600",
    "bg-emerald-600 hover:bg-emerald-700",
  ];
  const colorClass = colors[columnIndex % colors.length];

  return (
    <div
      className={`absolute text-white rounded-xl px-4 py-3 overflow-hidden group cursor-move shadow-md ${
        dragType ? "opacity-80 scale-[1.02]" : ""
      } ${colorClass} transition-all duration-200 hover:shadow-lg hover:scale-[1.01]`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        minHeight: "24px",
        left: leftPosition,
        width: columnWidth,
      }}
      onMouseDown={(e) => handleDragStart(e, "move")}
    >
      {/* Top resize handle */}
      <div
        className="absolute top-0 left-0 right-0 h-3 cursor-ns-resize hover:bg-white/20 opacity-0 group-hover:opacity-100 z-10 rounded-t-xl transition-opacity"
        onMouseDown={(e) => handleDragStart(e, "resize-top")}
      />

      {/* Bottom resize handle */}
      <div
        className="absolute bottom-0 left-0 right-0 h-3 cursor-ns-resize hover:bg-white/20 opacity-0 group-hover:opacity-100 z-10 rounded-b-xl transition-opacity"
        onMouseDown={(e) => handleDragStart(e, "resize-bottom")}
      />

      <button
        onClick={handleDelete}
        className="absolute top-2.5 right-2.5 w-6 h-6 bg-black/20 hover:bg-red-500 text-white/80 hover:text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 text-xs flex items-center justify-center z-10"
      >
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="w-full bg-white/20 text-white border border-white/30 outline-none text-sm px-2 py-0.5 rounded-lg focus:ring-2 focus:ring-white/50"
        />
      ) : (
        <>
          <div
            className="text-sm font-semibold truncate pr-10 cursor-text hover:text-white/80 transition-colors"
            onClick={handleTitleClick}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {schedule.title}
          </div>
          {height >= 40 && (
            <div className="text-xs text-white/80 pointer-events-none flex items-center gap-1 mt-0.5">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formatTime(previewStart)} - {formatTime(previewEnd)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
