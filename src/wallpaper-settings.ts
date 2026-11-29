import { resolveTheme, type EditorTheme } from './editor-themes.ts';

export const WALLPAPER_KEY = 'cotg.wallpaper.v1';
export const wallpaperPresets = [
  { id: 'deepseafoam', name: 'DeepSeaFoam', author: 'Shreyaan Vashishtha', photo: 'water-foam-on-coast-17512580' },
  { id: 'harbor-daylight', name: 'Harbor Daylight', author: 'aboodi vesakaran', photo: 'close-up-of-a-rope-19664323' },
  { id: 'midnight', name: 'Midnight', author: 'Shantum Singh', photo: '33825151' },
  { id: 'plum', name: 'Plum', author: 'Julia Filirovska', photo: 'blooming-lilac-sprigs-and-flowers-on-wooden-table-7138374' },
  { id: 'sakura', name: 'Sakura', author: 'Tina Tinka', photo: '9207849' },
  { id: 'dark-academia', name: 'Dark Academia', author: 'Juri Schick', photo: '16811482', file: 'dark-academia-library.webp' },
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
export interface WallpaperSettings {
  version: 1;
  choice: WallpaperChoice;
  brightness: number;
  glassTransparency?: number;
  textBrightness?: number;
  themeDefaults?: AppearanceField[];
  custom?: CustomWallpaper;
}
export function defaultWallpaper(editor: EditorTheme = 'auto'): WallpaperSettings {
  return applyWallpaperDefaults({
    version: 1, choice: 'website', brightness: 45, themeDefaults: [...appearanceFields],
  }, editor);
}
export function applyWallpaperDefaults(settings: WallpaperSettings, editor: EditorTheme): WallpaperSettings {
  const next = { ...settings };
  for (const field of settings.themeDefaults ?? []) {
    if (editor === 'auto') next[field] = field === 'brightness' ? 80 : field === 'glassTransparency' ? 98 : 43;
    else if (editor === 'plum-light') next[field] = field === 'brightness' ? 57 : field === 'glassTransparency' ? 77 : 200;
    else if (field === 'brightness') next.brightness = 45;
    else delete next[field];
  }
  return next;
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
  let custom: CustomWallpaper | undefined;
  if (value.custom !== undefined) {
    if (value.custom?.type === 'file') custom = { type: 'file' };
    else if (value.custom?.type === 'url' && typeof value.custom.url === 'string') custom = { type: 'url', url: wallpaperUrl(value.custom.url) };
    else throw new Error('Invalid custom wallpaper.');
  }
  if (choice === 'custom' && !custom) throw new Error('Custom wallpaper is missing.');
  return {
    version: 1, choice: choice as WallpaperChoice, brightness: value.brightness!,
    ...(value.glassTransparency !== undefined ? { glassTransparency: value.glassTransparency } : {}),
    ...(value.textBrightness !== undefined ? { textBrightness: value.textBrightness } : {}),
    ...(value.themeDefaults !== undefined ? { themeDefaults: [...value.themeDefaults] } : {}),
    ...(custom ? { custom } : {}),
  };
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
