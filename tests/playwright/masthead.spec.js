import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

test('primary navigation works without a duplicate menu and without JavaScript', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  const uses = { name: 'Uses', exact: true };
  await expect(
    page.getByRole('navigation').getByRole('link', uses)
  ).toHaveCount(1);
  await nav.getByRole('link', uses).click();
  await expect(page).toHaveURL('/uses/');
});

test('the home link works while the logo draws and does not replay', async ({
  page,
  browserName,
}) => {
  const tab =
    browserName === 'webkit' && process.platform === 'darwin'
      ? 'Alt+Tab'
      : 'Tab';
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const stylesheetRoute = '**/styles/style.css';
  // Freeze the first frame even when the page takes longer to load than the draw.
  await page.route(stylesheetRoute, async (route) => {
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
  await page.unroute(stylesheetRoute);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/');
});

for (const colorScheme of ['light', 'dark']) {
  test(`Projects nav keeps its hover colours on press and keyboard focus (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/projects/');
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    const about = nav.getByRole('link', { name: 'About' });
    const colours = (link) =>
      link.evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return [backgroundColor, color];
      });
    const resting = await colours(about);
    await about.hover();
    const hovered = await colours(about);
    expect(hovered[0]).not.toBe(resting[0]);
    expect(hovered[1]).toBe(resting[1]);
    await expect(about).toHaveCSS('outline-style', 'none');
    await page.mouse.down();
    expect(await about.evaluate((link) => link.matches(':active'))).toBe(true);
    expect(await colours(about)).toEqual(hovered);
    await Promise.all([page.waitForURL('**/about/'), page.mouse.up()]);
    await page.mouse.move(0, 0);
    await page.goto('/projects/');
    await page.keyboard.press('Tab'); // Skip link
    await page.keyboard.press('Tab'); // Home
    await page.keyboard.press('Tab');
    await expect(about).toBeFocused();
    expect(await colours(about)).toEqual(hovered);
    await expect(about).not.toHaveCSS('outline-style', 'none');
    await expect(about).not.toHaveCSS('outline-width', '0px');
  });
}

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
