import type { LanguageId } from './languages.ts';

export interface Recipe {
  id: string;
  language: LanguageId;
  title: string;
  description: string;
  source: string;
  expected?: string;
}
export const recipes: Recipe[] = [
  {
    id: 'array-pipeline', language: 'javascript', title: 'Array pipeline',
    description: 'Filter even numbers, square them and sum the results.',
    source: 'const numbers = [1, 2, 3, 4];\nconst total = numbers.filter(n => n % 2 === 0)\n    .map(n => n * n)\n    .reduce((sum, n) => sum + n, 0);\nconsole.log(total);\n',
    expected: '20',
  },
  {
    id: 'typed-records', language: 'typescript', title: 'Typed records',
    description: 'Describe a record, filter a collection and project its names.',
    source: 'interface Person { name: string; active: boolean }\nconst people: Person[] = [\n    { name: "Ada", active: true },\n    { name: "Grace", active: false },\n    { name: "Lin", active: true },\n];\nconsole.log(people.filter(p => p.active).map(p => p.name).join(", "));\n',
    expected: 'Ada, Lin',
  },
  {
    id: 'word-frequency', language: 'python', title: 'Word frequency',
    description: 'Build a dictionary and print deterministic sorted counts.',
    source: 'words = "cat dog cat".split()\ncounts = {}\nfor word in words:\n    counts[word] = counts.get(word, 0) + 1\nfor word in sorted(counts):\n    print(f"{word}: {counts[word]}")\n',
    expected: 'cat: 2\ndog: 1',
  },
  {
    id: 'binary-search', language: 'c', title: 'Binary search',
    description: 'Find an item in a sorted array in logarithmic time.',
    source: String.raw`#include <stdio.h>

int main(void) {
    int values[] = {1, 3, 5, 9, 12};
    int target = 9, low = 0, high = 4, found = -1;
    while (low <= high) {
        int middle = low + (high - low) / 2;
        if (values[middle] == target) { found = middle; break; }
        if (values[middle] < target) low = middle + 1;
        else high = middle - 1;
    }
    printf("Found at index %d\n", found);
    return 0;
}
`,
    expected: 'Found at index 3',
  },
  {
    id: 'cpp-prefix-sums', language: 'cpp', title: 'Prefix sums',
    description: 'Precompute running totals for constant-time range sums.',
    source: String.raw`#include <iostream>

int main() {
    int values[] = {2, 4, 6, 8};
    int prefix[5] = {0};
    for (int i = 0; i < 4; ++i) prefix[i + 1] = prefix[i] + values[i];
    std::cout << "Sum [1, 3]: " << prefix[4] - prefix[1] << "\n";
    return 0;
}
`,
    expected: 'Sum [1, 3]: 18',
  },
  {
    id: 'csharp-counts', language: 'csharp', title: 'Dictionary counters',
    description: 'Count repeated values with a generic dictionary.',
    source: String.raw`using System;
using System.Collections.Generic;

public class Program {
    public static void Main() {
        var counts = new Dictionary<string, int>();
        foreach (var word in new[] { "cat", "dog", "cat" }) {
            if (!counts.ContainsKey(word)) counts[word] = 0;
            counts[word]++;
        }
        Console.WriteLine("cat: " + counts["cat"]);
        Console.WriteLine("dog: " + counts["dog"]);
    }
}
`,
    expected: 'cat: 2\ndog: 1',
  },
  {
    id: 'php-json', language: 'php', title: 'JSON transform',
    description: 'Filter records and encode a compact JSON result.',
    source: '<?php\n$people = [\n    ["name" => "Ada", "active" => true],\n    ["name" => "Grace", "active" => false],\n    ["name" => "Lin", "active" => true],\n];\n$names = [];\nforeach ($people as $person) {\n    if ($person["active"]) $names[] = $person["name"];\n}\necho json_encode($names), "\\n";\n',
    expected: '["Ada","Lin"]',
  },
  {
    id: 'lua-tables', language: 'lua', title: 'Table mapping',
    description: 'Walk a sequence, transform its values and join the result.',
    source: 'local values = {1, 2, 3}\nlocal doubled = {}\nfor index, value in ipairs(values) do\n    doubled[index] = value * 2\nend\nprint(table.concat(doubled, ","))\n',
    expected: '2,4,6',
  },
  {
    id: 'sql-grouping', language: 'sql', title: 'Grouped totals',
    description: 'Create a table and aggregate counts with GROUP BY.',
    source: "CREATE TABLE visits (name TEXT);\nINSERT INTO visits VALUES ('Ada'), ('Lin'), ('Ada');\nSELECT name, COUNT(*) AS visits\nFROM visits\nGROUP BY name\nORDER BY name;\n",
    expected: 'Ada',
  },
  {
    id: 'java-loops', language: 'java', title: 'Java array totals',
    description: 'Editor-only example: explore loops and export your source.',
    source: 'public class Main {\n    public static void main(String[] args) {\n        int total = 0;\n        for (int n : new int[] {2, 4, 6}) total += n;\n        System.out.println(total);\n    }\n}\n',
  },
];
