import type { EditorTheme } from './editor-themes.ts';
import { action, icon } from './icons.ts';
import { errorText } from './protocol.ts';
import {
  defaultWallpaper, parseWallpaper, resolveWallpaper, selectWallpaperTheme, wallpaperPresets, wallpaperUrl, WALLPAPER_KEY,
  type AppearanceField, type WallpaperChoice, type WallpaperPreset, type WallpaperSettings,
} from './wallpaper-settings.ts';

const FILE_LIMIT = 20 * 1024 * 1024;
const IMAGE_TIMEOUT = 15_000;
interface StoredImage { blob: Blob; name: string }

export function wallpaperMarkup() {
  return `
    <div id="wallpaper" aria-hidden="true"></div>
    <section id="appearance-menu" class="appearance-menu" popover="auto" aria-labelledby="appearance-title">
      <div class="dialog-heading"><h2 id="appearance-title">Wallpaper</h2>${action('close-appearance', 'Close wallpaper settings', 'close')}</div>
      <fieldset id="wallpaper-controls">
      <label for="wallpaper-preset">Background</label>
      <select id="wallpaper-preset">
        <option value="website">Default (theme)</option>
        ${wallpaperPresets.map(preset => `<option value="${preset.id}">${preset.name}</option>`).join('')}
        <option value="custom">Custom image</option><option value="none">No wallpaper</option>
      </select>
      <div class="brightness-label"><label for="wallpaper-brightness">Brightness</label><output id="wallpaper-level" for="wallpaper-brightness">45%</output></div>
      <input id="wallpaper-brightness" type="range" min="0" max="100" step="1" value="45" />
      <div class="brightness-label"><label for="glass-transparency">Glass transparency</label><output id="glass-level" for="glass-transparency">50%</output></div>
      <input id="glass-transparency" type="range" min="0" max="100" step="1" value="50" aria-describedby="glass-hint" />
      <p id="glass-hint" class="wallpaper-hint">Changes glass surfaces, not text. High transparency may reduce contrast. Reduced-transparency mode stays opaque; Reset restores theme defaults.</p>
      <div class="brightness-label"><label for="text-brightness">Text brightness</label><output id="text-brightness-level" for="text-brightness">+0%</output></div>
      <input id="text-brightness" type="range" min="0" max="200" step="1" value="0" aria-describedby="text-brightness-hint" />
      <p id="text-brightness-hint" class="wallpaper-hint">Brightens text only. +0% keeps theme colors; +100% doubles and +200% triples their RGB brightness, capped at white. Sakura keeps text outside the editor deep blue. Brighter text may reduce contrast on light backgrounds.</p>
      <div class="wallpaper-file-row"><span id="wallpaper-file-name">Your own image</span>${action('upload-wallpaper', 'Upload wallpaper', 'import')}</div>
      <form id="wallpaper-link-form"><label class="sr-only" for="wallpaper-url">HTTPS wallpaper image link</label><input id="wallpaper-url" type="url" inputmode="url" placeholder="https://.../image.jpg" maxlength="4096" autocomplete="off" spellcheck="false" /><button class="icon-button" aria-label="Apply wallpaper link" title="Apply wallpaper link">${icon('link')}</button></form>
      <p class="wallpaper-hint">JPEG, PNG, WebP or AVIF, up to 20 MB. Files stay on this device; image links contact their host.</p>
      <p class="wallpaper-hint">Each theme saves its own sliders. Theme changes restore them and the matching wallpaper. Reset restores this theme's defaults.</p>
      <div class="wallpaper-credit-row"><a id="wallpaper-credit" target="_blank" rel="noopener noreferrer"></a>${action('reset-wallpaper', 'Reset wallpaper settings', 'reset')}</div>
      </fieldset>
      <p id="wallpaper-status" role="status" aria-live="polite"></p>
      <input id="wallpaper-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden />
    </section>`;
}

function storedImage(write?: StoredImage | 'delete'): Promise<StoredImage | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cotg.wallpapers.v1', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onerror = () => reject(request.error ?? new Error('Wallpaper storage is unavailable.'));
    request.onblocked = () => { blocked = true; reject(new Error('Wallpaper storage is blocked by another tab. Close that tab and retry.')); };
    request.onsuccess = () => {
      const database = request.result;
      if (blocked) { database.close(); return; }
      database.onversionchange = () => database.close();
      try {
        const transaction = database.transaction('images', write ? 'readwrite' : 'readonly');
        const store = transaction.objectStore('images');
        const operation = write === 'delete' ? store.delete('custom') : write ? store.put(write, 'custom') : store.get('custom');
        transaction.oncomplete = () => { database.close(); resolve(write === 'delete' ? undefined : write ?? operation.result as StoredImage | undefined); };
        transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error('Wallpaper storage failed.')); };
      } catch (error) { database.close(); reject(error); }
    };
  });
}

function imageFrom(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.decoding = 'async';
    const finish = (error?: Error) => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      if (error) { image.removeAttribute('src'); reject(error); }
      else resolve(image);
    };
    const timer = setTimeout(() => finish(new Error('Image timed out. Check the link or choose a smaller file.')), IMAGE_TIMEOUT);
    image.onerror = () => finish(new Error('The image could not be loaded. Use a direct image link or a valid image file.'));
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) finish(new Error('Image has no usable dimensions.'));
      else image.decode().then(() => finish(), error => finish(new Error(`Image could not be decoded: ${errorText(error)}`)));
    };
    image.src = source;
  });
}

async function prepareFile(file: File): Promise<StoredImage> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP or AVIF image.');
  if (!file.size || file.size > FILE_LIMIT) throw new Error('Choose an image between 1 byte and 20 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = await imageFrom(url);
    const scale = Math.min(1, 3840 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot prepare an image.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      value => value ? resolve(value) : reject(new Error('Image conversion failed.')), 'image/webp', .86,
    ));
    return { blob, name: file.name.slice(0, 255) };
  } finally { URL.revokeObjectURL(url); }
}

export function createWallpapers(warn: (message: string) => void, clearLoadWarning: () => void) {
  const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const background = element('wallpaper');
  const menu = element('appearance-menu');
  const button = element<HTMLButtonElement>('appearance');
  const preset = element<HTMLSelectElement>('wallpaper-preset');
  const brightness = element<HTMLInputElement>('wallpaper-brightness');
  const glass = element<HTMLInputElement>('glass-transparency');
  const textBrightness = element<HTMLInputElement>('text-brightness');
  const textBrightnessSupported = CSS.supports('-webkit-text-fill-color', 'rgb(from currentColor calc(r * 2) g b)');
  if (!textBrightnessSupported) {
    textBrightness.disabled = true;
    element('text-brightness-hint').textContent = 'Text brightness is unavailable in this browser: relative text colors are not supported. Theme text is unchanged.';
  }
  const link = element<HTMLInputElement>('wallpaper-url');
  const file = element<HTMLInputElement>('wallpaper-file');
  const status = element('wallpaper-status');
  const credit = element<HTMLAnchorElement>('wallpaper-credit');
  const controls = element<HTMLFieldSetElement>('wallpaper-controls');
  let settings = defaultWallpaper();
  let storageWritable = true;
  let fileWritable = true;
  let theme: 'dark' | 'light' = 'dark';
  let editorTheme: EditorTheme = 'auto';
  let initialized = false;
  let pending: WallpaperSettings | undefined;
  let revision = 0;
  let activeObjectUrl: string | undefined;
  let cachedFile: StoredImage | undefined;
  let loadedSource = '';
  let syncedLink = '';
  const presetImages = new Map<WallpaperPreset, Promise<HTMLImageElement>>();
  function presetImage(preset: WallpaperPreset, source: string): Promise<HTMLImageElement> {
    const cached = presetImages.get(preset);
    if (cached) return cached;
    const loading = imageFrom(source).catch(error => {
      presetImages.delete(preset);
      throw error;
    });
    presetImages.set(preset, loading);
    return loading;
  }
  try {
    const saved = localStorage.getItem(WALLPAPER_KEY);
    if (saved) settings = parseWallpaper(saved);
  } catch (error) {
    storageWritable = false;
    warn(`Wallpaper settings could not be loaded: ${errorText(error)} Existing saved settings have not been overwritten. Reset wallpaper settings to replace them.`);
  }
  function persist() {
    if (!storageWritable || (!fileWritable && settings.choice === 'custom' && settings.custom?.type === 'file')) {
      status.textContent = 'Session only. Wallpaper settings have not been saved.';
      return;
    }
    // Never persist a reference to a file whose IndexedDB write failed.
    const saved = !fileWritable && settings.custom?.type === 'file' ? { ...settings, custom: undefined } : settings;
    try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify(saved)); }
    catch (error) {
      status.textContent = 'Session only. Wallpaper settings have not been saved.';
      warn(`Wallpaper settings could not be saved: ${errorText(error)} Changes apply only to this page.`);
    }
  }
  function syncGlass() {
    const root = document.documentElement;
    if (settings.glassTransparency === undefined) root.style.removeProperty('--glass-tint-override');
    else root.style.setProperty('--glass-tint-override', `${100 - settings.glassTransparency}%`);
    const level = settings.glassTransparency ?? 100 - parseFloat(getComputedStyle(root).getPropertyValue('--chrome-tint'));
    glass.value = String(level);
    element('glass-level').textContent = `${level}%`;
  }
  function syncControls() {
    preset.value = settings.choice;
    brightness.value = String(settings.brightness);
    element('wallpaper-level').textContent = `${settings.brightness}%`;
    background.style.filter = `brightness(${settings.brightness / 100})`;
    syncGlass();
    syncTextBrightness();
    const savedLink = settings.custom?.type === 'url' ? settings.custom.url : '';
    // Image completion must not replace an unsubmitted link draft.
    if (link.value === syncedLink) link.value = savedLink;
    syncedLink = savedLink;
    preset.querySelector<HTMLOptionElement>('option[value="custom"]')!.disabled = !settings.custom;
  }
  function syncTextBrightness() {
    const level = settings.textBrightness ?? 0;
    const root = document.documentElement;
    root.toggleAttribute('data-text-brightness', textBrightnessSupported && level > 0);
    if (level && textBrightnessSupported) root.style.setProperty('--text-gain', String(1 + level / 100));
    else root.style.removeProperty('--text-gain');
    textBrightness.value = String(level);
    element('text-brightness-level').textContent = `+${level}%`;
  }
  async function display(next: WallpaperSettings, prepared?: StoredImage, token = ++revision) {
    let objectUrl: string | undefined;
    pending = next;
    try {
      status.textContent = 'Loading wallpaper...';
      const resolved = resolveWallpaper(next.choice, theme, editorTheme);
      let source = '';
      const photo = wallpaperPresets.find(item => item.id === resolved);
      let selectedFile: StoredImage | undefined;
      if (resolved === 'custom') {
        if (!next.custom) throw new Error('Upload an image or enter its HTTPS link first.');
        if (next.custom.type === 'url') source = next.custom.url;
        else {
          selectedFile = prepared ?? cachedFile ?? await storedImage();
          if (!selectedFile || !(selectedFile.blob instanceof Blob) || !selectedFile.blob.size || selectedFile.blob.size > FILE_LIMIT || typeof selectedFile.name !== 'string') {
            throw new Error('Saved custom image is missing or invalid. Upload it again.');
          }
          objectUrl = URL.createObjectURL(selectedFile.blob);
          source = objectUrl;
        }
      } else if (resolved !== 'none') {
        const file = photo && 'file' in photo ? photo.file : `${resolved}.webp`;
        const url = new URL(`./wallpapers/${file}`, document.baseURI);
        // Replacing this photo must also invalidate already-fresh browser caches.
        if (photo?.id === 'midnight') url.searchParams.set('photo', photo.photo);
        source = url.href;
      }
      const image = source && source !== loadedSource
        ? await (photo ? presetImage(photo.id, source) : imageFrom(source)) : undefined;
      if (token !== revision) return;
      let saveError: unknown;
      if (prepared) {
        controls.disabled = true;
        try { await storedImage(prepared); }
        catch (error) { saveError = error; }
        finally { controls.disabled = false; }
        if (token !== revision) return;
        fileWritable = saveError === undefined;
      }
      // Appearance sliders can change while an image is decoding.
      settings = {
        ...next, brightness: settings.brightness, glassTransparency: settings.glassTransparency,
        textBrightness: settings.textBrightness, themeDefaults: settings.themeDefaults,
        appearanceTheme: settings.appearanceTheme, appearances: settings.appearances,
      };
      pending = undefined;
      if (selectedFile) cachedFile = selectedFile;
      if (image || !source) {
        background.replaceChildren(...(image ? [image] : []));
        if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
        activeObjectUrl = objectUrl;
        objectUrl = undefined;
        loadedSource = source;
      }
      credit.hidden = !photo;
      credit.textContent = photo ? `${photo.author} / Pexels` : '';
      if (photo) credit.href = `https://www.pexels.com/photo/${photo.photo}/`;
      else credit.removeAttribute('href');
      element('wallpaper-file-name').textContent = resolved === 'custom' && selectedFile ? selectedFile.name : 'Your own image';
      background.dataset.wallpaper = resolved;
      syncControls();
      status.textContent = '';
      clearLoadWarning();
      if (saveError !== undefined) warn(`Custom wallpaper could not be saved: ${errorText(saveError)} It is available only on this page.`);
      persist();
    } catch (error) {
      if (token !== revision) return;
      pending = undefined;
      status.textContent = 'Wallpaper not changed.';
      warn(`Wallpaper not changed: ${errorText(error)}`);
      syncControls();
    } finally { if (objectUrl) URL.revokeObjectURL(objectUrl); }
  }
  function positionMenu() {
    const bounds = button.getBoundingClientRect();
    const width = Math.min(340, innerWidth - 24);
    const top = Math.max(12, Math.min(bounds.bottom + 10, innerHeight - 80));
    menu.style.width = `${width}px`;
    menu.style.left = `${Math.max(12, Math.min(bounds.right - width, innerWidth - width - 12))}px`;
    menu.style.top = `${top}px`;
    menu.style.maxHeight = `calc(100dvh - ${top + 12}px)`;
  }
  button.setAttribute('popovertarget', menu.id);
  button.setAttribute('aria-controls', menu.id);
  button.setAttribute('aria-expanded', 'false');
  menu.addEventListener('beforetoggle', event => { if ((event as ToggleEvent).newState === 'open') positionMenu(); });
  menu.addEventListener('toggle', () => button.setAttribute('aria-expanded', String(menu.matches(':popover-open'))));
  window.addEventListener('resize', positionMenu);
  element('close-appearance').onclick = () => menu.hidePopover();
  preset.onchange = () => { void display({ ...settings, choice: preset.value as WallpaperChoice }); };
  function override(field: AppearanceField) {
    if (settings.themeDefaults) settings.themeDefaults = settings.themeDefaults.filter(item => item !== field);
  }
  brightness.oninput = () => {
    override('brightness');
    settings.brightness = Number(brightness.value);
    background.style.filter = `brightness(${settings.brightness / 100})`;
    element('wallpaper-level').textContent = `${settings.brightness}%`;
    persist();
  };
  glass.oninput = () => {
    override('glassTransparency');
    settings.glassTransparency = Number(glass.value);
    syncGlass();
    persist();
  };
  textBrightness.oninput = () => {
    override('textBrightness');
    settings.textBrightness = Number(textBrightness.value);
    syncTextBrightness();
    persist();
  };
  element('upload-wallpaper').onclick = () => file.click();
  file.onchange = async () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    const token = ++revision;
    pending = { ...settings, choice: 'custom', custom: { type: 'file' } };
    status.textContent = 'Preparing image...';
    try {
      const prepared = await prepareFile(chosen);
      if (token === revision) await display({ ...settings, choice: 'custom', custom: { type: 'file' } }, prepared, token);
    } catch (error) {
      if (token === revision) { pending = undefined; status.textContent = 'Wallpaper not changed.'; warn(`Wallpaper not changed: ${errorText(error)}`); syncControls(); }
    }
  };
  element<HTMLFormElement>('wallpaper-link-form').onsubmit = event => {
    event.preventDefault();
    try { void display({ ...settings, choice: 'custom', custom: { type: 'url', url: wallpaperUrl(link.value) } }); }
    catch (error) { ++revision; pending = undefined; status.textContent = 'Wallpaper not changed.'; warn(`Wallpaper not changed: ${errorText(error)}`); syncControls(); }
  };
  element('reset-wallpaper').onclick = async () => {
    const token = ++revision;
    link.value = syncedLink = '';
    settings = { ...defaultWallpaper(editorTheme), appearances: settings.appearances };
    pending = settings;
    syncGlass();
    syncTextBrightness();
    storageWritable = true;
    controls.disabled = true;
    try { await storedImage('delete'); }
    catch (error) { warn(`Saved custom wallpaper could not be removed: ${errorText(error)} Clear this site's browser data to remove it.`); }
    finally { controls.disabled = false; }
    cachedFile = undefined;
    if (token !== revision) return;
    fileWritable = true;
    await display(settings, undefined, token);
  };
  syncControls();
  return {
    setTheme(next: 'dark' | 'light', editor: EditorTheme, reset = false) {
      const changed = theme !== next || editorTheme !== editor;
      theme = next;
      editorTheme = editor;
      settings = selectWallpaperTheme(settings, editor);
      syncControls();
      const desired = reset ? { ...settings, choice: 'website' as const } : pending ?? settings;
      if (reset || !initialized || (changed && (desired.choice === 'website' || desired.choice === 'editor'))) void display(desired);
      initialized = true;
    },
  };
}
