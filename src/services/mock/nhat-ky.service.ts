/**
 * SERVICE NHẬT KÝ KIỂM TOÁN (historyService) — thực thi BR-09.
 *
 * BR-09: "Mọi thao tác duyệt / từ chối / yêu cầu bổ sung / thay đổi danh mục /
 * cấu hình bảng giá bắt buộc ghi log: người thực hiện, thời điểm, đối tượng tác
 * động, giá trị trước – giá trị sau, lý do. Bản ghi nhật ký là CHỈ ĐỌC, không
 * cho phép sửa hoặc xóa."
 *
 * Vì vậy lớp này CỐ Ý chỉ có `ghi` và các phương thức đọc — không kế thừa
 * CrudMockService để không thừa hưởng `capNhat` / `xoa`. Không thể sửa nhật ký
 * bằng cách gọi nhầm API, vì API đó không tồn tại.
 */

import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import type { HanhDongKiemToan } from '@/config/enums';
import type { NhatKyKiemToan } from '@/types';

/** Loại đối tượng bị tác động — dùng làm khóa tra cứu timeline. */
export const LoaiDoiTuongKiemToan = {
  DON_DANG_KY: 'DonDangKy',
  /** P3 Bước 4: mốc nhận phòng / trả phòng / chuyển phòng. */
  XEP_PHONG: 'XepPhong',
  /** P4.1: mốc tạo / kích hoạt / thanh lý hợp đồng. */
  HOP_DONG: 'HopDong',
} as const;
export type LoaiDoiTuongKiemToan =
  (typeof LoaiDoiTuongKiemToan)[keyof typeof LoaiDoiTuongKiemToan];

export interface ThamSoGhiNhatKy {
  maNguoiDung: string;
  tenNguoiDung: string;
  hanhDong: HanhDongKiemToan;
  loaiDoiTuong: LoaiDoiTuongKiemToan;
  maDoiTuong: string;
  giaTriTruoc?: string;
  giaTriSau?: string;
  lyDo?: string;
}

export class NhatKyMockService {
  /**
   * Ghi một dòng nhật ký. ĐỒNG BỘ và KHÔNG tự lưu xuống localStorage: hàm này
   * luôn được gọi giữa chừng một thao tác nghiệp vụ, để lời gọi `luuDb()` cuối
   * cùng của thao tác đó ghi trọn cả thay đổi dữ liệu lẫn nhật ký trong một
   * lần — nhật ký không bao giờ tồn tại mà thiếu thay đổi tương ứng.
   */
  ghi(t: ThamSoGhiNhatKy): NhatKyKiemToan {
    const bang = db().nhatKyKiemToan;
    const banGhi: NhatKyKiemToan = {
      maLog: `LOG-${String(bang.length + 1).padStart(6, '0')}`,
      thoiDiem: new Date().toISOString(),
      ...t,
    };
    bang.push(banGhi);
    return banGhi;
  }

  /** Ghi nhiều dòng trong cùng một thao tác rồi lưu một lần. */
  ghiNhieu(ds: ThamSoGhiNhatKy[]): NhatKyKiemToan[] {
    const kq = ds.map((t) => this.ghi(t));
    luuDb();
    return kq;
  }

  /** Timeline của một đối tượng, cũ trước mới sau. */
  async theoDoiTuong(
    loaiDoiTuong: LoaiDoiTuongKiemToan,
    maDoiTuong: string,
  ): Promise<NhatKyKiemToan[]> {
    await delay(120);
    return deepClone(
      db().nhatKyKiemToan
        .filter((l) => l.loaiDoiTuong === loaiDoiTuong && l.maDoiTuong === maDoiTuong)
        .sort((a, b) => a.thoiDiem.localeCompare(b.thoiDiem)),
    );
  }

  /** Toàn bộ thao tác của một người dùng, mới trước cũ sau. */
  async theoNguoiDung(maNguoiDung: string, gioiHan = 50): Promise<NhatKyKiemToan[]> {
    await delay(120);
    return deepClone(
      db().nhatKyKiemToan
        .filter((l) => l.maNguoiDung === maNguoiDung)
        .sort((a, b) => b.thoiDiem.localeCompare(a.thoiDiem))
        .slice(0, gioiHan),
    );
  }

  async demTheoHanhDong(): Promise<Record<string, number>> {
    await delay(80);
    return db().nhatKyKiemToan.reduce<Record<string, number>>((acc, l) => {
      acc[l.hanhDong] = (acc[l.hanhDong] ?? 0) + 1;
      return acc;
    }, {});
  }
}

export const nhatKyService = new NhatKyMockService();
