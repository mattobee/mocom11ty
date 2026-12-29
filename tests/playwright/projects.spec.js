import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Projects keeps its reading order as the bento grid reflows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  await expect(
    page.getByRole('heading', { name: 'Projects', level: 1 })
  ).toBeVisible();
  const projects = page.getByRole('main').getByRole('list');
  const cards = projects.getByRole('listitem');
  const titles = projects.getByRole('heading', { level: 2 });
  const desktopOrder = await titles.allTextContents();
  expect(desktopOrder[0]).toBe('Ordering kidney tests and viewing the results');
  await expect(cards.first().locator('.project__intro')).toHaveCSS(
    'row-gap',
    '15px'
  );
  expect(desktopOrder[3]).toBe(
    'Osborne & Little’s fabric and wallpaper collections'
  );
  const osborne = cards.nth(3);
  await expect(
    osborne.getByText('for Red Ant / Osborne & Little')
  ).toBeVisible();
  expect(desktopOrder[1]).toBe(
    'A platform for managing mergers and acquisitions'
  );
  const myimo = cards.nth(1);
  await expect(myimo.getByText('myIMO', { exact: true })).toBeVisible();
  await expect(myimo.getByText('for McKinsey & Company')).toBeVisible();
  await expect(myimo).not.toContainText('Nearform');
  await expect(myimo.locator('img')).toHaveAttribute(
    'src',
    '/images/clients/mckinsey.svg'
  );
  const virginMedia = cards.nth(2);
  expect(desktopOrder[2]).toBe('One app for Virgin Media and O2');
  expect(desktopOrder).toHaveLength(22);
  expect(desktopOrder.slice(-4)).toEqual([
    'Online shops and communities for classic toy brands',
    'Making UK patient records searchable for research',
    'Helping electrical contractors find training and support',
    'Helping organisations find ways to cut emissions',
  ]);
  const eca = cards.nth(-2);
  const climate = cards.last();
  await expect(
    eca.getByText(
      'I worked on the website for ECA, the UK trade association for the electrotechnical services industry. It explains what membership offers and how to join.',
      { exact: true }
    )
  ).toBeVisible();
  await expect(eca.getByText('ECA', { exact: true })).toBeVisible();
  await expect(
    eca.getByText('for Red Ant / The Electrical Contractors’ Association', {
      exact: true,
    })
  ).toBeVisible();
  await expect(eca).toHaveCSS('grid-column', 'span 5');
  await expect(climate).toHaveCSS('grid-column', 'span 5');
  const websiteType = eca.getByText('Website', { exact: true });
  await expect(websiteType).toBeVisible();
  const laptop = websiteType.locator('svg');
  await expect(laptop).toHaveAttribute('aria-hidden', 'true');
  await expect(laptop).toHaveAttribute('focusable', 'false');
  const yellowCard = cards.filter({
    has: page.getByText('Yellow Card', { exact: true }),
  });
  const peerIcon = yellowCard
    .getByText('Website', { exact: true })
    .locator('svg');
  expect(await laptop.innerHTML()).toBe(await peerIcon.innerHTML());
  await expect(eca.locator('a, [tabindex]')).toHaveCount(0);
  expect((await page.request.get('/projects/eca/')).status()).toBe(404);

  await expect(climate.locator('.project__description')).toHaveText(
    'I worked on the website for Climate Group. It shows how businesses and governments can work together to cut emissions.'
  );
  await expect(
    climate.getByText('Climate Group', { exact: true })
  ).toBeVisible();
  await expect(
    climate.getByText('for Red Ant / Climate Group', { exact: true })
  ).toBeVisible();
  await expect(climate.locator('img')).toHaveAttribute(
    'src',
    '/images/clients/climate-group.svg'
  );
  const climateType = climate.getByText('Website', { exact: true });
  await expect(climateType).toBeVisible();
  const climateIcon = climateType.locator('svg');
  await expect(climateIcon).toHaveAttribute('aria-hidden', 'true');
  await expect(climateIcon).toHaveAttribute('focusable', 'false');
  expect(await climateIcon.innerHTML()).toBe(await laptop.innerHTML());
  await expect(climate.locator('a, [tabindex]')).toHaveCount(0);
  expect((await page.request.get('/projects/climate-group/')).status()).toBe(
    404
  );
  await expect(
    virginMedia.getByText('Virgin Media O2', { exact: true })
  ).toBeVisible();
  const footer = virginMedia.locator(
    '.project__intro + .project__meta:last-child'
  );
  await expect(footer).toHaveText(
    /Virgin Media O2\s+for Nearform \/ Virgin Media O2\s+Native mobile app/
  );

  const covidCards = cards.filter({ hasText: /COVID Alert (NY|PA)/ });
  await expect(covidCards).toHaveCount(2);
  const covidFirst = await covidCards.first().boundingBox();
  const covidSecond = await covidCards.last().boundingBox();
  expect(covidFirst.width).toBeCloseTo(covidSecond.width);

  const desktopCards = await cards.evaluateAll((items) =>
    items.map((item) => {
      const { x, y, width } = item.getBoundingClientRect();
      const length = item
        .querySelector('.project__description')
        .textContent.trim().length;
      const isCovid = /COVID Alert (NY|PA)/.test(item.textContent);
      return { x, y, width, length, isCovid };
    })
  );
  const rows = new Map();
  for (const card of desktopCards) {
    if (!rows.has(card.y)) rows.set(card.y, []);
    rows.get(card.y).push(card);
  }

  let previousSplit;
  for (const row of rows.values()) {
    expect(row.length).toBeLessThanOrEqual(2);
    const [left, right] = row;
    if (!right) {
      previousSplit = undefined;
      continue;
    }
    expect(left.x).toBeLessThan(right.x);
    const split = Math.sign(Math.round(left.width - right.width));
    if (left.isCovid || right.isCovid) expect(split).toBe(0);
    else expect(split).not.toBe(previousSplit);
    if (split !== 0 && left.length !== right.length) {
      expect(split).toBe(Math.sign(left.length - right.length));
    }
    previousSplit = split;
  }

  const marks = projects.locator('img');
  await expect(marks).toHaveCount(20);
  for (const mark of await marks.all()) {
    await expect(mark).toHaveAttribute('alt', '');
    await expect(mark).toHaveAttribute('src', /\.svg(?:#\w+)?$/);
    await expect(mark).toHaveAttribute('width', /^[1-9]\d*$/);
    await expect(mark).toHaveAttribute('height', /^[1-9]\d*$/);
    await mark.scrollIntoViewIfNeeded();
    await expect
      .poll(() => mark.evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await mark.evaluate(
        (img) => img.nextElementSibling?.firstElementChild?.tagName
      )
    ).toBe('H2');
  }

  await page.setViewportSize({ width: 320, height: 800 });
  expect(await titles.allTextContents()).toEqual(desktopOrder);
  const positions = await cards.evaluateAll((items) =>
    items.map((item) => {
      const { left, top } = item.getBoundingClientRect();
      return { left, top };
    })
  );
  for (const [index, position] of positions.entries()) {
    expect(position.left).toBe(positions[0].left);
    if (index > 0)
      expect(position.top).toBeGreaterThan(positions[index - 1].top);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

for (const colorScheme of ['light', 'dark']) {
  test(`Project gradients keep text readable in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/projects/');
    const results = await page
      .locator('.projects > .project')
      .evaluateAll((cards) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const linear = (channel) => {
          const value = channel / 255;
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
        };
        const luminance = (color) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
          return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        };
        return cards.flatMap((card) => {
          const gradient = getComputedStyle(card).backgroundImage;
          if (gradient === 'none') return [];
          const stops = gradient.match(/rgb\([^)]*\)/g);
          if (!gradient.includes('in oklab') || stops?.length !== 2) {
            throw new Error(`Unexpected gradient: ${gradient}`);
          }
          const backgrounds = Array.from({ length: 101 }, (_, weight) =>
            luminance(
              `color-mix(in oklab, ${stops[0]} ${weight}%, ${stops[1]})`
            )
          );
          return [
            {
              title: card.querySelector('h2').textContent,
              text: Array.from(
                card.querySelectorAll(
                  'h2, p, .project__label, .project__client, .project__type'
                ),
                (element) => {
                  const fg = luminance(getComputedStyle(element).color);
                  const ratio = Math.min(
                    ...backgrounds.map(
                      (bg) =>
                        (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
                    )
                  );
                  return { label: element.textContent.trim(), ratio };
                }
              ),
            },
          ];
        });
      });
    expect(results).toHaveLength(8);
    for (const { title, text } of results) {
      for (const { label, ratio } of text) {
        expect(ratio, `${title}: ${label}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}

test('Projects keeps the page title dark when printing', async ({ page }) => {
  await page.emulateMedia({ media: 'print', colorScheme: 'light' });
  await page.goto('/projects/');
  await expect(
    page.getByRole('heading', { name: 'Projects', level: 1 })
  ).toHaveCSS('color', 'rgb(35, 41, 46)');
});

test('Projects reflows with enlarged text and skips to main without shifting the masthead', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/projects/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );

  const masthead = page.getByRole('banner');
  const before = await masthead.boundingBox();
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  expect((await masthead.boundingBox()).y).toBe(before.y);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  expect(errors).toEqual([]);
});
