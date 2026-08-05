/**
 * ĐĂNG KÝ CÁC MOCK SERVICE.
 *
 * Mỗi thực thể khai báo: bảng, khóa chính, trường tìm kiếm, và (nếu cần) ràng buộc xóa BR-08.
 */

import { db } from '@/mock/db';
import type {
  DayNha, DonViDaoTao, GiaPhong, HocKy, KhoaHoc, KhuKtx, KyLuat, Lop, LoaiPhong,
  LoaiThietBi, NamHoc, Nganh, NhanVienQuanLy, NhomUuTien, SinhVien,
} from '@/types';
import { CrudMockService } from './crud-mock.service';
import { GiuongMockService, PhongMockService } from './phong.service';
import { ThietBiMockService } from './tai-san.service';
import { YeuCauSuaChuaMockService } from './sua-chua.service';
import { DotDangKyMockService } from './dot-dang-ky.service';
import { DangKyMockService } from './dang-ky.service';

export { tinhQuyCho } from './phong.service';
export { VI_TRI_KHO } from './tai-san.service';
export type { ThamSoChuyenTrangThai } from './sua-chua.service';
export type { DotDangKyCoThongKe } from './dot-dang-ky.service';
export type {
  DieuKienDangKy, DonCuaToi, GiuongChonDuoc, KetQuaKiemTraDieuKien,
  LoaiPhongKhaDung, PhienGiuCho, PhongChonDuoc,
} from './dang-ky.service';

/* ── Danh mục học vụ ── */

export const donViDaoTaoService = new CrudMockService<DonViDaoTao>({
  bang: 'donViDaoTao', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().nganh.filter((x) => x.maDonViDaoTao === ma).length;
    return n > 0 ? `Không thể xóa đơn vị đào tạo này vì đang có ${n} ngành trực thuộc.` : null;
  },
});

export const nganhService = new CrudMockService<Nganh>({
  bang: 'nganh', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().lop.filter((x) => x.maNganh === ma).length;
    return n > 0 ? `Không thể xóa ngành này vì đang có ${n} lớp trực thuộc.` : null;
  },
});

export const khoaHocService = new CrudMockService<KhoaHoc>({
  bang: 'khoaHoc', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().lop.filter((x) => x.maKhoaHoc === ma).length;
    return n > 0 ? `Không thể xóa khóa học này vì đang có ${n} lớp trực thuộc.` : null;
  },
});

export const lopService = new CrudMockService<Lop>({
  bang: 'lop', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().sinhVien.filter((x) => x.maLop === ma).length;
    return n > 0 ? `Không thể xóa lớp này vì đang có ${n} sinh viên.` : null;
  },
});

export const namHocService = new CrudMockService<NamHoc>({
  bang: 'namHoc', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().hocKy.filter((x) => x.maNamHoc === ma).length;
    return n > 0 ? `Không thể xóa năm học này vì đang có ${n} học kỳ trực thuộc.` : null;
  },
});

export const hocKyService = new CrudMockService<HocKy>({
  bang: 'hocKy', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
});

export const nhomUuTienService = new CrudMockService<NhomUuTien>({
  bang: 'nhomUuTien', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().sinhVien.filter((x) => x.maNhomUuTien === ma).length;
    return n > 0 ? `Không thể xóa nhóm ưu tiên này vì đang được gán cho ${n} sinh viên.` : null;
  },
});

/* ── Sinh viên ── */

export const sinhVienService = new CrudMockService<SinhVien>({
  bang: 'sinhVien', khoaChinh: 'maSo',
  truongTimKiem: ['maSo', 'hoTen', 'cccd', 'soDienThoai', 'email', 'diaChi'],
});

/* ── Hạ tầng lưu trú ── */

export const khuKtxService = new CrudMockService<KhuKtx>({
  bang: 'khuKtx', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten', 'diaChi'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().dayNha.filter((x) => x.maKhuKtx === ma).length;
    return n > 0
      ? `Không thể xóa khu KTX này vì đang có ${n} dãy nhà. Bạn có thể chuyển sang "Ngừng khai thác".`
      : null;
  },
});

export const dayNhaService = new CrudMockService<DayNha>({
  bang: 'dayNha', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().phong.filter((x) => x.maDayNha === ma).length;
    return n > 0 ? `Không thể xóa dãy nhà này vì đang có ${n} phòng.` : null;
  },
});

export const loaiPhongService = new CrudMockService<LoaiPhong>({
  bang: 'loaiPhong', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'tenLoai'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().phong.filter((x) => x.maLoaiPhong === ma).length;
    return n > 0 ? `Không thể xóa loại phòng này vì đang có ${n} phòng thuộc loại này.` : null;
  },
});

/** Phòng và Giường dùng service chuyên biệt vì có nghiệp vụ BR-01 / BR-08 riêng. */
export const phongService = new PhongMockService();
export const giuongService = new GiuongMockService();

/* ── Nhân sự ── */

export const nhanVienService = new CrudMockService<NhanVienQuanLy>({
  bang: 'nhanVienQuanLy', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'hoTen', 'chucVu', 'soDienThoai'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().dayNha.filter((x) => x.maNhanVienPhuTrach === ma).length;
    return n > 0 ? `Không thể xóa nhân viên này vì đang phụ trách ${n} dãy nhà.` : null;
  },
});


/* ── P2: Kỷ luật, Tài sản, Sửa chữa ── */

export const kyLuatService = new CrudMockService<KyLuat>({
  bang: 'kyLuat', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'maSinhVien', 'lyDo'],
});

export const loaiThietBiService = new CrudMockService<LoaiThietBi>({
  bang: 'loaiThietBi', khoaChinh: 'maSo', truongTimKiem: ['maSo', 'ten'],
  kiemTraTruocKhiXoa: (ma) => {
    const n = db().thietBi.filter((x) => x.maLoaiThietBi === ma).length;
    return n > 0 ? `Không thể xóa loại thiết bị này vì đang có ${n} thiết bị thuộc loại này.` : null;
  },
});

/** Thiết bị và Yêu cầu sửa chữa dùng service chuyên biệt vì có nghiệp vụ riêng. */
export const thietBiService = new ThietBiMockService();
export const yeuCauSuaChuaService = new YeuCauSuaChuaMockService();


/* ── P3 Bước 1: Đợt đăng ký ── */

export const dotDangKyService = new DotDangKyMockService();

export const giaPhongService = new CrudMockService<GiaPhong>({
  bang: 'giaPhong', khoaChinh: 'maGiaPhong', truongTimKiem: ['maGiaPhong', 'maLoaiPhong'],
});


/* ── P3 Bước 2: Đăng ký KTX và giữ chỗ ── */

/**
 * Điều phối luồng đăng ký (hồ sơ). Thao tác trên trạng thái giường được ủy
 * quyền cho giuChoService — xem đầu file dang-ky.service.ts về phân vai.
 */
export const dangKyService = new DangKyMockService();

export { giuChoService } from './giu-cho.service';


/* ── P3 Bước 3: Xét duyệt hồ sơ và xếp phòng ── */

export { xetDuyetService } from './xet-duyet.service';
export { nhatKyService, LoaiDoiTuongKiemToan } from './nhat-ky.service';
export type { HoSoChiTiet, HoSoXetDuyet, KetQuaHangLoat, ThamSoXuLy } from './xet-duyet.service';
export type { ThamSoGhiNhatKy } from './nhat-ky.service';

/**
 * Bộ kiểm tra điều kiện xét duyệt — xuất riêng để màn hình dùng ĐÚNG bộ luật mà
 * service dùng khi ghi, thay vì tự đoán lại xem nút nào nên khóa.
 */
export {
  kiemTraDuyet, kiemTraThamQuyen, kiemTraTuChoi, kiemTraYeuCauBoSung,
} from './xet-duyet.validator';


/* ── P3 Bước 4: Quản lý lưu trú (nhận phòng, trả phòng, chuyển phòng) ── */

export { luuTruService } from './luu-tru.service';
export { nhanTraPhongService } from './nhan-tra-phong.service';
export { chuyenPhongService } from './chuyen-phong.service';

export type {
  GiuongChuyenDuoc, LuuTruChiTiet, LuuTruCoThongTin,
} from './luu-tru.service';
export type {
  KetQuaHangLoatLuuTru, ThamSoCheckIn, ThamSoCheckOut,
} from './nhan-tra-phong.service';
export type { KetQuaChuyenPhong, ThamSoChuyenPhong } from './chuyen-phong.service';

export {
  kiemTraCheckIn, kiemTraCheckOut, kiemTraChuyenPhong, kiemTraGiuongNhanDuoc,
  kiemTraHuyChoChuaNhan,
} from './luu-tru.validator';


/* ── P4.1: Quản lý hợp đồng lưu trú ── */

export { hopDongService } from './hop-dong.service';

export type {
  HopDongChiTiet, HopDongCoThongTin, ThamSoTaoHopDong, UngVienKyHopDong,
} from './hop-dong.service';

/*
 * Chỉ xuất những hàm mà màn hình hoặc bộ kiểm thử thực sự gọi tới.
 * kiemTraDuDieuKienKyHopDong và kiemTraTrungHopDong chỉ phục vụ nội bộ
 * hop-dong.service.ts nên không mở ra ngoài.
 */
export {
  kiemTraKichHoat, kiemTraMocThoiGian, kiemTraSua, kiemTraThanhLy, kiemTraXoa,
} from './hop-dong.validator';
