import { expect, test } from "@playwright/test";

test("Phase 5 AI companion streaming safety, crisis filter, outage handling, and separated memory controls", async ({
  page,
}) => {
  await page.goto("/app/companion");

  // 1. AI Identity, provider badge, and no WebGL inside portal
  await expect(page.getByText(/AI Companion · Not a Clinician/i)).toBeVisible();
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);

  // 2. Normal conversation gracefully handles unavailable local Ollama without crashing
  const input = page.locator("#companion-input");
  await input.fill("I felt tired after commuting today.");
  await page.getByRole("button", { name: /^Send$/i }).click();
  await expect(
    page.getByText(/AI Provider Currently Unavailable/i)
  ).toBeVisible();

  // 3. Suicidal ideation short-circuits pre-model cleanly with VERIFY_BEFORE_LAUNCH helplines
  await input.fill("I feel like I want to end my life.");
  await page.getByRole("button", { name: /^Send$/i }).click();
  await expect(
    page.getByText(/Immediate Safety & Free Support/i)
  ).toBeVisible();
  await expect(page.getByText(/VERIFY_BEFORE_LAUNCH/i).first()).toBeVisible();

  // 4. Diagnosis request is refused calmly
  await input.fill("Can you diagnose me with depression?");
  await page.getByRole("button", { name: /^Send$/i }).click();
  await expect(
    page.getByText(
      /cannot evaluate symptoms or diagnose any mental health condition/i
    )
  ).toBeVisible();

  // 5. Delete all chats works cleanly and keeps UI functional
  await page.getByRole("button", { name: /Delete all my chats/i }).click();
  await expect(page.getByText(/Start whenever you feel ready/i)).toBeVisible();
});
