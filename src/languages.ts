export const languages = [
  { id: 'javascript', name: 'JavaScript', short: 'JS', file: 'main.js', runtime: 'QuickJS · WebAssembly', completion: 'Semantic IntelliSense', sample: 'const greeting = "Hello, world!";\nconsole.log(greeting);\n\n// Your code runs right here in your browser.\nfor (let i = 1; i <= 5; i++) {\n  console.log("The square of", i, "is", i * i);\n}\n' },
  { id: 'typescript', name: 'TypeScript', short: 'TS', file: 'main.ts', runtime: 'TypeScript + QuickJS · WebAssembly', completion: 'Semantic IntelliSense', sample: 'interface Person {\n  name: string;\n  language: string;\n}\n\nconst coder: Person = { name: "World", language: "TypeScript" };\nconsole.log(`Hello, ${coder.name}! Welcome to ${coder.language}.`);\n' },
  { id: 'python', name: 'Python', short: 'PY', file: 'main.py', runtime: 'CPython 3.11 · WebAssembly', completion: 'Snippets + word suggestions', sample: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))\nprint("Squares:", [n * n for n in range(1, 6)])\n\n# Use input() with the Standard input panel.\n' },
  { id: 'c', name: 'C', short: 'C', file: 'main.c', runtime: 'Clang 8 + WASI · WebAssembly', completion: 'Snippets + word suggestions', sample: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    for (int i = 1; i <= 5; i++) {\n        printf("%d squared is %d\\n", i, i * i);\n    }\n    return 0;\n}\n' },
  { id: 'cpp', name: 'C++', short: 'C++', file: 'main.cpp', runtime: 'Clang 8 + libc++ · WebAssembly', completion: 'Snippets + word suggestions', sample: '#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> numbers = {1, 2, 3, 4, 5};\n    std::cout << "Hello, world!" << std::endl;\n    for (int n : numbers) {\n        std::cout << n << " squared is " << n * n << std::endl;\n    }\n    return 0;\n}\n' },
  { id: 'csharp', name: 'C#', short: 'C#', file: 'Program.cs', runtime: 'Roslyn + .NET · WebAssembly', completion: 'Snippets + word suggestions', sample: 'using System;\n\nConsole.WriteLine("Hello, world!");\nfor (int i = 1; i <= 5; i++)\n{\n    Console.WriteLine($"{i} squared is {i * i}");\n}\n\n// Console.ReadLine() reads the Standard input panel.\n' },
  { id: 'php', name: 'PHP', short: 'PHP', file: 'main.php', runtime: 'PHP 8.2 CGI · WebAssembly', completion: 'Snippets + word suggestions', addedDocument: true, sample: '<?php\n\nfunction greet(string $name): string\n{\n    return "Hello, {$name}!";\n}\n\necho greet("world") . "\\n";\nfor ($i = 1; $i <= 5; $i++) {\n    echo "$i squared is " . ($i * $i) . "\\n";\n}\n\n// Read supplied input with fopen("php://input", "r") and fgets().\n' },
  { id: 'lua', name: 'Lua', short: 'LUA', file: 'main.lua', runtime: 'Lua 5.4 · WebAssembly', completion: 'Snippets + word suggestions', addedDocument: true, sample: 'local function greet(name)\n    return "Hello, " .. name .. "!"\nend\n\nprint(greet("world"))\nfor i = 1, 5 do\n    print(i .. " squared is " .. i * i)\nend\n\n-- io.read("*l") reads the Standard input panel.\n' },
  { id: 'sql', name: 'SQL (SQLite)', short: 'SQL', file: 'main.sql', runtime: 'SQLite · WebAssembly · fresh in-memory database', completion: 'Snippets + word suggestions', addedDocument: true, sample: "CREATE TABLE languages (name TEXT, year INTEGER);\nINSERT INTO languages VALUES ('SQL', 1974), ('Lua', 1993), ('PHP', 1995);\n\nSELECT name, year\nFROM languages\nORDER BY year;\n\n-- Each Run starts a fresh database. Standard input is not used.\n" },
  { id: 'java', name: 'Java (editor only)', short: 'JAVA', file: 'Main.java', runtime: 'Java execution unavailable · isolated runtime pending', completion: 'Snippets + word suggestions', sample: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n        for (int i = 1; i <= 5; i++) {\n            System.out.println(i + " squared is " + i * i);\n        }\n    }\n}\n' },
] as const;

export type LanguageId = typeof languages[number]['id'];
export const cppDebugSample = '#include <iostream>\n\nint main() {\n    int values[3] = {1, 2, 3};\n    int total = 0;\n    for (int i = 0; i < 3; i++) {\n        total += values[i];\n    }\n    std::cout << total << std::endl;\n    return 0;\n}\n';
export function supportsDebug(language: LanguageId) {
  return ['javascript', 'typescript', 'c', 'cpp', 'csharp'].includes(language);
}
export function debugDescription(language: LanguageId) {
  return language === 'csharp' ? 'C# · .NET source checkpoints · synchronous console programs'
    : language === 'c' || language === 'cpp' ? 'C/C++ · JSCPP educational subset · no STL/classes · Run uses Clang'
    : 'JS/TS · synchronous ES5-compatible debugging';
}
export function isLanguage(value: unknown): value is LanguageId {
  return languages.some(language => language.id === value);
}
export function languageFor(id: LanguageId) {
  return languages.find(language => language.id === id)!;
}
