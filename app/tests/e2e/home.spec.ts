import { expect, test } from "@playwright/test";

test("home shows the roadmap and the first live mission", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /island 1: linux isle/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /the disk is full/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /start mission/i })).toBeVisible();
});

test("daily challenge starts with a timer", async ({ page }) => {
  await page.goto("/challenge");
  await page.getByRole("button", { name: /start the challenge/i }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(3);
});

test("mission 1 can be played to the end", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/mission/crash");
  await page.getByRole("button", { name: /start work/i }).click();
  // Walk through the captain's backend story: actions, predictions and Next.
  const tryIt = page.getByRole("button", { name: /now you try it/i });
  for (let s = 0; s < 15 && !(await tryIt.isVisible()); s++) {
    await page.waitForTimeout(500); // let the next line of the story come in
    const doIt = page.getByRole("button", { name: /do it for me/i });
    if (await doIt.isVisible()) {
      await doIt.click();
      continue;
    }
    const predict = page.getByRole("radio").first();
    if ((await predict.isVisible()) && (await predict.isEnabled())) await predict.click();
    const next = page.getByRole("button", { name: /^next|now you try it/i });
    if (await next.isVisible()) await next.click();
  }
  await tryIt.click();
  for (let i = 0; i < 3; i++) {
    await page.locator('button[aria-label^="Crash"]:not([disabled])').first().click();
    await page.waitForTimeout(2600);
  }
  await page.getByRole("button", { name: /take the 3 questions/i }).click();
  // Close the incident: try calls until each task is fixed.
  for (let q = 0; q < 3; q++) {
    const next = page.getByRole("button", { name: /next task|close the incident/i });
    await page.waitForTimeout(500);
    for (let i = 0; i < 3 && !(await next.isVisible()); i++) {
      const option = page.getByRole("radio").nth(i);
      if (await option.isEnabled()) await option.click();
      await page.waitForTimeout(400);
    }
    await next.click();
  }
  await expect(page.getByRole("heading", { name: /disaster fixed/i })).toBeVisible();
});

test("health check answers ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(await res.json()).toMatchObject({ status: "ok" });
});

test("linux isle: story, then fix the full disk in the practice terminal", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/mission/disk-full");
  await expect(page.getByRole("heading", { name: /the disk is full/i })).toBeVisible();
  await page.getByRole("button", { name: /start work/i }).click();
  const tryIt = page.getByRole("button", { name: /now you try it/i });
  for (let s = 0; s < 15 && !(await tryIt.isVisible()); s++) {
    await page.waitForTimeout(500);
    const doIt = page.getByRole("button", { name: /do it for me/i });
    if (await doIt.isVisible()) {
      await doIt.click({ force: true });
      continue;
    }
    const predict = page.getByRole("radio").first();
    if ((await predict.isVisible()) && (await predict.isEnabled()))
      await predict.click({ force: true });
    const next = page.getByRole("button", { name: /^next/i });
    if (await next.isVisible()) await next.click({ force: true });
  }
  await tryIt.click({ force: true });
  const shell = page.getByRole("textbox", { name: /type a command/i });
  for (const cmd of ["df -h", "du -sh /var/log/*", "truncate -s 0 /var/log/app/app.log"]) {
    await shell.fill(cmd);
    await shell.press("Enter");
  }
  // without sudo the shell asks for it
  await expect(page.getByText(/put sudo in front/i)).toBeVisible();
  for (const cmd of ["sudo truncate -s 0 /var/log/app/app.log", "df -h"]) {
    await shell.fill(cmd);
    await shell.press("Enter");
  }
  await expect(page.getByText(/Done: Disk at 11%/)).toBeVisible();
  await expect(page.getByRole("button", { name: /take the 3 questions/i })).toBeEnabled();
});

test("docker yard: mission brief and both situations open", async ({ page }) => {
  await page.goto("/mission/container-exits");
  await expect(page.getByRole("heading", { name: /the container won't start/i })).toBeVisible();
  await page.getByRole("tab", { name: /port is already allocated/i }).click();
  await expect(page.getByText(/only one container can publish a given host port/i)).toBeVisible();
});
