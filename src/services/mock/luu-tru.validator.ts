/**
 * BỘ KIỂM TRA ĐIỀU KIỆN LƯU TRÚ (residenceValidator) — P3 Bước 4.
 *
 * Cùng vai trò với xet-duyet.validator.ts: hàm THUẦN, trả về LoiNghiepVu mô tả
 * vi phạm đầu tiên hoặc null. Không hàm nào ghi dữ liệu.
 *
 * Nhờ vậy màn hình khóa được nút kèm lý do TRƯỚC khi người dùng bấm, và thao
 * tác hàng loạt biết trước bản ghi nào xử lý được mà không phải thử-rồi-bắt-lỗi.
 */

import { laChuyenTrangThaiXepPhongHopLe } from '@/config/enums';
import type { TrangThaiXepPhong } from '@/config/enums';
import { db } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { Giuong, XepPhong } from '@/types';

export function timXepPhong(maXepPhong: string): XepPhong {
  const xp = db().xepPhong.find((x) => x.maXepPhong === maXepPhong);
  if (!xp) {
    throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy bản ghi lưu trú ${maXepPhong}.`);
  }
  return xp;
}

/** Máy trạng thái lưu trú là trọng tài duy nhất — không liệt kê lại luật ở nơi khác. */
function kiemTraChuyenTrangThai(
  xp: XepPhong,
  den: TrangThaiXepPhong,
): LoiNghiepVu | null {
  if (laChuyenTrangThaiXepPhongHopLe(xp.trangThai, den)) return null;

  const daKetThuc = xp.trangThai === 'DA_TRA_PHONG' || xp.trangThai === 'DA_CHUYEN_PHONG';
  return new LoiNghiepVu(
    'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
    daKetThuc
      ? `Bản ghi lưu trú ${xp.maXepPhong} đã kết thúc ở trạng thái "${xp.trangThai}", không thể thao tác tiếp.`
      : `Không thể chuyển lưu trú từ "${xp.trangThai}" sang "${den}".`,
    { maXepPhong: xp.maXepPhong, tu: xp.trangThai, den },
  );
}

/**
 * CHECK-IN — sinh viên tới nhận phòng.
 *
 * Ba điều kiện của đặc tả được thỏa bằng đúng một phép kiểm tra trạng thái:
 * bản ghi xếp phòng CHỈ tồn tại khi hồ sơ đã được duyệt và đã có giường, còn
 * "chưa từng check-in" chính là `CHO_NHAN_PHONG`. Kiểm thêm `thoiDiemNhanPhong`
 * để bắt được cả trường hợp dữ liệu hỏng do can thiệp tay.
 */
export function kiemTraCheckIn(xp: XepPhong): LoiNghiepVu | null {
  /*
   * Kiểm mốc nhận phòng TRƯỚC máy trạng thái.
   *
   * Hai luật cùng chặn được trường hợp check-in lần hai, nhưng máy trạng thái
   * chỉ nói được "không chuyển từ DANG_O sang DANG_O" — đúng mà vô nghĩa với
   * người dùng. Câu trả lời họ cần là "sinh viên này đã nhận phòng lúc nào".
   */
  if (xp.thoiDiemNhanPhong) {
    return new LoiNghiepVu(
      'DA_CHECK_IN',
      `Sinh viên ${xp.maSinhVien} đã nhận phòng lúc ${xp.thoiDiemNhanPhong}, không thể nhận lại.`,
      { maXepPhong: xp.maXepPhong },
    );
  }

  const loi = kiemTraChuyenTrangThai(xp, 'DANG_O');
  if (loi) return loi;

  const don = db().donDangKy.find((d) => d.maDon === xp.maDon);
  if (don && don.trangThai !== 'DA_CAP_GIUONG') {
    return new LoiNghiepVu(
      'HO_SO_CHUA_DUYET',
      `Hồ sơ ${don.maDon} đang ở trạng thái "${don.trangThai}", chưa đủ điều kiện nhận phòng.`,
      { maXepPhong: xp.maXepPhong, trangThaiDon: don.trangThai },
    );
  }

  const giuong = db().giuong.find((g) => g.maGiuong === xp.maGiuong);
  if (!giuong) {
    return new LoiNghiepVu(
      'GIUONG_KHONG_TON_TAI',
      `Giường ${xp.maGiuong} không còn tồn tại.`,
      { maXepPhong: xp.maXepPhong },
    );
  }
  return null;
}

/** CHECK-OUT — kết thúc lưu trú. Chỉ người ĐANG Ở mới trả phòng được. */
export function kiemTraCheckOut(xp: XepPhong): LoiNghiepVu | null {
  if (xp.trangThai === 'CHO_NHAN_PHONG') {
    return new LoiNghiepVu(
      'CHUA_CHECK_IN',
      `Sinh viên ${xp.maSinhVien} chưa nhận phòng nên không có gì để trả. `
      + 'Nếu sinh viên không tới nữa, hãy dùng thao tác "Hủy chỗ chưa nhận".',
      { maXepPhong: xp.maXepPhong },
    );
  }
  return kiemTraChuyenTrangThai(xp, 'DA_TRA_PHONG');
}

/** Hủy chỗ đã cấp nhưng sinh viên không tới nhận — nhánh riêng của check-out. */
export function kiemTraHuyChoChuaNhan(xp: XepPhong): LoiNghiepVu | null {
  if (xp.trangThai !== 'CHO_NHAN_PHONG') {
    return new LoiNghiepVu(
      'TRANG_THAI_KHONG_HOP_LE',
      `Chỉ hủy được chỗ đang ở trạng thái "Chờ nhận phòng". `
      + `Bản ghi này đang ở "${xp.trangThai}".`,
      { maXepPhong: xp.maXepPhong },
    );
  }
  return null;
}

/**
 * CHUYỂN PHÒNG — đổi giường cho sinh viên đang lưu trú.
 *
 * Kiểm tra theo thứ tự: trạng thái lưu trú → giường mới có thật → khác giường
 * cũ → phòng đang khai thác → BR-01 giới tính → giường mới còn trống. Thứ tự
 * này để người dùng nhận đúng lý do gần nhất với thao tác họ vừa làm.
 */
export function kiemTraChuyenPhong(xp: XepPhong, maGiuongMoi: string): LoiNghiepVu | null {
  const loi = kiemTraChuyenTrangThai(xp, 'DA_CHUYEN_PHONG');
  if (loi) return loi;

  if (xp.trangThai !== 'DANG_O') {
    return new LoiNghiepVu(
      'CHUA_CHECK_IN',
      'Chỉ chuyển phòng được cho sinh viên đang ở. Sinh viên chưa nhận phòng thì '
      + 'nên hủy chỗ cũ rồi xếp lại từ đầu.',
      { maXepPhong: xp.maXepPhong },
    );
  }

  const giuongMoi = db().giuong.find((g) => g.maGiuong === maGiuongMoi);
  if (!giuongMoi) {
    return new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy giường ${maGiuongMoi}.`);
  }
  if (giuongMoi.maGiuong === xp.maGiuong) {
    return new LoiNghiepVu(
      'GIUONG_TRUNG',
      'Giường mới trùng với giường hiện tại.',
      { maGiuong: maGiuongMoi },
    );
  }

  const phongMoi = db().phong.find((p) => p.maSo === giuongMoi.maPhong);
  if (!phongMoi) {
    return new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${giuongMoi.maPhong}.`);
  }
  if (phongMoi.tinhTrang !== 'DANG_KHAI_THAC') {
    return new LoiNghiepVu(
      'V-01-2',
      `Phòng ${phongMoi.maSo} đang ở trạng thái "${phongMoi.tinhTrang}", không nhận sinh viên mới.`,
      { maPhong: phongMoi.maSo },
    );
  }

  // BR-01: giới tính sinh viên phải khớp giới tính phục vụ của phòng
  const sv = db().sinhVien.find((s) => s.maSo === xp.maSinhVien);
  if (sv && phongMoi.gioiTinhPhucVu !== sv.gioiTinh) {
    return new LoiNghiepVu(
      'V-01-1',
      `Phòng ${phongMoi.maSo} phục vụ sinh viên ${phongMoi.gioiTinhPhucVu === 'NAM' ? 'nam' : 'nữ'}, `
      + `không phù hợp với sinh viên ${sv.maSo}.`,
      { maPhong: phongMoi.maSo, gioiTinhPhucVu: phongMoi.gioiTinhPhucVu, gioiTinhSv: sv.gioiTinh },
    );
  }

  const loiGiuong = kiemTraGiuongNhanDuoc(giuongMoi);
  if (loiGiuong) return loiGiuong;

  return null;
}

/** Giường có sẵn sàng nhận người mới không — dùng chung cho chuyển phòng và UI. */
export function kiemTraGiuongNhanDuoc(giuong: Giuong): LoiNghiepVu | null {
  if (giuong.trangThai === 'TRONG') return null;

  return new LoiNghiepVu(
    'GIUONG_DA_BI_CHIEM',
    giuong.trangThai === 'DA_CAP'
      ? `Giường ${giuong.maGiuong} đã có sinh viên ở.`
      : giuong.trangThai === 'NGUNG_KHAI_THAC'
        ? `Giường ${giuong.maGiuong} đang ngừng khai thác.`
        : `Giường ${giuong.maGiuong} đang được sinh viên khác giữ chỗ.`,
    { maGiuong: giuong.maGiuong, trangThai: giuong.trangThai },
  );
}
