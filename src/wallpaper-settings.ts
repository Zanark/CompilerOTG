import { isEditorTheme, resolveTheme, type EditorTheme } from './editor-themes.ts';

export const WALLPAPER_KEY = 'cotg.wallpaper.v1';
export const wallpaperPresets = [
  { id: 'deepseafoam', name: 'DeepSeaFoam', author: 'Shreyaan Vashishtha', photo: 'water-foam-on-coast-17512580' },
  { id: 'harbor-daylight', name: 'Harbor Daylight', author: 'aboodi vesakaran', photo: 'close-up-of-a-rope-19664323' },
  { id: 'midnight', name: 'Midnight', author: 'jaqor', photo: '33820641', file: 'midnight-blood-moon.webp' },
  { id: 'plum', name: 'Plum', author: 'Julia Filirovska', photo: 'blooming-lilac-sprigs-and-flowers-on-wooden-table-7138374' },
  { id: 'sakura', name: 'Sakura', author: 'Tina Tinka', photo: '9207849' },
  { id: 'dark-academia', name: 'Dark Academia', author: 'sheep', photo: '1846422', file: 'dark-academia-reading.webp' },
  { id: 'light-academia', name: 'Light Academia', author: 'ioanamtc', photo: '4346325', file: 'light-academia-coffee.webp' },
  { id: 'campfire', name: 'Campfire', author: 'Mikhail Nilov', photo: '6623922' },
  { id: 'aurora', name: 'Aurora', author: 'Tobias Bjorkli', photo: '1663376' },
  { id: 'glacier', name: 'Glacier', author: 'Kristoffer Brink Jonsson', photo: '1647220' },
] as const;
export type WallpaperPreset = typeof wallpaperPresets[number]['id'];
export type WallpaperChoice = WallpaperPreset | 'website' | 'editor' | 'custom' | 'none';
export type CustomWallpaper = { type: 'url'; url: string } | { type: 'file' };
const appearanceFields = ['brightness', 'glassTransparency', 'textBrightness'] as const;
export type AppearanceField = typeof appearanceFields[number];
interface WallpaperAppearance {
  brightness: number;
  glassTransparency?: number;
  textBrightness?: number;
  themeDefaults?: AppearanceField[];
}
export interface WallpaperSettings extends WallpaperAppearance {
  version: 1;
  choice: WallpaperChoice;
  appearanceTheme?: EditorTheme;
  appearances?: Partial<Record<EditorTheme, WallpaperAppearance>>;
  custom?: CustomWallpaper;
}
export function defaultWallpaper(editor: EditorTheme = 'auto'): WallpaperSettings {
  return applyWallpaperDefaults({
    version: 1, choice: 'website', brightness: 45, themeDefaults: [...appearanceFields], appearanceTheme: editor,
  }, editor);
}
export function applyWallpaperDefaults(settings: WallpaperSettings, editor: EditorTheme): WallpaperSettings {
  const next = { ...settings };
  for (const field of settings.themeDefaults ?? []) {
    if (editor === 'auto') next[field] = field === 'brightness' ? 80 : field === 'glassTransparency' ? 98 : 43;
    else if (editor === 'plum-light') next[field] = field === 'brightness' ? 57 : field === 'glassTransparency' ? 77 : 200;
    else if (editor === 'light-academia') next[field] = field === 'brightness' ? 68 : field === 'glassTransparency' ? 100 : 200;
    else if (editor === 'deepseafoam') next[field] = field === 'brightness' ? 100 : field === 'glassTransparency' ? 75 : 44;
    else if (editor === 'plum') next[field] = field === 'textBrightness' ? 8 : 100;
    else if (editor === 'glacier') next[field] = field === 'brightness' ? 88 : field === 'glassTransparency' ? 100 : 59;
    else if (field === 'brightness') next.brightness = 45;
    else delete next[field];
  }
  return next;
}
function appearanceOf(settings: WallpaperAppearance): WallpaperAppearance {
  return {
    brightness: settings.brightness,
    ...(settings.glassTransparency !== undefined ? { glassTransparency: settings.glassTransparency } : {}),
    ...(settings.textBrightness !== undefined ? { textBrightness: settings.textBrightness } : {}),
    ...(settings.themeDefaults !== undefined ? { themeDefaults: [...settings.themeDefaults] } : {}),
  };
}
export function selectWallpaperTheme(settings: WallpaperSettings, editor: EditorTheme): WallpaperSettings {
  const appearances = { ...settings.appearances };
  if (settings.appearanceTheme && settings.appearanceTheme !== editor) {
    appearances[settings.appearanceTheme] = appearanceOf(settings);
  }
  // Legacy shared overrides belong only to the theme active at migration.
  const appearance = !settings.appearanceTheme || settings.appearanceTheme === editor
    ? appearanceOf(settings) : appearances[editor] ?? defaultWallpaper(editor);
  return applyWallpaperDefaults({
    ...settings,
    brightness: appearance.brightness,
    glassTransparency: appearance.glassTransparency,
    textBrightness: appearance.textBrightness,
    themeDefaults: appearance.themeDefaults ? [...appearance.themeDefaults] : undefined,
    appearanceTheme: editor,
    ...(Object.keys(appearances).length ? { appearances } : {}),
  }, editor);
}
export function wallpaperUrl(input: string): string {
  if (input.length > 4096) throw new Error('Image link must be at most 4,096 characters.');
  let url: URL;
  try { url = new URL(input.trim()); }
  catch { throw new Error('Enter a complete HTTPS image link.'); }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Use an HTTPS image link without a username or password.');
  }
  return url.href;
}
export function parseWallpaper(json: string): WallpaperSettings {
  const value = JSON.parse(json) as Partial<WallpaperSettings> | null;
  const savedChoice: unknown = value?.choice;
  const choice = savedChoice === 'paper' || savedChoice === 'editor' ? 'website' : savedChoice;
  if (!value || value.version !== 1 || typeof choice !== 'string'
    || !['website', 'editor', 'custom', 'none', ...wallpaperPresets.map(preset => preset.id)].includes(choice)
    || !Number.isInteger(value.brightness) || value.brightness! < 0 || value.brightness! > 100) {
    throw new Error('Invalid wallpaper settings.');
  }
  const appearance = parseAppearance(value);
  if (value.appearanceTheme !== undefined && !isEditorTheme(value.appearanceTheme)) {
    throw new Error('Invalid appearance theme.');
  }
  let appearances: WallpaperSettings['appearances'];
  if (value.appearances !== undefined) {
    if (!value.appearances || typeof value.appearances !== 'object' || Array.isArray(value.appearances)) {
      throw new Error('Invalid theme appearances.');
    }
    appearances = {};
    for (const [theme, saved] of Object.entries(value.appearances)) {
      if (!isEditorTheme(theme)) throw new Error('Invalid appearance theme.');
      appearances[theme] = parseAppearance(saved);
    }
  }
  let custom: CustomWallpaper | undefined;
  if (value.custom !== undefined) {
    if (value.custom?.type === 'file') custom = { type: 'file' };
    else if (value.custom?.type === 'url' && typeof value.custom.url === 'string') custom = { type: 'url', url: wallpaperUrl(value.custom.url) };
    else throw new Error('Invalid custom wallpaper.');
  }
  if (choice === 'custom' && !custom) throw new Error('Custom wallpaper is missing.');
  return {
    version: 1, choice: choice as WallpaperChoice, ...appearance,
    ...(value.appearanceTheme !== undefined ? { appearanceTheme: value.appearanceTheme } : {}),
    ...(appearances ? { appearances } : {}),
    ...(custom ? { custom } : {}),
  };
}
function parseAppearance(input: unknown): WallpaperAppearance {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid theme appearance.');
  const value = input as Partial<WallpaperAppearance>;
  if (!Number.isInteger(value.brightness) || value.brightness! < 0 || value.brightness! > 100) {
    throw new Error('Invalid wallpaper brightness.');
  }
  if (value.glassTransparency !== undefined && (!Number.isInteger(value.glassTransparency)
    || value.glassTransparency < 0 || value.glassTransparency > 100)) {
    throw new Error('Invalid glass transparency.');
  }
  if (value.textBrightness !== undefined && (!Number.isInteger(value.textBrightness)
    || value.textBrightness < 0 || value.textBrightness > 200)) {
    throw new Error('Invalid text brightness.');
  }
  if (value.themeDefaults !== undefined && (!Array.isArray(value.themeDefaults)
    || value.themeDefaults.length > appearanceFields.length
    || new Set(value.themeDefaults).size !== value.themeDefaults.length
    || value.themeDefaults.some(field => !appearanceFields.includes(field)))) {
    throw new Error('Invalid appearance defaults.');
  }
  return appearanceOf({ ...value, brightness: value.brightness! });
}
export function resolveWallpaper(choice: WallpaperChoice, theme: 'dark' | 'light', editor: EditorTheme): WallpaperPreset | 'custom' | 'none' {
  if (choice === 'website' || choice === 'editor') {
    const variant = resolveTheme(editor, theme);
    if (variant === 'plum-light') return 'sakura';
    if (variant === 'campfire-light') return 'campfire';
    return variant;
  }
  return choice;
}
