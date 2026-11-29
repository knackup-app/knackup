import { expect, test } from "@playwright/test";

test("home page shows the KnackUp name", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /knackup/i })).toBeVisible();
});

test("health check answers ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(await res.json()).toMatchObject({ status: "ok" });
});
