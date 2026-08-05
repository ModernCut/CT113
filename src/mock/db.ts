/**
 * MOCK DATABASE — cơ sở dữ liệu trong bộ nhớ, tự động lưu xuống localStorage.
 *
 * Vai trò: đóng vai "database server" cho giai đoạn chưa có backend.
 * Chỉ tầng services/mock/ được phép truy cập file này. UI KHÔNG BAO GIỜ import trực tiếp.
 */

import { STORAGE_KEY } from '@/config/constants';
import { sinhDuLieuMau, type DuLieuMau } from './seed';

/** Các bảng bổ sung sẽ được thêm dần theo từng phase. */
export interface KtxDatabase extends DuLieuMau {
  __version: number;
}

const PHIEN_BAN = 10;

function taoMoi(): KtxDatabase {
  return { __version: PHIEN_BAN, ...sinhDuLieuMau() };
}

function nap(): KtxDatabase {
  if (typeof localStorage === 'undefined') return taoMoi();
  try {
    const raw = localStorage.getItem(STORAGE_KEY.DB);
    if (!raw) return taoMoi();
    const parsed = JSON.parse(raw) as KtxDatabase;
    // Seed thay đổi cấu trúc -> tạo lại để tránh lỗi runtime do dữ liệu cũ
    if (parsed.__version !== PHIEN_BAN) return taoMoi();
    return parsed;
  } catch {
    return taoMoi();
  }
}

let _db: KtxDatabase = nap();

/** Ghi trạng thái hiện tại xuống localStorage. Gọi sau mỗi thao tác ghi. */
export function luuDb(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY.DB, JSON.stringify(_db));
  } catch (e) {
    // Vượt hạn mức localStorage — cảnh báo nhưng không làm sập ứng dụng
    console.warn('[mockDb] Không thể lưu xuống localStorage:', e);
  }
}

export function db(): KtxDatabase {
  return _db;
}

/** Xóa toàn bộ dữ liệu và sinh lại từ seed — dùng cho nút "Khôi phục dữ liệu mẫu". */
export function resetDb(): void {
  _db = taoMoi();
  luuDb();
}

/** Tên các bảng có thể truy vấn. */
export type TenBang = Exclude<keyof KtxDatabase, '__version'>;
