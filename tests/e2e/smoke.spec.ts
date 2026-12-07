import { expect, test } from "@playwright/test";

test("public homepage renders in English, Hindi, and Marathi with intro skip and drawer", async ({
  page,
}) => {
  await page.goto("/");

  // Wait for hydration and intro veil to clear
  const menuButton = page.getByRole("button", {
    name: /Open navigation menu/i,
  });
  await expect(menuButton).toHaveAttribute("data-hydrated", "true", {
    timeout: 15000,
  });

  const introDialog = page.getByRole("dialog", {
    name: /AAROH loading screen/i,
  });
  const skipButton = page.getByRole("button", { name: /Skip intro/i });
  if (await skipButton.isVisible({ timeout: 1000 }).catch(() => false)) {
    await skipButton.click();
  }
  await expect(introDialog).toBeHidden({ timeout: 5000 });

  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "A calmer way"
  );

  // Test animated navigation drawer opens and closes
  await menuButton.click();
  await expect(
    page.getByRole("dialog", { name: /Site navigation/i })
  ).toBeVisible();
  await page.getByRole("button", { name: /Close navigation menu/i }).click();

  await page.getByRole("link", { name: "हिन्दी" }).click();
  await expect(page).toHaveURL(/\/hi/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "एक शांत शुरुआत"
  );

  await page.getByRole("link", { name: "मराठी" }).click();
  await expect(page).toHaveURL(/\/mr/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "एक शांत सुरुवात"
  );
});

test("crisis page renders VERIFY_BEFORE_LAUNCH resources and reduced-motion works", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/crisis");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Crisis & Immediate Support"
  );
  await expect(page.getByText("VERIFY_BEFORE_LAUNCH").first()).toBeVisible();
});

test("health endpoint returns Phase 1 ok status with flags disabled", async ({
  request,
}) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.status).toBe("ok");
  expect(body.featureFlags).toEqual({
    appointments: false,
    mentorship: false,
    certificates: false,
    payments: false,
  });
});
