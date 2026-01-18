import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScheduleBlock } from "../ScheduleBlock";
import type { Schedule } from "../../../types";

// Mock the scheduleStore
const mockEditSchedule = vi.fn();
const mockRemoveSchedule = vi.fn();

vi.mock("../../../stores/scheduleStore", () => ({
  useScheduleStore: () => ({
    editSchedule: mockEditSchedule,
    removeSchedule: mockRemoveSchedule,
  }),
}));

const mockSchedule: Schedule = {
  id: 1,
  date: "2025-01-15",
  title: "Test Meeting",
  start_time: 540, // 9:00
  end_time: 600, // 10:00
  created_at: "2025-01-15T00:00:00",
  updated_at: "2025-01-15T00:00:00",
};

describe("ScheduleBlock", () => {
  const mockGridRef = { current: document.createElement("div") };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render schedule title", () => {
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    expect(screen.getByText("Test Meeting")).toBeInTheDocument();
  });

  it("should render time range", () => {
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    expect(screen.getByText("09:00 - 10:00")).toBeInTheDocument();
  });

  it("should enter edit mode when title is clicked", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    await user.click(screen.getByText("Test Meeting"));

    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
    expect(input).toHaveValue("Test Meeting");
  });

  it("should save title on Enter key", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    await user.click(screen.getByText("Test Meeting"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Updated Meeting{Enter}");

    expect(mockEditSchedule).toHaveBeenCalledWith(1, "Updated Meeting", 540, 600);
  });

  it("should save title on blur", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    await user.click(screen.getByText("Test Meeting"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Updated Meeting");
    fireEvent.blur(input);

    await waitFor(() => {
      expect(mockEditSchedule).toHaveBeenCalledWith(
        1,
        "Updated Meeting",
        540,
        600
      );
    });
  });

  it("should cancel edit on Escape key", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    await user.click(screen.getByText("Test Meeting"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Changed Title{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Test Meeting")).toBeInTheDocument();
    expect(mockEditSchedule).not.toHaveBeenCalled();
  });

  it("should not save if title is empty", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    await user.click(screen.getByText("Test Meeting"));

    const input = screen.getByRole("textbox");
    await user.clear(input);
    fireEvent.blur(input);

    await waitFor(() => {
      expect(mockEditSchedule).not.toHaveBeenCalled();
    });
  });

  it("should call removeSchedule when delete button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    // Find the delete button (it's in the group-hover state, so we need to find it)
    const container = screen.getByText("Test Meeting").closest("div.absolute");
    expect(container).toBeTruthy();

    const deleteButton = container!.querySelector(
      'button[class*="absolute"][class*="top-2"][class*="right-2"]'
    );
    expect(deleteButton).toBeTruthy();

    await user.click(deleteButton!);

    expect(mockRemoveSchedule).toHaveBeenCalledWith(1);
  });

  it("should position correctly based on time", () => {
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    const block = screen.getByText("Test Meeting").closest("div.absolute");
    expect(block).toBeTruthy();

    // Schedule starts at 9:00 (540 minutes from midnight)
    // Grid starts at 7:00 (420 minutes)
    // So offset is 540 - 420 = 120 minutes = 2 hours
    // At 60px per hour, top should be 120px
    expect(block).toHaveStyle({ top: "120px" });

    // Duration is 60 minutes = 1 hour = 60px
    expect(block).toHaveStyle({ height: "60px" });
  });

  it("should handle different column positions", () => {
    render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={1}
        totalColumns={2}
      />
    );

    const block = screen.getByText("Test Meeting").closest("div.absolute");
    expect(block).toBeTruthy();

    // Check that width is calculated for 2 columns
    const style = block!.getAttribute("style");
    expect(style).toContain("width:");
    expect(style).toContain("left:");
  });

  it("should not show time when block is too small", () => {
    const shortSchedule: Schedule = {
      ...mockSchedule,
      start_time: 540,
      end_time: 555, // Only 15 minutes
    };

    render(
      <ScheduleBlock
        schedule={shortSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={1}
      />
    );

    // Title should still be visible
    expect(screen.getByText("Test Meeting")).toBeInTheDocument();

    // Time should not be visible (block height < 40)
    expect(screen.queryByText("09:00 - 09:15")).not.toBeInTheDocument();
  });

  it("should use different colors based on column index", () => {
    const { rerender } = render(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={0}
        totalColumns={3}
      />
    );

    let block = screen.getByText("Test Meeting").closest("div.absolute");
    expect(block).toHaveClass("bg-emerald-500");

    rerender(
      <ScheduleBlock
        schedule={mockSchedule}
        gridRef={mockGridRef}
        columnIndex={1}
        totalColumns={3}
      />
    );

    block = screen.getByText("Test Meeting").closest("div.absolute");
    expect(block).toHaveClass("bg-teal-500");
  });
});
