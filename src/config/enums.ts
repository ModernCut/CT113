/**
 * ENUM NGHIỆP VỤ — nguồn sự thật duy nhất cho toàn bộ ứng dụng.
 *
 * Tài liệu gốc: 03_TuDienDuLieu_va_Enum.md (Phần A).
 * Mọi giá trị đều truy vết được về Business Rules BR-00..BR-09.
 *
 * QUY ƯỚC: mỗi enum đi kèm một bảng META chứa nhãn tiếng Việt + biến thể badge,
 * để UI không bao giờ phải hard-code chuỗi hiển thị.
 */

export type BadgeVariant =
  | 'default' | 'secondary' | 'destructive' | 'outline'
  | 'success' | 'warning' | 'info' | 'muted';

export interface EnumMeta {
  label: string;
  variant: BadgeVariant;
}

/** Helper: sinh danh sách option cho Select/Filter từ bảng META. */
export function toOptions<T extends string>(meta: Record<T, EnumMeta>) {
  return (Object.keys(meta) as T[]).map((value) => ({ value, label: meta[value].label }));
}

/* ─────────────────────────── A1. Trạng thái đơn đăng ký (BR-05) ─────────────────────────── */

export const TrangThaiDon = {
  NHAP: 'NHAP',
  CHO_THANH_TOAN: 'CHO_THANH_TOAN',
  CHO_DUYET: 'CHO_DUYET',
  YEU_CAU_BO_SUNG: 'YEU_CAU_BO_SUNG',
  DA_DUYET: 'DA_DUYET',
  DA_CAP_GIUONG: 'DA_CAP_GIUONG',
  BI_TU_CHOI: 'BI_TU_CHOI',
  DA_HUY: 'DA_HUY',
} as const;
export type TrangThaiDon = (typeof TrangThaiDon)[keyof typeof TrangThaiDon];

export const TRANG_THAI_DON_META: Record<TrangThaiDon, EnumMeta> = {
  NHAP: { label: 'Nháp', variant: 'muted' },
  CHO_THANH_TOAN: { label: 'Chờ thanh toán', variant: 'warning' },
  CHO_DUYET: { label: 'Chờ duyệt', variant: 'info' },
  YEU_CAU_BO_SUNG: { label: 'Yêu cầu bổ sung', variant: 'warning' },
  DA_DUYET: { label: 'Đã duyệt', variant: 'success' },
  DA_CAP_GIUONG: { label: 'Đã cấp giường', variant: 'success' },
  BI_TU_CHOI: { label: 'Bị từ chối', variant: 'destructive' },
  DA_HUY: { label: 'Đã hủy', variant: 'secondary' },
};

/**
 * BR-05: chuyển trạng thái đơn là MỘT CHIỀU và chỉ theo bảng dưới đây.
 * Mọi chuyển tiếp ngoài bảng phải bị từ chối và ghi NHATKY_KIEMTOAN (BR-09).
 */
export const CHUYEN_TRANG_THAI_DON_HOP_LE: Record<TrangThaiDon, TrangThaiDon[]> = {
  NHAP: ['CHO_THANH_TOAN', 'DA_HUY'],
  CHO_THANH_TOAN: ['CHO_DUYET', 'DA_HUY'],
  CHO_DUYET: ['DA_DUYET', 'BI_TU_CHOI', 'YEU_CAU_BO_SUNG', 'DA_HUY'],
  YEU_CAU_BO_SUNG: ['CHO_DUYET', 'DA_HUY'],
  DA_DUYET: ['DA_CAP_GIUONG'],
  DA_CAP_GIUONG: [],
  BI_TU_CHOI: [],
  DA_HUY: [],
};

export function laChuyenTrangThaiHopLe(tu: TrangThaiDon, den: TrangThaiDon): boolean {
  return CHUYEN_TRANG_THAI_DON_HOP_LE[tu].includes(den);
}

/**
 * TRẠNG THÁI HỒ SƠ ĐỂ HIỂN THỊ — trường TÍNH TOÁN, không lưu trong DB.
 *
 * Bằng đúng TrangThaiDon cộng thêm "Hết hạn". Lý do không lưu thành trạng thái
 * thật: BR-05 nói đơn ở "Chờ duyệt" quá HAN_TU_HUY_DON_NGAY ngày sẽ bị hệ thống
 * tự hủy — tức "hết hạn" là hệ quả của việc SO SÁNH THỜI GIAN, không phải một
 * quyết định của ai. Lưu nó vào DB sẽ cần người bấm nút đúng thời khắc, y hệt
 * bài toán đã gặp với TrangThaiDotHienThi.
 *
 * Hết hạn KHÔNG chặn nhân viên xử lý đơn — nó chỉ là cảnh báo rằng hồ sơ đã quá
 * hạn xử lý. Việc tự động hủy kèm hoàn tiền thuộc BR-07, sẽ làm ở phase P4.
 */
export const TrangThaiHoSoHienThi = {
  ...TrangThaiDon,
  HET_HAN: 'HET_HAN',
} as const;
export type TrangThaiHoSoHienThi = (typeof TrangThaiHoSoHienThi)[keyof typeof TrangThaiHoSoHienThi];

export const TRANG_THAI_HO_SO_HIEN_THI_META: Record<TrangThaiHoSoHienThi, EnumMeta> = {
  ...TRANG_THAI_DON_META,
  HET_HAN: { label: 'Hết hạn xử lý', variant: 'destructive' },
};

/** Chỉ hồ sơ đang chờ người xử lý mới có khái niệm "quá hạn". */
const TRANG_THAI_DON_CHO_XU_LY: TrangThaiDon[] = ['CHO_DUYET', 'YEU_CAU_BO_SUNG'];

/**
 * Suy ra trạng thái hiển thị của hồ sơ tại một thời điểm.
 *
 * `soNgayQuaHan` lấy từ CAU_HINH.HAN_TU_HUY_DON_NGAY — truyền vào thay vì import
 * để file enum không phụ thuộc ngược lên file cấu hình tham số.
 */
export function tinhTrangThaiHoSo(
  don: { trangThai: TrangThaiDon; thoiDiemVaoTrangThai: string },
  soNgayQuaHan: number,
  thoiDiem: Date = new Date(),
): TrangThaiHoSoHienThi {
  if (!TRANG_THAI_DON_CHO_XU_LY.includes(don.trangThai)) return don.trangThai;

  const soNgayDaCho =
    (thoiDiem.getTime() - new Date(don.thoiDiemVaoTrangThai).getTime()) / 86_400_000;
  return soNgayDaCho > soNgayQuaHan ? 'HET_HAN' : don.trangThai;
}

/* ─────────────────────────── A2. Trạng thái giường (BR-02, BR-08) ─────────────────────────── */

export const TrangThaiGiuong = {
  TRONG: 'TRONG',
  TAM_GIU: 'TAM_GIU',
  TAM_GIU_CHO_DUYET: 'TAM_GIU_CHO_DUYET',
  DA_CAP: 'DA_CAP',
  NGUNG_KHAI_THAC: 'NGUNG_KHAI_THAC',
} as const;
export type TrangThaiGiuong = (typeof TrangThaiGiuong)[keyof typeof TrangThaiGiuong];

export const TRANG_THAI_GIUONG_META: Record<TrangThaiGiuong, EnumMeta> = {
  TRONG: { label: 'Trống', variant: 'success' },
  TAM_GIU: { label: 'Tạm giữ', variant: 'warning' },
  TAM_GIU_CHO_DUYET: { label: 'Tạm giữ – chờ duyệt', variant: 'warning' },
  DA_CAP: { label: 'Đã cấp', variant: 'info' },
  NGUNG_KHAI_THAC: { label: 'Ngừng khai thác', variant: 'muted' },
};

/** BR-01: các trạng thái KHÔNG tính vào quỹ chỗ khả dụng. */
export const TRANG_THAI_GIUONG_CHIEM_CHO: TrangThaiGiuong[] = [
  'TAM_GIU', 'TAM_GIU_CHO_DUYET', 'DA_CAP', 'NGUNG_KHAI_THAC',
];

/* ─────────────────────────── A3. Trạng thái phòng (BR-08) ─────────────────────────── */

export const TrangThaiPhong = {
  DANG_KHAI_THAC: 'DANG_KHAI_THAC',
  DANG_SUA_CHUA: 'DANG_SUA_CHUA',
  NGUNG_KHAI_THAC: 'NGUNG_KHAI_THAC',
} as const;
export type TrangThaiPhong = (typeof TrangThaiPhong)[keyof typeof TrangThaiPhong];

export const TRANG_THAI_PHONG_META: Record<TrangThaiPhong, EnumMeta> = {
  DANG_KHAI_THAC: { label: 'Đang khai thác', variant: 'success' },
  DANG_SUA_CHUA: { label: 'Đang sửa chữa', variant: 'warning' },
  NGUNG_KHAI_THAC: { label: 'Ngừng khai thác', variant: 'muted' },
};

/**
 * MỨC ĐỘ LẤP ĐẦY CỦA PHÒNG — trường TÍNH TOÁN, không lưu trong DB.
 *
 * Suy ra từ SoChoKhaDung (BR-01) để sinh viên nhìn màu là biết còn cơ hội hay
 * không, thay vì phải tự so hai con số. Ngưỡng đặt ở đây để màn hình chọn phòng
 * và mọi báo cáo về sau dùng chung một định nghĩa "sắp đầy".
 */
export const MucDoLapDay = {
  CON_NHIEU: 'CON_NHIEU',
  SAP_DAY: 'SAP_DAY',
  DAY: 'DAY',
} as const;
export type MucDoLapDay = (typeof MucDoLapDay)[keyof typeof MucDoLapDay];

export const MUC_DO_LAP_DAY_META: Record<MucDoLapDay, EnumMeta> = {
  CON_NHIEU: { label: 'Còn chỗ', variant: 'success' },
  SAP_DAY: { label: 'Sắp đầy', variant: 'warning' },
  DAY: { label: 'Đã đầy', variant: 'destructive' },
};

/** Tỷ lệ chỗ trống còn lại từ mức này trở xuống thì coi là "Sắp đầy". */
export const NGUONG_SAP_DAY = 0.25;

export function tinhMucDoLapDay(soChoKhaDung: number, soGiuongThietKe: number): MucDoLapDay {
  if (soChoKhaDung <= 0) return 'DAY';
  if (soGiuongThietKe > 0 && soChoKhaDung / soGiuongThietKe <= NGUONG_SAP_DAY) return 'SAP_DAY';
  return 'CON_NHIEU';
}

/* ─────────────────────────── A4. Trạng thái xếp phòng ─────────────────────────── */

export const TrangThaiXepPhong = {
  /**
   * Đã được duyệt và giữ giường, nhưng sinh viên CHƯA tới nhận phòng.
   *
   * Bổ sung so với CDM v2 §A4 (quyết định P3 Bước 4): thiếu trạng thái này thì
   * "Đang ở" mang hai nghĩa lẫn lộn — vừa là "đã được cấp chỗ", vừa là "thực sự
   * có mặt trong phòng" — và danh sách sinh viên đang lưu trú sẽ đếm cả những
   * người chưa từng đặt chân tới ký túc xá.
   */
  CHO_NHAN_PHONG: 'CHO_NHAN_PHONG',
  DANG_O: 'DANG_O',
  DA_TRA_PHONG: 'DA_TRA_PHONG',
  DA_CHUYEN_PHONG: 'DA_CHUYEN_PHONG',
} as const;
export type TrangThaiXepPhong = (typeof TrangThaiXepPhong)[keyof typeof TrangThaiXepPhong];

export const TRANG_THAI_XEP_PHONG_META: Record<TrangThaiXepPhong, EnumMeta> = {
  CHO_NHAN_PHONG: { label: 'Chờ nhận phòng', variant: 'warning' },
  DANG_O: { label: 'Đang ở', variant: 'success' },
  DA_TRA_PHONG: { label: 'Đã trả phòng', variant: 'secondary' },
  DA_CHUYEN_PHONG: { label: 'Đã chuyển phòng', variant: 'info' },
};

/**
 * Máy trạng thái lưu trú — một chiều, cùng tinh thần BR-05.
 *
 *   Chờ nhận phòng ─[check-in]→ Đang ở ─[check-out]→ Đã trả phòng
 *          │                      │
 *          │                      └─[chuyển phòng]→ Đã chuyển phòng (sinh bản ghi mới)
 *          └─[trả chỗ trước khi nhận]→ Đã trả phòng
 */
export const CHUYEN_TRANG_THAI_XEP_PHONG_HOP_LE: Record<TrangThaiXepPhong, TrangThaiXepPhong[]> = {
  CHO_NHAN_PHONG: ['DANG_O', 'DA_TRA_PHONG'],
  DANG_O: ['DA_TRA_PHONG', 'DA_CHUYEN_PHONG'],
  DA_TRA_PHONG: [],
  DA_CHUYEN_PHONG: [],
};

export function laChuyenTrangThaiXepPhongHopLe(
  tu: TrangThaiXepPhong,
  den: TrangThaiXepPhong,
): boolean {
  return CHUYEN_TRANG_THAI_XEP_PHONG_HOP_LE[tu].includes(den);
}

/** Bản ghi xếp phòng còn hiệu lực — sinh viên vẫn đang chiếm giường. */
export const TRANG_THAI_XEP_PHONG_CON_HIEU_LUC: TrangThaiXepPhong[] = [
  'CHO_NHAN_PHONG', 'DANG_O',
];

export const LyDoKetThucXepPhong = {
  HET_HOC_KY: 'HET_HOC_KY',
  TU_NGUYEN_TRA: 'TU_NGUYEN_TRA',
  CHUYEN_PHONG: 'CHUYEN_PHONG',
  BI_KY_LUAT: 'BI_KY_LUAT',
} as const;
export type LyDoKetThucXepPhong = (typeof LyDoKetThucXepPhong)[keyof typeof LyDoKetThucXepPhong];

export const LY_DO_KET_THUC_META: Record<LyDoKetThucXepPhong, EnumMeta> = {
  HET_HOC_KY: { label: 'Hết học kỳ', variant: 'secondary' },
  TU_NGUYEN_TRA: { label: 'Tự nguyện trả', variant: 'secondary' },
  CHUYEN_PHONG: { label: 'Chuyển phòng', variant: 'info' },
  BI_KY_LUAT: { label: 'Bị kỷ luật', variant: 'destructive' },
};

/* ─────────────────────────── A5–A7. Tài chính ─────────────────────────── */

export const TrangThaiHoaDon = {
  NHAP: 'NHAP',
  CHUA_THANH_TOAN: 'CHUA_THANH_TOAN',
  DA_THANH_TOAN: 'DA_THANH_TOAN',
  QUA_HAN: 'QUA_HAN',
  DA_HUY: 'DA_HUY',
} as const;
export type TrangThaiHoaDon = (typeof TrangThaiHoaDon)[keyof typeof TrangThaiHoaDon];

export const TRANG_THAI_HOA_DON_META: Record<TrangThaiHoaDon, EnumMeta> = {
  NHAP: { label: 'Nháp', variant: 'muted' },
  CHUA_THANH_TOAN: { label: 'Chưa thanh toán', variant: 'warning' },
  DA_THANH_TOAN: { label: 'Đã thanh toán', variant: 'success' },
  QUA_HAN: { label: 'Quá hạn', variant: 'destructive' },
  DA_HUY: { label: 'Đã hủy', variant: 'secondary' },
};

export const TrangThaiPhieuThu = {
  CHO_XU_LY: 'CHO_XU_LY',
  THANH_CONG: 'THANH_CONG',
  THAT_BAI: 'THAT_BAI',
  DA_HOAN_TIEN: 'DA_HOAN_TIEN',
} as const;
export type TrangThaiPhieuThu = (typeof TrangThaiPhieuThu)[keyof typeof TrangThaiPhieuThu];

export const TRANG_THAI_PHIEU_THU_META: Record<TrangThaiPhieuThu, EnumMeta> = {
  CHO_XU_LY: { label: 'Chờ xử lý', variant: 'warning' },
  THANH_CONG: { label: 'Thành công', variant: 'success' },
  THAT_BAI: { label: 'Thất bại', variant: 'destructive' },
  DA_HOAN_TIEN: { label: 'Đã hoàn tiền', variant: 'info' },
};

export const TrangThaiHoanTien = {
  CHO_XU_LY: 'CHO_XU_LY',
  DANG_XU_LY: 'DANG_XU_LY',
  THANH_CONG: 'THANH_CONG',
  THAT_BAI_CHO_THU_LAI: 'THAT_BAI_CHO_THU_LAI',
} as const;
export type TrangThaiHoanTien = (typeof TrangThaiHoanTien)[keyof typeof TrangThaiHoanTien];

export const TRANG_THAI_HOAN_TIEN_META: Record<TrangThaiHoanTien, EnumMeta> = {
  CHO_XU_LY: { label: 'Chờ xử lý', variant: 'warning' },
  DANG_XU_LY: { label: 'Đang xử lý', variant: 'info' },
  THANH_CONG: { label: 'Hoàn tất', variant: 'success' },
  THAT_BAI_CHO_THU_LAI: { label: 'Thất bại – chờ thử lại', variant: 'destructive' },
};

/** BR-07: lý do phát sinh hoàn tiền, quyết định có trừ phí hành chính hay không. */
export const LyDoHoanTien = {
  BI_TU_CHOI: 'BI_TU_CHOI',
  HE_THONG_TU_HUY: 'HE_THONG_TU_HUY',
  SV_TU_HUY_CHO_DUYET: 'SV_TU_HUY_CHO_DUYET',
  SV_TU_HUY_SAU_DUYET: 'SV_TU_HUY_SAU_DUYET',
} as const;
export type LyDoHoanTien = (typeof LyDoHoanTien)[keyof typeof LyDoHoanTien];

export const LY_DO_HOAN_TIEN_META: Record<LyDoHoanTien, EnumMeta> = {
  BI_TU_CHOI: { label: 'Đơn bị từ chối', variant: 'destructive' },
  HE_THONG_TU_HUY: { label: 'Hệ thống tự hủy', variant: 'secondary' },
  SV_TU_HUY_CHO_DUYET: { label: 'SV hủy khi chờ duyệt', variant: 'secondary' },
  SV_TU_HUY_SAU_DUYET: { label: 'SV hủy sau khi duyệt', variant: 'warning' },
};

/** BR-07: chỉ trường hợp SV tự hủy SAU khi đã duyệt mới bị trừ phí hành chính. */
export const LY_DO_HOAN_TIEN_TRU_PHI: LyDoHoanTien[] = ['SV_TU_HUY_SAU_DUYET'];

export const PhuongThucThanhToan = {
  CHUYEN_KHOAN: 'CHUYEN_KHOAN',
  VI_DIEN_TU: 'VI_DIEN_TU',
  TIEN_MAT: 'TIEN_MAT',
} as const;
export type PhuongThucThanhToan = (typeof PhuongThucThanhToan)[keyof typeof PhuongThucThanhToan];

export const PHUONG_THUC_THANH_TOAN_META: Record<PhuongThucThanhToan, EnumMeta> = {
  CHUYEN_KHOAN: { label: 'Chuyển khoản', variant: 'info' },
  VI_DIEN_TU: { label: 'Ví điện tử', variant: 'info' },
  TIEN_MAT: { label: 'Tiền mặt', variant: 'secondary' },
};

/* ─────────────────────────── A8–A9. Tài sản & Sửa chữa ─────────────────────────── */

export const TrangThaiYeuCauSuaChua = {
  MOI_TAO: 'MOI_TAO',
  DA_TIEP_NHAN: 'DA_TIEP_NHAN',
  DANG_XU_LY: 'DANG_XU_LY',
  HOAN_THANH: 'HOAN_THANH',
  TU_CHOI: 'TU_CHOI',
} as const;
export type TrangThaiYeuCauSuaChua = (typeof TrangThaiYeuCauSuaChua)[keyof typeof TrangThaiYeuCauSuaChua];

export const TRANG_THAI_YCSC_META: Record<TrangThaiYeuCauSuaChua, EnumMeta> = {
  MOI_TAO: { label: 'Mới tạo', variant: 'info' },
  DA_TIEP_NHAN: { label: 'Đã tiếp nhận', variant: 'default' },
  DANG_XU_LY: { label: 'Đang xử lý', variant: 'warning' },
  HOAN_THANH: { label: 'Hoàn thành', variant: 'success' },
  TU_CHOI: { label: 'Từ chối', variant: 'destructive' },
};

/**
 * Chuyển trạng thái yêu cầu sửa chữa — một chiều, chỉ theo bảng dưới đây.
 * Thiết kế theo tinh thần BR-05 (máy trạng thái đơn đăng ký) để đảm bảo
 * tính nhất quán trong toàn hệ thống.
 */
export const CHUYEN_TRANG_THAI_YCSC_HOP_LE: Record<TrangThaiYeuCauSuaChua, TrangThaiYeuCauSuaChua[]> = {
  MOI_TAO: ['DA_TIEP_NHAN', 'TU_CHOI'],
  DA_TIEP_NHAN: ['DANG_XU_LY', 'TU_CHOI'],
  DANG_XU_LY: ['HOAN_THANH', 'TU_CHOI'],
  HOAN_THANH: [],
  TU_CHOI: [],
};

export function laChuyenTrangThaiYcscHopLe(
  tu: TrangThaiYeuCauSuaChua,
  den: TrangThaiYeuCauSuaChua,
): boolean {
  return CHUYEN_TRANG_THAI_YCSC_HOP_LE[tu].includes(den);
}

/** Trạng thái kết thúc — không cho phép sửa nội dung yêu cầu nữa. */
export const TRANG_THAI_YCSC_KET_THUC: TrangThaiYeuCauSuaChua[] = ['HOAN_THANH', 'TU_CHOI'];

export const MucDoSuCo = {
  THAP: 'THAP', TRUNG_BINH: 'TRUNG_BINH', CAO: 'CAO', KHAN_CAP: 'KHAN_CAP',
} as const;
export type MucDoSuCo = (typeof MucDoSuCo)[keyof typeof MucDoSuCo];

export const MUC_DO_SU_CO_META: Record<MucDoSuCo, EnumMeta> = {
  THAP: { label: 'Thấp', variant: 'secondary' },
  TRUNG_BINH: { label: 'Trung bình', variant: 'info' },
  CAO: { label: 'Cao', variant: 'warning' },
  KHAN_CAP: { label: 'Khẩn cấp', variant: 'destructive' },
};

export const TinhTrangThietBi = {
  TOT: 'TOT', DANG_HONG: 'DANG_HONG', DANG_SUA: 'DANG_SUA', DA_THANH_LY: 'DA_THANH_LY',
} as const;
export type TinhTrangThietBi = (typeof TinhTrangThietBi)[keyof typeof TinhTrangThietBi];

export const TINH_TRANG_THIET_BI_META: Record<TinhTrangThietBi, EnumMeta> = {
  TOT: { label: 'Tốt', variant: 'success' },
  DANG_HONG: { label: 'Đang hỏng', variant: 'destructive' },
  DANG_SUA: { label: 'Đang sửa', variant: 'warning' },
  DA_THANH_LY: { label: 'Đã thanh lý', variant: 'muted' },
};

/* ─────────────────────────── A10–A13. Sinh viên, Đợt, Vai trò, Kỷ luật ─────────────────────────── */

export const TrangThaiHocVu = {
  DANG_HOC: 'DANG_HOC',
  BAO_LUU: 'BAO_LUU',
  DINH_CHI: 'DINH_CHI',
  THOI_HOC: 'THOI_HOC',
  DA_TOT_NGHIEP: 'DA_TOT_NGHIEP',
} as const;
export type TrangThaiHocVu = (typeof TrangThaiHocVu)[keyof typeof TrangThaiHocVu];

export const TRANG_THAI_HOC_VU_META: Record<TrangThaiHocVu, EnumMeta> = {
  DANG_HOC: { label: 'Đang học', variant: 'success' },
  BAO_LUU: { label: 'Bảo lưu', variant: 'warning' },
  DINH_CHI: { label: 'Đình chỉ', variant: 'destructive' },
  THOI_HOC: { label: 'Thôi học', variant: 'destructive' },
  DA_TOT_NGHIEP: { label: 'Đã tốt nghiệp', variant: 'secondary' },
};

/** BR-00 điều kiện (1): chỉ trạng thái này mới được tạo đơn. */
export const TRANG_THAI_HOC_VU_DUOC_DANG_KY: TrangThaiHocVu[] = ['DANG_HOC'];

export const TrangThaiDot = {
  NHAP: 'NHAP', DANG_MO: 'DANG_MO', DA_DONG: 'DA_DONG',
} as const;
export type TrangThaiDot = (typeof TrangThaiDot)[keyof typeof TrangThaiDot];

export const TRANG_THAI_DOT_META: Record<TrangThaiDot, EnumMeta> = {
  NHAP: { label: 'Nháp', variant: 'muted' },
  DANG_MO: { label: 'Đang mở', variant: 'success' },
  DA_DONG: { label: 'Đã đóng', variant: 'secondary' },
};

/**
 * TRẠNG THÁI ĐỢT ĐĂNG KÝ ĐỂ HIỂN THỊ — trường TÍNH TOÁN, không lưu trong DB.
 *
 * Lý do tách khỏi TrangThaiDot: BR-00 quy định điều kiện nhận đơn gồm HAI vế
 * độc lập — đợt phải ở trạng thái "Đang mở" (quyết định của quản trị viên) VÀ
 * thời điểm hiện tại phải nằm trong [NgayMoDon, NgayDongDon]. Nếu lưu "Sắp mở"
 * thành một trạng thái riêng thì phải có người bấm nút đúng thời khắc mở đợt.
 */
export const TrangThaiDotHienThi = {
  NHAP: 'NHAP',
  SAP_MO: 'SAP_MO',
  DANG_NHAN_DON: 'DANG_NHAN_DON',
  HET_HAN: 'HET_HAN',
  DA_DONG: 'DA_DONG',
} as const;
export type TrangThaiDotHienThi = (typeof TrangThaiDotHienThi)[keyof typeof TrangThaiDotHienThi];

export const TRANG_THAI_DOT_HIEN_THI_META: Record<TrangThaiDotHienThi, EnumMeta> = {
  NHAP: { label: 'Nháp', variant: 'muted' },
  SAP_MO: { label: 'Sắp mở', variant: 'info' },
  DANG_NHAN_DON: { label: 'Đang nhận đơn', variant: 'success' },
  HET_HAN: { label: 'Hết hạn', variant: 'warning' },
  DA_DONG: { label: 'Đã đóng', variant: 'secondary' },
};

/**
 * Suy ra trạng thái hiển thị của đợt tại một thời điểm.
 * Đây là hàm DUY NHẤT được phép quyết định "đợt có đang nhận đơn hay không" —
 * mọi nơi khác trong hệ thống phải gọi qua đây để không bị lệch logic.
 */
export function tinhTrangThaiDot(
  dot: { trangThai: TrangThaiDot; ngayMoDon: string; ngayDongDon: string },
  thoiDiem: Date = new Date(),
): TrangThaiDotHienThi {
  if (dot.trangThai === 'NHAP') return 'NHAP';
  if (dot.trangThai === 'DA_DONG') return 'DA_DONG';
  const now = thoiDiem.getTime();
  if (now < new Date(dot.ngayMoDon).getTime()) return 'SAP_MO';
  if (now > new Date(dot.ngayDongDon).getTime()) return 'HET_HAN';
  return 'DANG_NHAN_DON';
}

/** BR-00: chỉ đợt ở trạng thái này mới cho phép sinh viên tạo đơn. */
export function dotDangNhanDon(
  dot: { trangThai: TrangThaiDot; ngayMoDon: string; ngayDongDon: string },
  thoiDiem?: Date,
): boolean {
  return tinhTrangThaiDot(dot, thoiDiem) === 'DANG_NHAN_DON';
}

export const VaiTro = {
  SINH_VIEN: 'SINH_VIEN',
  NHAN_VIEN_QLKTX: 'NHAN_VIEN_QLKTX',
  QUAN_TRI_VIEN: 'QUAN_TRI_VIEN',
} as const;
export type VaiTro = (typeof VaiTro)[keyof typeof VaiTro];

export const VAI_TRO_META: Record<VaiTro, EnumMeta> = {
  SINH_VIEN: { label: 'Sinh viên', variant: 'info' },
  NHAN_VIEN_QLKTX: { label: 'Nhân viên Quản lý KTX', variant: 'default' },
  QUAN_TRI_VIEN: { label: 'Quản trị viên', variant: 'destructive' },
};

/** Quản trị viên kế thừa toàn bộ quyền của Nhân viên QLKTX. */
export const VAI_TRO_KE_THUA: Record<VaiTro, VaiTro[]> = {
  SINH_VIEN: ['SINH_VIEN'],
  NHAN_VIEN_QLKTX: ['NHAN_VIEN_QLKTX'],
  QUAN_TRI_VIEN: ['QUAN_TRI_VIEN', 'NHAN_VIEN_QLKTX'],
};

export const MucDoKyLuat = {
  KHIEN_TRACH: 'KHIEN_TRACH', CANH_CAO: 'CANH_CAO', BUOC_ROI_KTX: 'BUOC_ROI_KTX',
} as const;
export type MucDoKyLuat = (typeof MucDoKyLuat)[keyof typeof MucDoKyLuat];

export const MUC_DO_KY_LUAT_META: Record<MucDoKyLuat, EnumMeta> = {
  KHIEN_TRACH: { label: 'Khiển trách', variant: 'warning' },
  CANH_CAO: { label: 'Cảnh cáo', variant: 'warning' },
  BUOC_ROI_KTX: { label: 'Buộc rời KTX', variant: 'destructive' },
};

/** BR-00 điều kiện (4): mức kỷ luật chặn tạo đơn khi còn hiệu lực. */
export const MUC_DO_KY_LUAT_CHAN_DANG_KY: MucDoKyLuat[] = ['BUOC_ROI_KTX'];

/* ─────────────────────────── A14. Hợp đồng ─────────────────────────── */

/**
 * TRẠNG THÁI HỢP ĐỒNG — GIÁ TRỊ ĐƯỢC PHÉP LƯU.
 *
 * Chỉ ba giá trị này tồn tại trong dữ liệu. "Sắp hết hạn" và "Đã hết hạn" KHÔNG
 * nằm ở đây vì chúng là hệ quả của việc SO SÁNH THỜI GIAN, không phải quyết định
 * của ai — xem TrangThaiHopDongHienThi bên dưới.
 *
 * Thu hẹp enum ở tầng kiểu (thay vì chỉ ràng buộc trong service) để TypeScript
 * chặn ngay lúc biên dịch nếu có người gán `trangThai = 'SAP_HET_HAN'`. Cùng
 * khuôn với cặp TrangThaiDot / TrangThaiDotHienThi ở P3 Bước 1.
 */
export const TrangThaiHopDong = {
  DU_THAO: 'DU_THAO',
  DANG_HIEU_LUC: 'DANG_HIEU_LUC',
  DA_THANH_LY: 'DA_THANH_LY',
} as const;
export type TrangThaiHopDong = (typeof TrangThaiHopDong)[keyof typeof TrangThaiHopDong];

export const TRANG_THAI_HOP_DONG_META: Record<TrangThaiHopDong, EnumMeta> = {
  DU_THAO: { label: 'Dự thảo', variant: 'muted' },
  DANG_HIEU_LUC: { label: 'Đang hiệu lực', variant: 'success' },
  DA_THANH_LY: { label: 'Đã thanh lý', variant: 'secondary' },
};

/**
 * TRẠNG THÁI HỢP ĐỒNG ĐỂ HIỂN THỊ — trường TÍNH TOÁN, không lưu.
 *
 * Bằng ba giá trị lưu trữ cộng "Sắp hết hạn" và "Đã hết hạn". CDM v2 §3.12 và
 * Từ điển §A14 đều ghi rõ hai giá trị này là trạng thái tính toán và "không cho
 * phép set thủ công"; UC-23 bước 5 nói hệ thống TỰ TÍNH chúng.
 */
export const TrangThaiHopDongHienThi = {
  ...TrangThaiHopDong,
  SAP_HET_HAN: 'SAP_HET_HAN',
  DA_HET_HAN: 'DA_HET_HAN',
} as const;
export type TrangThaiHopDongHienThi =
  (typeof TrangThaiHopDongHienThi)[keyof typeof TrangThaiHopDongHienThi];

export const TRANG_THAI_HOP_DONG_HIEN_THI_META: Record<TrangThaiHopDongHienThi, EnumMeta> = {
  ...TRANG_THAI_HOP_DONG_META,
  SAP_HET_HAN: { label: 'Sắp hết hạn', variant: 'warning' },
  DA_HET_HAN: { label: 'Đã hết hạn', variant: 'destructive' },
};

/**
 * Suy ra trạng thái hiển thị của hợp đồng tại một thời điểm.
 *
 * Chỉ hợp đồng ĐANG HIỆU LỰC mới có khái niệm sắp hết hạn / đã hết hạn. Dự thảo
 * chưa ký và hợp đồng đã thanh lý giữ nguyên trạng thái của chúng dù mốc thời
 * gian có trôi qua.
 *
 * `soNgayCanhBao` lấy từ CAU_HINH.NGUONG_SAP_HET_HAN_NGAY — truyền vào thay vì
 * import để file enum không phụ thuộc ngược lên file cấu hình tham số.
 */
export function tinhTrangThaiHopDong(
  hd: { trangThai: TrangThaiHopDong; ngayBatDau: string; ngayKetThuc: string },
  soNgayCanhBao: number,
  thoiDiem: Date = new Date(),
): TrangThaiHopDongHienThi {
  if (hd.trangThai !== 'DANG_HIEU_LUC') return hd.trangThai;

  const conLaiNgay =
    (new Date(hd.ngayKetThuc).getTime() - thoiDiem.getTime()) / 86_400_000;

  if (conLaiNgay < 0) return 'DA_HET_HAN';
  if (conLaiNgay <= soNgayCanhBao) return 'SAP_HET_HAN';
  return 'DANG_HIEU_LUC';
}

/**
 * Máy trạng thái hợp đồng — một chiều, cùng tinh thần BR-05.
 *
 *   Dự thảo ──[kích hoạt]──> Đang hiệu lực ──[thanh lý]──> Đã thanh lý
 *      └──────────────────[thanh lý / hủy dự thảo]──────────────┘
 */
export const CHUYEN_TRANG_THAI_HOP_DONG_HOP_LE: Record<TrangThaiHopDong, TrangThaiHopDong[]> = {
  DU_THAO: ['DANG_HIEU_LUC', 'DA_THANH_LY'],
  DANG_HIEU_LUC: ['DA_THANH_LY'],
  DA_THANH_LY: [],
};

export function laChuyenTrangThaiHopDongHopLe(
  tu: TrangThaiHopDong,
  den: TrangThaiHopDong,
): boolean {
  return CHUYEN_TRANG_THAI_HOP_DONG_HOP_LE[tu].includes(den);
}

/* ─────────────────────────── A15. Enum phụ ─────────────────────────── */

export const GioiTinh = { NAM: 'NAM', NU: 'NU' } as const;
export type GioiTinh = (typeof GioiTinh)[keyof typeof GioiTinh];

export const GIOI_TINH_META: Record<GioiTinh, EnumMeta> = {
  NAM: { label: 'Nam', variant: 'info' },
  NU: { label: 'Nữ', variant: 'default' },
};

export const LoaiFileMinhChung = { JPG: 'JPG', PNG: 'PNG', PDF: 'PDF' } as const;
export type LoaiFileMinhChung = (typeof LoaiFileMinhChung)[keyof typeof LoaiFileMinhChung];

export const TrangThaiTaiKhoan = { HOAT_DONG: 'HOAT_DONG', KHOA: 'KHOA' } as const;
export type TrangThaiTaiKhoan = (typeof TrangThaiTaiKhoan)[keyof typeof TrangThaiTaiKhoan];

export const TRANG_THAI_TAI_KHOAN_META: Record<TrangThaiTaiKhoan, EnumMeta> = {
  HOAT_DONG: { label: 'Hoạt động', variant: 'success' },
  KHOA: { label: 'Khóa', variant: 'destructive' },
};

/** BR-09: các hành động bắt buộc ghi nhật ký kiểm toán. */
export const HanhDongKiemToan = {
  DUYET: 'DUYET',
  TU_CHOI: 'TU_CHOI',
  YEU_CAU_BO_SUNG: 'YEU_CAU_BO_SUNG',
  /**
   * Sinh viên nộp bổ sung, đưa hồ sơ trở lại hàng đợi duyệt.
   * BR-09 không bắt buộc ghi vết hành động này, nhưng thiếu nó thì timeline đứt
   * quãng: hồ sơ tự nhiên nhảy từ "Yêu cầu bổ sung" về "Chờ duyệt" mà không ai
   * biết vì sao và lúc nào.
   */
  NOP_BO_SUNG: 'NOP_BO_SUNG',
  /* ── P3 Bước 4: vòng đời lưu trú ── */
  CHECK_IN: 'CHECK_IN',
  CHECK_OUT: 'CHECK_OUT',
  CHUYEN_PHONG: 'CHUYEN_PHONG',
  /* ── P4.1: vòng đời hợp đồng (CDM v2 §3.12 — "mọi thay đổi trạng thái ghi log") ── */
  TAO_HOP_DONG: 'TAO_HOP_DONG',
  KICH_HOAT_HOP_DONG: 'KICH_HOAT_HOP_DONG',
  THANH_LY_HOP_DONG: 'THANH_LY_HOP_DONG',
  THAY_DOI_DANH_MUC: 'THAY_DOI_DANH_MUC',
  CAU_HINH_BANG_GIA: 'CAU_HINH_BANG_GIA',
  CHUYEN_TRANG_THAI_KHONG_HOP_LE: 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
} as const;
export type HanhDongKiemToan = (typeof HanhDongKiemToan)[keyof typeof HanhDongKiemToan];

export const HANH_DONG_KIEM_TOAN_META: Record<HanhDongKiemToan, EnumMeta> = {
  DUYET: { label: 'Duyệt đơn', variant: 'success' },
  TU_CHOI: { label: 'Từ chối đơn', variant: 'destructive' },
  YEU_CAU_BO_SUNG: { label: 'Yêu cầu bổ sung', variant: 'warning' },
  NOP_BO_SUNG: { label: 'Sinh viên nộp bổ sung', variant: 'info' },
  CHECK_IN: { label: 'Nhận phòng', variant: 'success' },
  CHECK_OUT: { label: 'Trả phòng', variant: 'secondary' },
  CHUYEN_PHONG: { label: 'Chuyển phòng', variant: 'info' },
  TAO_HOP_DONG: { label: 'Tạo hợp đồng', variant: 'muted' },
  KICH_HOAT_HOP_DONG: { label: 'Kích hoạt hợp đồng', variant: 'success' },
  THANH_LY_HOP_DONG: { label: 'Thanh lý hợp đồng', variant: 'destructive' },
  THAY_DOI_DANH_MUC: { label: 'Thay đổi danh mục', variant: 'info' },
  CAU_HINH_BANG_GIA: { label: 'Cấu hình bảng giá', variant: 'info' },
  CHUYEN_TRANG_THAI_KHONG_HOP_LE: { label: 'Chuyển trạng thái không hợp lệ', variant: 'destructive' },
};

export const PhanLoaiNamNu = { NAM: 'NAM', NU: 'NU' } as const;
export type PhanLoaiNamNu = (typeof PhanLoaiNamNu)[keyof typeof PhanLoaiNamNu];
