import type { EditorTheme } from './editor-themes.ts';

export const WALLPAPER_KEY = 'cotg.wallpaper.v1';
export const wallpaperPresets = [
  { id: 'deepseafoam', name: 'DeepSeaFoam', author: 'Shreyaan Vashishtha', photo: 'water-foam-on-coast-17512580' },
  { id: 'harbor-daylight', name: 'Harbor Daylight', author: 'aboodi vesakaran', photo: 'close-up-of-a-rope-19664323' },
  { id: 'midnight', name: 'Midnight', author: 'Ivan Mudruk', photo: 'stars-at-night-11566000' },
  { id: 'plum', name: 'Plum Glass', author: 'Julia Filirovska', photo: 'blooming-lilac-sprigs-and-flowers-on-wooden-table-7138374' },
  { id: 'paper', name: 'Paper', author: 'Sahir Sujahudeen', photo: 'aerial-viewof-sand-2563810' },
  { id: 'dark-academia', name: 'Dark Academia', author: 'Pixabay', photo: 'spiral-staircase-in-between-bookshelves-256477' },
  { id: 'light-academia', name: 'Light Academia', author: 'Katia Miasoed', photo: 'piles-of-books-19027156' },
] as const;
export type WallpaperPreset = typeof wallpaperPresets[number]['id'];
export type WallpaperChoice = WallpaperPreset | 'website' | 'editor' | 'custom' | 'none';
export type CustomWallpaper = { type: 'url'; url: string } | { type: 'file' };
export interface WallpaperSettings {
  version: 1;
  choice: WallpaperChoice;
  brightness: number;
  custom?: CustomWallpaper;
}
export function defaultWallpaper(): WallpaperSettings {
  return { version: 1, choice: 'website', brightness: 45 };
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
  if (!value || value.version !== 1 || !['website', 'editor', 'custom', 'none', ...wallpaperPresets.map(preset => preset.id)].includes(value.choice ?? '')
    || !Number.isInteger(value.brightness) || value.brightness! < 0 || value.brightness! > 100) {
    throw new Error('Invalid wallpaper settings.');
  }
  let custom: CustomWallpaper | undefined;
  if (value.custom !== undefined) {
    if (value.custom?.type === 'file') custom = { type: 'file' };
    else if (value.custom?.type === 'url' && typeof value.custom.url === 'string') custom = { type: 'url', url: wallpaperUrl(value.custom.url) };
    else throw new Error('Invalid custom wallpaper.');
  }
  if (value.choice === 'custom' && !custom) throw new Error('Custom wallpaper is missing.');
  return { version: 1, choice: value.choice!, brightness: value.brightness!, ...(custom ? { custom } : {}) };
}
export function resolveWallpaper(choice: WallpaperChoice, theme: 'dark' | 'light', editor: EditorTheme): WallpaperPreset | 'custom' | 'none' {
  const coastal = theme === 'dark' ? 'deepseafoam' : 'harbor-daylight';
  if (choice === 'website') return coastal;
  if (choice === 'editor') return editor === 'auto' ? coastal : editor;
  return choice;
}
