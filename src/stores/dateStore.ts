import { create } from "zustand";
import { format, addDays, subDays } from "date-fns";
import { getSchedulesByDate, getTodosByDate } from "../lib/database";

interface DateStore {
  selectedDate: Date;
  dateString: string;
  pendingDate: Date | null;
  pendingDateString: string | null;
  showConfirmModal: boolean;
  confirmedDates: Set<string>;
  setDate: (date: Date) => void;
  requestDateChange: (date: Date) => Promise<void>;
  confirmDateChange: () => void;
  cancelDateChange: () => void;
  goToPreviousDay: () => void;
  goToNextDay: () => void;
  goToToday: () => void;
}

export const useDateStore = create<DateStore>((set, get) => ({
  selectedDate: new Date(),
  dateString: format(new Date(), "yyyy-MM-dd"),
  pendingDate: null,
  pendingDateString: null,
  showConfirmModal: false,
  confirmedDates: new Set<string>([format(new Date(), "yyyy-MM-dd")]),
  setDate: (date: Date) =>
    set({
      selectedDate: date,
      dateString: format(date, "yyyy-MM-dd"),
    }),
  requestDateChange: async (date: Date) => {
    const currentDateStr = format(get().selectedDate, "yyyy-MM-dd");
    const newDateStr = format(date, "yyyy-MM-dd");

    if (currentDateStr === newDateStr) return;

    // Check if already confirmed
    if (get().confirmedDates.has(newDateStr)) {
      set({
        selectedDate: date,
        dateString: newDateStr,
      });
      return;
    }

    // Check if date already has data
    try {
      const [schedules, todos] = await Promise.all([
        getSchedulesByDate(newDateStr),
        getTodosByDate(newDateStr),
      ]);

      if (schedules.length > 0 || todos.length > 0) {
        // Date already has data, no need for confirmation
        set((state) => ({
          selectedDate: date,
          dateString: newDateStr,
          confirmedDates: new Set([...state.confirmedDates, newDateStr]),
        }));
        return;
      }
    } catch (error) {
      console.error("Failed to check existing data:", error);
    }

    // Show confirmation modal for new dates
    set({
      pendingDate: date,
      pendingDateString: newDateStr,
      showConfirmModal: true,
    });
  },
  confirmDateChange: () => {
    const { pendingDate, pendingDateString } = get();
    if (pendingDate && pendingDateString) {
      set((state) => ({
        selectedDate: pendingDate,
        dateString: pendingDateString,
        pendingDate: null,
        pendingDateString: null,
        showConfirmModal: false,
        confirmedDates: new Set([...state.confirmedDates, pendingDateString]),
      }));
    }
  },
  cancelDateChange: () =>
    set({
      pendingDate: null,
      pendingDateString: null,
      showConfirmModal: false,
    }),
  goToPreviousDay: () => {
    const newDate = subDays(get().selectedDate, 1);
    get().requestDateChange(newDate);
  },
  goToNextDay: () => {
    const newDate = addDays(get().selectedDate, 1);
    get().requestDateChange(newDate);
  },
  goToToday: () => {
    get().requestDateChange(new Date());
  },
}));
