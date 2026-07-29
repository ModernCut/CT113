/**
 * TIỆN ÍCH CSV — phục vụ chức năng Nhập / Xuất dữ liệu.
 *
 * Lưu ý quan trọng về tiếng Việt: file CSV phải có BOM (U+FEFF) ở đầu,
 * nếu không Excel trên Windows sẽ hiển thị sai dấu tiếng Việt.
 *
 * Trong mã nguồn, BOM luôn được viết bằng escape thay vì dán ký tự thật —
 * ký tự thật vô hình trong trình soạn thảo nên rất dễ bị xóa nhầm hoặc nhân đôi.
 */

/** Bọc giá trị theo chuẩn RFC 4180: nhân đôi dấu nháy kép, bọc ngoặc khi cần. */
function boc(giaTri: unknown): string {
  const s = giaTri === null || giaTri === undefined ? '' : String(giaTri);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export interface CotXuat<T> {
  khoa: string;
  tieuDe: string;
  /** Chuyển đổi giá trị trước khi ghi (VD: mã lớp -> tên lớp). */
  lay?: (row: T) => unknown;
}

/** Sinh nội dung CSV từ mảng dữ liệu. */
export function taoCsv<T>(duLieu: T[], cot: CotXuat<T>[]): string {
  const dong = [cot.map((c) => boc(c.tieuDe)).join(',')];
  for (const row of duLieu) {
    dong.push(
      cot.map((c) => boc(c.lay ? c.lay(row) : (row as Record<string, unknown>)[c.khoa])).join(','),
    );
  }
  return '\uFEFF' + dong.join('\r\n');
}

/** Kích hoạt tải file xuống máy người dùng. */
export function taiFileXuong(noiDung: string, tenFile: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([noiDung], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = tenFile;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Xuất trực tiếp: gộp taoCsv + taiFileXuong. */
export function xuatCsv<T>(duLieu: T[], cot: CotXuat<T>[], tenFile: string): void {
  taiFileXuong(taoCsv(duLieu, cot), tenFile);
}

/**
 * Phân tích CSV thành mảng object.
 * Tự xử lý: BOM, dấu nháy kép lồng nhau, xuống dòng trong ô, CRLF và LF.
 */
export function docCsv(noiDung: string): Record<string, string>[] {
  const text = noiDung.replace(/^\uFEFF/, '');
  const dong: string[][] = [];
  let o: string[] = [];
  let cur = '';
  let trongNgoac = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (trongNgoac) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; }
        else trongNgoac = false;
      } else cur += c;
    } else if (c === '"') {
      trongNgoac = true;
    } else if (c === ',') {
      o.push(cur); cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      o.push(cur); cur = '';
      if (o.some((x) => x.trim() !== '')) dong.push(o);
      o = [];
    } else cur += c;
  }
  o.push(cur);
  if (o.some((x) => x.trim() !== '')) dong.push(o);

  if (dong.length < 2) return [];
  const tieuDe = dong[0].map((h) => h.trim());
  return dong.slice(1).map((d) =>
    Object.fromEntries(tieuDe.map((h, i) => [h, (d[i] ?? '').trim()])),
  );
}

/** Đọc file người dùng chọn thành chuỗi UTF-8. */
export function docFileThanhChuoi(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không đọc được nội dung file.'));
    reader.readAsText(file, 'UTF-8');
  });
}
