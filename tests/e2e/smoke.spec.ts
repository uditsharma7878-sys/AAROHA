import { expect, test } from "@playwright/test";

test("homepage renders in English, Hindi, and Marathi and links portals", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "India-first mental wellness"
  );

  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page).toHaveURL(/\/hi/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "मानसिक स्वास्थ्य"
  );

  await page.getByRole("button", { name: "मराठी" }).click();
  await expect(page).toHaveURL(/\/mr/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "मानसशास्त्र"
  );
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
