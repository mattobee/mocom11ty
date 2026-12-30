import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('the home link works while the logo draws and does not replay', async ({
  page,
  browserName,
}) => {
  const tab =
    browserName === 'webkit' && process.platform === 'darwin'
      ? 'Alt+Tab'
      : 'Tab';
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // Freeze the first frame even when the page takes longer to load than the draw.
  await page.route('**/styles/style.css', async (route) => {
    const response = await route.fetch();
    const body = `${await response.text()} #masthead * { animation-play-state: paused !important }`;
    await route.fulfill({ response, body });
  });
  await page.goto('/about/');
  const home = page
    .getByRole('banner')
    .getByRole('link', { name: 'Matt Obee' });
  await expect(home).toHaveAttribute('href', '/');
  const logo = home.getByRole('img', { name: 'Matt Obee' });
  await logo.evaluate((svg) => {
    for (const animation of svg.getAnimations({ subtree: true })) {
      animation.currentTime = 300;
    }
  });
  const partial = await logo.screenshot();
  const bounds = await home.boundingBox();
  await page.keyboard.press(tab);
  await page.keyboard.press(tab);
  await expect(home).toBeFocused();
  await expect(home).not.toHaveCSS('outline-style', 'none');
  await logo.evaluate((svg) => {
    for (const animation of svg.getAnimations({ subtree: true })) {
      animation.finish();
    }
  });
  expect(await logo.screenshot()).not.toEqual(partial);
  expect(await home.boundingBox()).toEqual(bounds);
  await page.keyboard.press(tab);
  await page.keyboard.press(`Shift+${tab}`);
  await home.hover();
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(
    await logo.evaluate((svg) => svg.getAnimations({ subtree: true }).length)
  ).toBe(0);
  await page.unroute('**/styles/style.css');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/');
});

test('reduced motion shows the original unmasked artwork immediately', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const logo = page.getByRole('banner').getByRole('img', { name: 'Matt Obee' });
  await expect(logo).toBeVisible();
  await expect(logo.locator('g').first()).toHaveCSS('animation-name', 'none');
  await expect(logo.locator('g').first()).toHaveCSS('mask-image', 'none');
});
