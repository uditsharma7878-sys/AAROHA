import { expect, test } from "@playwright/test";

test("Phase 8 /professional verification lifecycle, /admin review & flag gating, /app/appointments booking, cancellation, and suspension", async ({
  page,
  context,
}) => {
  // 1. Before any approved professional exists, /app/appointments clearly states services are not available
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "adult_user",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/app/appointments");
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await expect(
    page.getByText(/Professional services are not available yet/i)
  ).toBeVisible();

  // 2. Clinician submits application in /professional (test-only fixture)
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "verified_psychologist",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/professional");
  await page.locator("#pro-name").fill("TEST FIXTURE: Dr. Meera Rao");
  await page.locator("#pro-council").fill("RCI Test Council");
  await page.locator("#pro-license").fill("RCI-E2E-001");
  await page.locator("#pro-spec").fill("Counseling Psychology");
  await page
    .locator("#pro-bio")
    .fill(
      "Test-only fixture clinician verifying Phase 8 onboarding and booking flows."
    );
  await page.getByRole("button", { name: /Submit Application/i }).click();
  await expect(page.getByText("TEST FIXTURE: Dr. Meera Rao")).toBeVisible();
  await expect(
    page.getByText(/Public Listing & Services Locked/i)
  ).toBeVisible();

  // 3. Super admin approves in /admin/reviews and enables appointments flag in /admin/flags
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "super_admin",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/admin/reviews");
  const proCard = page
    .locator("div.rounded-xl", { hasText: "TEST FIXTURE: Dr. Meera Rao" })
    .first();
  await expect(proCard).toBeVisible();
  await proCard
    .getByPlaceholder("Document verification check outcome")
    .fill("E2E test fixture RCI credential verified.");
  await proCard.getByRole("button", { name: /^Approve$/i }).click();
  await expect(page.getByText(/Application updated \(approved\)/i)).toBeVisible();

  await page.goto("/admin/flags");
  await page
    .locator("#flag-reason")
    .fill("Enable appointments for E2E verified test fixture");
  await page.getByRole("button", { name: /^Enable Flag$/i }).first().click();
  await expect(
    page.getByText(/Feature flag "appointments" set to true/i)
  ).toBeVisible();

  await page.goto("/admin/audit");
  await expect(
    page.getByText(/admin\.review\.professional/i).first()
  ).toBeVisible();

  // 4. Approved clinician publishes an availability slot in /professional/availability
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "verified_psychologist",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/professional/availability");
  await page.getByRole("button", { name: /Publish Slot/i }).click();
  await expect(page.getByText(/Availability slot published/i)).toBeVisible();

  // 5. Adult user browses approved clinician, confirms confidentiality consent, books & cancels in /app/appointments
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "adult_user",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/app/appointments");
  await expect(page.getByText("TEST FIXTURE: Dr. Meera Rao")).toBeVisible();
  await page.locator("#appt-consent-checkbox").check();
  await page.locator("#appt-client-note").fill("Prefer English session");
  await page.getByRole("button", { name: /\(video\)/i }).first().click();
  await expect(page.getByText(/Appointment booked cleanly/i)).toBeVisible();

  // Cancel booked appointment with reason
  await page.getByPlaceholder("Reason to cancel").fill("Schedule change");
  await page.getByRole("button", { name: /^Cancel$/i }).click();
  await expect(page.getByText(/Cancelled \(within_policy\)/i)).toBeVisible();

  // 6. Super admin suspends the professional -> services immediately become unavailable again
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "super_admin",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/admin/reviews");
  const suspendCard = page
    .locator("div.rounded-xl", { hasText: "TEST FIXTURE: Dr. Meera Rao" })
    .first();
  await suspendCard.getByRole("button", { name: /^Suspend$/i }).click();
  await expect(
    page.getByText(/Application updated \(suspended\)/i)
  ).toBeVisible();

  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "adult_user",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/app/appointments");
  await expect(
    page.getByText(/Professional services are not available yet/i)
  ).toBeVisible();
});
