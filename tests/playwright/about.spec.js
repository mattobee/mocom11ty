import { test, expect } from '@playwright/test';

for (const width of [320, 701, 1280]) {
  test(`About description rows adapt to list width at ${width} CSS pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    await page.evaluate(() => document.fonts.ready);

    const lists = page.locator('main dl');
    await expect(lists).toHaveCount(4);
    for (const list of await lists.all()) {
      const stacked =
        width === 701 && (await list.locator('small').count()) === 0;
      for (const row of await list.locator(':scope > div').all()) {
        const term = await row.locator('dt').boundingBox();
        const definition = await row.locator('dd').boundingBox();
        if (stacked) {
          expect(definition.x).toBeCloseTo(term.x);
          expect(definition.y).toBeGreaterThanOrEqual(term.y + term.height);
        } else {
          expect(definition.y).toBeCloseTo(term.y);
          expect(definition.x).toBeGreaterThan(term.x + term.width);
        }
        expect(definition.x + definition.width).toBeLessThanOrEqual(width);
      }
    }
  });
}
