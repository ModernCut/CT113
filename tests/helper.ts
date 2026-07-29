/** Tiện ích dùng chung cho các bộ kiểm thử. */
import { LoiNghiepVu } from '../src/types';

let pass = 0;
let fail = 0;

export function tieuDe(t: string): void {
  console.log(`\n── ${t} ──`);
}

export function check(ten: string, dieuKien: boolean, chiTiet = ''): void {
  if (dieuKien) { pass++; console.log(`  ✓ ${ten}`); }
  else { fail++; console.log(`  ✗ ${ten} ${chiTiet}`); }
}

/** Xác nhận một thao tác PHẢI ném LoiNghiepVu với đúng mã lỗi mong đợi. */
export async function phaiNem(ten: string, ma: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
    check(ten, false, '(không ném lỗi)');
  } catch (e) {
    const dung = e instanceof LoiNghiepVu && e.ma === ma;
    check(ten, dung, dung ? '' : `(mã nhận được: ${e instanceof LoiNghiepVu ? e.ma : String(e)})`);
    if (dung) console.log(`     → "${(e as LoiNghiepVu).message}"`);
  }
}

export function ketThuc(ten: string): { pass: number; fail: number } {
  console.log(`\n${'═'.repeat(54)}`);
  console.log(`${ten}: ${pass} đạt / ${fail} lỗi`);
  console.log('═'.repeat(54));
  const kq = { pass, fail };
  pass = 0; fail = 0;
  return kq;
}
