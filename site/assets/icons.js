// Inline 16 px icons, drawn with the current text color. The markup is constant: no data from the
// address or the players reaches `innerHTML`.
const SVG = 'http://www.w3.org/2000/svg';
const PATHS = {
  play: '<path d="M5 3.2v9.6l7.6-4.8z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M5.5 3.5v9M10.5 3.5v9" stroke-width="2"/>',
  sound: '<path d="M2.5 6h2.6L8.5 3v10L5.1 10H2.5z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9"/>',
  muted: '<path d="M2.5 6h2.6L8.5 3v10L5.1 10H2.5z"/><path d="M11 6l3.5 4M14.5 6L11 10"/>',
  side: '<rect x="1.5" y="3" width="5.5" height="10" rx="1"/><rect x="9" y="3" width="5.5" height="10" rx="1"/>',
  wipe: '<rect x="1.5" y="3" width="13" height="10" rx="1"/><path d="M8 1v14"/>',
  stack: '<rect x="2.5" y="1.5" width="11" height="5.5" rx="1"/><rect x="2.5" y="9" width="11" height="5.5" rx="1"/>',
  rerun: '<path d="M13.2 8.6A5.2 5.2 0 1 1 11.6 4"/><path d="M12.5 1.5v3h-3"/>',
  link: '<path d="M6.5 9.5l3-3"/><path d="M7.2 4.8l1-1a2.8 2.8 0 0 1 4 4l-1 1M8.8 11.2l-1 1a2.8 2.8 0 0 1-4-4l1-1"/>',
  keyboard: '<rect x="1.5" y="4" width="13" height="8" rx="1.5"/><path d="M4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5 9.8h6"/>',
  list: '<path d="M2 3.5h12M2 8h12M2 12.5h12"/>',
  external: '<path d="M9.5 2.5h4v4M13.5 2.5l-6 6"/><path d="M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3"/>',
  error: '<circle cx="8" cy="8" r="6"/><path d="M6 6l4 4M10 6l-4 4"/>',
  warning: '<path d="M8 2.2l6.2 11H1.8z"/><path d="M8 6.5v3M8 11.3h.01"/>',
  ready: '<circle cx="8" cy="8" r="6"/><path d="M5.5 8.2l1.8 1.8 3.3-3.6"/>',
  loading: '<path d="M8 2a6 6 0 1 1-6 6" class="spin"/>',
  ended: '<rect x="4" y="4" width="8" height="8" rx="1"/>',
  chevron: '<path d="M6 4l4 4-4 4"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
};

export function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', `icon icon-${name}`);
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = PATHS[name];
  return svg;
}

/** Puts the icon named by `data-icon` first in each element. */
export function fillIcons(root = document) {
  for (const element of root.querySelectorAll('[data-icon]')) {
    element.querySelector(':scope > .icon')?.remove();
    element.prepend(icon(element.dataset.icon));
  }
}
