import { test, expect } from '@playwright/test';

for (const [width, skillsStacked, qualificationsStacked] of [
  [320, false, true],
  [701, true, true],
  [899, true, true],
  [900, true, false],
  [1280, false, false],
]) {
  test(`About description rows adapt to list width at ${width} CSS pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/about/');
    await page.evaluate(() => document.fonts.ready);

    const lists = page.locator('main dl');
    await expect(lists).toHaveCount(4);
    await expect(page.locator('#skills dl')).toHaveCount(3);
    for (const list of await lists.all()) {
      const isSkillsList = await list.evaluate(
        (element) => !!element.closest('#skills')
      );
      const stacked = isSkillsList ? skillsStacked : qualificationsStacked;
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
        expect(term.x + term.width).toBeLessThanOrEqual(width);
        expect(definition.x + definition.width).toBeLessThanOrEqual(width);
      }
    }
  });
}
