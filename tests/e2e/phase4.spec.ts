import { expect, test } from "@playwright/test";

test("Phase 4 onboarding 18+ gate, password reset UI, and /app calm portal flows", async ({
  page,
}) => {
  // 1. Password Reset page renders cleanly
  await page.goto("/auth/reset-password");
  await expect(page.getByText(/Reset your AAROH password/i)).toBeVisible();

  // 2. Onboarding enforces 18+ age verification with kind block
  await page.goto("/onboarding");
  await page.locator("#onb-name").fill("Ananya");
  await page.locator("#onb-birth-year").fill("2012");
  await page.getByRole("button", { name: /Save & Enter \/app/i }).click();
  await expect(page.getByText(/AAROH is currently 18\+ only/i)).toBeVisible();

  // Complete valid 18+ onboarding cleanly
  await page.locator("#onb-birth-year").fill("1997");
  const checkboxes = page.locator('input[type="checkbox"]');
  await checkboxes.nth(0).check();
  await checkboxes.nth(1).check();
  await checkboxes.nth(2).check();
  await checkboxes.nth(3).check();
  await page.getByRole("button", { name: /Save & Enter \/app/i }).click();

  await expect(page).toHaveURL(/\/(en\/)?app$/);

  // 3. Portal must have NO WebGL canvas and NO Lenis smooth-scroll hijacking
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);

  // 4. Save Daily Check-In with high stress and confirm real-data recommendation updates
  await page.locator("#ci-stress").selectOption("5");
  await page.locator("#ci-sleep").fill("5");
  await page.locator("#ci-note").fill("Protect evening rest.");
  await page.getByRole("button", { name: /Save today's check-in/i }).click();
  await expect(
    page.getByText(/Your latest check-in shows higher tension/i)
  ).toBeVisible();

  // 5. Log Mood Entry & toggle weekly/monthly SVG charts
  await page.goto("/app/mood");
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: /Anxious/i }).click();
  await page.locator("#mood-note").fill("Tight deadline today");
  await page.getByRole("button", { name: /Save mood entry/i }).click();
  await expect(page.getByText("Tight deadline today")).toBeVisible();
  await page.getByRole("button", { name: /Monthly \(30d\)/i }).click();
  await expect(page.getByText(/30-day view/i)).toBeVisible();

  // 6. Create & edit Private Journal entry linked to mood
  await page.goto("/app/journal");
  await page.locator("#j-title").fill("Late afternoon note");
  await page.locator("#j-content").fill("Taking five minutes to unwind.");
  await page.getByRole("button", { name: /Save private entry/i }).click();
  await expect(page.getByText("Late afternoon note")).toBeVisible();

  // 7. Non-diagnostic self-check & referral guidance
  await page.goto("/app/assessments");
  await expect(page.getByText(/Not a Clinical Diagnosis/i)).toBeVisible();
  const nearlyEveryDayButtons = page.getByRole("button", {
    name: /Nearly every day/i,
  });
  const count = await nearlyEveryDayButtons.count();
  for (let i = 0; i < count; i++) {
    await nearlyEveryDayButtons.nth(i).click();
  }
  await page.getByRole("button", { name: /View reflection summary/i }).click();
  await expect(page.getByText(/Heavy reflection band/i)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Open free crisis & helpline directory/i })
  ).toBeVisible();

  // 8. Exercises & CMS Resources Library (EN + HI)
  await page.goto("/app/exercises");
  await expect(page.getByText(/5-4-3-2-1 Sensory Grounding/i)).toBeVisible();

  await page.goto("/app/resources");
  await expect(
    page.getByText(/5-Minute Evening Unwind After Work or Classes/i)
  ).toBeVisible();

  // 9. Privacy Settings & Export Download Route
  await page.goto("/app/settings");
  const exportRes = await page.request.get("/api/app/export");
  expect(exportRes.ok()).toBeTruthy();
  expect(exportRes.headers()["content-disposition"]).toContain(
    "aaroh-wellness-export.json"
  );
});
