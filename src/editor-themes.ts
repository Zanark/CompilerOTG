export const editorThemes = [
  ['auto', 'Default (theme)'],
  ['deepseafoam', 'DeepSeaFoam'],
  ['harbor-daylight', 'Harbor Daylight'],
  ['midnight', 'Midnight'],
  ['midnight-light', 'Midnight · Light'],
  ['plum', 'Plum'],
  ['plum-light', 'Sakura'],
  ['dark-academia', 'Dark Academia'],
  ['light-academia', 'Light Academia'],
  ['campfire', 'Campfire'],
  ['campfire-light', 'Campfire · Light'],
] as const;
export type EditorTheme = typeof editorThemes[number][0];
export function isEditorTheme(value: unknown): value is EditorTheme {
  return editorThemes.some(([id]) => id === value);
}
export type ThemeMode = 'dark' | 'light';
export type ThemeVariant = Exclude<EditorTheme, 'auto'>;
const themePairs = [
  ['deepseafoam', 'harbor-daylight'],
  ['midnight', 'midnight-light'],
  ['plum', 'plum-light'],
  ['dark-academia', 'light-academia'],
  ['campfire', 'campfire-light'],
] as const satisfies readonly (readonly [ThemeVariant, ThemeVariant])[];

export function themeMode(selection: ThemeVariant): ThemeMode {
  return themePairs.some(([, light]) => light === selection) ? 'light' : 'dark';
}
export function resolveTheme(selection: EditorTheme, mode: ThemeMode): ThemeVariant {
  return selection === 'auto' ? (mode === 'dark' ? 'deepseafoam' : 'harbor-daylight') : selection;
}
export function pairedTheme(selection: EditorTheme, mode: ThemeMode): EditorTheme {
  if (selection === 'auto') return 'auto';
  const pair = themePairs.find(variants => variants.some(variant => variant === selection))!;
  return pair[mode === 'dark' ? 0 : 1];
}
