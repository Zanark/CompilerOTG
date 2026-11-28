import { languageFor, type LanguageId } from './languages.ts';
import { MAX_SOURCE } from './workspace.ts';

export async function formatCode(language: LanguageId, source: string): Promise<string> {
  if (source.length > MAX_SOURCE) throw new Error('Source exceeds the 128,000-character formatting limit.');
  let result: string;
  if (language === 'javascript' || language === 'typescript') {
    const [{ format }, estree, typescript, babel] = await Promise.all([
      import('prettier/standalone'), import('prettier/plugins/estree'),
      import('prettier/plugins/typescript'), import('prettier/plugins/babel'),
    ]);
    result = await format(source, {
      parser: language === 'typescript' ? 'typescript' : 'babel',
      plugins: [estree, typescript, babel], tabWidth: 4, printWidth: 100, endOfLine: 'lf',
    });
  } else if (language === 'python') {
    const formatter = await import('@wasm-fmt/ruff_fmt/vite');
    await formatter.default();
    result = formatter.format(source, 'main.py', { indent_width: 4, line_width: 100, line_ending: 'lf' });
  } else if (language === 'php') {
    const [{ format }, { default: php }] = await Promise.all([
      import('prettier/standalone'), import('@prettier/plugin-php/standalone'),
    ]);
    result = await format(source, {
      parser: 'php', plugins: [php], phpVersion: '8.2', tabWidth: 4, printWidth: 100, endOfLine: 'lf',
    });
  } else if (language === 'lua') {
    const formatter = await import('@johnnymorganz/stylua/web');
    const { default: wasmUrl } = await import('@johnnymorganz/stylua/stylua_lib_bg.wasm?url');
    await formatter.default({ module_or_path: wasmUrl });
    const config = formatter.Config.new();
    config.syntax = formatter.LuaVersion.Lua54;
    config.indent_type = formatter.IndentType.Spaces;
    config.indent_width = 4;
    config.column_width = 100;
    config.line_endings = formatter.LineEndings.Unix;
    result = formatter.formatCode(source, config, undefined, formatter.OutputVerification.Full);
  } else if (language === 'sql') {
    const { format } = await import('sql-formatter');
    result = format(source, { language: 'sqlite', tabWidth: 4, keywordCase: 'upper' });
  } else {
    const formatter = await import('@wasm-fmt/clang-format/vite');
    await formatter.default();
    result = formatter.format(source, languageFor(language).file,
      '{BasedOnStyle: Microsoft, IndentWidth: 4, ColumnLimit: 100, LineEnding: LF}');
  }
  if (result && !result.endsWith('\n')) result += '\n';
  if (result.length > MAX_SOURCE) throw new Error('Formatted result exceeds the source limit. Your code was not changed.');
  return result;
}
