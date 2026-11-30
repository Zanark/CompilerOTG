const paths = {
  workbench: '<path d="M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  rename: '<path d="m15 3 6 6-12 12H3v-6Zm-2 2 6 6"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  link: '<path d="m10 14 4-4m-6 7-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1"/>',
  import: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  export: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v1"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>',
  stop: '<path d="M5 5h14v14H5Z"/>',
  debug: '<path d="M8 8h8v9a4 4 0 0 1-8 0Zm1-3 3 3 3-3M4 10h4m8 0h4M3 15h5m8 0h5M5 21l3-3m8 0 3 3M12 8v12"/>',
  breakpoint: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  reset: '<path d="M4 10a8 8 0 1 1 0 5m0-12v7h7"/>',
  clear: '<path d="m9 3-6 7 11 10 7-8-12-9Zm-6 7h18M3 21h18"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  continue: '<path d="M5 4v16m5-16 11 8-11 8Z"/>',
  step: '<path d="M4 6h9a5 5 0 0 1 5 5v8m-4-4 4 4 4-4M4 21h6"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  pin: '<path d="M8 3h8v7l3 4v2H5v-2l3-4ZM12 16v5"/>',
  format: '<path d="M4 5h16M8 10h12M8 15h9M4 20h16m-17-9 3 3-3 3"/>',
  copy: '<rect x="8" y="8" width="12" height="13"/><path d="M16 8V3H3v14h5"/>',
  wrap: '<path d="M3 5h18M3 10h13a4 4 0 0 1 0 8h-4m3-3-3 3 3 3M3 15h4M3 20h4"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.63 1.22 3.27.93.1-.73.39-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.54 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.3-2.63 5.25-5.14 5.53.4.35.76 1.03.76 2.08v3.11c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z"/>',
  expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  collapse: '<path d="M3 9h6V3m6 0v6h6M9 21v-6H3m12 6v-6h6"/>',
} as const;
export function icon(name: keyof typeof paths) {
  return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
}
export function action(id: string, label: string, name: keyof typeof paths, classes = '', disabled = false) {
  return `<button id="${id}" class="icon-button ${classes}" aria-label="${label}" title="${label}" ${disabled ? 'disabled' : ''}>${icon(name)}</button>`;
}
