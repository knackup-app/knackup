import { expect, test } from "@playwright/test";

test("home shows the roadmap and the first live mission", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /season 1: harbor island/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /the app crashes/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /start mission/i })).toBeVisible();
});

test("daily challenge starts with a timer", async ({ page }) => {
  await page.goto("/challenge");
  await page.getByRole("button", { name: /start the challenge/i }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(3);
});

test("mission 1 can be played to the end", async ({ page }) => {
  await page.goto("/mission/crash");
  await page.getByRole("button", { name: /play the disaster/i }).click();
  for (let i = 0; i < 3; i++) {
    await page.locator('button[aria-label^="Crash"]:not([disabled])').first().click();
    await page.waitForTimeout(2600);
  }
  await page.getByRole("button", { name: /see how it works/i }).click();
  await page.getByRole("button", { name: /take the 3 questions/i }).click();
  for (let q = 0; q < 3; q++) {
    await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: /next question|finish mission/i }).click();
  }
  await expect(page.getByRole("heading", { name: /disaster fixed/i })).toBeVisible();
});

test("health check answers ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(await res.json()).toMatchObject({ status: "ok" });
});
