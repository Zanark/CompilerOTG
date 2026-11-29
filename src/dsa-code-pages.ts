export function codePages(source: string, columns: number, rows: number): [number, number][] {
  const width = Math.max(1, Math.floor(columns));
  const height = Math.max(1, Math.floor(rows));
  const pages: [number, number][] = [];
  let start = 0, offset = 0, line = 0;
  while (offset < source.length) {
    let column = 0;
    while (offset < source.length) {
      const point = source.codePointAt(offset)!;
      if (point === 10) { offset++; break; }
      const cells = point === 9 ? 4 - column % 4 : point >= 0x1100 ? 2 : 1;
      if (column && column + cells > width) break;
      offset += point > 0xffff ? 2 : 1;
      column += cells;
      if (column >= width) break;
    }
    if (++line === height) {
      pages.push([start, offset]);
      start = offset; line = 0;
    }
  }
  if (start < source.length || !pages.length) pages.push([start, source.length]);
  return pages;
}
