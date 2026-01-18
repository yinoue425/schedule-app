import { useState } from "react";
import { Header } from "./components/layout/Header";
import { ScheduleView } from "./components/schedule/ScheduleView";
import { TodoList } from "./components/todo/TodoList";
import { useDateStore } from "./stores/dateStore";
import { useScheduleStore } from "./stores/scheduleStore";
import { useTodoStore } from "./stores/todoStore";
import { deleteByDate } from "./lib/database";

function App() {
  const {
    showConfirmModal,
    pendingDateString,
    confirmDateChange,
    cancelDateChange,
    dateString,
  } = useDateStore();
  const { fetchSchedules } = useScheduleStore();
  const { fetchTodos } = useTodoStore();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = () => {
    confirmDateChange();
  };

  const formatDisplayDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${year}/${month}/${day}`;
  };

  const handleDeleteRequest = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await deleteByDate(dateString);
      // Refresh data
      await fetchSchedules(dateString);
      await fetchTodos(dateString);
      setShowDeleteModal(false);
    } catch (error) {
      console.error("Failed to delete:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header onDeleteRequest={handleDeleteRequest} />
      <main className="flex flex-1 gap-8 p-8 overflow-hidden">
        <div className="w-1/2 h-full">
          <ScheduleView />
        </div>
        <div className="w-1/2 h-full">
          <TodoList />
        </div>
      </main>

      {/* Date change confirmation modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl border border-gray-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800">日付の変更</h3>
            </div>
            <div className="space-y-4 mb-8">
              <p className="text-gray-600 text-base leading-relaxed">
                <span className="font-semibold text-emerald-600">{formatDisplayDate(pendingDateString)}</span> の予定を表示しますか？
              </p>
              <p className="text-sm text-gray-500 leading-relaxed">
                未完了のタスクは自動的に引き継がれます。
              </p>
            </div>
            <div className="flex justify-end gap-4">
              <button
                onClick={cancelDateChange}
                className="px-6 py-3 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-200"
              >
                キャンセル
              </button>
              <button
                onClick={handleConfirm}
                className="px-6 py-3 text-sm font-semibold text-white bg-emerald-500 hover:bg-emerald-600 rounded-xl transition-all duration-200 shadow-sm"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl border border-gray-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800">データの削除</h3>
            </div>
            <div className="space-y-4 mb-8">
              <p className="text-gray-600 text-base leading-relaxed">
                <span className="font-semibold text-red-600">{formatDisplayDate(dateString)}</span> のデータを削除しますか？
              </p>
              <p className="text-sm text-gray-500 leading-relaxed">
                この日付のスケジュールとタスクがすべて削除されます。<br />
                この操作は取り消せません。
              </p>
            </div>
            <div className="flex justify-end gap-4">
              <button
                onClick={handleDeleteCancel}
                disabled={isDeleting}
                className="px-6 py-3 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-200 disabled:opacity-50"
              >
                キャンセル
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-6 py-3 text-sm font-semibold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-all duration-200 shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 min-w-24"
              >
                {isDeleting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>削除中</span>
                  </>
                ) : (
                  "削除"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
