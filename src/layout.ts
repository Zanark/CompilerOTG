import { errorText } from './protocol.ts';

const KEY = 'cotg.layout.v1';
interface Preferences {
  version: 1;
  columns: number;
  editor?: number;
  input: number;
  debugger: number;
  output: number;
}
const defaults: Preferences = { version: 1, columns: .65, input: 186, debugger: 180, output: 640 };
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));
const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function createPaneLayout(warn: (message: string) => void) {
  const workspace = document.querySelector<HTMLElement>('.workspace')!;
  const editor = element('editor-pane');
  const output = document.querySelector<HTMLElement>('.io-column')!;
  const topbar = document.querySelector<HTMLElement>('.topbar')!;
  const debuggerPane = element<HTMLDetailsElement>('debugger-panel');
  const input = element('input-pane');
  const columns = element('column-resizer');
  const debug = element('debug-resizer');
  const inputDivider = element('input-resizer');
  const height = element('height-resizer');
  const mobile = matchMedia('(max-width: 700px)');
  let state = { ...defaults };
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const value: unknown = JSON.parse(saved);
      if (!value || typeof value !== 'object') throw new Error('Invalid saved layout.');
      const fields = value as Record<string, unknown>;
      if (fields.version !== 1 || Object.entries({
        columns: [.1, .9], input: [124, 2000], debugger: [100, 2000], output: [420, 2000],
        ...(fields.editor === undefined ? {} : { editor: [240, 1600] }),
      }).some(([key, [min, max]]) => typeof fields[key] !== 'number'
        || !Number.isFinite(fields[key]) || fields[key] < min || fields[key] > max)) {
        throw new Error('Invalid saved layout.');
      }
      state = {
        version: 1, columns: fields.columns as number, input: fields.input as number,
        debugger: fields.debugger as number, output: fields.output as number,
        ...(fields.editor === undefined ? {} : { editor: fields.editor as number }),
      };
    }
  } catch (error) {
    warn(`Saved layout could not be loaded: ${errorText(error)} Your code is unaffected; resize a pane to save a new layout.`);
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (error) { warn(`Layout changes are session-only: ${errorText(error)} Export your code separately to keep it safe.`); }
  }
  const debugOpen = () => !debuggerPane.hidden && debuggerPane.open;
  function value(handle: HTMLElement, now: number, min: number, max: number) {
    handle.setAttribute('aria-valuemin', String(Math.round(min)));
    handle.setAttribute('aria-valuemax', String(Math.round(Math.max(min, max))));
    handle.setAttribute('aria-valuenow', String(Math.round(now)));
  }
  function refresh() {
    if (document.fullscreenElement) return;
    const open = debugOpen();
    const libraryOpen = document.body.classList.contains('has-dsa');
    const compact = libraryOpen && matchMedia('(max-width: 1150px)').matches;
    const panel = document.getElementById('dsa-panel');
    const notice = element('notice');
    const top = document.querySelector('main')!.getBoundingClientRect().top + 14 + (notice.hidden ? 0 : notice.getBoundingClientRect().height + 16);
    const available = Math.max(200, innerHeight - top - 14);
    if (libraryOpen) {
      const chrome = [...editor.children].filter(child => child.id !== 'editor').reduce((height, child) => height + child.getBoundingClientRect().height, 2) || 126;
      workspace.style.setProperty('--editor-height', `${Math.max(100, available - (chrome > 2 ? chrome : 126))}px`);
      if (panel) panel.style.height = `${available}px`;
    } else if (state.editor !== undefined) workspace.style.setProperty('--editor-height', `${Math.max(state.editor, open && !mobile.matches ? 300 : 240)}px`);
    else workspace.style.removeProperty('--editor-height');
    if (libraryOpen && !workspace.getBoundingClientRect().width) return;
    const availableWidth = workspace.clientWidth - 14;
    const editorWidth = clamp(availableWidth * state.columns, 260, availableWidth - 280);
    workspace.style.setProperty('--editor-width', `${editorWidth}px`);
    const outputBounds = output.getBoundingClientRect();
    if (outputBounds.width && !compact && !mobile.matches) {
      const barStyle = getComputedStyle(topbar);
      const actionsRight = topbar.getBoundingClientRect().right
        - parseFloat(barStyle.borderRightWidth) - parseFloat(barStyle.paddingRight);
      document.documentElement.style.setProperty('--nav-width', `${actionsRight - outputBounds.left}px`);
    }
    output.style.height = `${compact ? available : mobile.matches ? state.output : editor.getBoundingClientRect().height}px`;
    const fixed = !open && !debuggerPane.hidden ? debuggerPane.getBoundingClientRect().height : 0;
    const availableHeight = output.clientHeight - (open ? 16 : 8) - fixed - 160;
    const inputHeight = clamp(state.input, 124, availableHeight - (open ? 100 : 0));
    const debugHeight = clamp(state.debugger, 100, availableHeight - inputHeight);
    input.style.flexBasis = `${inputHeight}px`;
    debuggerPane.style.flexBasis = open ? `${debugHeight}px` : 'auto';
    debug.hidden = !open;
    inputDivider.setAttribute('aria-label', open ? 'Resize debugger and input' : 'Resize console and input');
    columns.setAttribute('aria-orientation', mobile.matches ? 'horizontal' : 'vertical');
    columns.setAttribute('aria-label', mobile.matches ? 'Resize editor height' : 'Resize editor and output columns');
    height.setAttribute('aria-label', mobile.matches ? 'Resize output area height' : 'Resize workspace height');
    value(columns, mobile.matches ? element('editor').clientHeight : editorWidth / availableWidth * 100, mobile.matches ? 240 : 260 / availableWidth * 100, mobile.matches ? 1600 : (availableWidth - 280) / availableWidth * 100);
    value(debug, debugHeight, 100, availableHeight - inputHeight);
    value(inputDivider, inputHeight, 124, availableHeight - (open ? 100 : 0));
    value(height, mobile.matches ? state.output : element('editor').clientHeight, mobile.matches ? 420 : 240, mobile.matches ? 2000 : 1600);
  }
  function adjustment(handle: HTMLElement) {
    const before = { ...state };
    const initialEditor = element('editor').getBoundingClientRect().height;
    const initialInput = input.getBoundingClientRect().height;
    const initialDebug = debuggerPane.getBoundingClientRect().height;
    const initialWidth = editor.getBoundingClientRect().width;
    const open = debugOpen();
    const availableWidth = workspace.clientWidth - 14;
    const maximumInput = output.clientHeight - 160 - (open ? 16 + 100 : 8 + (debuggerPane.hidden ? 0 : initialDebug));
    return {
      cancel() { state = before; refresh(); },
      move(delta: number) {
        if (handle === columns) {
          if (mobile.matches) state.editor = clamp(initialEditor + delta, 240, 1600);
          else state.columns = clamp(initialWidth + delta, 260, availableWidth - 280) / availableWidth;
        } else if (handle === height) {
          if (mobile.matches) state.output = clamp(before.output + delta, 420, 2000);
          else state.editor = clamp(initialEditor + delta, open ? 300 : 240, 1600);
        } else if (handle === debug) {
          state.debugger = clamp(initialDebug - delta, 100, initialDebug + element('console-pane').getBoundingClientRect().height - 160);
        } else {
          state.input = clamp(initialInput - delta, 124, open ? initialInput + initialDebug - 100 : maximumInput);
          if (open) state.debugger = initialDebug + initialInput - state.input;
        }
        refresh();
      },
    };
  }
  for (const handle of [columns, debug, inputDivider, height]) {
    handle.title = 'Drag to resize. Arrow keys adjust; Home/End reach limits. Double-click to reset.';
    let drag: { pointer: number; x: number; y: number; change: ReturnType<typeof adjustment> } | undefined;
    const vertical = () => handle === columns && !mobile.matches;
    function finish(cancel: boolean) {
      if (!drag) return;
      const current = drag;
      drag = undefined;
      document.body.classList.remove('resizing-columns', 'resizing-rows');
      if (cancel) current.change.cancel();
      else save();
      if (handle.hasPointerCapture(current.pointer)) handle.releasePointerCapture(current.pointer);
    }
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag) return;
      event.preventDefault();
      handle.focus({ preventScroll: true });
      drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, change: adjustment(handle) };
      handle.setPointerCapture(event.pointerId);
      document.body.classList.add(vertical() ? 'resizing-columns' : 'resizing-rows');
    });
    handle.addEventListener('pointermove', event => {
      if (drag?.pointer !== event.pointerId) return;
      drag.change.move(vertical() ? event.clientX - drag.x : event.clientY - drag.y);
    });
    handle.addEventListener('pointerup', event => { if (drag?.pointer === event.pointerId) finish(false); });
    handle.addEventListener('pointercancel', () => finish(true));
    handle.addEventListener('lostpointercapture', () => finish(false));
    handle.addEventListener('keydown', event => {
      if (event.key === 'Escape' && drag) { event.preventDefault(); finish(true); return; }
      const negative = vertical() ? 'ArrowLeft' : 'ArrowUp';
      const positive = vertical() ? 'ArrowRight' : 'ArrowDown';
      if (![negative, positive, 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const direction = handle === debug || handle === inputDivider ? -1 : 1;
      const delta = event.key === 'Home' ? -10000 * direction : event.key === 'End' ? 10000 * direction
        : (event.key === positive ? 1 : -1) * (event.shiftKey ? 48 : 16);
      adjustment(handle).move(delta);
      save();
    });
    handle.addEventListener('dblclick', () => {
      if (handle === columns && !mobile.matches) state.columns = defaults.columns;
      else if (handle === height && mobile.matches) state.output = defaults.output;
      else if (handle === columns || handle === height) delete state.editor;
      else { state.input = defaults.input; state.debugger = defaults.debugger; }
      refresh();
      save();
    });
  }
  const observer = new ResizeObserver(refresh);
  observer.observe(workspace);
  observer.observe(editor);
  observer.observe(element('notice'));
  debuggerPane.addEventListener('toggle', refresh);
  mobile.addEventListener('change', refresh);
  document.addEventListener('fullscreenchange', refresh);
  window.addEventListener('resize', refresh);
  refresh();
  return { refresh };
}
