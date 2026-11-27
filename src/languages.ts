export const languages = [
  { id: 'javascript', name: 'JavaScript', short: 'JS', file: 'main.js', runtime: 'QuickJS · WebAssembly', completion: 'Semantic IntelliSense', sample: 'const greeting = "Hello, world!";\nconsole.log(greeting);\n\n// Your code runs right here in your browser.\nfor (let i = 1; i <= 5; i++) {\n  console.log("The square of", i, "is", i * i);\n}\n' },
  { id: 'typescript', name: 'TypeScript', short: 'TS', file: 'main.ts', runtime: 'TypeScript + QuickJS · WebAssembly', completion: 'Semantic IntelliSense', sample: 'interface Person {\n  name: string;\n  language: string;\n}\n\nconst coder: Person = { name: "World", language: "TypeScript" };\nconsole.log(`Hello, ${coder.name}! Welcome to ${coder.language}.`);\n' },
  { id: 'python', name: 'Python', short: 'PY', file: 'main.py', runtime: 'CPython 3.11 · WebAssembly', completion: 'Snippets + word suggestions', sample: 'def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("world"))\nprint("Squares:", [n * n for n in range(1, 6)])\n\n# Use input() with the Standard input panel.\n' },
  { id: 'c', name: 'C', short: 'C', file: 'main.c', runtime: 'Clang 8 + WASI · WebAssembly', completion: 'Snippets + word suggestions', sample: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    for (int i = 1; i <= 5; i++) {\n        printf("%d squared is %d\\n", i, i * i);\n    }\n    return 0;\n}\n' },
  { id: 'cpp', name: 'C++', short: 'C++', file: 'main.cpp', runtime: 'Clang 8 + libc++ · WebAssembly', completion: 'Snippets + word suggestions', sample: '#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> numbers = {1, 2, 3, 4, 5};\n    std::cout << "Hello, world!" << std::endl;\n    for (int n : numbers) {\n        std::cout << n << " squared is " << n * n << std::endl;\n    }\n    return 0;\n}\n' },
  { id: 'csharp', name: 'C#', short: 'C#', file: 'Program.cs', runtime: 'Roslyn + .NET · WebAssembly', completion: 'Snippets + word suggestions', sample: 'using System;\n\nConsole.WriteLine("Hello, world!");\nfor (int i = 1; i <= 5; i++)\n{\n    Console.WriteLine($"{i} squared is {i * i}");\n}\n\n// Console.ReadLine() reads the Standard input panel.\n' },
  { id: 'java', name: 'Java (editor only)', short: 'JAVA', file: 'Main.java', runtime: 'Java execution unavailable · isolated runtime pending', completion: 'Snippets + word suggestions', sample: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, world!");\n        for (int i = 1; i <= 5; i++) {\n            System.out.println(i + " squared is " + i * i);\n        }\n    }\n}\n' },
] as const;

export type LanguageId = typeof languages[number]['id'];
export function isLanguage(value: unknown): value is LanguageId {
  return languages.some(language => language.id === value);
}
export function languageFor(id: LanguageId) {
  return languages.find(language => language.id === id)!;
}
