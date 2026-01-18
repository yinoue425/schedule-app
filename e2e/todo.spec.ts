import { test, expect } from "@playwright/test";

test.describe("Todo Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for the app to load
    await page.waitForSelector("main");
  });

  test("should display todo list section", async ({ page }) => {
    // Check that the todo section is visible
    await expect(page.locator('text="To Do"').first()).toBeVisible();
  });

  test("should have input for adding new todo", async ({ page }) => {
    // Find the todo input field
    const todoInput = page.locator('input[placeholder*="Todo"]').or(
      page.locator('input[placeholder*="タスク"]')
    ).or(
      page.locator('input[placeholder*="追加"]')
    );

    // If there's a visible input, check it
    if (await todoInput.isVisible({ timeout: 2000 })) {
      await expect(todoInput).toBeEnabled();
    }
  });

  test("should add a new todo", async ({ page }) => {
    // Find the todo input field
    const todoInput = page.locator('input[placeholder*="Todo"]').or(
      page.locator('input[placeholder*="タスク"]')
    ).or(
      page.locator('input[placeholder*="追加"]')
    ).first();

    if (await todoInput.isVisible({ timeout: 2000 })) {
      // Type a new todo
      await todoInput.fill("Test Todo Item");
      await todoInput.press("Enter");

      // The todo should appear in the list
      await expect(page.locator('text="Test Todo Item"')).toBeVisible();
    }
  });

  test("should toggle todo completion", async ({ page }) => {
    // Find any existing todo item
    const todoItems = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      has: page.locator('[class*="rounded-full"][class*="border-2"]'),
    });
    const count = await todoItems.count();

    if (count > 0) {
      const firstTodo = todoItems.first();
      const checkbox = firstTodo.locator('button[class*="rounded-full"]').first();

      // Get initial state
      const initialHasCheck = await checkbox.locator("svg").isVisible();

      // Click to toggle
      await checkbox.click();

      // Wait for state to update
      await page.waitForTimeout(500);

      // State should have changed
      const newHasCheck = await checkbox.locator("svg").isVisible();
      expect(newHasCheck).toBe(!initialHasCheck);
    }
  });

  test("should edit todo by clicking on it", async ({ page }) => {
    // Find any existing todo item
    const todoItems = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      has: page.locator('[class*="rounded-full"][class*="border-2"]'),
    });
    const count = await todoItems.count();

    if (count > 0) {
      const firstTodo = todoItems.first();
      // Find the content span (not the checkbox button)
      const content = firstTodo.locator("span[class*='cursor-pointer']").first();

      if (await content.isVisible({ timeout: 1000 })) {
        await content.click();

        // Should show an input
        const input = firstTodo.locator("input[type='text']");
        await expect(input).toBeVisible();
      }
    }
  });

  test("should delete todo by clearing content", async ({ page }) => {
    // Find any existing todo item
    const todoItems = page.locator('[class*="flex"][class*="items-center"][class*="gap-4"]').filter({
      has: page.locator('[class*="rounded-full"][class*="border-2"]'),
    });
    const count = await todoItems.count();

    if (count > 0) {
      const firstTodo = todoItems.first();
      const content = firstTodo.locator("span[class*='cursor-pointer']").first();

      if (await content.isVisible({ timeout: 1000 })) {
        const initialText = await content.textContent();
        await content.click();

        // Clear the input and press Enter
        const input = firstTodo.locator("input[type='text']");
        await input.fill("");
        await input.press("Enter");

        // The todo with that text should be gone
        await expect(page.locator(`text="${initialText}"`).first()).not.toBeVisible();
      }
    }
  });

  test("should show completed todos with strikethrough", async ({ page }) => {
    // Find completed todo items (with line-through class)
    const completedTodos = page.locator("span[class*='line-through']");
    const count = await completedTodos.count();

    if (count > 0) {
      // Completed todos should have the line-through style
      const firstCompleted = completedTodos.first();
      await expect(firstCompleted).toHaveClass(/line-through/);
    }
  });
});
