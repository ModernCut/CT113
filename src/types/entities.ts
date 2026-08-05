/**
 * INTERFACE THỰC THỂ — ánh xạ 1-1 với CDM v2 (tài liệu 02_CDM_v2_DeXuat.md).
 *
 * QUY ƯỚC ĐẶT TÊN (đã chốt tại 01_PhanTich §7.3):
 *   - Interface: PascalCase tiếng Việt không dấu   -> SinhVien, DonDangKy
 *   - Thuộc tính: camelCase, BỎ tiền tố loại của CDM -> SV_HOTEN => hoTen
 *   - Trường tính toán được đánh dấu bằng comment CALC (không lưu trong DB)
 */

import type { DauVetThoiGian } from './common';
import type {
  GioiTinh, LoaiFileMinhChung, LyDoHoanTien, LyDoKetThucXepPhong, MucDoKyLuat, MucDoSuCo,
  PhanLoaiNamNu, PhuongThucThanhToan, TinhTrangThietBi, TrangThaiDon, TrangThaiDot,
  TrangThaiGiuong, TrangThaiHoaDon, TrangThaiHoanTien, TrangThaiHocVu, TrangThaiHopDong,
  TrangThaiPhieuThu, TrangThaiPhong, TrangThaiTaiKhoan, TrangThaiXepPhong,
  TrangThaiYeuCauSuaChua, VaiTro, HanhDongKiemToan,
} from '@/config/enums';

/* ═══════════════════════ CỤM A — HỌC VỤ ═══════════════════════ */

export interface DonViDaoTao extends DauVetThoiGian {
  maSo: string;
  ten: string;
}

export interface Nganh extends DauVetThoiGian {
  maSo: string;
  ten: string;
  maDonViDaoTao: string;
}

export interface KhoaHoc extends DauVetThoiGian {
  maSo: string;
  ten: string;
  namNhapHoc: number;
  namTotNghiepDuKien: number;
}

export interface Lop extends DauVetThoiGian {
  maSo: string;
  ten: string;
  maNganh: string;
  maKhoaHoc: string;
}

export interface NamHoc extends DauVetThoiGian {
  /** PK. VD NH-2025 */
  maSo: string;
  /** VD "2025-2026" */
  ten: string;
  namBatDau: number;
  namKetThuc: number;
  ngayBatDau: string;
  ngayKetThuc: string;
  /** Chỉ một năm học được đánh dấu là hiện tại tại một thời điểm. */
  laHienTai: boolean;
}

export interface HocKy extends DauVetThoiGian {
  maSo: string;
  ten: string;
  /** FK -> NamHoc. Trước đây là chuỗi tự do, đã chuẩn hóa thành khóa ngoại. */
  maNamHoc: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  /** BR-03: dùng trong công thức TongLePhi = DonGiaThang x SoThang. */
  soThang: number;
}

export interface NhomUuTien extends DauVetThoiGian {
  maSo: string;
  ten: string;
  /** BR-04: cộng vào DiemDoiTuongChinhSach. */
  diem: number;
  /** BR-03: tỷ lệ miễn giảm 0.0 - 1.0. */
  tyLeMienGiam: number;
  soTienMienGiamCoDinh: number;
  yeuCauMinhChung: boolean;
}

export interface SinhVien extends DauVetThoiGian {
  /** PK. Regex ^B\d{8}$ — VD B12345678 */
  maSo: string;
  hoTen: string;
  cccd: string;
  soDienThoai: string;
  email?: string;
  ngaySinh: string;
  /** BR-01: bắt buộc để đối chiếu với giới tính phục vụ của phòng. */
  gioiTinh: GioiTinh;
  diaChi: string;
  maLop: string;
  /** BR-00 điều kiện (1). */
  trangThaiHocVu: TrangThaiHocVu;
  /** BR-03, BR-04. */
  maNhomUuTien?: string;
  /** BR-04. */
  diemRenLuyen: number;
}

export interface KyLuat extends DauVetThoiGian {
  maSo: string;
  maSinhVien: string;
  mucDo: MucDoKyLuat;
  lyDo: string;
  ngayHieuLuc: string;
  ngayHetHieuLuc: string;
  maNguoiLap: string;
}

/* ═══════════════════════ CỤM B — HẠ TẦNG LƯU TRÚ ═══════════════════════ */

export interface KhuKtx extends DauVetThoiGian {
  maSo: string;
  ten: string;
  diaChi: string;
}

export interface DayNha extends DauVetThoiGian {
  maSo: string;
  ten: string;
  soTang: number;
  maKhuKtx: string;
  /** Nhân viên phụ trách dãy nhà. */
  maNhanVienPhuTrach?: string;
}

export interface LoaiPhong extends DauVetThoiGian {
  maSo: string;
  tenLoai: string;
  phanLoaiNamNu: PhanLoaiNamNu;
  sucChua: number;
}

export interface Phong extends DauVetThoiGian {
  /** PK. BR-08: [MaDayNha]-[Tang][SoPhong] — VD A1-101 */
  maSo: string;
  ten: string;
  maDayNha: string;
  maLoaiPhong: string;
  tang: number;
  soPhong: string;
  /** BR-08: sức chứa riêng của phòng, ghi đè LoaiPhong.sucChua. */
  sucChua: number;
  /** BR-01: đối chiếu với SinhVien.gioiTinh. */
  gioiTinhPhucVu: GioiTinh;
  tinhTrang: TrangThaiPhong;
}

/** BR-01: các số liệu quỹ chỗ — LUÔN tính lại tại thời điểm truy vấn, không cache. */
export interface ThongKeQuyCho {
  soGiuongThietKe: number;
  soGiuongDaCap: number;
  soGiuongDangTamGiu: number;
  soGiuongNgungKhaiThac: number;
  soChoKhaDung: number;
  soSinhVienDangO: number;
}

export type PhongCoThongKe = Phong & ThongKeQuyCho;

export interface Giuong extends DauVetThoiGian {
  /** PK. BR-08: [MaPhong]-G[STT] — VD A1-101-G03 */
  maGiuong: string;
  maPhong: string;
  stt: number;
  trangThai: TrangThaiGiuong;
  /** BR-02: đơn đang giữ chỗ. NULL khi TRONG / NGUNG_KHAI_THAC. */
  maDonGiuCho?: string;
  /** BR-02: thời điểm TUYỆT ĐỐI hết hạn giữ (không phải bộ đếm client). */
  hanGiuCho?: string;
  ghiChu?: string;
}

/* ═══════════════════════ CỤM C — ĐĂNG KÝ & XẾP PHÒNG ═══════════════════════ */

export interface DotDangKy extends DauVetThoiGian {
  maDot: string;
  maHocKy: string;
  tenDot: string;
  ngayMoDon: string;
  ngayDongDon: string;
  /** BR-00: tối đa 1 đợt DANG_MO trên mỗi học kỳ. */
  trangThai: TrangThaiDot;
  moTa?: string;
}

export interface DonDangKy extends DauVetThoiGian {
  maDon: string;
  maSinhVien: string;
  maDot: string;
  maGiuong?: string;

  trangThai: TrangThaiDon;
  /** BR-05: mốc tính hạn tự hủy 7 ngày. */
  thoiDiemVaoTrangThai: string;
  /** BR-04: tie-break khi bằng điểm ưu tiên. */
  thoiGianNop?: string;

  /** BR-04 — 3 thành phần điểm ưu tiên. */
  diemDoiTuongChinhSach: number;
  diemKhoangCachDiaLy: number;
  diemRenLuyen: number;
  /**
   * BR-04: tổng 3 thành phần trên. LƯU DƯ THỪA CÓ CHỦ ĐÍCH.
   *
   * Về lý thuyết đây là trường tính toán, nhưng có hai lý do để lưu:
   *   1. BR-04 yêu cầu hàng đợi duyệt sắp xếp theo điểm giảm dần — tầng sắp xếp
   *      chung chỉ làm việc được với trường đã lưu.
   *   2. Đơn là văn bản đóng băng tại thời điểm nộp; tổng điểm là một phần của
   *      hồ sơ đánh giá, không nên thay đổi khi công thức được sửa về sau.
   *
   * Bất biến: luôn đồng bộ qua tinhDiemUuTien(). Không gán tay ở bất kỳ đâu khác.
   */
  diemUuTien: number;
  /** BR-04: TRUE cho tới khi Ban quản lý hậu kiểm. */
  laDiemTamTinh: boolean;

  /** BR-03: ĐÓNG BĂNG giá tại thời điểm tạo đơn — thay đổi bảng giá sau đó không ảnh hưởng. */
  donGiaPhongThangSnapshot: number;
  soThangCuaHocKy: number;
  tienTheChanTaiSan: number;
  mienGiam: number;
  tongLePhi: number;

  /** BR-06. */
  maNguoiXuLy?: string;
  thoiDiemXuLy?: string;
  /** BR-06: tối thiểu 20 ký tự. */
  lyDoTuChoi?: string;
  noiDungCanBoSung?: string;
  hanBoSung?: string;
}

export interface MinhChung extends DauVetThoiGian {
  maMinhChung: string;
  maDon: string;
  tenFile: string;
  loaiFile: LoaiFileMinhChung;
  /** BR-04: <= 5MB. */
  kichThuocByte: number;
  duongDan: string;
  ngayTai: string;
}

export interface XepPhong extends DauVetThoiGian {
  maXepPhong: string;
  maSinhVien: string;
  /** Đổi từ maPhong (CDM v1) sang maGiuong — phòng suy ra từ giường. */
  maGiuong: string;
  maHocKy: string;
  maDon: string;
  /**
   * Hợp đồng bao bản ghi lưu trú này. Một hợp đồng bao NHIỀU XepPhong — sinh viên
   * chuyển phòng giữa kỳ thì hợp đồng không đổi, chỉ sinh bản ghi lưu trú mới.
   *
   * ĐÂY LÀ CHIỀU ĐÚNG ĐỂ TRA PHÒNG HIỆN TẠI: đi từ hợp đồng sang XepPhong còn hiệu
   * lực, KHÔNG đọc HopDong.maPhong (đó là ảnh chụp lúc ký). Xem ADR-001.
   */
  maHopDong?: string;
  /** Ngày bản ghi bắt đầu hiệu lực — thời điểm đơn được duyệt. */
  ngayVao: string;
  /** Ngày RỜI ĐI thực tế. NULL khi còn hiệu lực. */
  ngayRa?: string;
  trangThai: TrangThaiXepPhong;
  lyDoKetThuc?: LyDoKetThucXepPhong;

  /* ── P3 Bước 4: ghi nhận nhận phòng / trả phòng ──
   * Tách khỏi ngayVao/ngayRa vì hai cặp trường trả lời hai câu hỏi khác nhau:
   * ngayVao là mốc bản ghi có hiệu lực (lúc duyệt), còn thoiDiemNhanPhong là
   * lúc sinh viên thực sự tới nhận chìa khóa — có thể cách nhau nhiều ngày. */

  /** NULL khi chưa check-in. Đây là căn cứ chặn check-in hai lần. */
  thoiDiemNhanPhong?: string;
  /** Mã NGƯỜI DÙNG thực hiện check-in. */
  maNguoiNhanPhong?: string;
  ghiChuNhanPhong?: string;

  thoiDiemTraPhong?: string;
  maNguoiTraPhong?: string;
  ghiChuTraPhong?: string;
}

export interface HopDong extends DauVetThoiGian {
  /** PK. HD-[năm]-[STT 5 chữ số] — VD HD-2026-00042 */
  maHopDong: string;
  maSinhVien: string;
  /**
   * Phòng TẠI THỜI ĐIỂM KÝ — ảnh chụp lịch sử, KHÔNG đổi khi sinh viên chuyển phòng.
   *
   * Phòng hiện tại không được lưu ở đây mà luôn tính từ bản ghi XepPhong còn hiệu
   * lực của sinh viên. Đây là quy tắc kiến trúc chính thức: không tồn tại hai nguồn
   * sự thật cho cùng một dữ liệu. Xem ADR-001.
   */
  maPhong: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  ngayKy: string;
  trangThai: TrangThaiHopDong;
  ghiChu?: string;
  maDon?: string;
  maGiuongBanDau?: string;
}

/* ═══════════════════════ CỤM D — TÀI CHÍNH ═══════════════════════ */

export interface GiaPhong extends DauVetThoiGian {
  maGiaPhong: string;
  maLoaiPhong: string;
  /** BR-03: đơn giá theo THÁNG (đã chốt). */
  donGiaThang: number;
  /** BR-03: các khoảng của cùng một loại phòng KHÔNG được chồng lấn. */
  ngayHieuLuc: string;
  ngayHetHieuLuc?: string;
}

export interface PhieuThuPhong extends DauVetThoiGian {
  maSo: string;
  /** Đổi từ maXepPhong (CDM v1) sang maDon — thanh toán xảy ra TRƯỚC khi có xếp phòng (BR-05). */
  maDon: string;
  soTien: number;
  ngayThu: string;
  phuongThuc: PhuongThucThanhToan;
  maGiaoDich?: string;
  trangThai: TrangThaiPhieuThu;
}

export interface PhieuHoanTien extends DauVetThoiGian {
  maPhieuHoan: string;
  maDon: string;
  soTienGoc: number;
  /** BR-07: 100.000đ cố định, chỉ áp dụng khi SV tự hủy SAU khi đã duyệt. */
  phiHanhChinh: number;
  soTienHoan: number;
  lyDo: LyDoHoanTien;
  trangThai: TrangThaiHoanTien;
  soLanThuLai: number;
  ngayTao: string;
  ngayHoanThanh?: string;
}

export interface Thang extends DauVetThoiGian {
  maSo: string;
  thang: number;
  nam: number;
}

export interface HoaDon extends DauVetThoiGian {
  maSo: string;
  maPhong: string;
  maThang: string;
  ngayLap: string;
  hanThanhToan: string;
  tongTien: number;
  ngayThanhToan?: string;
  trangThai: TrangThaiHoaDon;
}

/** Chia đều hóa đơn phòng cho các SV đang ở (quyết định đã chốt). */
export interface ChiTietPhanBoHoaDon extends DauVetThoiGian {
  maPhanBo: string;
  maHoaDon: string;
  maSinhVien: string;
  soTienPhaiTra: number;
  trangThai: TrangThaiHoaDon;
}

/* ═══════════════════════ CỤM E — DỊCH VỤ & TIỆN ÍCH ═══════════════════════ */

export interface DichVu extends DauVetThoiGian {
  maSo: string;
  ten: string;
  donViTinh: string;
}

export interface GiaDichVu extends DauVetThoiGian {
  maSo: string;
  maDichVu: string;
  maThang: string;
  donGia: number;
  ngayHieuLuc: string;
  ngayHetHieuLuc?: string;
}

export interface DangKyDichVu extends DauVetThoiGian {
  maSo: string;
  maPhong: string;
  maDichVu: string;
  /** Số lượng ĐĂNG KÝ cố định hằng tháng (VD 2 xe máy). */
  soLuong: number;
  ngayDangKy: string;
}

export interface SuDungDichVu extends DauVetThoiGian {
  maSo: string;
  maDangKyDichVu: string;
  maHoaDon: string;
  /** Lượng THỰC DÙNG trong tháng của hóa đơn. */
  soLuong: number;
}

export interface ChiSoDienNuoc extends DauVetThoiGian {
  maSo: string;
  maPhong: string;
  maThang: string;
  chiSoDien: number;
  chiSoNuoc: number;
}

/* ═══════════════════════ CỤM F — TÀI SẢN & SỬA CHỮA ═══════════════════════ */

export interface LoaiThietBi extends DauVetThoiGian {
  maSo: string;
  ten: string;
  giaTri: number;
  donViTinh: string;
}

export interface ThietBi extends DauVetThoiGian {
  maSo: string;
  maLoaiThietBi: string;
  /**
   * Phòng đang lắp đặt. BỎ TRỐNG = thiết bị đang trong kho, chưa phân bổ.
   * Thực tế KTX nhập thiết bị về kho trước rồi mới cấp phát cho từng phòng.
   */
  maPhong?: string;
  ngayTrangBi: string;
  tinhTrang: TinhTrangThietBi;
  ghiChu?: string;
}

export interface YeuCauSuaChua extends DauVetThoiGian {
  maSo: string;
  maSinhVienBao: string;
  /** BẮT BUỘC — mọi sự cố đều xảy ra ở một phòng. */
  maPhong: string;
  /** TÙY CHỌN — cho phép báo sự cố không liên quan thiết bị (thấm trần, tắc cống). */
  maThietBi?: string;
  maNhanVienXuLy?: string;
  ngayYeuCau: string;
  moTaSuCo: string;
  mucDo: MucDoSuCo;
  trangThai: TrangThaiYeuCauSuaChua;
  ngayHoanThanh?: string;
  chiPhi?: number;
}

/* ═══════════════════════ CỤM G — NHÂN SỰ & HỆ THỐNG ═══════════════════════ */

export interface NhanVienQuanLy extends DauVetThoiGian {
  maSo: string;
  hoTen: string;
  chucVu: string;
  soDienThoai: string;
  email?: string;
}

export interface NguoiDung extends DauVetThoiGian {
  maSo: string;
  tenDangNhap: string;
  /** MOCK ONLY — môi trường thật phải hash phía server, KHÔNG BAO GIỜ lưu plaintext. */
  matKhau: string;
  hoTen: string;
  vaiTro: VaiTro;
  maSinhVien?: string;
  maNhanVien?: string;
  trangThai: TrangThaiTaiKhoan;
}

/** BR-09: bản ghi CHỈ ĐỌC — không có thao tác sửa/xóa ở bất kỳ tầng nào. */
export interface NhatKyKiemToan {
  maLog: string;
  thoiDiem: string;
  maNguoiDung: string;
  tenNguoiDung: string;
  hanhDong: HanhDongKiemToan;
  loaiDoiTuong: string;
  maDoiTuong: string;
  giaTriTruoc?: string;
  giaTriSau?: string;
  lyDo?: string;
}

export interface ThongBao extends DauVetThoiGian {
  maSo: string;
  maNguoiDung: string;
  tieuDe: string;
  noiDung: string;
  loai: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  daDoc: boolean;
  duongDan?: string;
}
