import * as monaco from 'monaco-editor';
import { themeMode, type ThemeVariant } from './editor-themes.ts';

type Theme = 'dark' | 'light';
const MOTION_MS = 1200;

export function applyEditorTheme(host: HTMLElement, selection: ThemeVariant) {
  document.documentElement.dataset.palette = selection;
  host.dataset.codeTheme = selection;
  const css = getComputedStyle(host);
  const color = (name: string) => css.getPropertyValue(`--code-${name}`).trim();
  const light = themeMode(selection) === 'light';
  const academia = selection === 'dark-academia' || selection === 'light-academia';
  const highlight = light ? css.getPropertyValue('--pastel-accent').trim() : color('accent');
  monaco.editor.defineTheme('code-area', {
    base: light ? 'vs' : 'vs-dark', inherit: false,
    rules: [
      { token: '', foreground: color('ink').slice(1) },
      { token: 'comment', foreground: color('muted').slice(1), fontStyle: 'italic' },
      { token: 'keyword', foreground: color('accent').slice(1) },
      { token: 'string', foreground: color('string').slice(1) },
      { token: 'number', foreground: color('number').slice(1) },
      { token: 'type', foreground: color('heading').slice(1) },
      { token: 'delimiter', foreground: color('muted').slice(1) },
    ],
    colors: {
      'editor.background': '#00000000', 'editor.foreground': color('ink'),
      'editorLineNumber.foreground': color('muted'), 'editorLineNumber.activeForeground': color('heading'),
      'editorCursor.foreground': color('accent'), 'editorGutter.background': '#00000000',
      'editor.selectionBackground': `${highlight}38`,
      'editor.lineHighlightBackground': `${highlight}14`,
      'editorWidget.background': color('surface'), 'editorWidget.foreground': color('ink'),
      'editorWidget.border': color('muted'), 'editorSuggestWidget.background': color('surface'),
      'editorSuggestWidget.foreground': color('ink'), 'editorSuggestWidget.border': color('muted'),
      'editorSuggestWidget.selectedBackground': color('accent'),
      'editorSuggestWidget.selectedForeground': color('background'),
      'editorHoverWidget.background': color('surface'), 'editorHoverWidget.foreground': color('ink'),
      'editorHoverWidget.border': color('muted'), 'editorError.foreground': color('error'),
      'editorWarning.foreground': color('number'), 'focusBorder': color('accent'),
      'scrollbarSlider.background': `${color('muted')}44`,
      ...(light ? { 'editorBracketHighlight.unexpectedBracket.foreground': color('error') } : {}),
      ...(academia || light || selection === 'midnight' ? {
        'editorBracketHighlight.foreground1': color('accent'),
        'editorBracketHighlight.foreground2': color('number'),
        'editorBracketHighlight.foreground3': color('string'),
        'editorBracketHighlight.foreground4': color('heading'),
        'editorBracketHighlight.foreground5': color('accent'),
        'editorBracketHighlight.foreground6': color('muted'),
      } : {}),
    },
  });
  monaco.editor.setTheme('code-area');
}

export function themeControlMarkup() {
  return `<span class="theme-scene" aria-hidden="true">
    <span class="theme-sky"></span><span class="theme-stars">✦ · ✧</span>
    <svg class="theme-clouds" viewBox="0 0 104 32"><path d="M3 19a4 4 0 0 1 4-4 6 6 0 0 1 11-2 4 4 0 0 1 2 8H5a2 2 0 0 1-2-2Zm69-9a4 4 0 0 1 5-4 6 6 0 0 1 11 1 4 4 0 1 1 3 7H76a4 4 0 0 1-4-4Z" fill="white"/></svg>
    <span class="theme-orbit">
      <svg class="theme-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
      <svg class="theme-moon" viewBox="0 0 24 24"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" fill="currentColor"/></svg>
    </span>
    <svg class="theme-water" viewBox="0 0 56 12" preserveAspectRatio="none"><path d="M0 3Q7 0 14 3T28 3T42 3T56 3V12H0Z" fill="currentColor"/><path d="M5 7h12m8 0h8m7 0h10" stroke="#fdf6e3" stroke-opacity=".5"/></svg>
  </span>`;
}

export function createAppearance(button: HTMLButtonElement) {
  const orbit = button.querySelector<HTMLElement>('.theme-orbit')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let animation: Animation | undefined;
  let angle = -180;
  let current: Theme | undefined;
  function apply(theme: Theme, animate = false) {
    const changed = theme !== current;
    let from = angle;
    if (animation) {
      const progress = animation.effect?.getComputedTiming().progress;
      if (typeof progress === 'number') {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(orbit).transform);
        const principal = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
        from = Math.max(angle, principal + 360 * Math.ceil((angle - principal - 0.00001) / 360));
      }
      animation.cancel();
      animation = undefined;
    }
    const phase = theme === 'dark' ? -180 : 0;
    angle = animate && changed ? phase + 360 * Math.floor((from - phase + 0.00001) / 360) : phase;
    orbit.style.transform = `rotate(${angle}deg)`;
    button.dataset.motion = theme === 'light' ? 'sunrise' : 'sunset';
    button.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
    button.title = theme === 'dark' ? 'Sunrise · light variant' : 'Sunset · dark variant';
    button.setAttribute('aria-pressed', String(theme === 'light'));
    if (animate && changed && !reduced.matches) {
      animation = orbit.animate(
        [{ transform: `rotate(${from}deg)` }, { transform: `rotate(${angle}deg)` }],
        { duration: MOTION_MS, easing: 'cubic-bezier(.4, 0, .2, 1)' },
      );
    }
    current = theme;
    document.documentElement.dataset.theme = theme;
  }
  const snap = () => { if (reduced.matches && current) apply(current); };
  reduced.addEventListener('change', snap);
  return { apply, dispose() { animation?.cancel(); reduced.removeEventListener('change', snap); } };
}
