import { create } from "zustand";
import type { Schedule } from "../types";
import {
  getSchedulesByDate,
  createSchedule,
  updateSchedule,
  deleteSchedule,
} from "../lib/database";

interface ScheduleStore {
  schedules: Schedule[];
  loading: boolean;
  fetchSchedules: (date: string) => Promise<void>;
  addSchedule: (
    date: string,
    title: string,
    startTime: number,
    endTime: number
  ) => Promise<void>;
  editSchedule: (
    id: number,
    title: string,
    startTime: number,
    endTime: number
  ) => Promise<void>;
  removeSchedule: (id: number) => Promise<void>;
}

export const useScheduleStore = create<ScheduleStore>((set, get) => ({
  schedules: [],
  loading: false,
  fetchSchedules: async (date: string) => {
    set({ loading: true });
    try {
      const schedules = await getSchedulesByDate(date);
      set({ schedules, loading: false });
    } catch (error) {
      console.error("Failed to fetch schedules:", error);
      set({ loading: false });
    }
  },
  addSchedule: async (
    date: string,
    title: string,
    startTime: number,
    endTime: number
  ) => {
    try {
      await createSchedule(date, title, startTime, endTime);
      await get().fetchSchedules(date);
    } catch (error) {
      console.error("Failed to add schedule:", error);
    }
  },
  editSchedule: async (
    id: number,
    title: string,
    startTime: number,
    endTime: number
  ) => {
    try {
      const schedule = get().schedules.find((s) => s.id === id);
      if (schedule) {
        await updateSchedule(id, title, startTime, endTime);
        await get().fetchSchedules(schedule.date);
      }
    } catch (error) {
      console.error("Failed to edit schedule:", error);
    }
  },
  removeSchedule: async (id: number) => {
    try {
      const schedule = get().schedules.find((s) => s.id === id);
      if (schedule) {
        await deleteSchedule(id);
        await get().fetchSchedules(schedule.date);
      }
    } catch (error) {
      console.error("Failed to remove schedule:", error);
    }
  },
}));
