// Passwordless sign-in is the default, but some local builds open the password form directly.
export async function showPasswordForm(page) {
  const field = page.locator('input[name="username"]');
  const toggle = page.getByRole('button', { name: 'Use password instead' });
  await field.or(toggle).first().waitFor({ state: 'visible' });
  if (!await field.isVisible()) await toggle.click();
}

export async function loginWithPassword(page, baseUrl, identity) {
  await page.goto(`${baseUrl}/login`, { waitUntil: 'domcontentloaded' });
  await showPasswordForm(page);
  await page.getByLabel('Username or Email').fill(identity.username);
  await page.getByPlaceholder('Enter your password').fill(identity.password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20_000 });
}
