import { create } from "zustand";
import { format, addDays, subDays } from "date-fns";

interface DateStore {
  selectedDate: Date;
  dateString: string;
  setDate: (date: Date) => void;
  goToPreviousDay: () => void;
  goToNextDay: () => void;
  goToToday: () => void;
}

export const useDateStore = create<DateStore>((set) => ({
  selectedDate: new Date(),
  dateString: format(new Date(), "yyyy-MM-dd"),
  setDate: (date: Date) =>
    set({
      selectedDate: date,
      dateString: format(date, "yyyy-MM-dd"),
    }),
  goToPreviousDay: () =>
    set((state) => {
      const newDate = subDays(state.selectedDate, 1);
      return {
        selectedDate: newDate,
        dateString: format(newDate, "yyyy-MM-dd"),
      };
    }),
  goToNextDay: () =>
    set((state) => {
      const newDate = addDays(state.selectedDate, 1);
      return {
        selectedDate: newDate,
        dateString: format(newDate, "yyyy-MM-dd"),
      };
    }),
  goToToday: () =>
    set({
      selectedDate: new Date(),
      dateString: format(new Date(), "yyyy-MM-dd"),
    }),
}));
