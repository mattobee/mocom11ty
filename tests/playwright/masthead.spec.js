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

test('masthead hover uses the page palette without an edge', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/uses/');
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  const projects = nav.getByRole('link', { name: 'Projects' });
  await projects.hover();
  await expect(projects).toHaveCSS('background-color', /^color\(srgb 0\.648/);

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(projects).toHaveCSS('background-color', /^color\(srgb 0\.154/);
  await expect(projects).toHaveCSS('box-shadow', 'none');
  await expect(projects).toHaveCSS('text-decoration-line', 'none');

  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/projects/');
  const about = nav.getByRole('link', { name: 'About' });
  await about.hover();
  await expect(about).toHaveCSS('background-color', /^color\(srgb 0\.223/);
  await expect(about).toHaveCSS('box-shadow', 'none');
  await expect(about).toHaveCSS('text-decoration-line', 'none');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(about).toHaveCSS('background-color', /^color\(srgb 0\.154/);
  await expect(about).toHaveCSS('box-shadow', 'none');
  await expect(about).toHaveCSS('text-decoration-line', 'none');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(about).toHaveCSS('text-decoration-line', 'underline');
});

for (const colorScheme of ['light', 'dark']) {
  test(`Projects keyboard focus matches hover without hiding the focus ring (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/projects/');
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    const about = nav.getByRole('link', { name: 'About' });
    const projects = nav.getByRole('link', { name: 'Projects' });
    const colours = (link) =>
      link.evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);
        return [backgroundColor, color];
      });
    const selected = await colours(projects);
    await about.hover();
    const hovered = await colours(about);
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
    await expect(about).toHaveCSS('outline-width', '2px');
    await expect(about).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(projects).toBeFocused();
    expect(await colours(projects)).toEqual(selected);
    await expect(projects).toHaveCSS('outline-style', 'solid');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(projects).not.toHaveCSS('outline-style', 'none');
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
