import { describe, it, expect, beforeEach, vi } from "vitest";
import { useScheduleStore } from "../scheduleStore";
import type { Schedule } from "../../types";

// Mock the database module
vi.mock("../../lib/database", () => ({
  getSchedulesByDate: vi.fn(),
  createSchedule: vi.fn(),
  updateSchedule: vi.fn(),
  deleteSchedule: vi.fn(),
}));

import {
  getSchedulesByDate,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../../lib/database";

const mockGetSchedulesByDate = vi.mocked(getSchedulesByDate);
const mockCreateSchedule = vi.mocked(createSchedule);
const mockUpdateSchedule = vi.mocked(updateSchedule);
const mockDeleteSchedule = vi.mocked(deleteSchedule);

const mockSchedule: Schedule = {
  id: 1,
  date: "2025-01-15",
  title: "Test Meeting",
  start_time: 540, // 9:00
  end_time: 600, // 10:00
  created_at: "2025-01-15T00:00:00",
  updated_at: "2025-01-15T00:00:00",
};

describe("scheduleStore", () => {
  beforeEach(() => {
    // Reset store to initial state
    useScheduleStore.setState({
      schedules: [],
      loading: false,
    });
    vi.clearAllMocks();
  });

  describe("fetchSchedules", () => {
    it("should fetch schedules for a given date", async () => {
      const mockSchedules: Schedule[] = [mockSchedule];
      mockGetSchedulesByDate.mockResolvedValue(mockSchedules);

      const store = useScheduleStore.getState();
      await store.fetchSchedules("2025-01-15");

      const state = useScheduleStore.getState();
      expect(mockGetSchedulesByDate).toHaveBeenCalledWith("2025-01-15");
      expect(state.schedules).toEqual(mockSchedules);
      expect(state.loading).toBe(false);
    });

    it("should set loading state while fetching", async () => {
      mockGetSchedulesByDate.mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve([]), 100);
          })
      );

      const store = useScheduleStore.getState();
      const fetchPromise = store.fetchSchedules("2025-01-15");

      // Check loading state immediately after starting fetch
      expect(useScheduleStore.getState().loading).toBe(true);

      await fetchPromise;

      expect(useScheduleStore.getState().loading).toBe(false);
    });

    it("should handle fetch error gracefully", async () => {
      mockGetSchedulesByDate.mockRejectedValue(new Error("Database error"));

      const store = useScheduleStore.getState();
      await store.fetchSchedules("2025-01-15");

      const state = useScheduleStore.getState();
      expect(state.schedules).toEqual([]);
      expect(state.loading).toBe(false);
    });
  });

  describe("addSchedule", () => {
    it("should create a new schedule and refresh the list", async () => {
      mockCreateSchedule.mockResolvedValue(2);
      mockGetSchedulesByDate.mockResolvedValue([
        mockSchedule,
        { ...mockSchedule, id: 2, title: "New Meeting" },
      ]);

      const store = useScheduleStore.getState();
      await store.addSchedule("2025-01-15", "New Meeting", 600, 660);

      expect(mockCreateSchedule).toHaveBeenCalledWith(
        "2025-01-15",
        "New Meeting",
        600,
        660
      );
      expect(mockGetSchedulesByDate).toHaveBeenCalledWith("2025-01-15");
      expect(useScheduleStore.getState().schedules).toHaveLength(2);
    });

    it("should handle create error gracefully", async () => {
      mockCreateSchedule.mockRejectedValue(new Error("Create failed"));

      const store = useScheduleStore.getState();
      await store.addSchedule("2025-01-15", "New Meeting", 600, 660);

      expect(useScheduleStore.getState().schedules).toEqual([]);
    });
  });

  describe("editSchedule", () => {
    it("should update an existing schedule", async () => {
      // Set initial state with a schedule
      useScheduleStore.setState({ schedules: [mockSchedule] });

      const updatedSchedule = {
        ...mockSchedule,
        title: "Updated Meeting",
        start_time: 570,
      };
      mockUpdateSchedule.mockResolvedValue();
      mockGetSchedulesByDate.mockResolvedValue([updatedSchedule]);

      const store = useScheduleStore.getState();
      await store.editSchedule(1, "Updated Meeting", 570, 600);

      expect(mockUpdateSchedule).toHaveBeenCalledWith(
        1,
        "Updated Meeting",
        570,
        600
      );
      expect(mockGetSchedulesByDate).toHaveBeenCalledWith(mockSchedule.date);
    });

    it("should not update if schedule not found", async () => {
      useScheduleStore.setState({ schedules: [mockSchedule] });

      const store = useScheduleStore.getState();
      await store.editSchedule(999, "Updated Meeting", 570, 600);

      expect(mockUpdateSchedule).not.toHaveBeenCalled();
    });

    it("should handle update error gracefully", async () => {
      useScheduleStore.setState({ schedules: [mockSchedule] });
      mockUpdateSchedule.mockRejectedValue(new Error("Update failed"));

      const store = useScheduleStore.getState();
      await store.editSchedule(1, "Updated Meeting", 570, 600);

      // Should not throw
      expect(mockUpdateSchedule).toHaveBeenCalled();
    });
  });

  describe("removeSchedule", () => {
    it("should delete a schedule and refresh the list", async () => {
      useScheduleStore.setState({ schedules: [mockSchedule] });
      mockDeleteSchedule.mockResolvedValue();
      mockGetSchedulesByDate.mockResolvedValue([]);

      const store = useScheduleStore.getState();
      await store.removeSchedule(1);

      expect(mockDeleteSchedule).toHaveBeenCalledWith(1);
      expect(mockGetSchedulesByDate).toHaveBeenCalledWith(mockSchedule.date);
      expect(useScheduleStore.getState().schedules).toEqual([]);
    });

    it("should not delete if schedule not found", async () => {
      useScheduleStore.setState({ schedules: [mockSchedule] });

      const store = useScheduleStore.getState();
      await store.removeSchedule(999);

      expect(mockDeleteSchedule).not.toHaveBeenCalled();
    });

    it("should handle delete error gracefully", async () => {
      useScheduleStore.setState({ schedules: [mockSchedule] });
      mockDeleteSchedule.mockRejectedValue(new Error("Delete failed"));

      const store = useScheduleStore.getState();
      await store.removeSchedule(1);

      // Should not throw
      expect(mockDeleteSchedule).toHaveBeenCalled();
    });
  });
});
