import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/dashboard-layout';
import { LoginPage } from '@/features/auth/login.page';
import { DashboardPage } from '@/features/dashboard/dashboard.page';
import { SinhVienListPage } from '@/features/sinh-vien/sinh-vien-list.page';
import { SinhVienDetailPage } from '@/features/sinh-vien/sinh-vien-detail.page';
import { KyLuatPage } from '@/features/sinh-vien/ky-luat.page';
import { NhomUuTienPage } from '@/features/sinh-vien/nhom-uu-tien.page';
import { LoaiThietBiPage } from '@/features/tai-san/loai-thiet-bi.page';
import { ThietBiPage } from '@/features/tai-san/thiet-bi.page';
import { PhanBoTaiSanPage } from '@/features/tai-san/phan-bo.page';
import { TaoYeuCauSuaChuaPage } from '@/features/sua-chua/tao-yeu-cau.page';
import { YeuCauCuaToiPage } from '@/features/sua-chua/yeu-cau-cua-toi.page';
import { QuanLySuaChuaPage } from '@/features/sua-chua/quan-ly-sua-chua.page';
import { DotDangKyPage } from '@/features/dang-ky/dot-dang-ky.page';
import { TaoDonDangKyPage } from '@/features/dang-ky/tao-don.page';
import { DonCuaToiPage } from '@/features/dang-ky/don-cua-toi.page';
import { DuyetDonPage } from '@/features/xet-duyet/duyet-don.page';
import { QuanLyLuuTruPage } from '@/features/luu-tru/quan-ly-luu-tru.page';
import { QuanLyHopDongPage } from '@/features/hop-dong/quan-ly-hop-dong.page';
import { HopDongCuaToiPage } from '@/features/hop-dong/hop-dong-cua-toi.page';
import { DonViDaoTaoPage } from '@/features/danh-muc/don-vi-dao-tao.page';
import { HocKyPage } from '@/features/danh-muc/hoc-ky.page';
import { KhoaHocPage } from '@/features/danh-muc/khoa-hoc.page';
import { LopPage } from '@/features/danh-muc/lop.page';
import { NamHocPage } from '@/features/danh-muc/nam-hoc.page';
import { NganhPage } from '@/features/danh-muc/nganh.page';
import { NhanVienPage } from '@/features/danh-muc/nhan-vien.page';
import { DayNhaPage } from '@/features/luu-tru/day-nha.page';
import { KhuKtxPage } from '@/features/luu-tru/khu-ktx.page';
import { LoaiPhongPage } from '@/features/luu-tru/loai-phong.page';
import { PhongDetailPage } from '@/features/luu-tru/phong-detail.page';
import { PhongListPage } from '@/features/luu-tru/phong-list.page';
import { SoDoGiuongPage } from '@/features/luu-tru/so-do-giuong.page';
import { ForbiddenPage } from '@/pages/forbidden.page';
import { NotFoundPage } from '@/pages/not-found.page';
import { PlaceholderPage } from '@/pages/placeholder.page';
import { RequireAuth, RequireRole } from './guards';

const QUAN_LY = ['NHAN_VIEN_QLKTX', 'QUAN_TRI_VIEN'] as const;
const CHI_QTV = ['QUAN_TRI_VIEN'] as const;
const CHI_SV = ['SINH_VIEN'] as const;

/** Rút gọn khai báo màn hình chưa xây dựng. */
const tam = (tieuDe: string, phase: string) => <PlaceholderPage tieuDe={tieuDe} phase={phase} />;

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/403', element: <ForbiddenPage /> },
          { path: '/profile', element: tam('Hồ sơ cá nhân', 'phase P0') },

          /* ── Chỉ Sinh viên ── */
          {
            element: <RequireRole vaiTro={[...CHI_SV]} />,
            children: [
              { path: '/dang-ky/tao-don', element: <TaoDonDangKyPage /> },
              { path: '/dang-ky/don-cua-toi', element: <DonCuaToiPage /> },
              { path: '/hop-dong/cua-toi', element: <HopDongCuaToiPage /> },
              { path: '/tai-chinh/hoa-don-cua-toi', element: tam('Hóa đơn của tôi', 'phase P4') },
              { path: '/sua-chua/tao-yeu-cau', element: <TaoYeuCauSuaChuaPage /> },
              { path: '/sua-chua/cua-toi', element: <YeuCauCuaToiPage /> },
            ],
          },

          /* ── Nhân viên QLKTX + Quản trị viên ── */
          {
            element: <RequireRole vaiTro={[...QUAN_LY]} />,
            children: [
              { path: '/sinh-vien', element: <SinhVienListPage /> },
              { path: '/sinh-vien/ky-luat', element: <KyLuatPage /> },
              { path: '/sinh-vien/:maSo', element: <SinhVienDetailPage /> },
              { path: '/dang-ky/duyet-don', element: <DuyetDonPage /> },
              { path: '/xep-phong', element: <QuanLyLuuTruPage /> },
              { path: '/hop-dong', element: <QuanLyHopDongPage /> },
              /* ── P1: Danh mục lưu trú ── */
              { path: '/luu-tru/khu', element: <KhuKtxPage /> },
              { path: '/luu-tru/day-nha', element: <DayNhaPage /> },
              { path: '/luu-tru/loai-phong', element: <LoaiPhongPage /> },
              { path: '/luu-tru/phong', element: <PhongListPage /> },
              { path: '/luu-tru/phong/:maPhong', element: <PhongDetailPage /> },
              { path: '/luu-tru/so-do', element: <SoDoGiuongPage /> },

              /* ── P1: Danh mục học vụ ── */
              { path: '/hoc-vu/nam-hoc', element: <NamHocPage /> },
              { path: '/hoc-vu/hoc-ky', element: <HocKyPage /> },
              { path: '/hoc-vu/don-vi-dao-tao', element: <DonViDaoTaoPage /> },
              { path: '/hoc-vu/nganh', element: <NganhPage /> },
              { path: '/hoc-vu/khoa-hoc', element: <KhoaHocPage /> },
              { path: '/hoc-vu/lop', element: <LopPage /> },

              /* ── P1: Nhân sự ── */
              { path: '/nhan-su/nhan-vien', element: <NhanVienPage /> },
              { path: '/tai-chinh/hoa-don', element: tam('Hóa đơn', 'phase P4') },
              { path: '/dich-vu/chi-so', element: tam('Ghi chỉ số điện nước', 'phase P4') },
              { path: '/sua-chua', element: <QuanLySuaChuaPage /> },
              { path: '/tai-san/loai-thiet-bi', element: <LoaiThietBiPage /> },
              { path: '/tai-san/thiet-bi', element: <ThietBiPage /> },
              { path: '/tai-san/phan-bo', element: <PhanBoTaiSanPage /> },
            ],
          },

          /* ── Chỉ Quản trị viên ── */
          {
            element: <RequireRole vaiTro={[...CHI_QTV]} />,
            children: [
              { path: '/dang-ky/dot', element: <DotDangKyPage /> },
              { path: '/sinh-vien/nhom-uu-tien', element: <NhomUuTienPage /> },
              { path: '/tai-chinh/bang-gia', element: tam('Bảng giá', 'phase P4') },
              { path: '/he-thong/nhat-ky', element: tam('Nhật ký kiểm toán', 'phase P6') },
              { path: '/he-thong/cau-hinh', element: tam('Cấu hình hệ thống', 'phase P6') },
            ],
          },

          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
