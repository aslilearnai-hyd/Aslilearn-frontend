/** The cells of a CSV file. Quoted cells may hold commas, line breaks and doubled quotes. */
export function cellsOf(text: string): string[][] {
  const rows: string[][] = [[]], t = text.replace(/^\uFEFF/, '');
  let cell = '', quoted = false;
  const end = () => { rows[rows.length - 1].push(cell); cell = ''; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c !== '"') cell += c; else if (t[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === ',') end();
    else if (c === '\n') { end(); rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  end();
  return rows;
}

/** The first table of a CSV or Excel file. */
export async function tableOf(file: File): Promise<string[][]> {
  if (/\.csv$/i.test(file.name)) return cellsOf(await file.text());
  const { default: Excel } = await import('exceljs'), book = new Excel.Workbook(); // big, so only when asked for
  await book.xlsx.load(await file.arrayBuffer());
  const rows: string[][] = [], wide = book.worksheets[0]?.columnCount ?? 0; // all lines as long, like in a CSV from Excel
  book.worksheets[0]?.eachRow({ includeEmpty: true }, (r) => { const line: string[] = []; r.eachCell({ includeEmpty: true }, (c, n) => { line[n - 1] = c.text ?? ''; }); rows.push(Array.from({ length: wide }, (_, i) => line[i] ?? '')); });
  return rows;
}
