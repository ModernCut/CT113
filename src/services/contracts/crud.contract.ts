/**
 * HỢP ĐỒNG TẦNG DỊCH VỤ (SERVICE CONTRACT)
 *
 * ĐÂY LÀ ĐIỂM MẤU CHỐT CỦA KIẾN TRÚC.
 *
 * UI chỉ phụ thuộc vào các interface trong file này, không bao giờ phụ thuộc vào
 * mock hay axios. Khi có backend thật, chỉ cần viết một lớp cài đặt mới trong
 * services/http/ tuân thủ đúng interface này và đổi biến môi trường VITE_DATA_SOURCE.
 * KHÔNG cần sửa bất kỳ dòng nào trong src/features/.
 */

import type { KetQuaPhanTrang, ThamSoTruyVan } from '@/types';

export interface IReadService<T> {
  /** Lấy danh sách có tìm kiếm / lọc / sắp xếp / phân trang. */
  danhSach(thamSo?: ThamSoTruyVan): Promise<KetQuaPhanTrang<T>>;
  /** Lấy 1 bản ghi theo khóa chính. Trả về null nếu không tồn tại. */
  chiTiet(ma: string): Promise<T | null>;
  /** Lấy toàn bộ bản ghi — dùng cho dropdown, thống kê. Cẩn trọng với bảng lớn. */
  tatCa(): Promise<T[]>;
}

export interface IWriteService<T, TTao = Omit<T, 'ngayTao' | 'ngayCapNhat'>, TSua = Partial<TTao>> {
  taoMoi(duLieu: TTao): Promise<T>;
  capNhat(ma: string, duLieu: TSua): Promise<T>;
  /**
   * Xóa bản ghi.
   * BR-08: các thực thể danh mục đã phát sinh dữ liệu liên quan PHẢI bị chặn xóa
   * và ném LoiNghiepVu mã 'V-08-1' thay vì xóa thật.
   */
  xoa(ma: string): Promise<void>;
}

export interface ICrudService<T, TTao = Omit<T, 'ngayTao' | 'ngayCapNhat'>, TSua = Partial<TTao>>
  extends IReadService<T>, IWriteService<T, TTao, TSua> {}
