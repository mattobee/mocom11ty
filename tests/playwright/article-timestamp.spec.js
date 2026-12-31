import { fileURLToPath } from 'node:url';
import Eleventy from '@11ty/eleventy';
import { test, expect } from '@playwright/test';

const origin = 'https://article.test';
const scriptPath = fileURLToPath(
  new URL('../../src/scripts/index.js', import.meta.url)
);

test.use({ locale: 'en-GB', timezoneId: 'America/Los_Angeles' });

test('page and article headers show relative dates with an absolute fallback', async ({
  page,
  browser,
}) => {
  const eleventy = new Eleventy(
    'src/__article-timestamp-regression__*.md',
    undefined,
    {
      config(eleventyConfig) {
        eleventyConfig.addTemplate(
          '__article-timestamp-regression__.md',
          `---
layout: layouts/article.njk
title: Timestamp regression
created: '2024-02-28'
updated: '2024-02-29'
---

An article that was updated.
`
        );
        eleventyConfig.addTemplate(
          '__article-timestamp-regression__created.md',
          'An article without a recorded edit.',
          {
            layout: 'layouts/article.njk',
            title: 'Creation timestamp regression',
            created: '2024-02-27',
          }
        );
        eleventyConfig.addTemplate(
          '__article-timestamp-regression__same-day.md',
          'An article edited on the day it was created.',
          {
            layout: 'layouts/article.njk',
            title: 'Same-day edit regression',
            created: '2024-02-29',
            updated: '2024-02-29',
          }
        );
        eleventyConfig.addTemplate(
          '__article-timestamp-regression__default.md',
          'A page with an update date.',
          {
            layout: 'layouts/default.njk',
            title: 'Default page timestamp regression',
            updated: '2024-02-29',
          }
        );
      },
    }
  );
  const pages = new Map(
    (await eleventy.toJSON()).map(({ url, content }) => [
      `${origin}${url}`,
      content,
    ])
  );
  const urls = [...pages.keys()];
  const creationUrl = urls.find((url) => url.endsWith('created/'));
  const sameDayUrl = urls.find((url) => url.endsWith('same-day/'));
  const defaultUrl = urls.find((url) => url.endsWith('default/'));
  const articleUrl = urls.find((url) =>
    url.endsWith('__article-timestamp-regression__/')
  );
  const routeArticle = (context) =>
    context.route('**/*', (route) => {
      const url = route.request().url();
      if (pages.has(url)) {
        return route.fulfill({
          contentType: 'text/html',
          body: pages.get(url),
        });
      }
      if (url === `${origin}/scripts/index.js`) {
        return route.fulfill({ path: scriptPath });
      }
      return route.abort();
    });

  await routeArticle(page.context());
  // It's still March 1 in Los Angeles.
  await page.clock.setFixedTime(new Date('2024-03-02T02:00:00Z'));
  await page.goto(articleUrl);

  const time = page.getByRole('main').locator('time:visible');
  await expect(time).toHaveCount(1);
  await expect(time).toHaveAttribute('datetime', '2024-02-29');
  await expect(
    page.getByRole('main').getByText('Updated yesterday', { exact: true })
  ).toBeVisible();

  for (const [instant, relative] of [
    ['2024-02-29T20:00:00Z', 'today'],
    ['2024-03-06T20:00:00Z', '6 days ago'],
    ['2024-03-07T20:00:00Z', '1 week ago'],
    ['2024-03-28T20:00:00Z', '4 weeks ago'],
    ['2024-03-29T20:00:00Z', '1 month ago'],
    ['2025-02-27T20:00:00Z', '11 months ago'],
    ['2025-02-28T20:00:00Z', '1 year ago'],
  ]) {
    await page.clock.setFixedTime(new Date(instant));
    await page.reload();
    await expect(time).toHaveText(relative);
  }

  await page.clock.setFixedTime(new Date('2024-03-02T02:00:00Z'));
  await page.goto(creationUrl);
  await expect(
    page.getByRole('main').getByText('Created 3 days ago, never edited', {
      exact: true,
    })
  ).toBeVisible();

  await page.goto(defaultUrl);
  const pageHeader = page.getByRole('main').locator('.page-header');
  await expect(pageHeader.locator('time')).toHaveAttribute(
    'datetime',
    '2024-02-29'
  );
  await expect(
    pageHeader.getByText('Updated yesterday', { exact: true })
  ).toBeVisible();

  const noScript = await browser.newContext({ javaScriptEnabled: false });
  try {
    await routeArticle(noScript);
    const fallbackPage = await noScript.newPage();
    await fallbackPage.goto(articleUrl);

    await expect(
      fallbackPage.getByRole('main').getByText('Updated 29 February 2024', {
        exact: true,
      })
    ).toBeVisible();
    await fallbackPage.goto(creationUrl);
    await expect(
      fallbackPage
        .getByRole('main')
        .getByText('Created 27 February 2024, never edited', {
          exact: true,
        })
    ).toBeVisible();

    await fallbackPage.goto(sameDayUrl);
    await expect(
      fallbackPage.getByRole('main').getByText('Updated 29 February 2024', {
        exact: true,
      })
    ).toBeVisible();
    await fallbackPage.goto(defaultUrl);
    await expect(
      fallbackPage
        .locator('.page-header')
        .getByText('Updated 29 February 2024', { exact: true })
    ).toBeVisible();
  } finally {
    await noScript.close();
  }
});
