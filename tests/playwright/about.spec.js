import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const legoSets = [
  ['Mario Kart – Mario & Standard Kart', '72037', '1,972', '2026'],
  ['Williams Racing FW14B & Nigel Mansell', '10353', '799', '2026'],
  ['NASA Artemis Space Launch System', '10341', '3,601', '2025'],
  ['NASA Apollo Lunar Roving Vehicle - LRV', '42182', '1,913', '2025'],
  ['NASA Mars Rover Perseverance', '42158', '1,132', '2024'],
  ['Jeep Wrangler', '42122', '665', '2023'],
  ['NASA Apollo Saturn V', '92176', '1,969', '2022'],
  ['NASA Space Shuttle Discovery', '10283', '2,354', '2022'],
  ['International Space Station', '21321', '864', '2021'],
  ['NASA Apollo 11 Lunar Lander', '10266', '1,087', '2020'],
];

test('About lists the LEGO sets below Qualifications with metadata that wraps at enlarged text sizes', async ({
  page,
}) => {
  await page.goto('/about/');
  const headings = await page
    .getByRole('heading', { level: 2 })
    .allTextContents();
  const qualifications = headings.indexOf("Qualifications I've earned");
  expect(qualifications).toBeGreaterThanOrEqual(0);
  expect(headings[qualifications + 1]).toBe('LEGO sets I’ve built');

  const heading = page.getByRole('heading', {
    name: 'LEGO sets I’ve built',
    level: 2,
    exact: true,
  });
  const headingGroup = page.locator('main hgroup').filter({ has: heading });
  await expect(headingGroup.locator('p')).toHaveText('Only the big ones');
  const section = headingGroup.locator('..');
  const rows = section.locator('dl > div');
  const titles = rows.locator('dt').getByRole('link');
  await expect(titles).toHaveText(legoSets.map(([title]) => title));
  await expect(rows.locator('dd').getByRole('link')).toHaveCount(0);
  for (const [title, kit] of legoSets) {
    const link = titles.and(
      section.getByRole('link', { name: title, exact: true })
    );
    await expect(link).toHaveAttribute(
      'href',
      `https://brickset.com/sets/${kit}-1`
    );
    await expect(link).toHaveJSProperty('target', '');
  }
  await expect(rows.locator('dd')).toHaveText(
    legoSets.map(([, kit, pieces, year]) => `#${kit} · ${pieces} pcs · ${year}`)
  );
  const units = rows.locator('dd abbr');
  await expect(units).toHaveText(legoSets.map(() => 'pcs'));
  for (const unit of await units.all()) {
    await expect(unit).toHaveAttribute('title', 'pieces');
  }

  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await page.evaluate(() => document.fonts.ready);
  expect(
    await section.evaluate(
      (element) => element.scrollWidth <= element.clientWidth
    )
  ).toBe(true);
  const metadataLineCounts = await rows
    .locator('dd small')
    .evaluateAll((items) => items.map((item) => item.getClientRects().length));
  expect(metadataLineCounts.filter((count) => count > 1)).toHaveLength(
    legoSets.length
  );

  await titles.first().focus();
  for (const link of await titles.all()) {
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    await expect(link).not.toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Tab');
  }
});

for (const colorScheme of ['light', 'dark']) {
  test(`About passes automated accessibility checks in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/about/');
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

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
    await expect(lists).toHaveCount(5);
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
