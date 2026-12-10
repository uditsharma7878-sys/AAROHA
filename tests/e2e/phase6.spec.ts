import { expect, test } from "@playwright/test";

test("Phase 6 admin access control, non-admin blocking, privilege escalation guards, and governance workflows", async ({
  page,
  context,
}) => {
  // 1. Non-admin role (adult_user) is blocked from /admin page and ALL /api/admin/* endpoints
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "adult_user",
      url: "http://127.0.0.1:3000",
    },
  ]);

  await page.goto("/admin");
  await expect(
    page.getByText(/403 · Administrative Access Restricted/i)
  ).toBeVisible();
  await expect(page.getByText(/Platform Operations Overview/i)).toHaveCount(0);

  for (const apiPath of [
    "/api/admin/metrics",
    "/api/admin/users",
    "/api/admin/reviews",
    "/api/admin/cms",
    "/api/admin/moderation",
    "/api/admin/notifications",
    "/api/admin/flags",
    "/api/admin/audit",
    "/api/admin/settings",
    "/api/admin/break-glass",
  ]) {
    const res = await page.request.get(apiPath, {
      headers: { "x-aaroh-preview-role": "adult_user" },
    });
    expect(res.status(), `Expected 403 for adult_user on ${apiPath}`).toBe(403);
  }

  // 2. Standard admin is blocked from super_admin-only /admin/flags and escalation endpoints
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "admin",
      url: "http://127.0.0.1:3000",
    },
  ]);

  await page.goto("/admin/flags");
  await expect(
    page.getByText(/403 · Administrative Access Restricted/i)
  ).toBeVisible();

  const escalateRes = await page.request.patch("/api/admin/users", {
    headers: { "x-aaroh-preview-role": "admin" },
    data: {
      targetUserId: "00000000-0000-4000-8000-000000000099",
      primaryRole: "super_admin",
      accountStatus: "active",
      reason: "Playwright escalation probe",
    },
  });
  expect(escalateRes.status()).toBe(403);

  const bgDenied = await page.request.post("/api/admin/break-glass", {
    headers: { "x-aaroh-preview-role": "admin" },
    data: {
      scope: "imminent_life_safety",
      referenceTicket: "PROBE-1",
      justification:
        "Standard admin attempting break glass in Playwright test.",
    },
  });
  expect(bgDenied.status()).toBe(403);

  // 3. Authorized super_admin sees real honest metrics (0 verified clinicians, 0 pending) & full modules
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "super_admin",
      url: "http://127.0.0.1:3000",
    },
  ]);

  await page.goto("/admin");
  await expect(page.getByText(/Platform Operations Overview/i)).toBeVisible();
  await expect(page.getByText(/Zero clinicians verified yet/i)).toBeVisible();
  await expect(page.getByText(/No pending applications/i)).toBeVisible();

  // Navigate to Feature Flags (super_admin allowed)
  await page.goto("/admin/flags");
  await expect(page.getByText(/Platform Feature Flags/i)).toBeVisible();
  await expect(
    page.getByText(/OFF \(Safe Launch Default\)/i).first()
  ).toBeVisible();

  // Navigate to Settings & Break-Glass Safeguarding and record an event
  await page.goto("/admin/settings");
  await expect(
    page.getByText(/Operational Settings & Logged Break-Glass Procedure/i)
  ).toBeVisible();
  await page.locator("#bg-ticket").fill("SAFE-E2E-2026");
  await page
    .locator("#bg-just")
    .fill(
      "E2E safeguarding verification ticket documented by authorized super admin."
    );
  await page
    .getByRole("button", { name: /Record Safeguarding Break-Glass Event/i })
    .click();
  await expect(page.getByText(/SAFE-E2E-2026/i)).toBeVisible();

  // Verify the break-glass event appears cleanly in Audit Logs
  await page.goto("/admin/audit");
  await expect(
    page.getByText(/admin\.break_glass\.invoked/i).first()
  ).toBeVisible();
});
