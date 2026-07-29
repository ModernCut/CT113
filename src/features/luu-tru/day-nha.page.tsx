import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { dayNhaService, khuKtxService, nhanVienService, phongService } from '@/services';
import type { DayNha } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const KHONG_PHAN_CONG = 'NONE';

const schema = z.object({
  maSo: maDanhMuc('Mã dãy nhà'),
  ten: tenDanhMuc('Tên dãy nhà', 100),
  soTang: z.coerce.number().int().min(1, 'Dãy nhà phải có ít nhất 1 tầng').max(30, 'Tối đa 30 tầng'),
  maKhuKtx: z.string().min(1, 'Vui lòng chọn khu ký túc xá'),
  maNhanVienPhuTrach: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function DayNhaPage() {
  const { data: dsKhu = [] } = useQuery({ queryKey: ['khuKtx', 'all'], queryFn: () => khuKtxService.tatCa() });
  const { data: dsNhanVien = [] } = useQuery({ queryKey: ['nhanVien', 'all'], queryFn: () => nhanVienService.tatCa() });
  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });

  const tenKhu = useMemo(() => Object.fromEntries(dsKhu.map((k) => [k.maSo, k.ten])), [dsKhu]);
  const tenNv = useMemo(() => Object.fromEntries(dsNhanVien.map((n) => [n.maSo, n.hoTen])), [dsNhanVien]);

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã dãy nhà', loai: 'text', placeholder: 'A4', khoaKhiSua: true,
      ghiChu: 'Dùng làm tiền tố mã phòng: [MaDayNha]-[Tầng][SốPhòng] (BR-08)' },
    { khoa: 'ten', nhan: 'Tên dãy nhà', loai: 'text', placeholder: 'Dãy A4' },
    { khoa: 'maKhuKtx', nhan: 'Khu ký túc xá', loai: 'select', tuyChon: dsKhu.map((k) => ({ value: k.maSo, label: k.ten })) },
    { khoa: 'soTang', nhan: 'Số tầng', loai: 'number', min: 1, max: 30,
      ghiChu: 'Phòng chỉ được tạo ở tầng nằm trong khoảng này' },
    {
      khoa: 'maNhanVienPhuTrach', nhan: 'Nhân viên phụ trách', loai: 'select', rongToanBo: true,
      tuyChon: [
        { value: KHONG_PHAN_CONG, label: 'Chưa phân công' },
        ...dsNhanVien.map((n) => ({ value: n.maSo, label: `${n.hoTen} — ${n.chucVu}` })),
      ],
    },
  ];

  const cot: CotBang<DayNha>[] = [
    { khoa: 'maSo', tieuDe: 'Mã dãy', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên dãy nhà', sapXep: true },
    { khoa: 'maKhuKtx', tieuDe: 'Khu', sapXep: true, render: (r) => tenKhu[r.maKhuKtx] ?? r.maKhuKtx },
    { khoa: 'soTang', tieuDe: 'Số tầng', sapXep: true, canPhai: true },
    {
      khoa: 'soPhong', tieuDe: 'Số phòng', canPhai: true,
      render: (r) => {
        const n = dsPhong.filter((p) => p.maDayNha === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
    {
      khoa: 'maNhanVienPhuTrach', tieuDe: 'Nhân viên phụ trách',
      render: (r) => r.maNhanVienPhuTrach
        ? (tenNv[r.maNhanVienPhuTrach] ?? r.maNhanVienPhuTrach)
        : <span className="text-muted-foreground text-xs">Chưa phân công</span>,
    },
  ];

  return (
    <CrudPage<DayNha, FormData>
      tieuDe="Dãy nhà"
      moTa="Dãy nhà thuộc khu ký túc xá — mã dãy là tiền tố của mã phòng"
      tenThucThe="dãy nhà"
      service={dayNhaService}
      queryKey="dayNha"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.ten}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', soTang: 5, maKhuKtx: '', maNhanVienPhuTrach: KHONG_PHAN_CONG }}
      sangForm={(r) => ({ ...r, maNhanVienPhuTrach: r.maNhanVienPhuTrach ?? KHONG_PHAN_CONG })}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên dãy nhà…"
      boLocThem={(bang) => (
        <Select value={bang.boLoc.maKhuKtx ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maKhuKtx', v)}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Khu KTX" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả khu</SelectItem>
            {dsKhu.map((k) => <SelectItem key={k.maSo} value={k.maSo}>{k.ten}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    />
  );
}
