import { expect, test } from "@playwright/test";

test("public homepage renders in EN/HI/MR with persistent crisis bar, drawer, and footer motion toggle", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: /Get help now/i })).toBeVisible();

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

  // Test footer global motion toggle
  const motionToggle = page.getByRole("button", {
    name: /Motion: Calm On/i,
  });
  await motionToggle.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-aaroh-motion",
    "reduced"
  );
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);

  // Switch back to English/Hindi/Marathi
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

test("18+ registration blocks under-18 kindly and trust/crisis pages render", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  // Under reduced motion, WebGL canvas never mounts
  await page.goto("/");
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);

  // Check Trust & Safety page
  await page.goto("/trust");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Trust, Privacy & Safety"
  );

  // Check 18+ age gate on /auth/register
  await page.goto("/auth/register");
  await page.locator("#reg-name").fill("Young Visitor");
  await page.locator("#reg-email").fill("young@example.com");
  await page.locator("#reg-password").fill("SafePass123!");
  await page.locator("#reg-birth-year").fill("2012");
  await page.getByRole("button", { name: /Create 18\+ account/i }).click();
  await expect(page.getByText(/AAROH is currently 18\+ only/i)).toBeVisible();

  // Check Crisis page
  await page.goto("/crisis");
  await expect(page.getByText("VERIFY_BEFORE_LAUNCH").first()).toBeVisible();

  // Check mobile header fits cleanly within 375px without clipping
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const mobileMenuBox = await page
    .getByRole("button", { name: /Open navigation menu/i })
    .boundingBox();
  expect(mobileMenuBox).not.toBeNull();
  expect(mobileMenuBox!.x + mobileMenuBox!.width).toBeLessThanOrEqual(375);
});

test("health and contact API routes validate cleanly", async ({ request }) => {
  const health = await request.get("/api/health");
  expect(health.ok()).toBeTruthy();

  const badContact = await request.post("/api/contact", {
    data: { name: "A", email: "bad", topic: "general", message: "short" },
  });
  expect(badContact.status()).toBe(400);

  const validContact = await request.post("/api/contact", {
    data: {
      name: "Aarav Sharma",
      email: "aarav@example.com",
      topic: "general",
      message: "Checking the Phase 3 contact API validation flow.",
      locale: "en",
    },
  });
  // Without local Supabase configured, returns honest 503 SUPABASE_NOT_CONFIGURED
  expect(validContact.status()).toBe(503);
});
