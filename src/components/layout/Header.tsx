import { format, isToday } from "date-fns";
import { ja } from "date-fns/locale";
import { useDateStore } from "../../stores/dateStore";
import { DatePicker } from "../common/DatePicker";

interface HeaderProps {
  onDeleteRequest: () => void;
}

export function Header({ onDeleteRequest }: HeaderProps) {
  const { selectedDate, requestDateChange, goToPreviousDay, goToNextDay, goToToday } =
    useDateStore();

  const handleDateSelect = (date: Date) => {
    requestDateChange(date);
  };

  return (
    <header className="flex items-center justify-between px-8 py-5 bg-white border-b border-gray-200 shadow-sm min-h-[80px]">
      {/* Logo and Title */}
      <div className="flex items-center gap-4 flex-shrink-0">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-800 tracking-tight">Schedule</h1>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={goToPreviousDay}
          className="w-11 h-11 flex items-center justify-center text-gray-500 bg-gray-100 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-all duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

{!isToday(selectedDate) && (
          <button
            onClick={goToToday}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all duration-200 shadow-lg shadow-emerald-500/30"
          >
            Today
          </button>
        )}

        <DatePicker selectedDate={selectedDate} onDateSelect={handleDateSelect} />

        <button
          onClick={goToNextDay}
          className="w-11 h-11 flex items-center justify-center text-gray-500 bg-gray-100 rounded-xl hover:bg-emerald-50 hover:text-emerald-600 transition-all duration-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <div className="w-px h-8 bg-gray-200 mx-1" />

        <button
          onClick={onDeleteRequest}
          className="w-11 h-11 flex items-center justify-center text-gray-400 bg-gray-100 rounded-xl hover:bg-red-50 hover:text-red-500 transition-all duration-200"
          title="この日付のデータを削除"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Date Display */}
      <div className="text-right flex-shrink-0">
        <div className="text-lg font-bold text-gray-800">
          {format(selectedDate, "yyyy年 M月 d日", { locale: ja })}
        </div>
        <div className="text-sm text-gray-500">
          {format(selectedDate, "EEEE", { locale: ja })}
        </div>
      </div>
    </header>
  );
}
