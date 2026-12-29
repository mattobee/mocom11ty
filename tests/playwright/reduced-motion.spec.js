import { test, expect } from '@playwright/test';

for (const reducedMotion of ['reduce', 'no-preference']) {
  test.describe(`Colophon with prefers-reduced-motion: ${reducedMotion}`, () => {
    test.use({ reducedMotion });

    test.beforeEach(async ({ page }) => {
      await page.goto('/colophon/');
    });

    test('the heading and viewport respect the motion preference', async ({
      page,
    }) => {
      const heading = page.getByRole('heading', {
        name: 'Colophon',
        exact: true,
        level: 1,
      });
      // Read opacity once so a fade that eventually finishes cannot pass.
      const motion = await heading.evaluate((element) => {
        const { animationName, animationDuration, opacity, visibility } =
          getComputedStyle(element);
        return { animationName, animationDuration, opacity, visibility };
      });

      const viewport = page.locator('html');
      if (reducedMotion === 'reduce') {
        expect(motion).toMatchObject({
          animationName: 'none',
          opacity: '1',
          visibility: 'visible',
        });
        await expect(heading).toBeVisible();
        await expect(viewport).toHaveCSS('scroll-behavior', 'auto');
      } else {
        expect(motion.animationName).toBe('fadeIn');
        expect(parseFloat(motion.animationDuration)).toBeGreaterThan(0);
        await expect(viewport).toHaveCSS('scroll-behavior', 'smooth');
      }
    });

    test('the native skip link moves keyboard focus into main content', async ({
      page,
    }) => {
      const skipLink = page.getByRole('link', {
        name: 'Skip to main content',
        exact: true,
      });
      const main = page.getByRole('main');

      await page.keyboard.press('Tab');
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeVisible();
      await expect(skipLink).toBeInViewport();
      await expect(skipLink).toHaveJSProperty('tagName', 'A');
      await expect(skipLink).toHaveAttribute('href', '#main');

      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/colophon\/#main$/);
      await expect(main).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(
        main.getByRole('link', { name: 'Space Grotesk', exact: true })
      ).toBeFocused();
    });
  });
}
