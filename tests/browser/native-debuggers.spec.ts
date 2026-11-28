import { test, expect, type Page } from '@playwright/test';
import { newWorkspace } from '../../src/workspace.ts';
import type { LanguageId } from '../../src/languages.ts';

async function source(page: Page, language: LanguageId, text: string, line?: number) {
  const workspace = newWorkspace();
  workspace.active = language;
  workspace.documents[language].source = text;
  workspace.documents[language].breakpoints = line ? [line] : [];
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#project-file').setInputFiles({
    name: 'debug-case.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(workspace)),
  });
  await expect(page.getByLabel('Programming language')).toHaveValue(language);
  if (line) await expect(page.locator('#breakpoint-list button')).toHaveAttribute('aria-label', `Remove breakpoint at line ${line}`);
}
const programs = {
  c: '#include <stdio.h>\nint twice(int x) {\n int y=x*2;\n return y;\n}\nint main(void) {\n int n;\n scanf("%d", &n);\n n=twice(n);\n printf("%d\\n",n);\n return 7;\n}',
  cpp: '#include <iostream>\nint twice(int x) {\n int y=x*2;\n return y;\n}\nint main() {\n int n;\n std::cin >> n;\n n=twice(n);\n std::cout << n << std::endl;\n return 7;\n}',
  csharp: 'using System;\nint Twice(int x) {\n int y=x*2;\n return y;\n}\nint n=int.Parse(Console.ReadLine()!);\nn=Twice(n);\nConsole.WriteLine(n);\nreturn 7;',
};
for (const language of ['c', 'cpp', 'csharp'] as const) {
  test(`${language}: actual input, function breakpoint, live locals, step and exit`, async ({ page }) => {
    await page.goto('./');
    await source(page, language, programs[language], 3);
    await page.reload();
    await page.getByLabel('Standard input supplied before execution').fill('3\n');
    await expect(page.locator('#debug-location')).toContainText(language === 'csharp' ? '.NET' : 'JSCPP');
    await page.getByRole('button', { name: 'Debug', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Paused at line 3', { timeout: 240_000 });
    await expect(page.locator('#variables')).toContainText('x3');
    await expect(page.locator('#variables')).not.toContainText('n3');
    await expect(page.getByLabel('Program output')).not.toContainText('6\n');
    await page.getByRole('button', { name: 'Step into' }).click();
    await expect(page.locator('#run-state')).toHaveText('Paused at line 4');
    await expect(page.locator('#variables')).toContainText('y6');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Exited with code 7');
    await expect(page.getByLabel('Program output')).toHaveText('6\n');
    await expect(page.locator('iframe')).toHaveCount(0);
  });
    test(`${language}: repeated pauses do not reset the cumulative active execution limit`, async ({ page }) => {
      await page.goto('./');
      await source(page, language, language === 'csharp' ? 'int n=0;\nwhile(true) { n++; }' : 'int main() {\n int n=0;\n for(;;) { n++; }\n}');
      await page.getByRole('button', { name: 'Debug', exact: true }).click();
      await expect(page.locator('#run-state')).toContainText('Paused at line', { timeout: 240_000 });
      for (let i = 0; i < 2; i++) {
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        await page.waitForTimeout(5000);
        await page.getByRole('button', { name: 'Pause', exact: true }).click();
        await expect(page.locator('#run-state')).toContainText('Paused at line');
      }
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      await expect(page.locator('#run-state')).toHaveText('Run failed', { timeout: 8000 });
      await expect(page.getByLabel('Program output')).toContainText('15');
      await expect(page.locator('iframe')).toHaveCount(0);
    });
  if (language === 'csharp') test('C# loop locals, original exception lines and non-executable breakpoint errors are genuine', async ({ page }) => {
    await page.goto('./');
    await source(page, 'csharp', 'using System;\nint total=0;\nfor(int i=0;i<3;i++) {\n total+=i;\n}\nConsole.WriteLine(total);', 4);
    await page.getByRole('button', { name: 'Debug', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Paused at line 4', { timeout: 240_000 });
    await expect(page.locator('#variables')).toContainText('i0');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.locator('#variables')).toContainText('i1');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.locator('#variables')).toContainText('i2');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
    await expect(page.getByLabel('Program output')).toHaveText('3\n');
    await source(page, 'csharp', 'using System;\nint[] a={1};\nConsole.WriteLine(a[4]);', 3);
    await page.getByRole('button', { name: 'Debug', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Paused at line 3', { timeout: 240_000 });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Exited with code 1');
    await expect(page.getByLabel('Program output')).toContainText('in Program.cs:line 3');
    await expect(page.locator('#code-status')).toHaveText('Error at line 3');
    await source(page, 'csharp', 'using System;\n// not executable\nConsole.WriteLine(1);', 2);
    await page.getByRole('button', { name: 'Debug', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Run failed', { timeout: 240_000 });
    await expect(page.getByLabel('Program output')).toContainText('No executable debug statement on line(s) 2');
  });
  test(`${language}: busy loop Pause/Stop and recovery keep the shared controls responsive`, async ({ page }) => {
    await page.goto('./');
    await source(page, language, language === 'csharp' ? 'int n=0;\nwhile(true) { n++; }' : 'int main() {\n int n=0;\n for(;;) { n++; }\n}');
    await page.getByRole('button', { name: 'Debug', exact: true }).click();
    await expect(page.locator('#run-state')).toContainText('Paused at line', { timeout: 240_000 });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(page.locator('#run-state')).toContainText('Paused at line');
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(page.locator('#run-state')).toHaveText('Stopped');
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.getByLabel('Programming language')).toBeEnabled();
  });
}
test('C# typed Main, recursion, arrays and long inspection preserve real .NET state', async ({ page }) => {
  await page.goto('./');
  await source(page, 'csharp', 'using System;\nclass Program {\n static int Sum(int n) { if(n==0) return 0; return n+Sum(n-1); }\n static int Main() {\n  int[] values={2,3};\n  int total=Sum(values[0])+values[1];\n  Console.WriteLine(total);\n  return 0;\n }\n}', 7);
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 7', { timeout: 240_000 });
  await expect(page.locator('#variables')).toContainText('total6');
  await expect(page.locator('#variables')).toContainText('values[2, 3]');
  await page.waitForTimeout(16_000);
  await expect(page.locator('#run-state')).toHaveText('Paused at line 7');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output')).toHaveText('6\n');
});
test('unsupported Debug syntax is explicit and normal C++ compiler Run remains available', async ({ page }) => {
  await page.goto('./');
  await source(page, 'cpp', '#include <vector>\n#include <iostream>\nint main() { std::vector<int> n={2,3}; std::cout << n[0]+n[1] << std::endl; }');
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('Use normal Run');
  await page.getByRole('button', { name: 'Run code', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0', { timeout: 240_000 });
  await expect(page.getByLabel('Program output')).toHaveText('5\n');
  await source(page, 'csharp', 'using System;\nFunc<int,int> twice = x => x*2;\nConsole.WriteLine(twice(3));');
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Run failed', { timeout: 240_000 });
  await expect(page.getByLabel('Program output')).toContainText('Use normal Run');
});
test('C++ educational example requires confirmation and leaves the compiler starter independent', async ({ page }, info) => {
  await page.goto('./');
  await source(page, 'cpp', programs.cpp, 3);
  await page.locator('#debugger-panel > summary').click();
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Load C++ debug example', exact: true }).click();
  await expect(page.locator('#breakpoint-list button')).toHaveAttribute('aria-label', 'Remove breakpoint at line 3');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Load C++ debug example', exact: true }).click();
  await expect(page.locator('#breakpoint-list button')).toHaveCount(0);
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 4');
  await expect(page.getByRole('button', { name: 'Load C++ debug example', exact: true })).toBeDisabled();
  await page.screenshot({ path: info.outputPath('cpp-debugger.png'), fullPage: true });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 0');
  await expect(page.getByLabel('Program output')).toHaveText('6\n');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Reset example' }).click();
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Run failed');
  await expect(page.getByLabel('Program output')).toContainText('vector');
});
test('C# expression-bodied helper calls and throw expressions keep original source lines', async ({ page }) => {
  await page.goto('./');
  await source(page, 'csharp', 'using System;\nnamespace Demo;\nclass Program {\n static void Print(int n) => Console.WriteLine(n);\n static void Forward(int n) => Print(n);\n static int Fail() => throw new InvalidOperationException("expected");\n static void Main() {\n  Forward(6);\n  Fail();\n }\n}', 4);
  await page.getByRole('button', { name: 'Debug', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Paused at line 4', { timeout: 240_000 });
  await expect(page.locator('#variables')).toContainText('n6');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('#run-state')).toHaveText('Exited with code 1');
  await expect(page.getByLabel('Program output')).toContainText('6\n');
  await expect(page.getByLabel('Program output')).toContainText('in Program.cs:line 6');
});
