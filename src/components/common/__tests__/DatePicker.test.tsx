import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DatePicker } from "../DatePicker";

// Mock the database module
vi.mock("../../../lib/database", () => ({
  getSchedulesByDate: vi.fn(),
  getTodosByDate: vi.fn(),
}));

import { getSchedulesByDate, getTodosByDate } from "../../../lib/database";

const mockGetSchedulesByDate = vi.mocked(getSchedulesByDate);
const mockGetTodosByDate = vi.mocked(getTodosByDate);

describe("DatePicker", () => {
  const mockOnDateSelect = vi.fn();
  const selectedDate = new Date(2025, 0, 15); // January 15, 2025

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSchedulesByDate.mockResolvedValue([]);
    mockGetTodosByDate.mockResolvedValue([]);
  });

  it("should render with formatted date", () => {
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    expect(screen.getByText("2025/01/15")).toBeInTheDocument();
  });

  it("should open calendar when button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    // Calendar should be visible with month header
    await waitFor(() => {
      expect(screen.getByText("2025年 1月")).toBeInTheDocument();
    });
  });

  it("should display weekday headers", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("Sun")).toBeInTheDocument();
      expect(screen.getByText("Mon")).toBeInTheDocument();
      expect(screen.getByText("Tue")).toBeInTheDocument();
      expect(screen.getByText("Wed")).toBeInTheDocument();
      expect(screen.getByText("Thu")).toBeInTheDocument();
      expect(screen.getByText("Fri")).toBeInTheDocument();
      expect(screen.getByText("Sat")).toBeInTheDocument();
    });
  });

  it("should display days of the month", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      // January 2025 has 31 days
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("15")).toBeInTheDocument();
      expect(screen.getByText("31")).toBeInTheDocument();
    });
  });

  it("should call onDateSelect when a day is clicked", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("20")).toBeInTheDocument();
    });

    await user.click(screen.getByText("20"));

    expect(mockOnDateSelect).toHaveBeenCalledTimes(1);
    const calledDate = mockOnDateSelect.mock.calls[0][0];
    expect(calledDate.getDate()).toBe(20);
    expect(calledDate.getMonth()).toBe(0); // January
    expect(calledDate.getFullYear()).toBe(2025);
  });

  it("should close calendar after selecting a date", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("2025年 1月")).toBeInTheDocument();
    });

    await user.click(screen.getByText("20"));

    await waitFor(() => {
      expect(screen.queryByText("2025年 1月")).not.toBeInTheDocument();
    });
  });

  it("should navigate to previous month", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("2025年 1月")).toBeInTheDocument();
    });

    // Find and click the previous month button (left arrow)
    const buttons = screen.getAllByRole("button");
    const prevButton = buttons.find((btn) =>
      btn.querySelector('svg path[d*="15 19l-7-7"]')
    );
    expect(prevButton).toBeTruthy();

    await user.click(prevButton!);

    await waitFor(() => {
      expect(screen.getByText("2024年 12月")).toBeInTheDocument();
    });
  });

  it("should navigate to next month", async () => {
    const user = userEvent.setup();
    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("2025年 1月")).toBeInTheDocument();
    });

    // Find and click the next month button (right arrow)
    const buttons = screen.getAllByRole("button");
    const nextButton = buttons.find((btn) =>
      btn.querySelector('svg path[d*="9 5l7 7"]')
    );
    expect(nextButton).toBeTruthy();

    await user.click(nextButton!);

    await waitFor(() => {
      expect(screen.getByText("2025年 2月")).toBeInTheDocument();
    });
  });

  it("should close calendar when clicking outside", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <div data-testid="outside">Outside</div>
        <DatePicker
          selectedDate={selectedDate}
          onDateSelect={mockOnDateSelect}
        />
      </div>
    );

    await user.click(screen.getByText("2025/01/15"));

    await waitFor(() => {
      expect(screen.getByText("2025年 1月")).toBeInTheDocument();
    });

    // Click outside the picker
    fireEvent.mouseDown(screen.getByTestId("outside"));

    await waitFor(() => {
      expect(screen.queryByText("2025年 1月")).not.toBeInTheDocument();
    });
  });

  it("should show indicator for dates with data", async () => {
    const user = userEvent.setup();

    // Mock that January 20, 2025 has data
    mockGetSchedulesByDate.mockImplementation((date) => {
      if (date === "2025-01-20") {
        return Promise.resolve([
          {
            id: 1,
            date,
            title: "Test",
            start_time: 540,
            end_time: 600,
            created_at: "",
            updated_at: "",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    render(
      <DatePicker selectedDate={selectedDate} onDateSelect={mockOnDateSelect} />
    );

    await user.click(screen.getByText("2025/01/15"));

    // Wait for data to load
    await waitFor(
      () => {
        // The day button for 20 should have a dot indicator
        const day20 = screen.getByText("20");
        const parentButton = day20.closest("button");
        expect(parentButton).toBeTruthy();
        // Check for indicator dot (span with specific classes)
        const indicator = parentButton?.querySelector("span.absolute");
        expect(indicator).toBeTruthy();
      },
      { timeout: 3000 }
    );
  });
});
