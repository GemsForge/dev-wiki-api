/** Matches the browser bar (`<meta name="theme-color">`) to the page color of the current mode. */
export function updateThemeColor(): void {
  const page = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (page) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', page);
}
