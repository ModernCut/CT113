/**
 * FACTORY TẦNG DỊCH VỤ.
 *
 * Đây là NƠI DUY NHẤT quyết định ứng dụng đang chạy trên mock hay API thật.
 * Toàn bộ UI import từ file này, không import trực tiếp từ services/mock/.
 *
 * Chuyển sang backend thật: đổi VITE_DATA_SOURCE=http trong .env
 * và bổ sung cài đặt trong services/http/ (xem services/http/README.md).
 */

import * as mockServices from './mock';

const NGUON_DU_LIEU = import.meta.env.VITE_DATA_SOURCE ?? 'mock';

if (NGUON_DU_LIEU === 'http') {
  // Khi có backend: thay dòng dưới bằng `import * as httpServices from './http'`
  console.warn(
    '[services] VITE_DATA_SOURCE=http nhưng tầng HTTP chưa được cài đặt. ' +
    'Đang tạm dùng mock. Xem hướng dẫn tại services/http/README.md',
  );
}

export const {
  donViDaoTaoService, nganhService, khoaHocService, lopService,
  namHocService, hocKyService, nhomUuTienService, sinhVienService,
  khuKtxService, dayNhaService, loaiPhongService, phongService,
  giuongService, nhanVienService,
  kyLuatService, loaiThietBiService, thietBiService, yeuCauSuaChuaService,
  dotDangKyService, giaPhongService,
  dangKyService, giuChoService,
  xetDuyetService, nhatKyService,
  luuTruService, nhanTraPhongService, chuyenPhongService,
  hopDongService,
} = mockServices;

export { VI_TRI_KHO } from './mock';
export type { ThamSoChuyenTrangThai, DotDangKyCoThongKe } from './mock';
export type {
  DieuKienDangKy, DonCuaToi, GiuongChonDuoc, KetQuaKiemTraDieuKien,
  LoaiPhongKhaDung, PhienGiuCho, PhongChonDuoc,
} from './mock';

export { LoaiDoiTuongKiemToan } from './mock';
export type { HoSoChiTiet, HoSoXetDuyet, KetQuaHangLoat, ThamSoXuLy, ThamSoGhiNhatKy } from './mock';
export {
  kiemTraDuyet, kiemTraThamQuyen, kiemTraTuChoi, kiemTraYeuCauBoSung,
} from './mock';

export type {
  GiuongChuyenDuoc, KetQuaChuyenPhong, KetQuaHangLoatLuuTru, LuuTruChiTiet,
  LuuTruCoThongTin, ThamSoCheckIn, ThamSoCheckOut, ThamSoChuyenPhong,
} from './mock';
export {
  kiemTraCheckIn, kiemTraCheckOut, kiemTraChuyenPhong, kiemTraGiuongNhanDuoc,
  kiemTraHuyChoChuaNhan,
} from './mock';

export type {
  HopDongChiTiet, HopDongCoThongTin, ThamSoTaoHopDong, UngVienKyHopDong,
} from './mock';
export {
  kiemTraKichHoat, kiemTraMocThoiGian, kiemTraSua, kiemTraThanhLy, kiemTraXoa,
} from './mock';

/** BR-01: hàm tính quỹ chỗ — luôn tính lại tại thời điểm gọi, không cache. */
export const { tinhQuyCho } = mockServices;

export * from './contracts';
