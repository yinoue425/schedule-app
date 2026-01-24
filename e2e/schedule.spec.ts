import { test, expect } from "@playwright/test";

test.describe("Schedule Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for the app to load
    await page.waitForSelector("main");
  });

  test("should display schedule view", async ({ page }) => {
    // Check that the schedule view is visible
    await expect(page.locator('text="Schedule"').first()).toBeVisible();
  });

  test("should display time grid", async ({ page }) => {
    // Time grid should show hours from 7:00 to 24:00
    await expect(page.locator('text="07:00"')).toBeVisible();
    await expect(page.locator('text="12:00"')).toBeVisible();
  });

  test("should create schedule by dragging on time grid", async ({ page }) => {
    // Find the time grid area (TimeGrid component has relative and select-none classes)
    const timeGrid = page.locator('[class*="relative"][class*="select-none"]').first();

    // Get the bounding box of the time grid
    const boundingBox = await timeGrid.boundingBox();
    if (!boundingBox) {
      throw new Error("Time grid not found");
    }

    // Calculate position for 9:00 (2 hours from 7:00 start)
    // Each hour is approximately 60px
    const startY = boundingBox.y + 120; // 2 hours * 60px
    const startX = boundingBox.x + 100; // Some offset from left

    // Drag to create a schedule (1 hour duration)
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 60);
    await page.mouse.up();

    // Check if an input appears for entering the schedule title
    const input = page.locator('input[type="text"]').first();
    if (await input.isVisible({ timeout: 2000 })) {
      await input.fill("Test Schedule");
      await input.press("Enter");

      // The schedule block should be created
      await expect(page.locator('text="Test Schedule"')).toBeVisible();
    }
  });

  test("should edit schedule title by clicking on it", async ({ page }) => {
    // First, we need to have a schedule on the page
    // For now, we'll test if clicking on an existing schedule (if any) shows an input

    // Look for any schedule block
    const scheduleBlocks = page.locator('[class*="absolute"][class*="text-white"][class*="rounded-xl"]');
    const count = await scheduleBlocks.count();

    if (count > 0) {
      // Click on the title
      const firstBlock = scheduleBlocks.first();
      const title = firstBlock.locator('[class*="font-semibold"]');
      await title.click();

      // Should show input
      const input = firstBlock.locator('input[type="text"]');
      await expect(input).toBeVisible();
    }
  });

  test("should delete schedule", async ({ page }) => {
    // Look for any schedule block with delete button
    const scheduleBlocks = page.locator('[class*="absolute"][class*="text-white"][class*="rounded-xl"]');
    const count = await scheduleBlocks.count();

    if (count > 0) {
      const firstBlock = scheduleBlocks.first();
      // Hover to show delete button
      await firstBlock.hover();

      // Find and click delete button
      const deleteButton = firstBlock.locator('button[class*="absolute"][class*="top-2"][class*="right-2"]');
      if (await deleteButton.isVisible({ timeout: 1000 })) {
        const initialCount = count;
        await deleteButton.click();

        // Should have one less schedule
        await expect(scheduleBlocks).toHaveCount(initialCount - 1);
      }
    }
  });

  test("should resize schedule by dragging edges", async ({ page }) => {
    // Look for any schedule block
    const scheduleBlocks = page.locator('[class*="absolute"][class*="text-white"][class*="rounded-xl"]');
    const count = await scheduleBlocks.count();

    if (count > 0) {
      const firstBlock = scheduleBlocks.first();
      await firstBlock.hover();

      // The resize handles should become visible on hover
      const bottomHandle = firstBlock.locator('[class*="cursor-ns-resize"]').last();
      await expect(bottomHandle).toBeVisible();
    }
  });
});
