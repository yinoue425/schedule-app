import { useState, useRef, useCallback, useMemo } from "react";
import { useScheduleStore } from "../../stores/scheduleStore";
import { useDateStore } from "../../stores/dateStore";
import { ScheduleBlock } from "./ScheduleBlock";
import type { Schedule } from "../../types";

const START_HOUR = 7;
const END_HOUR = 24;
const HOUR_HEIGHT = 60;
const SNAP_MINUTES = 15;

interface DragState {
  isDragging: boolean;
  startY: number;
  currentY: number;
}

interface ScheduleWithLayout extends Schedule {
  columnIndex: number;
  totalColumns: number;
}

// Check if two schedules overlap
function schedulesOverlap(a: Schedule, b: Schedule): boolean {
  return a.start_time < b.end_time && b.start_time < a.end_time;
}

// Calculate column layout for overlapping schedules
function calculateLayout(schedules: Schedule[]): ScheduleWithLayout[] {
  if (schedules.length === 0) return [];

  // Sort by start time, then by end time
  const sorted = [...schedules].sort((a, b) => {
    if (a.start_time !== b.start_time) return a.start_time - b.start_time;
    return a.end_time - b.end_time;
  });

  const result: ScheduleWithLayout[] = [];
  const columns: Schedule[][] = [];

  for (const schedule of sorted) {
    // Find a column where this schedule doesn't overlap
    let placed = false;
    for (let i = 0; i < columns.length; i++) {
      const lastInColumn = columns[i][columns[i].length - 1];
      if (!schedulesOverlap(lastInColumn, schedule)) {
        columns[i].push(schedule);
        result.push({ ...schedule, columnIndex: i, totalColumns: 0 });
        placed = true;
        break;
      }
    }

    if (!placed) {
      columns.push([schedule]);
      result.push({ ...schedule, columnIndex: columns.length - 1, totalColumns: 0 });
    }
  }

  // Calculate total columns for each overlapping group
  for (let i = 0; i < result.length; i++) {
    const current = result[i];
    let maxColumns = current.columnIndex + 1;

    // Find all overlapping schedules
    for (let j = 0; j < result.length; j++) {
      if (i !== j && schedulesOverlap(current, result[j])) {
        maxColumns = Math.max(maxColumns, result[j].columnIndex + 1);
      }
    }

    current.totalColumns = maxColumns;
  }

  // Update totalColumns for all overlapping schedules to be the same
  for (let i = 0; i < result.length; i++) {
    const current = result[i];
    for (let j = 0; j < result.length; j++) {
      if (i !== j && schedulesOverlap(current, result[j])) {
        const maxTotal = Math.max(current.totalColumns, result[j].totalColumns);
        current.totalColumns = maxTotal;
        result[j].totalColumns = maxTotal;
      }
    }
  }

  return result;
}

export function TimeGrid() {
  const { schedules, addSchedule } = useScheduleStore();

  // Calculate layout for overlapping schedules
  const schedulesWithLayout = useMemo(() => calculateLayout(schedules), [schedules]);
  const { dateString } = useDateStore();
  const gridRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    startY: 0,
    currentY: 0,
  });
  const [showModal, setShowModal] = useState(false);
  const [newSchedule, setNewSchedule] = useState({ startTime: 0, endTime: 0 });
  const [newTitle, setNewTitle] = useState("");

  const hours = Array.from(
    { length: END_HOUR - START_HOUR },
    (_, i) => START_HOUR + i
  );

  const yToMinutes = useCallback((y: number): number => {
    const minutes = START_HOUR * 60 + (y / HOUR_HEIGHT) * 60;
    return Math.round(minutes / SNAP_MINUTES) * SNAP_MINUTES;
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!gridRef.current) return;
    const rect = gridRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;

    setDragState({
      isDragging: true,
      startY: y,
      currentY: y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState.isDragging || !gridRef.current) return;
    const rect = gridRef.current.getBoundingClientRect();
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

    setDragState((prev) => ({
      ...prev,
      currentY: y,
    }));
  };

  const handleMouseUp = () => {
    if (!dragState.isDragging) return;

    const startMinutes = yToMinutes(Math.min(dragState.startY, dragState.currentY));
    const endMinutes = yToMinutes(Math.max(dragState.startY, dragState.currentY));

    if (endMinutes - startMinutes >= SNAP_MINUTES) {
      setNewSchedule({ startTime: startMinutes, endTime: endMinutes });
      setNewTitle("");
      setShowModal(true);
    }

    setDragState({ isDragging: false, startY: 0, currentY: 0 });
  };

  const handleMouseLeave = () => {
    if (dragState.isDragging) {
      setDragState({ isDragging: false, startY: 0, currentY: 0 });
    }
  };

  const handleCreateSchedule = () => {
    if (newTitle.trim()) {
      addSchedule(dateString, newTitle.trim(), newSchedule.startTime, newSchedule.endTime);
      setShowModal(false);
      setNewTitle("");
    }
  };

  const handleModalKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCreateSchedule();
    } else if (e.key === "Escape") {
      setShowModal(false);
    }
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
  };

  const getDragPreviewStyle = () => {
    if (!dragState.isDragging) return {};

    const minY = Math.min(dragState.startY, dragState.currentY);
    const maxY = Math.max(dragState.startY, dragState.currentY);

    return {
      top: `${minY}px`,
      height: `${maxY - minY}px`,
    };
  };

  return (
    <div className="h-full">
      <div
        ref={gridRef}
        className="relative select-none"
        style={{ height: `${(END_HOUR - START_HOUR) * HOUR_HEIGHT}px`, minHeight: `${(END_HOUR - START_HOUR) * HOUR_HEIGHT}px` }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {/* Hour lines */}
        {hours.map((hour) => (
          <div
            key={hour}
            className="absolute left-0 right-0 border-t border-gray-200"
            style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}
          >
            <span className="absolute left-3 top-1.5 text-xs text-gray-400 font-medium">
              {hour.toString().padStart(2, "0")}:00
            </span>
          </div>
        ))}

        {/* Schedule blocks */}
        {schedulesWithLayout.map((schedule) => (
          <ScheduleBlock
            key={schedule.id}
            schedule={schedule}
            gridRef={gridRef}
            columnIndex={schedule.columnIndex}
            totalColumns={schedule.totalColumns}
          />
        ))}

        {/* Drag preview */}
        {dragState.isDragging && (
          <div
            className="absolute left-16 right-2 bg-emerald-100 border-2 border-emerald-400 rounded-xl pointer-events-none"
            style={getDragPreviewStyle()}
          />
        )}
      </div>

      {/* Modal for title input */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl border border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-3">New Event</h3>
            <p className="text-sm text-gray-500 mb-6 flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formatTime(newSchedule.startTime)} - {formatTime(newSchedule.endTime)}
            </p>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleModalKeyDown}
              placeholder="Enter event title..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 mb-6"
              autoFocus
            />
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setShowModal(false)}
                className="px-6 py-3 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSchedule}
                className="px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 rounded-xl transition-all duration-200 shadow-lg shadow-emerald-500/30"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
