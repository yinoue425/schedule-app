import { test, expect } from "@playwright/test";
import { format, addDays, subDays } from "date-fns";

test.describe("Date Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for the app to load
    await page.waitForSelector("main");
  });

  test("should display current date", async ({ page }) => {
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    // The header should show today's date
    await expect(page.locator(`text="${formattedDate}"`)).toBeVisible();
  });

  test("should have navigation buttons", async ({ page }) => {
    // Find previous and next day buttons
    const prevButton = page.locator('button:has(svg path[d*="15 19l-7-7"])');
    const nextButton = page.locator('button:has(svg path[d*="9 5l7 7"])');

    await expect(prevButton).toBeVisible();
    await expect(nextButton).toBeVisible();
  });

  test("should have today button when not on current date", async ({ page }) => {
    // Today button is hidden when current date is selected
    // First, navigate to next day
    const nextButton = page.locator('button:has(svg path[d*="9 5l7 7"])');
    await nextButton.click();

    // Handle modal if it appears
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');
    if (await modal.isVisible({ timeout: 1000 })) {
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    // Now Today button should be visible
    const todayButton = page.locator('button:has-text("Today")');
    await expect(todayButton).toBeVisible();
  });

  test("should navigate to previous day", async ({ page }) => {
    const today = new Date();
    const yesterday = subDays(today, 1);
    const yesterdayFormatted = format(yesterday, "yyyy/MM/dd");

    // Click previous day button
    const prevButton = page.locator('button:has(svg path[d*="15 19l-7-7"])');
    await prevButton.click();

    // Should show confirmation modal or navigate directly
    // Check for either the modal or the date change
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');

    if (await modal.isVisible({ timeout: 1000 })) {
      // Click OK button to confirm
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    // Date should have changed
    await expect(page.locator(`text="${yesterdayFormatted}"`)).toBeVisible({
      timeout: 3000,
    });
  });

  test("should navigate to next day", async ({ page }) => {
    const today = new Date();
    const tomorrow = addDays(today, 1);
    const tomorrowFormatted = format(tomorrow, "yyyy/MM/dd");

    // Click next day button
    const nextButton = page.locator('button:has(svg path[d*="9 5l7 7"])');
    await nextButton.click();

    // Should show confirmation modal or navigate directly
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');

    if (await modal.isVisible({ timeout: 1000 })) {
      // Click OK button to confirm
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    // Date should have changed
    await expect(page.locator(`text="${tomorrowFormatted}"`)).toBeVisible({
      timeout: 3000,
    });
  });

  test("should open date picker", async ({ page }) => {
    // Click on the date to open the picker
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    await page.locator(`text="${formattedDate}"`).click();

    // Calendar should be visible
    const calendar = page.locator('[class*="absolute"][class*="bg-white"][class*="rounded-xl"][class*="shadow"]');
    await expect(calendar).toBeVisible();
  });

  test("should display month and year in date picker", async ({ page }) => {
    // Click on the date to open the picker
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    await page.locator(`text="${formattedDate}"`).click();

    // Should show current month and year in Japanese format
    const monthYear = format(today, "yyyy年 M月");
    await expect(page.locator(`text="${monthYear}"`)).toBeVisible();
  });

  test("should navigate months in date picker", async ({ page }) => {
    // Open date picker
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    await page.locator(`text="${formattedDate}"`).click();

    // Navigate to next month
    const nextMonthButton = page.locator('[class*="absolute"] button:has(svg path[d*="9 5l7 7"])');
    await nextMonthButton.click();

    // Should show next month
    const nextMonth = addDays(today, 31);
    const nextMonthYear = format(nextMonth, "yyyy年 M月");
    await expect(page.locator(`text="${nextMonthYear}"`)).toBeVisible();
  });

  test("should select date from date picker", async ({ page }) => {
    // Open date picker
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    await page.locator(`text="${formattedDate}"`).click();

    // Click on day 15 (or any day that exists)
    const day15Button = page.locator('[class*="absolute"][class*="bg-white"] button:has-text("15")');
    await day15Button.click();

    // Modal might appear for new dates
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');

    if (await modal.isVisible({ timeout: 1000 })) {
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    // Date picker should close
    const calendar = page.locator('[class*="absolute"][class*="bg-white"][class*="rounded-xl"][class*="shadow"]');
    await expect(calendar).not.toBeVisible();
  });

  test("should cancel date change via modal", async ({ page }) => {
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    // Click next day button
    const nextButton = page.locator('button:has(svg path[d*="9 5l7 7"])');
    await nextButton.click();

    // If modal appears, cancel it
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');

    if (await modal.isVisible({ timeout: 1000 })) {
      const cancelButton = modal.locator('button:has-text("キャンセル")');
      await cancelButton.click();

      // Date should remain the same
      await expect(page.locator(`text="${formattedDate}"`)).toBeVisible();
    }
  });

  test("should return to today after navigating away", async ({ page }) => {
    const today = new Date();
    const formattedDate = format(today, "yyyy/MM/dd");

    // Navigate away
    const nextButton = page.locator('button:has(svg path[d*="9 5l7 7"])');
    await nextButton.click();

    // Handle modal if it appears
    const modal = page.locator('[class*="fixed"][class*="inset-0"][class*="bg-black"]');
    if (await modal.isVisible({ timeout: 1000 })) {
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    // Click today button to return
    const todayButton = page.locator('button:has-text("Today")').or(
      page.locator('button:has-text("今日")')
    );
    await todayButton.click();

    // Should be back to today (might need to handle modal again)
    if (await modal.isVisible({ timeout: 1000 })) {
      const okButton = modal.locator('button:has-text("OK")');
      await okButton.click();
    }

    await expect(page.locator(`text="${formattedDate}"`)).toBeVisible({
      timeout: 3000,
    });
  });
});
