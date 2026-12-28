import { test, expect } from '@playwright/test';

test('flow measures gaps between visible items and resets nested spacing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const layout = await page.evaluate(() => {
    const outer = document.createElement('div');
    outer.className = 'flow flow-xs';
    outer.innerHTML = `
      <p hidden>Hidden</p>
      <p>First visible item</p>
      <div class="flow"><p>Nested first</p><p>Nested second</p></div>
    `;
    document.body.append(outer);
    const first = outer.children[1].getBoundingClientRect();
    const nested = outer.children[2];
    return {
      leadingSpace: first.top - outer.getBoundingClientRect().top,
      outerGap: nested.getBoundingClientRect().top - first.bottom,
      nestedGap:
        nested.lastElementChild.getBoundingClientRect().top -
        nested.firstElementChild.getBoundingClientRect().bottom,
    };
  });
  expect(layout).toEqual({ leadingSpace: 0, outerGap: 15, nestedGap: 24 });
});

test('paragraph margins do not add to flow gaps in prose', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/colophon/');
  const gaps = await page
    .locator('main .flow-m > *')
    .evaluateAll((items) =>
      items
        .slice(1)
        .map(
          (item, index) =>
            item.getBoundingClientRect().top -
            items[index].getBoundingClientRect().bottom
        )
    );
  expect(gaps.length).toBeGreaterThan(2);
  for (const gap of gaps) expect(gap).toBeCloseTo(30);
});
