function articleAge(date, today, days) {
  if (days < 7) return [days, 'day'];

  let months =
    (today.getUTCFullYear() - date.getUTCFullYear()) * 12 +
    today.getUTCMonth() -
    date.getUTCMonth();
  // In a shorter month, the anniversary falls on the last day.
  const monthEnd = new Date(today);
  monthEnd.setUTCMonth(today.getUTCMonth() + 1, 0);
  if (today.getUTCDate() < Math.min(date.getUTCDate(), monthEnd.getUTCDate())) {
    months--;
  }

  if (months >= 12) return [Math.floor(months / 12), 'year'];
  if (months >= 1) return [months, 'month'];
  return [Math.floor(days / 7), 'week'];
}

window.addEventListener('DOMContentLoaded', () => {
  const timestamp = document.querySelector('.page-header__timestamp time');
  if (timestamp && typeof Intl.RelativeTimeFormat === 'function') {
    const now = new Date();
    // Compare the viewer's calendar day, not the elapsed hours across midnight or DST.
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const date = new Date(timestamp.dateTime);
    const days = (today - date) / 86_400_000;
    if (Number.isFinite(days) && days >= 0) {
      const [age, unit] = articleAge(date, new Date(today), days);
      timestamp.textContent = new Intl.RelativeTimeFormat(
        document.documentElement.lang,
        { numeric: days <= 1 ? 'auto' : 'always' }
      ).format(-age, unit);
    }
  }

  const drawer = document.querySelector('.drawer-menu');
  const openButton = document.querySelector('.open-menu');
  if (drawer && openButton) {
    openButton.addEventListener('click', () => drawer.show());
  }
});

document.addEventListener('DOMContentLoaded', () => {
  if (
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    document.documentElement.classList.add('sl-theme-dark');
  }
});
