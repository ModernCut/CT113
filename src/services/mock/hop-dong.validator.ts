/**
 * BỘ KIỂM TRA ĐIỀU KIỆN HỢP ĐỒNG (contractValidator) — P4.1.
 *
 * Cùng vai trò với xet-duyet.validator.ts và luu-tru.validator.ts: hàm THUẦN,
 * trả về LoiNghiepVu mô tả vi phạm đầu tiên hoặc null. Không hàm nào ghi dữ liệu.
 *
 * Mã lỗi bám theo luồng thay thế của UC-23 (G1…G4) để tra ngược tài liệu được.
 */

import { laChuyenTrangThaiHopDongHopLe } from '@/config/enums';
import type { TrangThaiHopDong } from '@/config/enums';
import { db } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { HopDong } from '@/types';

/**
 * Chỉ hợp đồng ở hai trạng thái này mới bị coi là "đang chiếm chỗ" của sinh viên.
 * Nội bộ file — bên ngoài hỏi qua kiemTraTrungHopDong() thay vì tự so danh sách.
 */
const TRANG_THAI_HOP_DONG_CON_HIEU_LUC: TrangThaiHopDong[] = ['DU_THAO', 'DANG_HIEU_LUC'];

export function timHopDong(maHopDong: string): HopDong {
  const hd = db().hopDong.find((x) => x.maHopDong === maHopDong);
  if (!hd) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy hợp đồng ${maHopDong}.`);
  return hd;
}

/** Máy trạng thái hợp đồng là trọng tài duy nhất — không liệt kê lại luật ở nơi khác. */
function kiemTraChuyenTrangThai(hd: HopDong, den: TrangThaiHopDong): LoiNghiepVu | null {
  if (laChuyenTrangThaiHopDongHopLe(hd.trangThai, den)) return null;

  return new LoiNghiepVu(
    'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
    hd.trangThai === 'DA_THANH_LY'
      ? `Hợp đồng ${hd.maHopDong} đã thanh lý, không thể thao tác tiếp.`
      : `Không thể chuyển hợp đồng từ "${hd.trangThai}" sang "${den}".`,
    { maHopDong: hd.maHopDong, tu: hd.trangThai, den },
  );
}

/**
 * UC-23 G2 — thứ tự ba mốc thời gian.
 * Tách riêng vì áp cho cả tạo mới lẫn chỉnh sửa.
 */
export function kiemTraMocThoiGian(d: {
  ngayKy: string; ngayBatDau: string; ngayKetThuc: string;
}): LoiNghiepVu | null {
  const ky = new Date(d.ngayKy).getTime();
  const batDau = new Date(d.ngayBatDau).getTime();
  const ketThuc = new Date(d.ngayKetThuc).getTime();

  if (Number.isNaN(ky) || Number.isNaN(batDau) || Number.isNaN(ketThuc)) {
    return new LoiNghiepVu('THOI_GIAN_KHONG_HOP_LE', 'Ngày ký, ngày bắt đầu và ngày kết thúc phải hợp lệ.');
  }
  if (ky > batDau) {
    return new LoiNghiepVu(
      'G2',
      'Ngày ký không được sau ngày bắt đầu hiệu lực.',
      { ngayKy: d.ngayKy, ngayBatDau: d.ngayBatDau },
    );
  }
  if (ketThuc < batDau) {
    return new LoiNghiepVu(
      'G2',
      'Ngày kết thúc phải từ ngày bắt đầu trở đi.',
      { ngayBatDau: d.ngayBatDau, ngayKetThuc: d.ngayKetThuc },
    );
  }
  return null;
}

/**
 * UC-23 G1 — mỗi sinh viên tối đa MỘT hợp đồng còn hiệu lực (CDM v2 §3.12).
 *
 * Tính cả `DU_THAO`: hai bản dự thảo song song cho cùng một sinh viên là dấu hiệu
 * nhân viên thao tác nhầm, và nếu kích hoạt cả hai thì vi phạm ràng buộc gốc.
 * `boQuaMaHopDong` dùng khi chỉnh sửa để hợp đồng không tự loại chính nó.
 */
export function kiemTraTrungHopDong(
  maSinhVien: string,
  boQuaMaHopDong?: string,
): LoiNghiepVu | null {
  const trung = db().hopDong.find(
    (h) => h.maSinhVien === maSinhVien
      && h.maHopDong !== boQuaMaHopDong
      && TRANG_THAI_HOP_DONG_CON_HIEU_LUC.includes(h.trangThai),
  );
  if (!trung) return null;

  const sv = db().sinhVien.find((s) => s.maSo === maSinhVien);
  return new LoiNghiepVu(
    'G1',
    `Sinh viên ${sv?.hoTen ?? maSinhVien} đã có hợp đồng ${trung.maHopDong} `
    + `${trung.trangThai === 'DU_THAO' ? 'ở trạng thái dự thảo' : `đang hiệu lực đến ${trung.ngayKetThuc}`}.`,
    { maHopDong: trung.maHopDong, trangThai: trung.trangThai },
  );
}

/**
 * Tiền điều kiện UC-23: sinh viên phải có đơn `DA_CAP_GIUONG` và một bản ghi lưu
 * trú còn hiệu lực — đó là nguồn để điền `maPhong`, `maGiuongBanDau`, `maDon`.
 */
export function kiemTraDuDieuKienKyHopDong(maSinhVien: string): LoiNghiepVu | null {
  const sv = db().sinhVien.find((s) => s.maSo === maSinhVien);
  if (!sv) return new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy sinh viên ${maSinhVien}.`);

  const coCho = db().xepPhong.some(
    (x) => x.maSinhVien === maSinhVien
      && (x.trangThai === 'CHO_NHAN_PHONG' || x.trangThai === 'DANG_O'),
  );
  if (!coCho) {
    return new LoiNghiepVu(
      'CHUA_XEP_PHONG',
      `Sinh viên ${sv.hoTen} chưa được xếp chỗ nên chưa thể ký hợp đồng. `
      + 'Hồ sơ phải được duyệt và cấp giường trước.',
      { maSinhVien },
    );
  }
  return null;
}

export function kiemTraKichHoat(hd: HopDong): LoiNghiepVu | null {
  const loi = kiemTraChuyenTrangThai(hd, 'DANG_HIEU_LUC');
  if (loi) return loi;

  // Kích hoạt là lúc ràng buộc "một hợp đồng hiệu lực" thực sự có hiệu lực pháp lý
  const trung = db().hopDong.find(
    (h) => h.maSinhVien === hd.maSinhVien
      && h.maHopDong !== hd.maHopDong
      && h.trangThai === 'DANG_HIEU_LUC',
  );
  if (trung) {
    return new LoiNghiepVu(
      'G1',
      `Sinh viên đã có hợp đồng ${trung.maHopDong} đang hiệu lực đến ${trung.ngayKetThuc}. `
      + 'Hãy thanh lý hợp đồng đó trước khi kích hoạt hợp đồng mới.',
      { maHopDong: trung.maHopDong },
    );
  }
  return null;
}

export function kiemTraThanhLy(hd: HopDong, lyDo: string): LoiNghiepVu | null {
  const loi = kiemTraChuyenTrangThai(hd, 'DA_THANH_LY');
  if (loi) return loi;

  // UC-23 G4: thanh lý sớm bắt buộc có lý do, ghi vào GhiChu và nhật ký
  if (lyDo.trim().length < 10) {
    return new LoiNghiepVu(
      'G4',
      'Lý do thanh lý phải có ít nhất 10 ký tự để lưu vết trong hợp đồng và nhật ký.',
      { maHopDong: hd.maHopDong },
    );
  }
  return null;
}

/** UC-23 G3 — chỉ xóa được bản dự thảo; từ "Đang hiệu lực" trở đi chỉ được thanh lý. */
export function kiemTraXoa(hd: HopDong): LoiNghiepVu | null {
  if (hd.trangThai !== 'DU_THAO') {
    return new LoiNghiepVu(
      'G3',
      `Hợp đồng ${hd.maHopDong} đang ở trạng thái "${hd.trangThai}" nên không thể xóa. `
      + 'Chỉ được xóa bản dự thảo; hợp đồng đã kích hoạt phải dùng thao tác Thanh lý.',
      { maHopDong: hd.maHopDong, trangThai: hd.trangThai },
    );
  }
  return null;
}

/** Chỉ bản dự thảo mới sửa được — hợp đồng đã ký là văn bản, không sửa nội dung. */
export function kiemTraSua(hd: HopDong): LoiNghiepVu | null {
  if (hd.trangThai !== 'DU_THAO') {
    return new LoiNghiepVu(
      'HOP_DONG_DA_KY',
      `Hợp đồng ${hd.maHopDong} đã được kích hoạt nên không sửa được nội dung. `
      + 'Nếu cần thay đổi, hãy thanh lý và lập hợp đồng mới.',
      { maHopDong: hd.maHopDong, trangThai: hd.trangThai },
    );
  }
  return null;
}
