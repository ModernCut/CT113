/**
 * THAM SỐ VẬN HÀNH — tương ứng thực thể CAUHINH_HETHONG trong CDM v2 (§3.11).
 *
 * Chủ đích thiết kế: tách tham số nghiệp vụ ra khỏi mã nguồn.
 * Khi có backend, các giá trị này được nạp từ API thay vì hằng số ở đây.
 */
export const CAU_HINH = {
  /** BR-02: thời gian giữ chỗ giường trước khi tự giải phóng. */
  THOI_GIAN_GIU_CHO_PHUT: 10,
  /** BR-05: đơn ở "Chờ duyệt" quá số ngày này sẽ bị hệ thống tự hủy. */
  HAN_TU_HUY_DON_NGAY: 7,
  /** BR-07: SLA hoàn tiền. */
  SLA_HOAN_TIEN_NGAY_LAM_VIEC: 7,
  /** BR-07: phí hành chính, số tiền CỐ ĐỊNH (không tính %). */
  PHI_HANH_CHINH: 100_000,
  /** BR-06: độ dài tối thiểu của lý do từ chối đơn. */
  DO_DAI_TOI_THIEU_LY_DO_TU_CHOI: 20,
  /** BR-04: số file minh chứng tối đa trên mỗi đơn. */
  SO_FILE_MINH_CHUNG_TOI_DA: 5,
  /** BR-04: kích thước tối đa mỗi file minh chứng. */
  KICH_THUOC_FILE_TOI_DA_MB: 5,
  /** BR-03: lệ phí được làm tròn LÊN theo bội số này. */
  LAM_TRON_LE_PHI: 1_000,
  /** BR-03: tiền thế chân tài sản, thu một lần theo học kỳ. */
  TIEN_THE_CHAN_TAI_SAN: 300_000,
  /** Hợp đồng còn <= số ngày này được coi là "Sắp hết hạn". */
  NGUONG_SAP_HET_HAN_NGAY: 30,
} as const;

export const KICH_THUOC_FILE_TOI_DA_BYTE = CAU_HINH.KICH_THUOC_FILE_TOI_DA_MB * 1024 * 1024;

/**
 * BR-02 — THỜI GIAN GIỮ CHỖ, TÍNH BẰNG GIÂY.
 *
 * ►►► ĐỔI ĐÚNG MỘT DÒNG DƯỚI ĐÂY ĐỂ DEMO NHANH ◄◄◄
 *   null → dùng đúng tham số nghiệp vụ (10 phút = 600 giây)
 *   60   → 1 phút
 *   30   → 30 giây
 *
 * Vì sao tách khỏi CAU_HINH.THOI_GIAN_GIU_CHO_PHUT: giá trị trong CAU_HINH là
 * THAM SỐ NGHIỆP VỤ (khi có backend sẽ nạp từ API), còn biến dưới đây là công
 * tắc phục vụ trình diễn. Trộn hai thứ vào nhau sẽ khiến lúc bàn giao không
 * biết con số nào mới là quy định thật.
 */
const GIU_CHO_DEMO_GIAY: number | null = null;

/** Thời hạn giữ chỗ thực tế đang áp dụng (giây). */
export const THOI_GIAN_GIU_CHO_GIAY = GIU_CHO_DEMO_GIAY ?? CAU_HINH.THOI_GIAN_GIU_CHO_PHUT * 60;

export const THOI_GIAN_GIU_CHO_MS = THOI_GIAN_GIU_CHO_GIAY * 1000;

/**
 * Ngưỡng chuyển đồng hồ đếm ngược sang trạng thái cảnh báo.
 * Co theo thời hạn thật để khi demo 30 giây, cảnh báo không bật ngay từ giây đầu.
 */
export const NGUONG_CANH_BAO_GIU_CHO_MS =
  Math.min(60, Math.max(5, Math.floor(THOI_GIAN_GIU_CHO_GIAY / 3))) * 1000;

/** Mã đơn đăng ký: DON-[năm]-[STT 5 chữ số]. VD DON-2026-00042 */
export function sinhMaDon(nam: number, stt: number): string {
  return `DON-${nam}-${String(stt).padStart(5, '0')}`;
}

/** BR-04: các phần mở rộng file minh chứng được chấp nhận. */
export const PHAN_MO_RONG_MINH_CHUNG_HOP_LE = ['.jpg', '.jpeg', '.png', '.pdf'] as const;

/** Định dạng mã số sinh viên: chữ B + 8 chữ số. VD B12345678 */
export const REGEX_MSSV = /^B\d{8}$/;
export const REGEX_CCCD = /^\d{12}$/;
export const REGEX_SDT = /^0[35789]\d{8}$/;

/** Tùy chọn số dòng mỗi trang cho DataTable. */
export const TUY_CHON_SO_DONG = [10, 20, 50, 100] as const;
export const SO_DONG_MAC_DINH = 10;

/** Khóa lưu trữ localStorage. */
export const STORAGE_KEY = {
  DB: 'ktx.db.v1',
  AUTH: 'ktx.auth.v1',
  THEME: 'ktx.theme',
} as const;

/**
 * BR-08: quy tắc sinh mã.
 * MaPhong  = [MaDayNha]-[Tang][SoPhong]   VD: A1-101, B2-305
 * MaGiuong = [MaPhong]-G[STT 2 chữ số]    VD: A1-101-G03
 */
export function sinhMaPhong(maDayNha: string, tang: number, soPhong: string): string {
  return `${maDayNha}-${tang}${soPhong}`;
}
export function sinhMaGiuong(maPhong: string, stt: number): string {
  return `${maPhong}-G${String(stt).padStart(2, '0')}`;
}


/**
 * BR-04: DiemUuTien = DiemDoiTuongChinhSach + DiemKhoangCachDiaLy + DiemRenLuyen.
 *
 * Hàm DUY NHẤT được phép tính tổng điểm ưu tiên. Mọi nơi tạo hoặc sửa đơn
 * đều phải gọi qua đây để trường lưu dư thừa không bao giờ lệch khỏi 3 thành phần.
 */
export function tinhDiemUuTien(d: {
  diemDoiTuongChinhSach: number;
  diemKhoangCachDiaLy: number;
  diemRenLuyen: number;
}): number {
  return d.diemDoiTuongChinhSach + d.diemKhoangCachDiaLy + d.diemRenLuyen;
}

/**
 * BR-03: TongLePhi = ceil1000(DonGiaThang x SoThang + TheChan - MienGiam).
 * Tách thành hàm riêng để công thức chỉ tồn tại ở đúng một chỗ trong mã nguồn.
 */
export function tinhTongLePhi(d: {
  donGiaPhongThangSnapshot: number;
  soThangCuaHocKy: number;
  tienTheChanTaiSan: number;
  mienGiam: number;
}): number {
  const tho = d.donGiaPhongThangSnapshot * d.soThangCuaHocKy + d.tienTheChanTaiSan - d.mienGiam;
  return Math.ceil(Math.max(0, tho) / CAU_HINH.LAM_TRON_LE_PHI) * CAU_HINH.LAM_TRON_LE_PHI;
}
