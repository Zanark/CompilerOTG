// Topic order follows CareerOS's preserved HashMap track and appended roadmap.
export interface DsaTopic {
  id: string;
  title: string;
  patterns: string[];
  section?: number;
}
export interface DsaStage {
  id: string;
  title: string;
  topics: DsaTopic[];
}
const topic = (section: number, title: string, patterns: string[] = []): DsaTopic =>
  ({ id: `section-${section}`, title, section, patterns });
export const dsaRoadmap: DsaStage[] = [
  { id: 'hashmap', title: 'Start - HashMap core', topics: [
    { id: 'hashmap-basics', title: 'Fundamentals', patterns: ['frequency', 'set'] },
    { id: 'hashmap-seen', title: '2.1 Seen Before', patterns: ['set'] },
    { id: 'hashmap-frequency', title: '2.2 Frequency', patterns: ['frequency'] },
    { id: 'hashmap-complement', title: '2.3 Complement Lookup', patterns: ['two-sum'] },
    { id: 'hashmap-grouping', title: '2.4 Grouping', patterns: [] },
  ] },
  { id: 'foundation-bridge', title: '0 - Foundation bridge', topics: [
    topic(2, 'Complexity & Big-O'), topic(42, 'C# Implementation Toolkit', ['frequency', 'set', 'stack', 'queue', 'heap']),
    topic(3, 'Arrays'), topic(4, 'Strings'),
  ] },
  { id: 'hashmap-transfer', title: '1 - HashMap transfer review', topics: [
    topic(5, 'HashMap & HashSet', ['frequency', 'set', 'two-sum']),
  ] },
  { id: 'linear-patterns', title: '2 - Linear patterns', topics: [
    topic(9, 'Two Pointers', ['two-pointers']), topic(10, 'Sliding Window', ['window']),
    topic(11, 'Prefix Sum & Difference Array', ['prefix']), topic(12, 'Sorting'), topic(14, 'Intervals & Sweep Line'),
  ] },
  { id: 'pointers-state', title: '3 - Pointers and state', topics: [
    topic(6, 'Linked Lists'), topic(7, 'Stacks', ['stack']), topic(8, 'Queues & Deques', ['queue']),
  ] },
  { id: 'monotonic-search', title: '4 - Monotonic search', topics: [topic(13, 'Binary Search', ['lower-bound'])] },
  { id: 'recursive-search', title: '5 - Recursive reasoning', topics: [
    topic(15, 'Recursion'), topic(16, 'Backtracking'), topic(38, 'Divide & Conquer'),
  ] },
  { id: 'hierarchy-priority', title: '6 - Hierarchy and priority', topics: [
    topic(17, 'Binary Trees'), topic(18, 'BST'), topic(19, 'Heap / Priority Queue', ['heap']), topic(20, 'Trie'),
  ] },
  { id: 'graph-core', title: '7 - Core graph toolkit', topics: [
    topic(21, 'Graph Representation'), topic(22, 'BFS', ['bfs']), topic(23, 'DFS', ['dfs']),
    topic(24, 'Topological Sort', ['topological']), topic(25, 'Union-Find / DSU', ['dsu']),
  ] },
  { id: 'optimization', title: '8 - Optimization', topics: [
    topic(26, 'Greedy'), topic(27, 'DP Fundamentals', ['kadane']), topic(28, 'Knapsack Family', ['knapsack']),
    topic(29, 'Sequence DP', ['lis']), topic(30, 'Tree DP'),
  ] },
  { id: 'advanced-tools', title: '9 - Advanced reusable tools', topics: [
    topic(31, 'Shortest Paths', ['dijkstra']), topic(32, 'Minimum Spanning Tree'),
    topic(33, 'Range Data Structures', ['fenwick']), topic(34, 'Monotonic Structures', ['monotonic']),
    topic(35, 'Bit Manipulation'), topic(36, 'Number Theory & Math', ['gcd', 'power', 'sieve']),
  ] },
  { id: 'specialization', title: '10 - Late specialization', topics: [
    topic(37, 'Advanced Strings', ['kmp']), topic(39, 'Advanced Graphs'),
    topic(40, 'Advanced DP'), topic(41, 'Computational Geometry'),
  ] },
  { id: 'transfer', title: '11 - Mixed mastery and transfer', topics: [
    topic(43, 'Pattern Recognition Matrix'), topic(50, 'End-State: LeetCode Mastery'),
  ] },
];

export const dsaSimple: Record<string, string> = {
  frequency: 'Like sorting toys into labeled boxes and counting each box. Give it numbers; it gives you how many times each number appears.',
  set: 'Like a guest list with each name written once. Give it numbers; it keeps one of each so you can quickly ask whether a number is there.',
  stack: 'Like stacking plates: the last one added comes off first. This block checks that every opening bracket gets the right closing bracket in the right order.',
  queue: 'Like a line at an ice-cream shop: first in, first out. This block puts your values in a line and takes them out in the same order.',
  heap: 'Like a magic basket that always lets you take the smallest toy first. This example keeps taking the smallest number until all numbers come out sorted.',
  'lower-bound': 'Like finding a spot on a numbered shelf. On an already sorted list, it finds the first place whose number is at least your target, or the end if none is.',
  prefix: 'Like keeping a running total of coins as you walk past jars. Build the totals once; subtract two totals to count coins in any stretch of jars.',
  window: 'Like sliding a frame over exactly three neighboring houses. You choose the frame size; it finds the biggest total inside any frame of that size.',
  'two-pointers': 'Like two fingers moving inward along an already sorted number line. It finds two different positions whose numbers add up to your target.',
  'two-sum': 'Like remembering which puzzle piece would complete a pair. It finds two different original positions whose numbers add up to your target, without sorting.',
  kadane: 'Like choosing the best connected stretch of a trail with prizes and penalties. It gives the biggest total from a non-empty run of neighboring numbers.',
  lis: 'Like choosing stepping stones that keep getting higher; you may skip stones but cannot go backward. It counts the longest strictly increasing choice, not necessarily neighboring numbers.',
  knapsack: 'Like picking toys to weigh exactly a target amount. Each toy can be picked once. It says yes or no; it does not list the chosen toys.',
  bfs: 'Like a ripple spreading one step at a time. From your starting place, it counts the fewest links to each place when every link costs one step.',
  dfs: 'Like exploring one hallway as far as possible before trying another. It marks which places you can reach, not the shortest route.',
  topological: 'Like putting socks on before shoes. Give it jobs and their prerequisites; it gives a possible order, or no order if the rules go in a circle.',
  dsu: 'Like giving connected friendship groups a team badge. Join two groups or ask whether two members now belong to the same group.',
  dijkstra: 'Like finding the cheapest trips between towns when every road costs zero or more. From one starting town, it gives the cheapest total to each town, not the actual routes.',
  monotonic: 'Like looking rightward for the next person taller than you. For each number, it finds the position of the next strictly bigger number, or says none.',
  gcd: 'Like making the biggest equal-sized snack bags with nothing left over. Give it two whole-number counts; it finds the biggest size that divides both.',
  power: 'Like multiplying a number by itself many times while keeping only the remainder after sharing into equal groups. It calculates that remainder quickly.',
  sieve: 'Like crossing out every number that can be split into equal smaller groups. It lists all prime numbers up to your chosen limit.',
  kmp: 'Like spotting where the start of a word appears again at its end. At every position it records the longest matching beginning; this is a building block, not a complete word finder.',
  fenwick: 'Like a clever scoreboard for changing jar counts. Change one count and quickly ask for the total before a position without recounting every jar.',
};
