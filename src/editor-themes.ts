export const editorThemes = [
  ['auto', 'Follow website'],
  ['deepseafoam', 'DeepSeaFoam'],
  ['harbor-daylight', 'Harbor Daylight'],
  ['midnight', 'Midnight'],
  ['plum', 'Plum Glass'],
  ['paper', 'Paper'],
  ['dark-academia', 'Dark Academia'],
  ['light-academia', 'Light Academia'],
] as const;
export type EditorTheme = typeof editorThemes[number][0];
export function isEditorTheme(value: unknown): value is EditorTheme {
  return editorThemes.some(([id]) => id === value);
}
