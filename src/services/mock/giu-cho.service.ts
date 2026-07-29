/**
 * SERVICE GIỮ CHỖ (holdService) — thực thi BR-02 ở mức TRẠNG THÁI GIƯỜNG.
 *
 * PHÂN VAI RÕ RÀNG:
 *   - File này CHỈ biết tới GIƯỜNG: đổi trạng thái, đặt/gỡ hạn giữ chỗ.
 *   - Vòng đời HỒ SƠ (đơn đăng ký) do dang-ky.service.ts điều phối.
 * Tách như vậy để câu hỏi "giường nào đang bị giữ, giữ tới bao giờ" có đúng
 * một nơi trả lời, thay vì rải rác trong UI và trong service đăng ký.
 *
 * BR-02 — bảng chuyển trạng thái được phép:
 *   Trống                        → Tạm giữ              (chọn giường, có đếm ngược)
 *   Tạm giữ                      → Tạm giữ – chờ duyệt  (xác nhận đơn: gỡ đếm ngược, VẪN giữ chỗ)
 *   Tạm giữ | Tạm giữ–chờ duyệt  → Trống                (hủy / hết hạn / bị từ chối)
 *
 * ĐÂY LÀ SERVICE NỘI BỘ, không phải ICrudService: nó không được UI gọi trực
 * tiếp và các phương thức đồng bộ để dang-ky.service.ts ghép nhiều thao tác
 * vào cùng một lần ghi mà không cộng dồn độ trễ giả lập.
 */

import { THOI_GIAN_GIU_CHO_MS } from '@/config/constants';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { Giuong } from '@/types';

/** Trạng thái giường được coi là "sinh viên đang giữ chỗ". */
const DANG_GIU: Giuong['trangThai'][] = ['TAM_GIU', 'TAM_GIU_CHO_DUYET'];

export class GiuChoMockService {
  /* ─────────────── Đọc ─────────────── */

  private timGiuong(maGiuong: string): Giuong {
    const g = db().giuong.find((x) => x.maGiuong === maGiuong);
    if (!g) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy giường ${maGiuong}.`);
    return g;
  }

  /**
   * Số mili giây còn lại của một phiên giữ chỗ.
   * Trả 0 khi giường không có đếm ngược (đã chốt hoặc không bị giữ).
   */
  msConLai(g: Pick<Giuong, 'hanGiuCho'>, thoiDiem: number = Date.now()): number {
    if (!g.hanGiuCho) return 0;
    return Math.max(0, new Date(g.hanGiuCho).getTime() - thoiDiem);
  }

  /** Giường đang bị giữ và ĐÃ quá hạn — nguồn đầu vào cho bộ quét dọn. */
  dsHetHan(thoiDiem: number = Date.now()): Giuong[] {
    return db().giuong.filter(
      (g) => g.trangThai === 'TAM_GIU' && Boolean(g.hanGiuCho)
        && new Date(g.hanGiuCho!).getTime() <= thoiDiem,
    );
  }

  /** Giường mà một đơn đang giữ, nếu có. */
  giuongCuaDon(maDon: string): Giuong | undefined {
    return db().giuong.find((g) => g.maDonGiuCho === maDon && DANG_GIU.includes(g.trangThai));
  }

  /**
   * BR-02: mỗi sinh viên chỉ được giữ tối đa một giường tại một thời điểm.
   *
   * CHỈ xét trạng thái "Tạm giữ" — tức phiên còn đếm ngược. Giường ở "Tạm giữ –
   * chờ duyệt" thuộc về một hồ sơ ĐÃ NỘP, việc chặn nộp đơn mới trong trường hợp
   * đó là nhiệm vụ của BR-00 điều kiện 3 và thông báo của nó mới đúng vấn đề
   * ("bạn đã có hồ sơ chờ duyệt"), chứ không phải "hãy hoàn tất phiên giữ chỗ".
   */
  giuongDangGiuBoiSinhVien(maSinhVien: string): Giuong | undefined {
    const donCuaSv = new Set(
      db().donDangKy.filter((d) => d.maSinhVien === maSinhVien).map((d) => d.maDon),
    );
    return db().giuong.find(
      (g) => g.trangThai === 'TAM_GIU' && g.maDonGiuCho && donCuaSv.has(g.maDonGiuCho),
    );
  }

  /* ─────────────── Ghi ─────────────── */

  /**
   * Trống → Tạm giữ. Đặt mốc hết hạn TUYỆT ĐỐI (không phải bộ đếm phía client)
   * để đóng/mở tab hay tải lại trang không kéo dài thêm thời gian giữ.
   */
  giu(maGiuong: string, maDon: string, thoiDiem: number = Date.now()): Giuong {
    const g = this.timGiuong(maGiuong);

    if (g.trangThai !== 'TRONG') {
      throw new LoiNghiepVu(
        'V-02-1',
        g.trangThai === 'DA_CAP'
          ? `Giường ${maGiuong} đã có sinh viên ở.`
          : g.trangThai === 'NGUNG_KHAI_THAC'
            ? `Giường ${maGiuong} đang ngừng khai thác.`
            : `Giường ${maGiuong} vừa được sinh viên khác giữ chỗ. Vui lòng chọn giường khác.`,
        { trangThai: g.trangThai },
      );
    }

    g.trangThai = 'TAM_GIU';
    g.maDonGiuCho = maDon;
    g.hanGiuCho = new Date(thoiDiem + THOI_GIAN_GIU_CHO_MS).toISOString();
    g.ngayCapNhat = new Date(thoiDiem).toISOString();
    luuDb();
    return g;
  }

  /**
   * Tạm giữ → Tạm giữ – chờ duyệt.
   *
   * "Dừng bộ đếm" trong đặc tả = XÓA hanGiuCho. Giường vẫn nằm ngoài quỹ khả
   * dụng (BR-01) nên chỗ vẫn được giữ cho sinh viên, chỉ khác là không còn bị
   * bộ quét thu hồi nữa — số phận của nó từ đây do khâu xét duyệt quyết định.
   */
  chot(maGiuong: string): Giuong {
    const g = this.timGiuong(maGiuong);

    if (g.trangThai !== 'TAM_GIU') {
      throw new LoiNghiepVu(
        'V-02-3',
        'Phiên giữ chỗ không còn hiệu lực, có thể đã hết hạn hoặc đã bị hủy. Vui lòng chọn lại giường.',
        { trangThai: g.trangThai },
      );
    }
    if (this.msConLai(g) <= 0) {
      throw new LoiNghiepVu('V-02-3', 'Thời gian giữ chỗ đã hết. Vui lòng chọn lại giường.');
    }

    g.trangThai = 'TAM_GIU_CHO_DUYET';
    g.hanGiuCho = undefined;
    g.ngayCapNhat = new Date().toISOString();
    luuDb();
    return g;
  }

  /** Trả giường về quỹ khả dụng. Idempotent: gọi lại trên giường đã trống không lỗi. */
  giaiPhong(maGiuong: string): Giuong {
    const g = this.timGiuong(maGiuong);
    if (!DANG_GIU.includes(g.trangThai)) return g;

    g.trangThai = 'TRONG';
    g.maDonGiuCho = undefined;
    g.hanGiuCho = undefined;
    g.ngayCapNhat = new Date().toISOString();
    luuDb();
    return g;
  }
}

export const giuChoService = new GiuChoMockService();
