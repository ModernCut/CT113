/**
 * CẤU HÌNH ĐIỀU HƯỚNG (SIDEBAR).
 *
 * Nguồn: Ma trận phân quyền trong 04_Actor_PhanQuyen_UseCase.md (Phần B).
 *
 * QUY TẮC UI: mục nào vai trò hiện tại không có quyền thì ẨN HOÀN TOÀN,
 * không hiển thị rồi báo lỗi khi bấm.
 */

import type { LucideIcon } from 'lucide-react';
import {
  Bed, Boxes, Building2, CalendarRange, ClipboardCheck, ClipboardList, DoorOpen,
  FileSignature, FileText, GraduationCap, Layers, LayoutDashboard, Library,
  PackageOpen, Receipt, ScrollText, Settings, ShieldAlert, UserCog, Users, Wrench, Zap,
} from 'lucide-react';
import type { VaiTro } from './enums';

export interface MucDieuHuong {
  nhan: string;
  duongDan: string;
  icon: LucideIcon;
  /** Vai trò được phép thấy mục này. */
  vaiTro: VaiTro[];
  /** Hiển thị số đếm (VD số đơn chờ duyệt) — nối vào dữ liệu thật ở phase sau. */
  khoaBadge?: string;
}

export interface NhomDieuHuong {
  tieuDe: string;
  cacMuc: MucDieuHuong[];
}

const TAT_CA: VaiTro[] = ['SINH_VIEN', 'NHAN_VIEN_QLKTX', 'QUAN_TRI_VIEN'];
const QUAN_LY: VaiTro[] = ['NHAN_VIEN_QLKTX', 'QUAN_TRI_VIEN'];
const CHI_QTV: VaiTro[] = ['QUAN_TRI_VIEN'];
const CHI_SV: VaiTro[] = ['SINH_VIEN'];

export const DIEU_HUONG: NhomDieuHuong[] = [
  {
    tieuDe: 'Tổng quan',
    cacMuc: [
      { nhan: 'Bảng điều khiển', duongDan: '/', icon: LayoutDashboard, vaiTro: TAT_CA },
    ],
  },
  {
    tieuDe: 'Đăng ký lưu trú',
    cacMuc: [
      { nhan: 'Đăng ký lưu trú', duongDan: '/dang-ky/tao-don', icon: ClipboardList, vaiTro: CHI_SV },
      { nhan: 'Đơn của tôi', duongDan: '/dang-ky/don-cua-toi', icon: FileText, vaiTro: CHI_SV },
      { nhan: 'Duyệt đơn đăng ký', duongDan: '/dang-ky/duyet-don', icon: ClipboardCheck, vaiTro: QUAN_LY, khoaBadge: 'donChoDuyet' },
      { nhan: 'Đợt đăng ký', duongDan: '/dang-ky/dot', icon: ClipboardList, vaiTro: CHI_QTV },
      { nhan: 'Xếp phòng', duongDan: '/xep-phong', icon: DoorOpen, vaiTro: QUAN_LY },
      { nhan: 'Hợp đồng', duongDan: '/hop-dong', icon: FileSignature, vaiTro: QUAN_LY },
      { nhan: 'Hợp đồng của tôi', duongDan: '/hop-dong/cua-toi', icon: FileSignature, vaiTro: CHI_SV },
    ],
  },
  {
    tieuDe: 'Danh mục lưu trú',
    cacMuc: [
      { nhan: 'Khu ký túc xá', duongDan: '/luu-tru/khu', icon: Building2, vaiTro: QUAN_LY },
      { nhan: 'Dãy nhà', duongDan: '/luu-tru/day-nha', icon: Layers, vaiTro: QUAN_LY },
      { nhan: 'Loại phòng', duongDan: '/luu-tru/loai-phong', icon: Library, vaiTro: QUAN_LY },
      { nhan: 'Phòng', duongDan: '/luu-tru/phong', icon: DoorOpen, vaiTro: QUAN_LY },
      { nhan: 'Sơ đồ giường', duongDan: '/luu-tru/so-do', icon: Bed, vaiTro: QUAN_LY },
    ],
  },
  {
    tieuDe: 'Danh mục học vụ',
    cacMuc: [
      { nhan: 'Năm học', duongDan: '/hoc-vu/nam-hoc', icon: CalendarRange, vaiTro: QUAN_LY },
      { nhan: 'Học kỳ', duongDan: '/hoc-vu/hoc-ky', icon: CalendarRange, vaiTro: QUAN_LY },
      { nhan: 'Đơn vị đào tạo', duongDan: '/hoc-vu/don-vi-dao-tao', icon: GraduationCap, vaiTro: QUAN_LY },
      { nhan: 'Ngành', duongDan: '/hoc-vu/nganh', icon: GraduationCap, vaiTro: QUAN_LY },
      { nhan: 'Khóa học', duongDan: '/hoc-vu/khoa-hoc', icon: GraduationCap, vaiTro: QUAN_LY },
      { nhan: 'Lớp', duongDan: '/hoc-vu/lop', icon: Users, vaiTro: QUAN_LY },
    ],
  },
  {
    tieuDe: 'Sinh viên & Hồ sơ',
    cacMuc: [
      { nhan: 'Sinh viên', duongDan: '/sinh-vien', icon: Users, vaiTro: QUAN_LY },
      { nhan: 'Kỷ luật', duongDan: '/sinh-vien/ky-luat', icon: ShieldAlert, vaiTro: QUAN_LY },
      { nhan: 'Nhóm ưu tiên', duongDan: '/sinh-vien/nhom-uu-tien', icon: Users, vaiTro: CHI_QTV },
    ],
  },
  {
    tieuDe: 'Tài chính & Dịch vụ',
    cacMuc: [
      { nhan: 'Hóa đơn của tôi', duongDan: '/tai-chinh/hoa-don-cua-toi', icon: Receipt, vaiTro: CHI_SV },
      { nhan: 'Hóa đơn', duongDan: '/tai-chinh/hoa-don', icon: Receipt, vaiTro: QUAN_LY },
      { nhan: 'Bảng giá', duongDan: '/tai-chinh/bang-gia', icon: Receipt, vaiTro: CHI_QTV },
      { nhan: 'Chỉ số điện nước', duongDan: '/dich-vu/chi-so', icon: Zap, vaiTro: QUAN_LY },
    ],
  },
  {
    tieuDe: 'Tài sản & Sửa chữa',
    cacMuc: [
      { nhan: 'Gửi yêu cầu sửa chữa', duongDan: '/sua-chua/tao-yeu-cau', icon: Wrench, vaiTro: CHI_SV },
      { nhan: 'Yêu cầu của tôi', duongDan: '/sua-chua/cua-toi', icon: FileText, vaiTro: CHI_SV },
      { nhan: 'Yêu cầu sửa chữa', duongDan: '/sua-chua', icon: Wrench, vaiTro: QUAN_LY },
      { nhan: 'Loại thiết bị', duongDan: '/tai-san/loai-thiet-bi', icon: Library, vaiTro: QUAN_LY },
      { nhan: 'Thiết bị', duongDan: '/tai-san/thiet-bi', icon: Boxes, vaiTro: QUAN_LY },
      { nhan: 'Phân bổ tài sản', duongDan: '/tai-san/phan-bo', icon: PackageOpen, vaiTro: QUAN_LY },
    ],
  },
  {
    tieuDe: 'Nhân sự',
    cacMuc: [
      { nhan: 'Nhân viên quản lý', duongDan: '/nhan-su/nhan-vien', icon: UserCog, vaiTro: QUAN_LY },
    ],
  },
  {
    tieuDe: 'Hệ thống',
    cacMuc: [
      { nhan: 'Nhật ký kiểm toán', duongDan: '/he-thong/nhat-ky', icon: ScrollText, vaiTro: CHI_QTV },
      { nhan: 'Cấu hình', duongDan: '/he-thong/cau-hinh', icon: Settings, vaiTro: CHI_QTV },
    ],
  },
];

/** Lọc cây điều hướng theo vai trò đang đăng nhập. */
export function locDieuHuongTheoVaiTro(vaiTro: VaiTro): NhomDieuHuong[] {
  return DIEU_HUONG
    .map((nhom) => ({ ...nhom, cacMuc: nhom.cacMuc.filter((m) => m.vaiTro.includes(vaiTro)) }))
    .filter((nhom) => nhom.cacMuc.length > 0);
}

/** Bản đồ đường dẫn -> nhãn, phục vụ breadcrumb. */
export const NHAN_DUONG_DAN: Record<string, string> = Object.fromEntries(
  DIEU_HUONG.flatMap((n) => n.cacMuc.map((m) => [m.duongDan, m.nhan])),
);
