import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the footer and colophon lead to the accessibility statement', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'accessibility statement', exact: true })
    .click();
  await expect(page).toHaveURL(/\/accessibility\/$/);
  await expect(
    page.getByRole('main').getByRole('heading', {
      name: 'Accessibility Statement',
      exact: true,
      level: 1,
    })
  ).toBeVisible();

  await page.goto('/colophon/');
  await expect(
    page
      .getByRole('main')
      .getByRole('link', { name: /accessibility statement/i })
  ).toHaveAttribute('href', '/accessibility/');
});

test('forced colours retain underlines only on decorated links', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/about/');

  await expect(
    page.getByRole('link', { name: 'Mario Kart – Mario & Standard Kart' })
  ).toHaveCSS('text-decoration-line', 'underline');
  await expect(
    page.getByRole('link', { name: 'accessibility statement', exact: true })
  ).toHaveCSS('text-decoration-line', 'underline');
  await expect(
    page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'About' })
  ).toHaveCSS('text-decoration-line', 'none');
  await expect(
    page.getByRole('link', { name: 'Matt Obee on GitHub' })
  ).toHaveCSS('text-decoration-line', 'none');
});

for (const colorScheme of ['light', 'dark']) {
  test(`resting link underlines contrast with their surfaces in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/about/');

    const links = [
      page.getByRole('link', { name: 'Mario Kart – Mario & Standard Kart' }),
      page.getByRole('link', { name: 'a11y-webring.club', exact: true }),
      page.getByRole('link', { name: 'accessibility statement', exact: true }),
    ];
    for (const link of links) {
      await expect(link).toBeVisible();
      const contrast = await link.evaluate((element) => {
        const luminance = (rgb) => {
          const channels = rgb.match(/rgb\((\d+), (\d+), (\d+)\)/);
          if (!channels) throw new Error(`Expected an opaque colour: ${rgb}`);
          return channels.slice(1).reduce((sum, channel, i) => {
            const value = Number(channel) / 255;
            const linear =
              value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            return sum + linear * [0.2126, 0.7152, 0.0722][i];
          }, 0);
        };

        const foreground = luminance(getComputedStyle(element).boxShadow);
        for (let surface = element; surface; surface = surface.parentElement) {
          const { backgroundColor, backgroundImage } =
            getComputedStyle(surface);
          if (backgroundImage !== 'none')
            throw new Error('Expected a solid surface');
          if (backgroundColor === 'rgba(0, 0, 0, 0)') continue;
          const background = luminance(backgroundColor);
          return (
            (Math.max(foreground, background) + 0.05) /
            (Math.min(foreground, background) + 0.05)
          );
        }
        throw new Error('Expected a painted background');
      });
      const message = `Underline contrast for ${await link.innerText()}`;
      expect(contrast, message).toBeGreaterThanOrEqual(3.05);
      expect(contrast, message).toBeLessThan(3.15);
    }
  });

  test(`muted text meets contrast requirements on site surfaces in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });

    const checkContrast = async (sample, label) => {
      const contrast = await sample.evaluate((text) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const luminance = (colour) => {
          // Resolve computed colour functions to sRGB channels.
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = colour;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
          if (alpha !== 255)
            throw new Error(`Expected opaque text or surface: ${colour}`);
          return [r, g, b].reduce((sum, channel, index) => {
            const value = channel / 255;
            const linear =
              value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            return sum + linear * [0.2126, 0.7152, 0.0722][index];
          }, 0);
        };

        const foreground = luminance(getComputedStyle(text).color);
        for (let surface = text; surface; surface = surface.parentElement) {
          const { backgroundColor, backgroundImage } =
            getComputedStyle(surface);
          if (backgroundImage !== 'none')
            throw new Error('Expected a solid surface');
          if (backgroundColor === 'rgba(0, 0, 0, 0)') continue;
          const background = luminance(backgroundColor);
          return (
            (Math.max(foreground, background) + 0.05) /
            (Math.min(foreground, background) + 0.05)
          );
        }
        throw new Error('Expected a painted background');
      });
      expect(contrast, label).toBeGreaterThanOrEqual(4.5);
    };

    for (const path of ['/about/', '/projects/']) {
      await page.goto(path);
      const header = page.locator('main .page-header .content');
      // Check the utility on its own, not just on the timestamp component.
      await header.evaluate((element) => {
        const text = document.createElement('p');
        text.className = 'muted';
        text.textContent = 'Muted header text';
        element.append(text);
      });
      await checkContrast(
        header.getByText('Muted header text', { exact: true }),
        `Muted header contrast on ${path}`
      );

      if (path === '/about/') {
        await checkContrast(
          page.locator('main .section-heading > .muted'),
          'Muted main content contrast'
        );
        await checkContrast(
          page.locator('footer small.muted').first(),
          'Muted footer contrast'
        );
      }

      const result = await new AxeBuilder({ page })
        .include('main .muted, footer .muted')
        .withRules(['color-contrast'])
        .analyze();
      expect(result.violations, `Muted text contrast on ${path}`).toEqual([]);
    }
  });

  test(`the accessibility statement passes automated checks in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/accessibility/');
    // Scan the settled colours, not the intermediate frames of the heading fade.
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((animation) => animation.finished)
      )
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
