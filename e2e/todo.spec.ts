import { test, expect } from "@playwright/test";

test.describe("Todo Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for the app to load
    await page.waitForSelector("main");
  });

  test("should display todo list section", async ({ page }) => {
    // Check that the todo section is visible (UI shows "Tasks" not "To Do")
    await expect(page.locator('text="Tasks"').first()).toBeVisible();
  });

  test("should have input for adding new todo", async ({ page }) => {
    // Find the todo input field (placeholder is "Add a new task...")
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).or(
      page.locator('input[placeholder*="タスク"]')
    );

    // If there's a visible input, check it
    await expect(todoInput.first()).toBeVisible();
    await expect(todoInput.first()).toBeEnabled();
  });

  test("should add a new todo", async ({ page }) => {
    // Find the todo input field (placeholder is "Add a new task...")
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).or(
      page.locator('input[placeholder*="タスク"]')
    ).first();

    // Type a new todo
    await todoInput.fill("Test Todo Item");
    await todoInput.press("Enter");

    // The todo should appear in the list
    await expect(page.locator('text="Test Todo Item"')).toBeVisible();
  });

  test("should toggle todo completion", async ({ page }) => {
    // First, add a todo to ensure we have one to toggle
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).first();

    await todoInput.fill("Toggle Test Todo");
    await todoInput.press("Enter");

    // Wait for the todo to appear
    await expect(page.locator('text="Toggle Test Todo"')).toBeVisible();

    // Find the todo item we just created
    const todoItem = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      hasText: "Toggle Test Todo",
    }).first();

    // Find the checkbox button (w-6 h-6 rounded-full border-2)
    const checkbox = todoItem.locator('button[class*="rounded-full"][class*="border-2"]').first();

    // Get initial state (no checkmark svg when uncompleted)
    const initialHasCheck = await checkbox.locator("svg").isVisible();
    expect(initialHasCheck).toBe(false); // Should start unchecked

    // Click to toggle
    await checkbox.click();

    // Wait for state to update
    await page.waitForTimeout(500);

    // Should now have checkmark
    const newHasCheck = await checkbox.locator("svg").isVisible();
    expect(newHasCheck).toBe(true);
  });

  test("should edit todo by clicking on it", async ({ page }) => {
    // First, add a todo to ensure we have one to edit
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).first();

    await todoInput.fill("Edit Test Todo");
    await todoInput.press("Enter");

    // Wait for the todo to appear
    await expect(page.locator('text="Edit Test Todo"')).toBeVisible();

    // Press Escape to ensure we exit any editing mode and blur focus
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);

    // Click on Tasks header to blur any focused input
    await page.locator('h2:has-text("Tasks")').click();
    await page.waitForTimeout(200);

    // Find the todo item we just created - look for the span with cursor-pointer
    const todoItem = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      hasText: "Edit Test Todo",
    }).first();

    // Wait for span to be visible (editing mode should be off now)
    const content = todoItem.locator("span").filter({ hasText: "Edit Test Todo" }).first();
    await expect(content).toBeVisible({ timeout: 3000 });
    await content.click();

    // Should show an input for editing
    const input = todoItem.locator("input[type='text']");
    await expect(input).toBeVisible();
  });

  test("should delete todo by clearing content", async ({ page }) => {
    // First, add a todo to ensure we have one to delete
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).first();

    await todoInput.fill("Delete Test Todo");
    await todoInput.press("Enter");

    // Wait for the todo to appear
    await expect(page.locator('text="Delete Test Todo"')).toBeVisible();

    // Press Escape to ensure we exit any editing mode and blur focus
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);

    // Click on Tasks header to blur any focused input
    await page.locator('h2:has-text("Tasks")').click();
    await page.waitForTimeout(200);

    // Find the todo item we just created
    const todoItem = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      hasText: "Delete Test Todo",
    }).first();

    // Wait for span to be visible (editing mode should be off now)
    const content = todoItem.locator("span").filter({ hasText: "Delete Test Todo" }).first();
    await expect(content).toBeVisible({ timeout: 3000 });
    await content.click();

    // Clear the input and press Enter
    const input = todoItem.locator("input[type='text']");
    await expect(input).toBeVisible();
    await input.fill("");
    await input.press("Enter");

    // The todo with that text should be gone
    await expect(page.locator('text="Delete Test Todo"').first()).not.toBeVisible();
  });

  test("should show completed todos with strikethrough", async ({ page }) => {
    // First, add a todo and complete it
    const todoInput = page.locator('input[placeholder*="task"]').or(
      page.locator('input[placeholder*="Task"]')
    ).first();

    await todoInput.fill("Strikethrough Test Todo");
    await todoInput.press("Enter");

    // Wait for the todo to appear
    await expect(page.locator('text="Strikethrough Test Todo"')).toBeVisible();

    // Find the todo item and toggle it to completed
    const todoItem = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      hasText: "Strikethrough Test Todo",
    }).first();

    const checkbox = todoItem.locator('button[class*="rounded-full"][class*="border-2"]').first();
    await checkbox.click();

    // Wait for state to update
    await page.waitForTimeout(500);

    // The completed todo should have line-through style
    const completedText = todoItem.locator("span[class*='line-through']");
    await expect(completedText).toBeVisible();
  });
});
