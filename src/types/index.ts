export interface Schedule {
  id: number;
  date: string;
  title: string;
  start_time: number; // minutes from midnight (420 = 7:00)
  end_time: number; // minutes from midnight (540 = 9:00)
  created_at: string;
  updated_at: string;
}

export interface Todo {
  id: number;
  date: string;
  content: string;
  is_completed: number; // 0 or 1
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DragState {
  isDragging: boolean;
  startY: number;
  currentY: number;
  startMinutes: number;
}
