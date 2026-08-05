/**
 * BỘ CHẠY KIỂM THỬ.
 *
 *   npm run test              chạy toàn bộ
 *   npm run test regression   chạy riêng một bộ
 *
 * Đây là kiểm thử tích hợp tầng service chạy trên mock DB, không cần trình duyệt.
 * Khi thay mock bằng API thật, các bộ này vẫn dùng lại được vì chỉ gọi qua
 * interface trong services/contracts/.
 */
import { chay as hoiQuy } from './regression.test';
import { chay as p3b1 } from './p3-buoc1.test';
import { chay as p3b2 } from './p3-buoc2.test';
import { chay as p3b3 } from './p3-buoc3.test';
import { chay as p3b4 } from './p3-buoc4.test';
import { chay as p4b1 } from './p4-buoc1.test';

const BO_TEST: Record<string, () => Promise<{ pass: number; fail: number }>> = {
  regression: hoiQuy,
  'p3-buoc1': p3b1,
  'p3-buoc2': p3b2,
  'p3-buoc3': p3b3,
  'p3-buoc4': p3b4,
  'p4-buoc1': p4b1,
};

const main = async () => {
  const chon = process.argv[2];
  const danhSach = chon ? [chon] : Object.keys(BO_TEST);

  let tongPass = 0;
  let tongFail = 0;

  for (const ten of danhSach) {
    const fn = BO_TEST[ten];
    if (!fn) {
      console.error(`Không có bộ test "${ten}". Các bộ hiện có: ${Object.keys(BO_TEST).join(', ')}`);
      process.exit(1);
    }
    console.log(`\n\n${'█'.repeat(54)}\n█  ${ten.toUpperCase()}\n${'█'.repeat(54)}`);
    const kq = await fn();
    tongPass += kq.pass;
    tongFail += kq.fail;
  }

  if (danhSach.length > 1) {
    console.log(`\n${'█'.repeat(54)}`);
    console.log(`TỔNG CỘNG: ${tongPass} đạt / ${tongFail} lỗi`);
    console.log('█'.repeat(54));
  }
  process.exit(tongFail > 0 ? 1 : 0);
};
main();
