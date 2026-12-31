import { test, expect } from '@playwright/test';

test('The job timeline exposes one named list with nine newest-first entries', async ({
  page,
}) => {
  await page.goto('/about/');
  const timeline = page.locator('wa-timeline:defined');
  const snapshot = await timeline.ariaSnapshot();
  expect(snapshot).toMatch(/^- list "Jobs I've held":/);
  expect(snapshot.match(/^ {2}- listitem ".*":$/gm)).toHaveLength(9);
  expect(snapshot).toMatch(
    /listitem "Staff Accessibility Designer at GitHub"[\s\S]+listitem "QA\/UX Manager at Red Ant"/
  );
  await expect(
    page.getByRole('list', { name: "Jobs I've held", exact: true })
  ).toHaveCount(1);
});

test('Job history stays readable and named when the timeline fails to load', async ({
  page,
}) => {
  await page.route('**/scripts/job-timeline.js', (route) => route.abort());
  await page.goto('/about/');
  const list = page.getByRole('list', { name: "Jobs I've held", exact: true });
  await expect(
    list
      .getByRole('listitem', { name: /\w/ })
      .and(page.locator('wa-timeline-item'))
  ).toHaveCount(9);
  await expect(
    list.getByRole('link', { name: 'GitHub', exact: true })
  ).toBeVisible();
});
