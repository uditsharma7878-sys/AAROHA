import { expect, test } from "@playwright/test";

test("Phase 7 /internship portal application, admin review integration, learning modules, fictional simulations, community moderation, and flag-gated certificates", async ({
  page,
  context,
}) => {
  // 1. Start as internship_applicant -> apply & see learning modules gated
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "internship_applicant",
      url: "http://127.0.0.1:3000",
    },
  ]);

  await page.goto("/internship");
  await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await expect(
    page.getByText(/Applied Psychology Internship & Ethics Track/i)
  ).toBeVisible();
  await expect(page.getByText(/mentorship: OFF/i)).toBeVisible();

  await page.locator("#int-name").fill("Kavya Deshmukh");
  await page.locator("#int-inst").fill("Savitribai Phule Pune University");
  await page.locator("#int-degree").fill("M.A. Counseling Psychology");
  await page.locator("#int-year").fill("2nd Year");
  await page
    .locator("#int-statement")
    .fill(
      "Applying to study Indian non-clinical ethical boundaries and DPDP privacy standards."
    );
  await page.getByRole("button", { name: /Submit Application/i }).click();
  await expect(page.getByText("Kavya Deshmukh")).toBeVisible();

  // Learning modules are locked while still an applicant
  await page.goto("/internship/modules");
  await expect(
    page.getByText(/Learning Modules Locked Until Approval/i)
  ).toBeVisible();

  // 2. Switch to super_admin -> approve application with batch & mentor in /admin/reviews
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "super_admin",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/admin/reviews");
  await expect(page.getByText("Kavya Deshmukh")).toBeVisible();
  await page.getByPlaceholder("e.g. INT-2026-B1").first().fill("INT-2026-B1");
  await page.getByRole("button", { name: /^Approve$/i }).first().click();
  await expect(page.getByText(/Application updated \(approved\)/i)).toBeVisible();

  // 3. Switch to psychology_student -> complete modules, fictional simulations, community post & report
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "psychology_student",
      url: "http://127.0.0.1:3000",
    },
  ]);

  await page.goto("/internship/modules");
  await expect(
    page.getByText(/Structured Psychology & Ethics Modules/i)
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Mark Reading Complete/i })
    .first()
    .click();
  await expect(page.getByText(/Reading Completed/i).first()).toBeVisible();

  await page.goto("/internship/simulations");
  await expect(
    page.getByText(/100% Fictional Training Material/i)
  ).toBeVisible();
  await page
    .getByLabel(/Respond warmly without panic/i)
    .check();
  await page
    .getByRole("button", { name: /Submit Ethical Choice/i })
    .first()
    .click();
  await expect(page.getByText(/Best Practice Selected/i).first()).toBeVisible();

  await page.goto("/internship/community");
  await page
    .locator("#comm-title")
    .fill("DPDP 2023 takeaways for psychology learners");
  await page
    .locator("#comm-body")
    .fill(
      "Always keep study notes separate from identifiable personal anecdotes."
    );
  await page.getByRole("button", { name: /Publish Post/i }).click();
  await expect(
    page.getByText(/DPDP 2023 takeaways for psychology learners/i)
  ).toBeVisible();

  // Portfolio shows honest certificates OFF notice by default
  await page.goto("/internship/portfolio");
  await expect(
    page.getByText(/Certificates Currently Disabled by Feature Flag/i)
  ).toBeVisible();
});
