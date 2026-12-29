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
      name: 'Accessibility statement',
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

for (const colorScheme of ['light', 'dark']) {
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
