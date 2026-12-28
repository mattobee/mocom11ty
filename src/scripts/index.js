window.addEventListener('DOMContentLoaded', () => {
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
