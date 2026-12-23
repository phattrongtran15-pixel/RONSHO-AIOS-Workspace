export interface ParsedAttachment {
  id: string;
  name: string;
  kind: 'CSV' | 'CODE' | 'IMAGE' | 'DOC';
  sizeBytes: number;
  summaryVi: string;
  csvHeaders?: string[];
  csvRows?: string[][];
  symbols?: string[];
}

export const LATEST_EXTRACT_KEY = 'ronsho_s1_latest_extract_v1';

export async function parseMultiInputFile(file: File): Promise<ParsedAttachment> {
  const lower = file.name.toLowerCase();
  const id = `att-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;

  if (lower.endsWith('.csv')) {
    const raw = await file.text();
    const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const rows = lines.map((l) => l.split(',').map((c) => c.trim()));
    const headers = rows[0] || [];
    const dataRows = rows.slice(1);
    localStorage.setItem(
      LATEST_EXTRACT_KEY,
      JSON.stringify({ fileName: file.name, headers, rows: dataRows, rawCsv: raw })
    );
    return {
      id,
      name: file.name,
      kind: 'CSV',
      sizeBytes: file.size,
      summaryVi: `CSV: ${dataRows.length} dòng dữ liệu · ${headers.length} cột (${headers.slice(0, 4).join(', ')})`,
      csvHeaders: headers,
      csvRows: dataRows,
    };
  }

  if (/\.(py|ts|tsx|js|jsx)$/.test(lower)) {
    const raw = await file.text();
    const symbols = Array.from(raw.matchAll(/(?:def|class|function)\s+([a-zA-Z0-9_]+)/g)).map(
      (m) => m[1]
    );
    return {
      id,
      name: file.name,
      kind: 'CODE',
      sizeBytes: file.size,
      summaryVi: `Mã nguồn: ${raw.split(/\r?\n/).length} dòng · Hàm/Lớp: ${symbols.slice(0, 5).join(', ') || 'top-level'}`,
      symbols,
    };
  }

  if (file.type.startsWith('image/')) {
    const dims = await new Promise<string>((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve(`${img.naturalWidth}x${img.naturalHeight}px`);
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        resolve('image');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
    return {
      id,
      name: file.name,
      kind: 'IMAGE',
      sizeBytes: file.size,
      summaryVi: `Ảnh B02 (${dims} · ${Math.round(file.size / 1024)} KB)`,
    };
  }

  return {
    id,
    name: file.name,
    kind: 'DOC',
    sizeBytes: file.size,
    summaryVi: `Tài liệu (${Math.round(file.size / 1024)} KB)`,
  };
}
