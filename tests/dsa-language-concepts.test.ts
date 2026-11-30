import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import ts from 'typescript';
import { dsaCatalogue } from '../src/dsa-catalogue.ts';
import { dsaVariant } from '../src/dsa-variants.ts';
import { languageFor, type LanguageId } from '../src/languages.ts';
import { codePages } from '../src/dsa-code-pages.ts';
import { blockConceptFamily, conceptFamilies, conceptProgram, languageConcepts, languageConcept, languageConceptText } from '../src/dsa-language-concepts.ts';

test('every block/language has a contextual, complete and explicitly scoped language lesson', () => {
  assert.deepEqual(Object.keys(blockConceptFamily).sort(), dsaCatalogue.map(item => item.id).sort());
  for (const language of Object.keys(languageConcepts) as LanguageId[]) {
    for (const item of dsaCatalogue) {
      const native = !!dsaVariant(item.id, language);
      const concept = languageConcept(item.id, language);
      const text = languageConceptText(item.id, item.title, language, native);
      assert.ok(text.includes(item.title) && text.includes(languageFor(language).name));
      assert.ok(text.includes(concept.source) && text.includes(concept.expected));
      assert.ok(text.includes(language === 'java' ? 'Editor-only' : native ? 'Additional language concept' : 'No native helper ships'));
      assert.equal(new URL(concept.reference).protocol, 'https:');
      const chunks = codePages(text, 23, 3).map(([start, end]) => text.slice(start, end));
      assert.equal(chunks.join(''), text);
    }
  }
  assert.throws(() => languageConcept('not-a-block', 'python'), /Unknown DSA block/);
});

test('all JS/TS language examples execute the observations advertised by the reader', () => {
  for (const language of ['javascript', 'typescript'] as const) {
    const snippets = conceptFamilies.map(family => languageConcepts[language][family]);
    const output: string[] = [];
    const source = conceptProgram(language, snippets.map(item => item.snippet));
    vm.runInNewContext(language === 'typescript' ? ts.transpile(source, { target: ts.ScriptTarget.ES2022 }) : source,
      { console: { log: (value: unknown) => output.push(String(value)) } }, { timeout: 1000 });
    assert.equal(output.join('\n'), snippets.map(item => item.expected).join('\n'));
  }
});

test('TypeScript language examples satisfy strict semantic checking', () => {
  const file = 'cotg-language-concepts.ts';
  const text = conceptProgram('typescript', conceptFamilies.map(family => languageConcepts.typescript[family].snippet));
  const host = ts.createCompilerHost({});
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version, onError, create) => name === file ? ts.createSourceFile(file, text, version, true) : original(name, version, onError, create);
  const program = ts.createProgram([file], { strict: true, noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022 }, host);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, ts.formatDiagnosticsWithColorAndContext(errors, { getCurrentDirectory: () => '', getCanonicalFileName: name => name, getNewLine: () => '\n' }));
});
