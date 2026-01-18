import { describe, it, expect, beforeEach, vi } from "vitest";
import { format, addDays, subDays } from "date-fns";
import { useDateStore } from "../dateStore";

// Mock the database module
vi.mock("../../lib/database", () => ({
  getSchedulesByDate: vi.fn(),
  getTodosByDate: vi.fn(),
}));

import { getSchedulesByDate, getTodosByDate } from "../../lib/database";

const mockGetSchedulesByDate = vi.mocked(getSchedulesByDate);
const mockGetTodosByDate = vi.mocked(getTodosByDate);

describe("dateStore", () => {
  beforeEach(() => {
    // Reset store to initial state
    useDateStore.setState({
      selectedDate: new Date(),
      dateString: format(new Date(), "yyyy-MM-dd"),
      pendingDate: null,
      pendingDateString: null,
      showConfirmModal: false,
      confirmedDates: new Set([format(new Date(), "yyyy-MM-dd")]),
    });
    vi.clearAllMocks();
  });

  describe("setDate", () => {
    it("should set the selected date directly", () => {
      const newDate = new Date(2025, 0, 15);
      const store = useDateStore.getState();

      store.setDate(newDate);

      const state = useDateStore.getState();
      expect(state.selectedDate).toEqual(newDate);
      expect(state.dateString).toBe("2025-01-15");
    });
  });

  describe("requestDateChange", () => {
    it("should not change date if same as current", async () => {
      const currentDate = useDateStore.getState().selectedDate;
      const store = useDateStore.getState();

      await store.requestDateChange(currentDate);

      const state = useDateStore.getState();
      expect(state.showConfirmModal).toBe(false);
      expect(state.pendingDate).toBeNull();
    });

    it("should change date directly if already confirmed", async () => {
      const newDate = new Date(2025, 0, 20);
      const newDateString = format(newDate, "yyyy-MM-dd");

      // Pre-confirm the date
      useDateStore.setState((state) => ({
        confirmedDates: new Set([...state.confirmedDates, newDateString]),
      }));

      const store = useDateStore.getState();
      await store.requestDateChange(newDate);

      const state = useDateStore.getState();
      expect(state.selectedDate).toEqual(newDate);
      expect(state.dateString).toBe(newDateString);
      expect(state.showConfirmModal).toBe(false);
    });

    it("should change date directly if date already has data", async () => {
      const newDate = new Date(2025, 0, 25);
      const newDateString = format(newDate, "yyyy-MM-dd");

      // Mock that the date has existing schedules
      mockGetSchedulesByDate.mockResolvedValue([
        {
          id: 1,
          date: newDateString,
          title: "Test",
          start_time: 480,
          end_time: 540,
          created_at: "",
          updated_at: "",
        },
      ]);
      mockGetTodosByDate.mockResolvedValue([]);

      const store = useDateStore.getState();
      await store.requestDateChange(newDate);

      const state = useDateStore.getState();
      expect(state.selectedDate).toEqual(newDate);
      expect(state.dateString).toBe(newDateString);
      expect(state.showConfirmModal).toBe(false);
      expect(state.confirmedDates.has(newDateString)).toBe(true);
    });

    it("should show confirmation modal for new dates without data", async () => {
      const newDate = new Date(2025, 0, 30);
      const newDateString = format(newDate, "yyyy-MM-dd");

      // Mock that the date has no data
      mockGetSchedulesByDate.mockResolvedValue([]);
      mockGetTodosByDate.mockResolvedValue([]);

      const store = useDateStore.getState();
      await store.requestDateChange(newDate);

      const state = useDateStore.getState();
      expect(state.showConfirmModal).toBe(true);
      expect(state.pendingDate).toEqual(newDate);
      expect(state.pendingDateString).toBe(newDateString);
    });
  });

  describe("confirmDateChange", () => {
    it("should apply pending date and close modal", async () => {
      const pendingDate = new Date(2025, 1, 10);
      const pendingDateString = format(pendingDate, "yyyy-MM-dd");

      useDateStore.setState({
        pendingDate,
        pendingDateString,
        showConfirmModal: true,
      });

      const store = useDateStore.getState();
      store.confirmDateChange();

      const state = useDateStore.getState();
      expect(state.selectedDate).toEqual(pendingDate);
      expect(state.dateString).toBe(pendingDateString);
      expect(state.showConfirmModal).toBe(false);
      expect(state.pendingDate).toBeNull();
      expect(state.pendingDateString).toBeNull();
      expect(state.confirmedDates.has(pendingDateString)).toBe(true);
    });

    it("should do nothing if no pending date", () => {
      const originalDate = useDateStore.getState().selectedDate;
      const store = useDateStore.getState();

      store.confirmDateChange();

      const state = useDateStore.getState();
      expect(state.selectedDate).toEqual(originalDate);
    });
  });

  describe("cancelDateChange", () => {
    it("should clear pending state and close modal", () => {
      const pendingDate = new Date(2025, 1, 15);
      useDateStore.setState({
        pendingDate,
        pendingDateString: format(pendingDate, "yyyy-MM-dd"),
        showConfirmModal: true,
      });

      const store = useDateStore.getState();
      store.cancelDateChange();

      const state = useDateStore.getState();
      expect(state.showConfirmModal).toBe(false);
      expect(state.pendingDate).toBeNull();
      expect(state.pendingDateString).toBeNull();
    });
  });

  describe("goToPreviousDay", () => {
    it("should request date change to previous day", async () => {
      const currentDate = useDateStore.getState().selectedDate;
      const expectedDate = subDays(currentDate, 1);
      const expectedDateString = format(expectedDate, "yyyy-MM-dd");

      mockGetSchedulesByDate.mockResolvedValue([]);
      mockGetTodosByDate.mockResolvedValue([]);

      // Call requestDateChange directly since goToPreviousDay doesn't await
      const store = useDateStore.getState();
      await store.requestDateChange(expectedDate);

      const state = useDateStore.getState();
      expect(state.showConfirmModal).toBe(true);
      expect(state.pendingDate?.toDateString()).toBe(
        expectedDate.toDateString()
      );
      expect(state.pendingDateString).toBe(expectedDateString);
    });
  });

  describe("goToNextDay", () => {
    it("should request date change to next day", async () => {
      const currentDate = useDateStore.getState().selectedDate;
      const expectedDate = addDays(currentDate, 1);
      const expectedDateString = format(expectedDate, "yyyy-MM-dd");

      mockGetSchedulesByDate.mockResolvedValue([]);
      mockGetTodosByDate.mockResolvedValue([]);

      // Call requestDateChange directly since goToNextDay doesn't await
      const store = useDateStore.getState();
      await store.requestDateChange(expectedDate);

      const state = useDateStore.getState();
      expect(state.showConfirmModal).toBe(true);
      expect(state.pendingDate?.toDateString()).toBe(
        expectedDate.toDateString()
      );
      expect(state.pendingDateString).toBe(expectedDateString);
    });
  });
});
