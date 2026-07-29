import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GIOI_TINH_META, TRANG_THAI_HOC_VU_META, toOptions } from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { xuatCsv, type CotXuat } from '@/lib/csv';
import { dinhDangNgay } from '@/lib/format';
import { lopService, nhomUuTienService, sinhVienService } from '@/services';
import { LoiNghiepVu, type SinhVien } from '@/types';
import { ImportSinhVienDialog } from './import.dialog';
import { SinhVienFormDialog } from './sinh-vien-form.dialog';

/**
 * MÀN HÌNH DANH SÁCH SINH VIÊN.
 *
 * Đây là màn hình mẫu thể hiện đầy đủ kiến trúc của hệ thống:
 * UI -> useTableState -> TanStack Query -> services (contract) -> mock/http.
 * Các màn hình danh sách khác sẽ đi theo đúng khuôn mẫu này.
 */
export function SinhVienListPage() {
  const bang = useTableState({ sapXepTheo: 'maSo' });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [moForm, setMoForm] = useState(false);
  const [moImport, setMoImport] = useState(false);
  const [dangSua, setDangSua] = useState<SinhVien | null>(null);
  const [dangXoa, setDangXoa] = useState<SinhVien | null>(null);

  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });
  const { data: dsNhom = [] } = useQuery({ queryKey: ['nhomUuTien', 'all'], queryFn: () => nhomUuTienService.tatCa() });

  /**
   * Xuất theo BỘ LỌC HIỆN TẠI, không phải toàn bộ bảng.
   * Người dùng lọc rồi bấm Xuất thì mong đợi nhận đúng phần đang xem.
   */
  const xuatFile = async () => {
    const kq = await sinhVienService.danhSach({ ...bang.thamSo, soDong: 0 });
    const cotXuat: CotXuat<SinhVien>[] = [
      { khoa: 'maSo', tieuDe: 'maSo' },
      { khoa: 'hoTen', tieuDe: 'hoTen' },
      { khoa: 'cccd', tieuDe: 'cccd' },
      { khoa: 'soDienThoai', tieuDe: 'soDienThoai' },
      { khoa: 'email', tieuDe: 'email' },
      { khoa: 'ngaySinh', tieuDe: 'ngaySinh' },
      { khoa: 'gioiTinh', tieuDe: 'gioiTinh' },
      { khoa: 'diaChi', tieuDe: 'diaChi' },
      { khoa: 'maLop', tieuDe: 'maLop' },
      { khoa: 'trangThaiHocVu', tieuDe: 'trangThaiHocVu' },
      { khoa: 'maNhomUuTien', tieuDe: 'maNhomUuTien' },
      { khoa: 'diemRenLuyen', tieuDe: 'diemRenLuyen' },
      { khoa: 'tenLop', tieuDe: 'tenLop', lay: (r) => dsLop.find((l) => l.maSo === r.maLop)?.ten ?? '' },
      { khoa: 'tenNhomUuTien', tieuDe: 'tenNhomUuTien', lay: (r) => dsNhom.find((n) => n.maSo === r.maNhomUuTien)?.ten ?? '' },
    ];
    const ngay = new Date().toISOString().slice(0, 10);
    xuatCsv(kq.duLieu, cotXuat, `danh-sach-sinh-vien-${ngay}.csv`);
    toast.success(`Đã xuất ${kq.tongSo} sinh viên`, {
      description: bang.coBoLocDangDung ? 'Xuất theo bộ lọc đang áp dụng.' : undefined,
    });
  };

  const { data, isFetching } = useQuery({
    queryKey: ['sinhVien', bang.thamSo],
    queryFn: () => sinhVienService.danhSach(bang.thamSo),
  });

  const xoaMutation = useMutation({
    mutationFn: (ma: string) => sinhVienService.xoa(ma),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sinhVien'] });
      toast.success('Đã xóa sinh viên');
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Không thể xóa sinh viên'),
  });

  const cot: CotBang<SinhVien>[] = [
    { khoa: 'maSo', tieuDe: 'MSSV', sapXep: true, className: 'font-medium tabular-nums' },
    { khoa: 'hoTen', tieuDe: 'Họ và tên', sapXep: true },
    {
      khoa: 'gioiTinh', tieuDe: 'Giới tính',
      render: (r) => <StatusBadge giaTri={r.gioiTinh} meta={GIOI_TINH_META} />,
    },
    {
      khoa: 'maLop', tieuDe: 'Lớp', sapXep: true,
      render: (r) => dsLop.find((l) => l.maSo === r.maLop)?.ten ?? r.maLop,
    },
    { khoa: 'soDienThoai', tieuDe: 'Điện thoại', className: 'tabular-nums' },
    { khoa: 'ngaySinh', tieuDe: 'Ngày sinh', sapXep: true, render: (r) => dinhDangNgay(r.ngaySinh) },
    {
      khoa: 'diemRenLuyen', tieuDe: 'ĐRL', sapXep: true, canPhai: true,
      render: (r) => r.diemRenLuyen.toFixed(0),
    },
    {
      khoa: 'trangThaiHocVu', tieuDe: 'Trạng thái học vụ', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.trangThaiHocVu} meta={TRANG_THAI_HOC_VU_META} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Quản lý sinh viên"
        moTa="Danh sách sinh viên trong hệ thống ký túc xá"
        hanhDong={
          <Button onClick={() => { setDangSua(null); setMoForm(true); }}>
            <Plus /> Thêm sinh viên
          </Button>
        }
      />

      <DataTable
        cot={cot}
        duLieu={data?.duLieu ?? []}
        tongSo={data?.tongSo ?? 0}
        layKhoa={(r) => r.maSo}
        dangTai={isFetching}
        bang={bang}
        placeholderTimKiem="Tìm theo MSSV, họ tên, CCCD, SĐT…"
        hienNutXuatNhap
        onXuatFile={() => void xuatFile()}
        onNhapFile={() => setMoImport(true)}
        onBamDong={(r) => navigate(`/sinh-vien/${r.maSo}`)}
        tieuDeRong="Chưa có sinh viên nào"
        moTaRong="Bấm “Thêm sinh viên” để tạo bản ghi đầu tiên."
        boLocThem={
          <>
            <Select value={bang.boLoc.gioiTinh ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('gioiTinh', v)}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Giới tính" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả giới tính</SelectItem>
                {toOptions(GIOI_TINH_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={bang.boLoc.trangThaiHocVu ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('trangThaiHocVu', v)}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Trạng thái học vụ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                {toOptions(TRANG_THAI_HOC_VU_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={bang.boLoc.maLop ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maLop', v)}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Lớp" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả lớp</SelectItem>
                {dsLop.map((l) => <SelectItem key={l.maSo} value={l.maSo}>{l.ten}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
        renderHanhDong={(row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/sinh-vien/${row.maSo}`)}>
                <Eye /> Xem chi tiết
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setDangSua(row); setMoForm(true); }}>
                <Pencil /> Chỉnh sửa
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDangXoa(row)}>
                <Trash2 /> Xóa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <SinhVienFormDialog moKhi={moForm} onDoiTrangThai={setMoForm} sinhVien={dangSua} />
      <ImportSinhVienDialog moKhi={moImport} onDoiTrangThai={setMoImport} />

      <ConfirmDialog
        moKhi={Boolean(dangXoa)}
        onDoiTrangThai={(mo) => !mo && setDangXoa(null)}
        tieuDe="Xóa sinh viên?"
        nguyHiem
        nhanXacNhan="Xóa"
        moTa={
          <span>
            Bạn sắp xóa sinh viên <strong>{dangXoa?.hoTen}</strong> (MSSV {dangXoa?.maSo}).
            Thao tác này không thể hoàn tác.
          </span>
        }
        onXacNhan={async () => { if (dangXoa) await xoaMutation.mutateAsync(dangXoa.maSo); }}
      />
    </div>
  );
}
