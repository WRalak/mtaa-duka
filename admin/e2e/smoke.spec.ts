import { expect, test } from '@playwright/test';

/** Post-deploy smoke: the admin is up, reaches the API, serves A01 and keeps its security headers. Read-only. */
test('health reports ok with the deployed version', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.checks.api).toBe('ok');
  if (process.env.EXPECT_SHA) expect(body.sha).toBe(process.env.EXPECT_SHA);
});

test('signed-out visitors land on A01 sign-in, which works under the CSP', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  const res = await page.goto('/');
  expect(page.url()).toMatch(/\/login$/);
  const headers = res!.headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-frame-options']).toBe('DENY');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Hydration check: React attaches its props to DOM nodes only once its scripts ran (they need the CSP nonce).
  await expect
    .poll(() => page.locator('#em').evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps'))))
    .toBe(true);
  expect(violations).toEqual([]);
});
