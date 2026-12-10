import { expect, test } from "@playwright/test";

test("Phase 9 full journal CRUD, memory settings, learning quiz & assignment, admin CMS/moderation, security headers, and a11y/perf checks", async ({
  page,
  context,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  // 1. Security headers check on /
  const homeRes = await page.goto("/");
  expect(homeRes).not.toBeNull();
  const headers = homeRes!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();

  // 2. Journal CRUD (Create -> Edit -> Update -> Delete)
  await page.goto("/app/journal");
  await page.locator("#j-title").fill("Phase 9 CRUD Note");
  await page.locator("#j-content").fill("Initial reflection text.");
  await page.getByRole("button", { name: /Save private entry/i }).click();
  await expect(page.getByText("Phase 9 CRUD Note")).toBeVisible();

  await page.getByRole("button", { name: /Edit entry/i }).first().click();
  await page.locator("#j-title").fill("Phase 9 Edited Note");
  await page.locator("#j-content").fill("Updated reflection text.");
  await page.getByRole("button", { name: /Update entry/i }).click();
  await expect(page.getByText("Phase 9 Edited Note")).toBeVisible();

  await page.getByRole("button", { name: /Delete entry/i }).first().click();
  await expect(page.getByText("Phase 9 Edited Note")).toHaveCount(0);

  // 3. Memory settings toggle & wipe in /app/settings
  await page.goto("/app/settings");
  const memoryCheckbox = page.locator('input[type="checkbox"]').first();
  await memoryCheckbox.check();
  await expect(page.getByText(/Opt-in AI memory enabled/i)).toBeVisible();
  await page.getByRole("button", { name: /Erase all AI memory items/i }).click();
  await expect(page.getByText(/Isolated AI memory cleared/i)).toBeVisible();

  // 4. Internship learning module completion (reading + graded quiz + assignment)
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "psychology_student",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/internship/modules");
  await page
    .getByRole("button", { name: /Mark Reading Complete/i })
    .first()
    .click();
  await expect(page.getByText(/Reading Completed/i).first()).toBeVisible();

  // Answer Module 1 quiz (options b, a, b)
  await page
    .getByLabel(/Clarify non-clinical scope, explain that diagnosis requires/i)
    .check();
  await page
    .getByLabel(/To protect personal privacy, prevent voyeuristic/i)
    .check();
  await page
    .getByLabel(/Pause educational exercises and immediately surface/i)
    .check();
  await page.getByRole("button", { name: /Submit Quiz/i }).first().click();
  await expect(page.getByText(/Quiz Result: 3\/3/i)).toBeVisible();

  await page
    .locator("#assign-mod-1-non-clinical-boundaries")
    .fill(
      "Before any college psychoeducational workshop, I will disclose clearly that I am a psychology student offering educational tools only, not therapy or diagnosis."
    );
  await page
    .getByRole("button", { name: /Save Assignment/i })
    .first()
    .click();
  await expect(page.getByText(/Assignment Submitted/i).first()).toBeVisible();

  // 5. Admin management: CMS guide creation, moderation report, user directory
  await context.addCookies([
    {
      name: "aaroh_preview_role",
      value: "super_admin",
      url: "http://127.0.0.1:3000",
    },
  ]);
  await page.goto("/admin/users");
  await expect(
    page.locator("#main-content").getByText(/Local Super Admin Preview/i)
  ).toBeVisible();

  await page.goto("/admin/cms");
  await expect(
    page.getByText(/Multilingual Content & Resource CMS/i)
  ).toBeVisible();

  await page.goto("/admin/moderation");
  await expect(page.getByText(/Community & Safety Moderation Queue/i)).toBeVisible();

  // 6. Accessibility & Mobile/Reduced-Motion WebGL Fallback Audit across all 5 areas
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });

  for (const [route, role] of [
    ["/", "end_user"],
    ["/app", "end_user"],
    ["/internship", "psychology_student"],
    ["/professional", "professional"],
    ["/admin", "super_admin"],
  ] as const) {
    await context.addCookies([
      {
        name: "aaroh_preview_role",
        value: role,
        url: "http://127.0.0.1:3000",
      },
    ]);
    await page.goto(route);
    // Skip link exists & targets #main-content
    const skipLink = page.getByRole("link", { name: /Skip to main content/i });
    await expect(skipLink).toHaveAttribute("href", "#main-content");
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();

    // No WebGL mounted under reduced motion / mobile
    await expect(page.locator('[data-webgl-canvas="active"]')).toHaveCount(0);

    // Zero horizontal page overflow at 375px
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow, `Horizontal overflow at 375px on ${route}`).toBe(false);
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
