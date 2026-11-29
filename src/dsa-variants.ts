import { dsaCatalogue, type DsaVariant } from './dsa-catalogue.ts';
import type { LanguageId } from './languages.ts';

function install(id: string, language: LanguageId, helper: string, usage: string, expected: string) {
  const entry = dsaCatalogue.find(item => item.id === id);
  if (!entry) throw new Error(`Unknown DSA entry: ${id}`);
  const example = language === 'csharp'
    ? `public class Program {\n    public static void Main() {\n${usage.split('\n').map(line => `        ${line}`).join('\n')}\n    }\n}\n\n${helper}\n`
    : language === 'php' ? `<?php\n${helper}\n\n${usage}\n`
    : `${helper}\n\n${usage}\n`;
  entry.variants[language] = { helper: `${helper}\n`, example, expected };
}
function script(id: string, parameters: string, body: string, call: string, expected: string, display = '$') {
  const name = `cotg_${id.replaceAll('-', '_')}`;
  const untyped = parameters.replaceAll(/: (?:number\[\]\[\]|number\[\]|number|string)/g, '');
  const code = `function ${name}(${untyped}) {\n${body.replaceAll(/(\w+\(\)|\w+)!/g, '$1')}\n}`;
  const output = display.replace('$', `${name}(${call})`);
  install(id, 'javascript', code, `console.log(JSON.stringify(${output}));`, expected);
  install(id, 'typescript', `function ${name}(${parameters}) {\n${body.replaceAll('new Map()', 'new Map<number, number>()').replaceAll('new Set()', 'new Set<number>()').replaceAll('queue = []', 'queue: number[] = []')}\n}`,
    `console.log(JSON.stringify(${output}));`, expected);
}
function python(id: string, parameters: string, body: string, call: string, expected: string) {
  install(id, 'python', `def cotg_${id.replaceAll('-', '_')}(${parameters}):\n${body}`,
    `import json\nprint(json.dumps(cotg_${id.replaceAll('-', '_')}(${call}), separators=(",", ":")))`, expected);
}
function csharp(id: string, signature: string, body: string, call: string, expected: string) {
  const name = `Cotg${id.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')}`;
  install(id, 'csharp', `static class ${name} {\n    public static ${signature} {\n${body}\n    }\n}`,
    `System.Console.WriteLine(System.Text.Json.JsonSerializer.Serialize(${name}.${call}));`, expected);
}
script('frequency', 'values: number[]', `    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;`, '[2, 1, 2]', '{"1":1,"2":2}', 'Object.fromEntries($)');
python('frequency', 'values', `    counts = {}
    for value in values:
        counts[value] = counts.get(value, 0) + 1
    return counts`, '[2, 1, 2]', '{"2":2,"1":1}');
csharp('frequency', 'System.Collections.Generic.Dictionary<int, int> Build(int[] values)', `        var counts = new System.Collections.Generic.Dictionary<int, int>();
        foreach (int value in values) {
            counts.TryGetValue(value, out int count);
            counts[value] = count + 1;
        }
        return counts;`, 'Build(new int[] {2, 1, 2})', '{"2":2,"1":1}');
{
  const variant = dsaCatalogue.find(entry => entry.id === 'frequency')!.variants.csharp!;
  variant.example = `public class Program {
    public static void Main() {
        var counts = CotgFrequency.Build(new int[] {2, 1, 2});
        // Create: new System.Collections.Generic.Dictionary<int, int>()
        // Safe lookup: counts.TryGetValue(2, out int count)
        // Insert/update: counts[9] = 4;
        // Membership: counts.ContainsKey(9); Remove: counts.Remove(9);
        // Iterate: foreach (var pair in counts) { use pair.Key and pair.Value; }
        System.Console.WriteLine(System.Text.Json.JsonSerializer.Serialize(counts));
    }
}

${variant.helper}`;
}
script('set', 'values: number[]', '    return new Set(values);', '[2, 1, 2]', '[2,1]', 'Array.from($)');
install('set', 'python', 'def cotg_set(values):\n    return set(values)',
  'import json\nprint(json.dumps(sorted(cotg_set([2, 1, 2])), separators=(",", ":")))', '[1,2]');
csharp('set', 'System.Collections.Generic.HashSet<int> Build(int[] values)',
  '        return new System.Collections.Generic.HashSet<int>(values);', 'Build(new int[] {2, 1, 2})', '[2,1]');

script('stack', 'text: string', `    const stack = [];
    const opens = "([{", closes = ")]}";
    for (const ch of text) {
        if (opens.includes(ch)) stack.push(ch);
        else if (closes.includes(ch) && stack.pop() !== opens[closes.indexOf(ch)]) return false;
    }
    return stack.length === 0;`, '"([]){}"', 'true');
python('stack', 'text', `    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs and (not stack or stack.pop() != pairs[ch]):
            return False
    return not stack`, '"([]){}"', 'true');
csharp('stack', 'bool Valid(string text)', `        var stack = new System.Collections.Generic.Stack<char>();
        string opens = "([{", closes = ")]}";
        foreach (char ch in text) {
            if (opens.IndexOf(ch) >= 0) stack.Push(ch);
            else if (closes.IndexOf(ch) >= 0 && (stack.Count == 0 || stack.Pop() != opens[closes.IndexOf(ch)])) return false;
        }
        return stack.Count == 0;`, 'Valid("([]){}")', 'true');

script('queue', 'values: number[]', `    const queue = [...values], result = [];
    for (let head = 0; head < queue.length; head++) result.push(queue[head]);
    return result;`, '[3, 1, 4]', '[3,1,4]');
python('queue', 'values', `    from collections import deque
    queue = deque(values)
    result = []
    while queue:
        result.append(queue.popleft())
    return result`, '[3, 1, 4]', '[3,1,4]');
csharp('queue', 'int[] Copy(int[] values)', `        var queue = new System.Collections.Generic.Queue<int>(values);
        var result = new System.Collections.Generic.List<int>();
        while (queue.Count > 0) result.Add(queue.Dequeue());
        return result.ToArray();`, 'Copy(new int[] {3, 1, 4})', '[3,1,4]');

script('heap', 'values: number[]', `    const heap = [], result = [];
    for (const value of values) {
        heap.push(value);
        let i = heap.length - 1;
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (heap[p] <= heap[i]) break;
            [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
        }
    }
    while (heap.length) {
        result.push(heap[0]);
        const last = heap.pop();
        if (!heap.length) break;
        heap[0] = last!;
        let i = 0;
        while (2 * i + 1 < heap.length) {
            let j = 2 * i + 1;
            if (j + 1 < heap.length && heap[j + 1] < heap[j]) j++;
            if (heap[i] <= heap[j]) break;
            [heap[i], heap[j]] = [heap[j], heap[i]]; i = j;
        }
    }
    return result;`, '[4, 1, 3, 1]', '[1,1,3,4]');
python('heap', 'values', `    import heapq
    heap = list(values)
    heapq.heapify(heap)
    return [heapq.heappop(heap) for _ in range(len(heap))]`, '[4, 1, 3, 1]', '[1,1,3,4]');
csharp('heap', 'int[] Sort(int[] values)', `        var heap = new System.Collections.Generic.PriorityQueue<int, int>();
        foreach (int value in values) heap.Enqueue(value, value);
        var result = new int[values.Length];
        for (int i = 0; i < result.Length; i++) result[i] = heap.Dequeue();
        return result;`, 'Sort(new int[] {4, 1, 3, 1})', '[1,1,3,4]');

script('lower-bound', 'values: number[], target: number', `    let lo = 0, hi = values.length;
    while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        if (values[mid] < target) lo = mid + 1; else hi = mid;
    }
    return lo;`, '[1, 3, 3, 8], 3', '1');
python('lower-bound', 'values, target', `    lo, hi = 0, len(values)
    while lo < hi:
        mid = (lo + hi) // 2
        if values[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo`, '[1, 3, 3, 8], 3', '1');
csharp('lower-bound', 'int Find(int[] values, int target)', `        int lo = 0, hi = values.Length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (values[mid] < target) lo = mid + 1; else hi = mid;
        }
        return lo;`, 'Find(new int[] {1, 3, 3, 8}, 3)', '1');

script('prefix', 'values: number[]', `    const prefix = [0];
    for (const value of values) prefix.push(prefix[prefix.length - 1] + value);
    return prefix;`, '[2, -1, 4]', '[0,2,1,5]');
python('prefix', 'values', `    prefix = [0]
    for value in values:
        prefix.append(prefix[-1] + value)
    return prefix`, '[2, -1, 4]', '[0,2,1,5]');
csharp('prefix', 'long[] Build(int[] values)', `        var prefix = new long[values.Length + 1];
        for (int i = 0; i < values.Length; i++) prefix[i + 1] = prefix[i] + values[i];
        return prefix;`, 'Build(new int[] {2, -1, 4})', '[0,2,1,5]');

script('window', 'values: number[], k: number', `    if (!Number.isInteger(k) || k < 1 || k > values.length) throw new Error("Require 1 <= k <= n");
    let sum = 0;
    for (let i = 0; i < k; i++) sum += values[i];
    let best = sum;
    for (let i = k; i < values.length; i++) {
        sum += values[i] - values[i - k]; best = Math.max(best, sum);
    }
    return best;`, '[-3, 2, 4, -1], 2', '6');
python('window', 'values, k', `    if not 1 <= k <= len(values):
        raise ValueError("Require 1 <= k <= n")
    total = sum(values[:k])
    best = total
    for i in range(k, len(values)):
        total += values[i] - values[i-k]
        best = max(best, total)
    return best`, '[-3, 2, 4, -1], 2', '6');
csharp('window', 'long Max(int[] values, int k)', `        if (k < 1 || k > values.Length) throw new System.ArgumentOutOfRangeException(nameof(k));
        long sum = 0;
        for (int i = 0; i < k; i++) sum += values[i];
        long best = sum;
        for (int i = k; i < values.Length; i++) {
            sum += (long)values[i] - values[i-k]; best = System.Math.Max(best, sum);
        }
        return best;`, 'Max(new int[] {-3, 2, 4, -1}, 2)', '6');

script('two-pointers', 'values: number[], target: number', `    let left = 0, right = values.length - 1;
    while (left < right) {
        const sum = values[left] + values[right];
        if (sum === target) return [left, right];
        if (sum < target) left++; else right--;
    }
    return [-1, -1];`, '[1, 2, 4, 8], 6', '[1,2]');
python('two-pointers', 'values, target', `    left, right = 0, len(values)-1
    while left < right:
        total = values[left] + values[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1
        else:
            right -= 1
    return [-1, -1]`, '[1, 2, 4, 8], 6', '[1,2]');
csharp('two-pointers', 'int[] Find(int[] values, long target)', `        int left = 0, right = values.Length - 1;
        while (left < right) {
            long sum = (long)values[left] + values[right];
            if (sum == target) return new int[] {left, right};
            if (sum < target) left++; else right--;
        }
        return new int[] {-1, -1};`, 'Find(new int[] {1, 2, 4, 8}, 6)', '[1,2]');

script('two-sum', 'values: number[], target: number', `    const seen = new Map();
    for (let i = 0; i < values.length; i++) {
        const other = seen.get(target - values[i]);
        if (other !== undefined) return [other, i];
        seen.set(values[i], i);
    }
    return [-1, -1];`, '[3, 3], 6', '[0,1]');
python('two-sum', 'values, target', `    seen = {}
    for i, value in enumerate(values):
        if target-value in seen:
            return [seen[target-value], i]
        seen[value] = i
    return [-1, -1]`, '[3, 3], 6', '[0,1]');
csharp('two-sum', 'int[] Find(int[] values, long target)', `        var seen = new System.Collections.Generic.Dictionary<long, int>();
        for (int i = 0; i < values.Length; i++) {
            if (seen.TryGetValue(target-values[i], out int other)) return new int[] {other, i};
            seen[values[i]] = i;
        }
        return new int[] {-1, -1};`, 'Find(new int[] {3, 3}, 6)', '[0,1]');

script('kadane', 'values: number[]', `    if (!values.length) throw new Error("Require non-empty values");
    let best = values[0], ending = values[0];
    for (let i = 1; i < values.length; i++) {
        ending = Math.max(values[i], ending + values[i]); best = Math.max(best, ending);
    }
    return best;`, '[-5, -2, -7]', '-2');
python('kadane', 'values', `    if not values:
        raise ValueError("Require non-empty values")
    best = ending = values[0]
    for value in values[1:]:
        ending = max(value, ending+value)
        best = max(best, ending)
    return best`, '[-5, -2, -7]', '-2');
csharp('kadane', 'long Max(int[] values)', `        if (values.Length == 0) throw new System.ArgumentException("Require non-empty values");
        long best = values[0], ending = values[0];
        for (int i = 1; i < values.Length; i++) {
            ending = System.Math.Max(values[i], ending + values[i]); best = System.Math.Max(best, ending);
        }
        return best;`, 'Max(new int[] {-5, -2, -7})', '-2');

script('lis', 'values: number[]', `    const tails = [];
    for (const value of values) {
        let lo = 0, hi = tails.length;
        while (lo < hi) {
            const mid = Math.floor((lo + hi) / 2);
            if (tails[mid] < value) lo = mid + 1; else hi = mid;
        }
        tails[lo] = value;
    }
    return tails.length;`, '[3, 1, 2, 2, 4]', '3');
python('lis', 'values', `    from bisect import bisect_left
    tails = []
    for value in values:
        i = bisect_left(tails, value)
        if i == len(tails):
            tails.append(value)
        else:
            tails[i] = value
    return len(tails)`, '[3, 1, 2, 2, 4]', '3');
csharp('lis', 'int Length(int[] values)', `        var tails = new System.Collections.Generic.List<int>();
        foreach (int value in values) {
            int lo = 0, hi = tails.Count;
            while (lo < hi) {
                int mid = lo + (hi-lo)/2;
                if (tails[mid] < value) lo = mid + 1; else hi = mid;
            }
            if (lo == tails.Count) tails.Add(value); else tails[lo] = value;
        }
        return tails.Count;`, 'Length(new int[] {3, 1, 2, 2, 4})', '3');

script('knapsack', 'values: number[], target: number', `    if (!Number.isInteger(target) || target < 0 || values.some(v => !Number.isInteger(v) || v < 0)) throw new Error("Require non-negative integers");
    const dp = Array(target + 1).fill(false); dp[0] = true;
    for (const value of values) for (let sum = target; sum >= value; sum--) dp[sum] ||= dp[sum-value];
    return dp[target];`, '[2, 3, 7], 5', 'true');
python('knapsack', 'values, target', `    if target < 0 or any(v < 0 for v in values):
        raise ValueError("Require non-negative integers")
    dp = [False] * (target+1)
    dp[0] = True
    for value in values:
        for total in range(target, value-1, -1):
            dp[total] = dp[total] or dp[total-value]
    return dp[target]`, '[2, 3, 7], 5', 'true');
csharp('knapsack', 'bool Can(int[] values, int target)', `        if (target < 0) throw new System.ArgumentOutOfRangeException(nameof(target));
        var dp = new bool[target+1]; dp[0] = true;
        foreach (int value in values) {
            if (value < 0) throw new System.ArgumentException("Require non-negative values");
            for (int sum = target; sum >= value; sum--) dp[sum] |= dp[sum-value];
        }
        return dp[target];`, 'Can(new int[] {2, 3, 7}, 5)', 'true');

script('bfs', 'graph: number[][], source: number', `    if (!Number.isInteger(source) || source < 0 || source >= graph.length) throw new Error("Invalid source");
    const distance = Array(graph.length).fill(-1), queue = [source]; distance[source] = 0;
    for (let head = 0; head < queue.length; head++) for (const v of graph[queue[head]]) {
        if (distance[v] === -1) { distance[v] = distance[queue[head]] + 1; queue.push(v); }
    }
    return distance;`, '[[1], [0, 2], [1], []], 0', '[0,1,2,-1]');
python('bfs', 'graph, source', `    from collections import deque
    if not 0 <= source < len(graph):
        raise ValueError("Invalid source")
    distance = [-1] * len(graph)
    distance[source] = 0
    queue = deque([source])
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if distance[v] == -1:
                distance[v] = distance[u]+1
                queue.append(v)
    return distance`, '[[1], [0, 2], [1], []], 0', '[0,1,2,-1]');
csharp('bfs', 'int[] Distances(int[][] graph, int source)', `        if (source < 0 || source >= graph.Length) throw new System.ArgumentOutOfRangeException(nameof(source));
        var distance = new int[graph.Length]; System.Array.Fill(distance, -1);
        var queue = new System.Collections.Generic.Queue<int>();
        distance[source] = 0; queue.Enqueue(source);
        while (queue.Count > 0) {
            int u = queue.Dequeue();
            foreach (int v in graph[u]) if (distance[v] == -1) { distance[v] = distance[u]+1; queue.Enqueue(v); }
        }
        return distance;`, 'Distances(new int[][] {new int[] {1}, new int[] {0, 2}, new int[] {1}, new int[] {}}, 0)', '[0,1,2,-1]');

script('dfs', 'graph: number[][], source: number', `    if (!Number.isInteger(source) || source < 0 || source >= graph.length) throw new Error("Invalid source");
    const seen = Array(graph.length).fill(false), stack = [source]; seen[source] = true;
    while (stack.length) {
        const u = stack.pop()!;
        for (const v of graph[u]) if (!seen[v]) { seen[v] = true; stack.push(v); }
    }
    return seen;`, '[[1], [0, 2], [1], []], 0', '[true,true,true,false]');
python('dfs', 'graph, source', `    if not 0 <= source < len(graph):
        raise ValueError("Invalid source")
    seen = [False] * len(graph)
    stack = [source]
    seen[source] = True
    while stack:
        u = stack.pop()
        for v in graph[u]:
            if not seen[v]:
                seen[v] = True
                stack.append(v)
    return seen`, '[[1], [0, 2], [1], []], 0', '[true,true,true,false]');
csharp('dfs', 'bool[] Reach(int[][] graph, int source)', `        if (source < 0 || source >= graph.Length) throw new System.ArgumentOutOfRangeException(nameof(source));
        var seen = new bool[graph.Length];
        var stack = new System.Collections.Generic.Stack<int>(); stack.Push(source); seen[source] = true;
        while (stack.Count > 0) {
            int u = stack.Pop();
            foreach (int v in graph[u]) if (!seen[v]) { seen[v] = true; stack.Push(v); }
        }
        return seen;`, 'Reach(new int[][] {new int[] {1}, new int[] {0, 2}, new int[] {1}, new int[] {}}, 0)', '[true,true,true,false]');

script('topological', 'graph: number[][]', `    const degree = Array(graph.length).fill(0), queue = [], order = [];
    for (const edges of graph) for (const v of edges) degree[v]++;
    for (let v = 0; v < graph.length; v++) if (degree[v] === 0) queue.push(v);
    for (let head = 0; head < queue.length; head++) {
        const u = queue[head]; order.push(u);
        for (const v of graph[u]) if (--degree[v] === 0) queue.push(v);
    }
    return order.length === graph.length ? order : [];`, '[[1, 2], [3], [3], []]', '[0,1,2,3]');
python('topological', 'graph', `    from collections import deque
    degree = [0] * len(graph)
    for edges in graph:
        for v in edges:
            degree[v] += 1
    queue = deque(v for v, d in enumerate(degree) if d == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph[u]:
            degree[v] -= 1
            if degree[v] == 0:
                queue.append(v)
    return order if len(order) == len(graph) else []`, '[[1, 2], [3], [3], []]', '[0,1,2,3]');
csharp('topological', 'int[] Order(int[][] graph)', `        var degree = new int[graph.Length];
        foreach (var edges in graph) foreach (int v in edges) degree[v]++;
        var queue = new System.Collections.Generic.Queue<int>();
        for (int v = 0; v < graph.Length; v++) if (degree[v] == 0) queue.Enqueue(v);
        var order = new System.Collections.Generic.List<int>();
        while (queue.Count > 0) {
            int u = queue.Dequeue(); order.Add(u);
            foreach (int v in graph[u]) if (--degree[v] == 0) queue.Enqueue(v);
        }
        return order.Count == graph.Length ? order.ToArray() : new int[0];`,
  'Order(new int[][] {new int[] {1, 2}, new int[] {3}, new int[] {3}, new int[] {}})', '[0,1,2,3]');

script('dijkstra', 'matrix: number[][], source: number', `    const n = matrix.length, distance = Array(n).fill(Infinity), used = Array(n).fill(false);
    if (!Number.isInteger(source) || source < 0 || source >= n) throw new Error("Invalid source");
    if (matrix.some(row => row.length !== n || row.some(w => w < -1))) throw new Error("Require square matrix with -1 or non-negative weights");
    distance[source] = 0;
    for (let step = 0; step < n; step++) {
        let u = -1;
        for (let v = 0; v < n; v++) if (!used[v] && (u === -1 || distance[v] < distance[u])) u = v;
        if (u === -1 || distance[u] === Infinity) break;
        used[u] = true;
        for (let v = 0; v < n; v++) if (matrix[u][v] >= 0) distance[v] = Math.min(distance[v], distance[u] + matrix[u][v]);
    }
    return distance.map(d => d === Infinity ? -1 : d);`,
  '[[0, 4, 1], [-1, 0, -1], [-1, 2, 0]], 0', '[0,3,1]');
python('dijkstra', 'matrix, source', `    n = len(matrix)
    if not 0 <= source < n or any(len(row) != n or any(w < -1 for w in row) for row in matrix):
        raise ValueError("Require valid source and square matrix with -1 or non-negative weights")
    distance = [float("inf")] * n
    used = [False] * n
    distance[source] = 0
    for _ in range(n):
        u = min((v for v in range(n) if not used[v]), key=lambda v: distance[v], default=-1)
        if u == -1 or distance[u] == float("inf"):
            break
        used[u] = True
        for v in range(n):
            if matrix[u][v] >= 0:
                distance[v] = min(distance[v], distance[u]+matrix[u][v])
    return [-1 if d == float("inf") else d for d in distance]`,
  '[[0, 4, 1], [-1, 0, -1], [-1, 2, 0]], 0', '[0,3,1]');
csharp('dijkstra', 'long[] Distances(int[][] matrix, int source)', `        int n = matrix.Length;
        if (source < 0 || source >= n) throw new System.ArgumentOutOfRangeException(nameof(source));
        foreach (var row in matrix) {
            if (row.Length != n) throw new System.ArgumentException("Require square matrix");
            foreach (int w in row) if (w < -1) throw new System.ArgumentException("Invalid weight");
        }
        var distance = new long[n]; System.Array.Fill(distance, long.MaxValue);
        var used = new bool[n]; distance[source] = 0;
        for (int step = 0; step < n; step++) {
            int u = -1;
            for (int v = 0; v < n; v++) if (!used[v] && (u == -1 || distance[v] < distance[u])) u = v;
            if (u == -1 || distance[u] == long.MaxValue) break;
            used[u] = true;
            for (int v = 0; v < n; v++) if (matrix[u][v] >= 0) distance[v] = System.Math.Min(distance[v], distance[u]+matrix[u][v]);
        }
        for (int v = 0; v < n; v++) if (distance[v] == long.MaxValue) distance[v] = -1;
        return distance;`, 'Distances(new int[][] {new int[] {0, 4, 1}, new int[] {-1, 0, -1}, new int[] {-1, 2, 0}}, 0)', '[0,3,1]');

script('monotonic', 'values: number[]', `    const answer = Array(values.length).fill(-1), stack = [];
    for (let i = 0; i < values.length; i++) {
        while (stack.length && values[stack[stack.length - 1]] < values[i]) answer[stack.pop()!] = i;
        stack.push(i);
    }
    return answer;`, '[2, 2, 3, 1]', '[2,2,-1,-1]');
python('monotonic', 'values', `    answer = [-1] * len(values)
    stack = []
    for i, value in enumerate(values):
        while stack and values[stack[-1]] < value:
            answer[stack.pop()] = i
        stack.append(i)
    return answer`, '[2, 2, 3, 1]', '[2,2,-1,-1]');
csharp('monotonic', 'int[] Next(int[] values)', `        var answer = new int[values.Length]; System.Array.Fill(answer, -1);
        var stack = new System.Collections.Generic.Stack<int>();
        for (int i = 0; i < values.Length; i++) {
            while (stack.Count > 0 && values[stack.Peek()] < values[i]) answer[stack.Pop()] = i;
            stack.Push(i);
        }
        return answer;`, 'Next(new int[] {2, 2, 3, 1})', '[2,2,-1,-1]');

script('gcd', 'a: number, b: number', `    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) throw new Error("Require non-negative safe integers");
    while (b !== 0) { const r = a % b; a = b; b = r; }
    return a;`, '48, 18', '6');
python('gcd', 'a, b', `    if a < 0 or b < 0:
        raise ValueError("Require non-negative integers")
    while b:
        a, b = b, a % b
    return a`, '48, 18', '6');
csharp('gcd', 'long Gcd(long a, long b)', `        if (a < 0 || b < 0) throw new System.ArgumentException("Require non-negative integers");
        while (b != 0) { long r = a % b; a = b; b = r; }
        return a;`, 'Gcd(48, 18)', '6');

script('power', 'base: number, exponent: number, modulus: number', `    if (![base, exponent, modulus].every(Number.isSafeInteger) || base < 0 || exponent < 0 || modulus < 1 || modulus > 30000) throw new Error("Require non-negative safe integers and modulus 1..30000");
    let result = 1 % modulus; base %= modulus;
    while (exponent > 0) {
        if (exponent % 2 === 1) result = result * base % modulus;
        base = base * base % modulus; exponent = Math.floor(exponent / 2);
    }
    return result;`, '2, 10, 1000', '24');
python('power', 'base, exponent, modulus', `    if base < 0 or exponent < 0 or modulus <= 0:
        raise ValueError("Require base/exponent >= 0 and modulus > 0")
    result = 1 % modulus
    base %= modulus
    while exponent:
        if exponent % 2:
            result = result * base % modulus
        base = base * base % modulus
        exponent //= 2
    return result`, '2, 10, 1000', '24');
csharp('power', 'long Pow(long value, long exponent, long modulus)', `        if (value < 0 || exponent < 0 || modulus < 1 || modulus > 30000) throw new System.ArgumentException("Require base/exponent >= 0, modulus 1..30000");
        long result = 1 % modulus; value %= modulus;
        while (exponent > 0) {
            if (exponent % 2 == 1) result = result * value % modulus;
            value = value * value % modulus; exponent /= 2;
        }
        return result;`, 'Pow(2, 10, 1000)', '24');

script('sieve', 'limit: number', `    if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("Require non-negative integer limit");
    const composite = Array(limit + 1).fill(false), primes = [];
    for (let p = 2; p * p <= limit; p++) if (!composite[p]) for (let m = p * p; m <= limit; m += p) composite[m] = true;
    for (let p = 2; p <= limit; p++) if (!composite[p]) primes.push(p);
    return primes;`, '10', '[2,3,5,7]');
python('sieve', 'limit', `    if limit < 0:
        raise ValueError("Require non-negative limit")
    composite = [False] * (limit+1)
    p = 2
    while p*p <= limit:
        if not composite[p]:
            for m in range(p*p, limit+1, p):
                composite[m] = True
        p += 1
    return [p for p in range(2, limit+1) if not composite[p]]`, '10', '[2,3,5,7]');
csharp('sieve', 'int[] Primes(int limit)', `        if (limit < 0) throw new System.ArgumentOutOfRangeException(nameof(limit));
        var composite = new bool[limit+1];
        for (int p = 2; (long)p*p <= limit; p++) if (!composite[p]) for (long m = (long)p*p; m <= limit; m += p) composite[(int)m] = true;
        var primes = new System.Collections.Generic.List<int>();
        for (int p = 2; p <= limit; p++) if (!composite[p]) primes.Add(p);
        return primes.ToArray();`, 'Primes(10)', '[2,3,5,7]');

script('kmp', 'text: string', `    const pi = Array(text.length).fill(0);
    for (let i = 1; i < text.length; i++) {
        let j = pi[i - 1];
        while (j > 0 && text[i] !== text[j]) j = pi[j - 1];
        if (text[i] === text[j]) j++;
        pi[i] = j;
    }
    return pi;`, '"ababaca"', '[0,0,1,2,3,0,1]');
python('kmp', 'text', `    pi = [0] * len(text)
    for i in range(1, len(text)):
        j = pi[i-1]
        while j > 0 and text[i] != text[j]:
            j = pi[j-1]
        if text[i] == text[j]:
            j += 1
        pi[i] = j
    return pi`, '"ababaca"', '[0,0,1,2,3,0,1]');
csharp('kmp', 'int[] Prefix(string text)', `        var pi = new int[text.Length];
        for (int i = 1; i < text.Length; i++) {
            int j = pi[i-1];
            while (j > 0 && text[i] != text[j]) j = pi[j-1];
            if (text[i] == text[j]) j++;
            pi[i] = j;
        }
        return pi;`, 'Prefix("ababaca")', '[0,0,1,2,3,0,1]');

for (const language of ['javascript', 'typescript'] as const) {
  const typed = language === 'typescript';
  install('dsu', language, `class CotgDsu {
    ${typed ? 'parent: number[]; size: number[];\n    ' : ''}constructor(n${typed ? ': number' : ''}) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Require n >= 0");
        this.parent = Array.from({length: n}, (_, i) => i); this.size = Array(n).fill(1);
    }
    find(x${typed ? ': number' : ''})${typed ? ': number' : ''} {
        if (!Number.isInteger(x) || x < 0 || x >= this.parent.length) throw new Error("Invalid index");
        while (x !== this.parent[x]) { this.parent[x] = this.parent[this.parent[x]]; x = this.parent[x]; }
        return x;
    }
    union(a${typed ? ': number' : ''}, b${typed ? ': number' : ''}) {
        a = this.find(a); b = this.find(b);
        if (a === b) return false;
        if (this.size[a] < this.size[b]) [a, b] = [b, a];
        this.parent[b] = a; this.size[a] += this.size[b]; return true;
    }
}`, 'const sets = new CotgDsu(4);\nsets.union(0, 1); sets.union(1, 2);\nconsole.log(sets.find(0) === sets.find(2));', 'true');
  install('fenwick', language, `class CotgFenwick {
    ${typed ? 'tree: number[];\n    ' : ''}constructor(n${typed ? ': number' : ''}) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Require n >= 0");
        this.tree = Array(n + 1).fill(0);
    }
    add(index${typed ? ': number' : ''}, delta${typed ? ': number' : ''}) {
        if (!Number.isInteger(index) || index < 0 || index >= this.tree.length - 1) throw new Error("Invalid index");
        for (let i = index + 1; i < this.tree.length; i += i & -i) this.tree[i] += delta;
    }
    sum(end${typed ? ': number' : ''}) {
        if (!Number.isInteger(end) || end < 0 || end >= this.tree.length) throw new Error("Invalid endpoint");
        let total = 0;
        for (let i = end; i > 0; i -= i & -i) total += this.tree[i];
        return total;
    }
}`, 'const sums = new CotgFenwick(4);\nsums.add(0, 2); sums.add(2, 5);\nconsole.log(sums.sum(3) - sums.sum(1));', '5');
}
install('dsu', 'python', `class CotgDsu:
    def __init__(self, n):
        if n < 0:
            raise ValueError("Require n >= 0")
        self.parent = list(range(n))
        self.size = [1] * n
    def find(self, x):
        if not 0 <= x < len(self.parent):
            raise IndexError("Invalid index")
        while x != self.parent[x]:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x
    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True`, 'sets = CotgDsu(4)\nsets.union(0, 1)\nsets.union(1, 2)\nprint(str(sets.find(0) == sets.find(2)).lower())', 'true');
install('fenwick', 'python', `class CotgFenwick:
    def __init__(self, n):
        if n < 0:
            raise ValueError("Require n >= 0")
        self.tree = [0] * (n+1)
    def add(self, index, delta):
        if not 0 <= index < len(self.tree)-1:
            raise IndexError("Invalid index")
        i = index+1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i
    def sum(self, end):
        if not 0 <= end < len(self.tree):
            raise IndexError("Invalid endpoint")
        total = 0
        while end:
            total += self.tree[end]
            end -= end & -end
        return total`, 'sums = CotgFenwick(4)\nsums.add(0, 2)\nsums.add(2, 5)\nprint(sums.sum(3)-sums.sum(1))', '5');
install('dsu', 'csharp', `class CotgDsu {
    readonly int[] parent, size;
    public CotgDsu(int n) {
        if (n < 0) throw new System.ArgumentOutOfRangeException(nameof(n));
        parent = new int[n]; size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    public int Find(int x) {
        if (x < 0 || x >= parent.Length) throw new System.ArgumentOutOfRangeException(nameof(x));
        while (x != parent[x]) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
    public bool Union(int a, int b) {
        a = Find(a); b = Find(b); if (a == b) return false;
        if (size[a] < size[b]) { int t = a; a = b; b = t; }
        parent[b] = a; size[a] += size[b]; return true;
    }
}`, 'var sets = new CotgDsu(4);\nsets.Union(0, 1); sets.Union(1, 2);\nSystem.Console.WriteLine((sets.Find(0) == sets.Find(2)).ToString().ToLowerInvariant());', 'true');
install('fenwick', 'csharp', `class CotgFenwick {
    readonly long[] tree;
    public CotgFenwick(int n) {
        if (n < 0) throw new System.ArgumentOutOfRangeException(nameof(n));
        tree = new long[n+1];
    }
    public void Add(int index, long delta) {
        if (index < 0 || index >= tree.Length-1) throw new System.ArgumentOutOfRangeException(nameof(index));
        for (int i = index+1; i < tree.Length; i += i & -i) tree[i] += delta;
    }
    public long Sum(int end) {
        if (end < 0 || end >= tree.Length) throw new System.ArgumentOutOfRangeException(nameof(end));
        long total = 0;
        for (int i = end; i > 0; i -= i & -i) total += tree[i];
        return total;
    }
}`, 'var sums = new CotgFenwick(4);\nsums.Add(0, 2); sums.Add(2, 5);\nSystem.Console.WriteLine(sums.Sum(3)-sums.Sum(1));', '5');

function cpp(id: string, helper: string, usage: string, expected: string) {
  const headers = '#include <iostream>\n#include <vector>\n#include <unordered_map>\n#include <unordered_set>\n#include <queue>\n#include <stack>\n#include <algorithm>\n#include <functional>\n#include <string>\n';
  const entry = dsaCatalogue.find(item => item.id === id)!;
  entry.variants.cpp = { helper: `${headers}\n${helper}\n`, example: `${headers}\n${helper}\n\nint main() {\n${usage}\n}\n`, expected };
}
function java(id: string, helper: string, usage: string, expected: string) {
  const name = `Cotg${id.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')}`;
  const definition = `class ${name} {\n${helper}\n}`;
  const entry = dsaCatalogue.find(item => item.id === id)!;
  entry.variants.java = { helper: `${definition}\n`, example: `public class Main {\n    public static void main(String[] args) {\n${usage.replaceAll('$', name)}\n    }\n}\n\n${definition}\n`, expected };
}
cpp('frequency', `std::unordered_map<int, int> cotg_frequency(const std::vector<int>& values) {
    std::unordered_map<int, int> counts;
    for (int value : values) ++counts[value];
    return counts;
}`, '    auto counts = cotg_frequency({2, 1, 2});\n    std::cout << counts.at(2) << "\\n";', '2');
java('frequency', `    static java.util.Map<Integer, Integer> build(int[] values) {
        var counts = new java.util.HashMap<Integer, Integer>();
        for (int value : values) counts.put(value, counts.getOrDefault(value, 0) + 1);
        return counts;
    }`, '        System.out.println($.build(new int[] {2, 1, 2}).get(2));', '2');
cpp('set', `std::unordered_set<int> cotg_set(const std::vector<int>& values) {
    return std::unordered_set<int>(values.begin(), values.end());
}`, '    std::cout << cotg_set({2, 1, 2}).size() << "\\n";', '2');
java('set', `    static java.util.Set<Integer> build(int[] values) {
        var result = new java.util.HashSet<Integer>();
        for (int value : values) result.add(value);
        return result;
    }`, '        System.out.println($.build(new int[] {2, 1, 2}).size());', '2');
cpp('heap', `std::vector<int> cotg_heap(const std::vector<int>& values) {
    std::priority_queue<int, std::vector<int>, std::greater<int>> heap;
    for (int value : values) heap.push(value);
    std::vector<int> result;
    while (!heap.empty()) { result.push_back(heap.top()); heap.pop(); }
    return result;
}`, '    for (int value : cotg_heap({4, 1, 3, 1})) std::cout << value << " ";', '1 1 3 4');
java('heap', `    static int[] sort(int[] values) {
        var heap = new java.util.PriorityQueue<Integer>();
        for (int value : values) heap.add(value);
        int[] result = new int[values.length];
        for (int i = 0; i < result.length; i++) result[i] = heap.remove();
        return result;
    }`, '        System.out.println(java.util.Arrays.toString($.sort(new int[] {4, 1, 3, 1})));', '[1, 1, 3, 4]');
cpp('stack', `bool cotg_stack(const std::string& text) {
    std::vector<char> stack;
    std::string opens = "([{", closes = ")]}";
    for (char ch : text) {
        if (opens.find(ch) != std::string::npos) stack.push_back(ch);
        else {
            auto i = closes.find(ch);
            if (i != std::string::npos) {
                if (stack.empty() || stack.back() != opens[i]) return false;
                stack.pop_back();
            }
        }
    }
    return stack.empty();
}`, '    std::cout << (cotg_stack("([]){}") ? "true" : "false") << "\\n";', 'true');
java('stack', `    static boolean valid(String text) {
        var stack = new java.util.ArrayDeque<Character>();
        String opens = "([{", closes = ")]}";
        for (char ch : text.toCharArray()) {
            if (opens.indexOf(ch) >= 0) stack.push(ch);
            else if (closes.indexOf(ch) >= 0 && (stack.isEmpty() || stack.pop() != opens.charAt(closes.indexOf(ch)))) return false;
        }
        return stack.isEmpty();
    }`, '        System.out.println($.valid("([]){}"));', 'true');
cpp('queue', `std::vector<int> cotg_queue(const std::vector<int>& values) {
    std::queue<int> queue;
    for (int value : values) queue.push(value);
    std::vector<int> result;
    while (!queue.empty()) { result.push_back(queue.front()); queue.pop(); }
    return result;
}`, '    for (int value : cotg_queue({3, 1, 4})) std::cout << value << " ";', '3 1 4');
java('queue', `    static int[] copy(int[] values) {
        var queue = new java.util.ArrayDeque<Integer>();
        for (int value : values) queue.addLast(value);
        int[] result = new int[values.length];
        for (int i = 0; i < result.length; i++) result[i] = queue.removeFirst();
        return result;
    }`, '        System.out.println(java.util.Arrays.toString($.copy(new int[] {3, 1, 4})));', '[3, 1, 4]');
cpp('lower-bound', `int cotg_lower_bound(const std::vector<int>& values, int target) {
    int lo = 0, hi = static_cast<int>(values.size());
    while (lo < hi) {
        int mid = lo + (hi-lo)/2;
        if (values[mid] < target) lo = mid+1; else hi = mid;
    }
    return lo;
}`, '    std::cout << cotg_lower_bound({1, 3, 3, 8}, 3) << "\\n";', '1');
java('lower-bound', `    static int find(int[] values, int target) {
        int lo = 0, hi = values.length;
        while (lo < hi) {
            int mid = lo + (hi-lo)/2;
            if (values[mid] < target) lo = mid+1; else hi = mid;
        }
        return lo;
    }`, '        System.out.println($.find(new int[] {1, 3, 3, 8}, 3));', '1');
cpp('prefix', `std::vector<long long> cotg_prefix(const std::vector<int>& values) {
    std::vector<long long> prefix(values.size()+1, 0);
    for (size_t i = 0; i < values.size(); i++) prefix[i+1] = prefix[i]+values[i];
    return prefix;
}`, '    for (auto value : cotg_prefix({2, -1, 4})) std::cout << value << " ";', '0 2 1 5');
java('prefix', `    static long[] build(int[] values) {
        long[] prefix = new long[values.length+1];
        for (int i = 0; i < values.length; i++) prefix[i+1] = prefix[i]+values[i];
        return prefix;
    }`, '        System.out.println(java.util.Arrays.toString($.build(new int[] {2, -1, 4})));', '[0, 2, 1, 5]');
cpp('gcd', `unsigned long long cotg_gcd(unsigned long long a, unsigned long long b) {
    while (b) { auto r = a % b; a = b; b = r; }
    return a;
}`, '    std::cout << cotg_gcd(48, 18) << "\\n";', '6');
java('gcd', `    static long gcd(long a, long b) {
        if (a < 0 || b < 0) throw new IllegalArgumentException("Require non-negative integers");
        while (b != 0) { long r = a % b; a = b; b = r; }
        return a;
    }`, '        System.out.println($.gcd(48, 18));', '6');

install('frequency', 'php', `function cotg_frequency(array $values): array {
    $counts = [];
    foreach ($values as $value) $counts[$value] = ($counts[$value] ?? 0) + 1;
    return $counts;
}`, '$counts = cotg_frequency([2, 1, 2]);\necho $counts[2], "\\n";', '2');
install('queue', 'php', `function cotg_queue(array $values): array {
    $queue = new SplQueue();
    foreach ($values as $value) $queue->enqueue($value);
    $result = [];
    while (!$queue->isEmpty()) $result[] = $queue->dequeue();
    return $result;
}`, 'echo json_encode(cotg_queue([3, 1, 4])), "\\n";', '[3,1,4]');
install('prefix', 'php', `function cotg_prefix(array $values): array {
    $prefix = [0];
    foreach ($values as $value) $prefix[] = $prefix[count($prefix)-1] + $value;
    return $prefix;
}`, 'echo json_encode(cotg_prefix([2, -1, 4])), "\\n";', '[0,2,1,5]');
install('lower-bound', 'php', `function cotg_lower_bound(array $values, int $target): int {
    $lo = 0; $hi = count($values);
    while ($lo < $hi) {
        $mid = $lo + intdiv($hi-$lo, 2);
        if ($values[$mid] < $target) $lo = $mid+1; else $hi = $mid;
    }
    return $lo;
}`, 'echo cotg_lower_bound([1, 3, 3, 8], 3), "\\n";', '1');
install('gcd', 'php', `function cotg_gcd(int $a, int $b): int {
    if ($a < 0 || $b < 0) throw new InvalidArgumentException("Require non-negative integers");
    while ($b != 0) { $r = $a % $b; $a = $b; $b = $r; }
    return $a;
}`, 'echo cotg_gcd(48, 18), "\\n";', '6');
install('stack', 'php', `function cotg_stack(string $text): bool {
    $stack = []; $opens = "([{"; $closes = ")]}";
    foreach (str_split($text) as $ch) {
        if (strpos($opens, $ch) !== false) $stack[] = $ch;
        else {
            $index = strpos($closes, $ch);
            if ($index !== false && (!$stack || array_pop($stack) !== $opens[$index])) return false;
        }
    }
    return count($stack) === 0;
}`, 'echo cotg_stack("([]){}") ? "true\\n" : "false\\n";', 'true');

install('frequency', 'lua', `local function cotg_frequency(values)
    local counts = {}
    for _, value in ipairs(values) do counts[value] = (counts[value] or 0) + 1 end
    return counts
end`, 'local counts = cotg_frequency({2, 1, 2})\nprint(counts[2])', '2');
install('queue', 'lua', `local function cotg_queue(values)
    local queue, result = {}, {}
    for i, value in ipairs(values) do queue[i] = value end
    for head = 1, #queue do result[#result+1] = queue[head] end
    return result
end`, 'print(table.concat(cotg_queue({3, 1, 4}), ","))', '3,1,4');
install('prefix', 'lua', `local function cotg_prefix(values)
    local prefix = {0}
    for _, value in ipairs(values) do prefix[#prefix+1] = prefix[#prefix] + value end
    return prefix
end`, 'print(table.concat(cotg_prefix({2, -1, 4}), ","))', '0,2,1,5');
install('lower-bound', 'lua', `local function cotg_lower_bound(values, target)
    local lo, hi = 0, #values
    while lo < hi do
        local mid = lo + math.floor((hi-lo)/2)
        if values[mid+1] < target then lo = mid+1 else hi = mid end
    end
    return lo
end`, 'print(cotg_lower_bound({1, 3, 3, 8}, 3))', '1');
install('gcd', 'lua', `local function cotg_gcd(a, b)
    assert(a >= 0 and b >= 0, "Require non-negative integers")
    while b ~= 0 do a, b = b, a % b end
    return a
end`, 'print(cotg_gcd(48, 18))', '6');
install('stack', 'lua', `local function cotg_stack(text)
    local stack = {}
    local pairs = {[")"]="(", ["]"]="[", ["}"]="{"}
    for ch in text:gmatch(".") do
        if ch == "(" or ch == "[" or ch == "{" then stack[#stack+1] = ch
        elseif pairs[ch] then
            if #stack == 0 or table.remove(stack) ~= pairs[ch] then return false end
        end
    end
    return #stack == 0
end`, 'print(cotg_stack("([]){}"))', 'true');

function c(id: string, helper: string, usage: string, expected: string) {
  const header = '#include <stdio.h>\n#include <stddef.h>\n';
  dsaCatalogue.find(entry => entry.id === id)!.variants.c = {
    helper: `${header}${helper}\n`, example: `${header}${helper}\n\nint main(void) {\n${usage}\n    return 0;\n}\n`, expected,
  };
}
c('lower-bound', `size_t cotg_lower_bound(const int *values, size_t n, int target) {
    size_t lo = 0, hi = n;
    while (lo < hi) {
        size_t mid = lo + (hi-lo)/2;
        if (values[mid] < target) lo = mid+1; else hi = mid;
    }
    return lo;
}`, '    int values[] = {1, 3, 3, 8};\n    printf("%zu\\n", cotg_lower_bound(values, 4, 3));', '1');
c('prefix', `void cotg_prefix(const int *values, size_t n, long long *prefix) {
    /* Caller supplies n+1 writable output elements. Input/output must not alias. */
    prefix[0] = 0;
    for (size_t i = 0; i < n; i++) prefix[i+1] = prefix[i] + values[i];
}`, '    int values[] = {2, -1, 4}; long long prefix[4];\n    cotg_prefix(values, 3, prefix);\n    for (size_t i = 0; i < 4; i++) printf("%lld ", prefix[i]);', '0 2 1 5');
c('gcd', `unsigned long long cotg_gcd(unsigned long long a, unsigned long long b) {
    while (b != 0) { unsigned long long r = a % b; a = b; b = r; }
    return a;
}`, '    printf("%llu\\n", cotg_gcd(48, 18));', '6');
for (const [id, source, expected] of [
  ['frequency', `WITH input(value) AS (VALUES (2), (1), (2))
SELECT value, COUNT(*) AS frequency FROM input GROUP BY value ORDER BY value;`, '1|1\n2|2'],
  ['prefix', `WITH input(position, value) AS (VALUES (0, 2), (1, -1), (2, 4))
SELECT position, SUM(value) OVER (ORDER BY position ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS prefix_total
FROM input ORDER BY position;`, '0|2\n1|1\n2|5'],
  ['window', `WITH input(position, value) AS (VALUES (0, -3), (1, 2), (2, 4), (3, -1)),
windows AS (
  SELECT SUM(value) OVER (ORDER BY position ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS total,
         COUNT(*) OVER (ORDER BY position ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS count
  FROM input
)
SELECT MAX(total) AS best FROM windows WHERE count = 2;`, '6'],
] as const) {
  dsaCatalogue.find(entry => entry.id === id)!.variants.sql = { helper: `${source}\n`, example: `${source}\n`, expected };
}

export function dsaVariant(id: string, language: LanguageId): DsaVariant | undefined {
  return dsaCatalogue.find(entry => entry.id === id)?.variants[language];
}
