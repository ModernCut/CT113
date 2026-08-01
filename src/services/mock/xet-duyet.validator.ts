/**
 * BỘ KIỂM TRA ĐIỀU KIỆN XÉT DUYỆT (approvalValidator).
 *
 * Tách khỏi service vì hai lý do:
 *   1. Thao tác HÀNG LOẠT cần biết trước hồ sơ nào duyệt được mà KHÔNG được
 *      ghi gì — nếu luật nằm lẫn trong hàm ghi thì cách duy nhất để biết là
 *      thử ghi rồi bắt lỗi, vừa bẩn vừa dễ để lại thay đổi dở dang.
 *   2. Màn hình cần vô hiệu hóa nút và giải thích lý do TRƯỚC khi người dùng
 *      bấm. Dùng chung đúng một bộ luật thì không bao giờ có chuyện nút sáng
 *      mà bấm vào lại báo lỗi.
 *
 * Mọi hàm ở đây là hàm THUẦN trên dữ liệu đọc được: trả về LoiNghiepVu mô tả
 * vi phạm đầu tiên, hoặc null nếu hợp lệ. Không hàm nào ghi dữ liệu.
 */

import { laChuyenTrangThaiHopLe } from '@/config/enums';
import { CAU_HINH } from '@/config/constants';
import { db } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { DonDangKy } from '@/types';

/** Đơn đã được duyệt trong một đợt — dùng chặn "một SV nhiều hồ sơ được duyệt". */
const TRANG_THAI_DON_DA_DUOC_DUYET: DonDangKy['trangThai'][] = ['DA_DUYET', 'DA_CAP_GIUONG'];

export function timDon(maDon: string): DonDangKy {
  const don = db().donDangKy.find((d) => d.maDon === maDon);
  if (!don) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy hồ sơ ${maDon}.`);
  return don;
}

/**
 * Điều kiện chung cho mọi hành động xử lý: hồ sơ phải đang chờ người quyết định.
 * BR-05 là trọng tài duy nhất — không tự liệt kê lại danh sách trạng thái hợp lệ
 * ở đây để hai nơi không thể nói khác nhau.
 */
function kiemTraChuyenTrangThai(don: DonDangKy, den: DonDangKy['trangThai']): LoiNghiepVu | null {
  if (laChuyenTrangThaiHopLe(don.trangThai, den)) return null;

  const daChot = ['DA_CAP_GIUONG', 'BI_TU_CHOI', 'DA_HUY'].includes(don.trangThai);
  return new LoiNghiepVu(
    'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
    daChot
      ? `Hồ sơ ${don.maDon} đã kết thúc ở trạng thái "${don.trangThai}", không thể xử lý lại.`
      : `BR-05 không cho phép chuyển hồ sơ ${don.maDon} từ "${don.trangThai}" sang "${den}".`,
    { maDon: don.maDon, tu: don.trangThai, den },
  );
}

/**
 * Kiểm tra toàn bộ điều kiện DUYỆT.
 *
 * Thứ tự có chủ đích: lỗi về trạng thái hồ sơ trước, rồi mới tới lỗi về giường.
 * Người dùng cần biết "hồ sơ này đã xử lý rồi" trước khi nghe về giường.
 */
export function kiemTraDuyet(don: DonDangKy): LoiNghiepVu | null {
  const loiTrangThai = kiemTraChuyenTrangThai(don, 'DA_DUYET');
  if (loiTrangThai) return loiTrangThai;

  if (!don.maGiuong) {
    return new LoiNghiepVu(
      'KHONG_CO_GIUONG',
      `Hồ sơ ${don.maDon} chưa gắn giường nào nên không thể duyệt.`,
      { maDon: don.maDon },
    );
  }

  const giuong = db().giuong.find((g) => g.maGiuong === don.maGiuong);
  if (!giuong) {
    return new LoiNghiepVu(
      'GIUONG_KHONG_TON_TAI',
      `Giường ${don.maGiuong} không còn tồn tại, có thể đã bị gỡ khi giảm sức chứa phòng. `
      + 'Hãy từ chối hồ sơ và hướng dẫn sinh viên đăng ký lại.',
      { maDon: don.maDon, maGiuong: don.maGiuong },
    );
  }

  // Giường phải đang được giữ CHO CHÍNH hồ sơ này
  if (giuong.maDonGiuCho !== don.maDon) {
    return new LoiNghiepVu(
      'GIUONG_DA_BI_CHIEM',
      giuong.trangThai === 'DA_CAP'
        ? `Giường ${giuong.maGiuong} đã được cấp cho hồ sơ khác.`
        : `Giường ${giuong.maGiuong} không còn được giữ cho hồ sơ ${don.maDon} `
          + '(có thể phiên giữ chỗ đã hết hạn và giường đã trở về quỹ chung).',
      { maDon: don.maDon, maGiuong: giuong.maGiuong, trangThaiGiuong: giuong.trangThai },
    );
  }

  if (giuong.trangThai !== 'TAM_GIU' && giuong.trangThai !== 'TAM_GIU_CHO_DUYET') {
    return new LoiNghiepVu(
      'GIUONG_DA_BI_CHIEM',
      `Giường ${giuong.maGiuong} đang ở trạng thái "${giuong.trangThai}", không thể cấp.`,
      { maDon: don.maDon, maGiuong: giuong.maGiuong, trangThaiGiuong: giuong.trangThai },
    );
  }

  // Một sinh viên chỉ được có MỘT hồ sơ được duyệt trong cùng một đợt
  const donDaDuyet = db().donDangKy.find(
    (d) => d.maSinhVien === don.maSinhVien
      && d.maDot === don.maDot
      && d.maDon !== don.maDon
      && TRANG_THAI_DON_DA_DUOC_DUYET.includes(d.trangThai),
  );
  if (donDaDuyet) {
    return new LoiNghiepVu(
      'V-00-3',
      `Sinh viên ${don.maSinhVien} đã có hồ sơ ${donDaDuyet.maDon} được duyệt trong đợt này.`,
      { maDon: don.maDon, maDonDaDuyet: donDaDuyet.maDon },
    );
  }

  return null;
}

export function kiemTraTuChoi(don: DonDangKy, lyDo: string): LoiNghiepVu | null {
  const loiTrangThai = kiemTraChuyenTrangThai(don, 'BI_TU_CHOI');
  if (loiTrangThai) return loiTrangThai;

  // BR-06: từ chối bắt buộc nhập lý do tối thiểu 20 ký tự
  if (lyDo.trim().length < CAU_HINH.DO_DAI_TOI_THIEU_LY_DO_TU_CHOI) {
    return new LoiNghiepVu(
      'V-06-1',
      `Lý do từ chối phải có ít nhất ${CAU_HINH.DO_DAI_TOI_THIEU_LY_DO_TU_CHOI} ký tự `
      + 'để sinh viên hiểu rõ hồ sơ hỏng ở đâu (BR-06).',
      { maDon: don.maDon, doDaiHienTai: lyDo.trim().length },
    );
  }
  return null;
}

export function kiemTraYeuCauBoSung(
  don: DonDangKy,
  noiDung: string,
  hanBoSung: string,
): LoiNghiepVu | null {
  const loiTrangThai = kiemTraChuyenTrangThai(don, 'YEU_CAU_BO_SUNG');
  if (loiTrangThai) return loiTrangThai;

  // BR-06: yêu cầu bổ sung bắt buộc có nội dung và hạn chót
  if (noiDung.trim().length < 10) {
    return new LoiNghiepVu(
      'V-06-2',
      'Nội dung cần bổ sung phải có ít nhất 10 ký tự, nêu rõ sinh viên phải nộp thêm gì (BR-06).',
      { maDon: don.maDon },
    );
  }
  if (!hanBoSung) {
    return new LoiNghiepVu('V-06-2', 'Phải đặt hạn chót nộp bổ sung (BR-06).', { maDon: don.maDon });
  }
  if (new Date(hanBoSung).getTime() <= Date.now()) {
    return new LoiNghiepVu(
      'V-06-2',
      'Hạn nộp bổ sung phải nằm trong tương lai.',
      { maDon: don.maDon, hanBoSung },
    );
  }
  return null;
}

/**
 * BR-06: nhân viên không được xử lý hồ sơ do chính mình đứng tên.
 * Tách riêng vì áp cho cả ba hành động và cần biết người đang thao tác.
 */
export function kiemTraThamQuyen(don: DonDangKy, maNguoiXuLy: string): LoiNghiepVu | null {
  const nguoiDung = db().nguoiDung.find((u) => u.maSo === maNguoiXuLy);
  if (!nguoiDung) {
    return new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy người dùng ${maNguoiXuLy}.`);
  }
  if (nguoiDung.maSinhVien && nguoiDung.maSinhVien === don.maSinhVien) {
    return new LoiNghiepVu(
      'V-06-3',
      'Không được tự xử lý hồ sơ do chính mình đứng tên (BR-06).',
      { maDon: don.maDon },
    );
  }
  return null;
}
