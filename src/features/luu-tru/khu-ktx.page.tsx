import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { dayNhaService, khuKtxService, phongService } from '@/services';
import type { KhuKtx } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã khu'),
  ten: tenDanhMuc('Tên khu', 100),
  diaChi: z.string().min(5, 'Địa chỉ phải có ít nhất 5 ký tự').max(255),
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã khu', loai: 'text', placeholder: 'KHU-C', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'ten', nhan: 'Tên khu', loai: 'text', placeholder: 'Khu C - Khu nam' },
  { khoa: 'diaChi', nhan: 'Địa chỉ', loai: 'textarea', placeholder: 'Số 5 Đường Đại học, Phường 1' },
];

export function KhuKtxPage() {
  const { data: dsDayNha = [] } = useQuery({ queryKey: ['dayNha', 'all'], queryFn: () => dayNhaService.tatCa() });
  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });

  const cot: CotBang<KhuKtx>[] = [
    { khoa: 'maSo', tieuDe: 'Mã khu', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên khu', sapXep: true },
    { khoa: 'diaChi', tieuDe: 'Địa chỉ' },
    {
      khoa: 'soDayNha', tieuDe: 'Số dãy', canPhai: true,
      render: (r) => {
        const n = dsDayNha.filter((d) => d.maKhuKtx === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
    {
      khoa: 'soPhong', tieuDe: 'Số phòng', canPhai: true,
      render: (r) => {
        const maDay = dsDayNha.filter((d) => d.maKhuKtx === r.maSo).map((d) => d.maSo);
        const n = dsPhong.filter((p) => maDay.includes(p.maDayNha)).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<KhuKtx, FormData>
      tieuDe="Khu ký túc xá"
      moTa="Cấp cao nhất trong phân cấp lưu trú: Khu → Dãy nhà → Phòng → Giường"
      tenThucThe="khu ký túc xá"
      service={khuKtxService}
      queryKey="khuKtx"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.ten}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', diaChi: '' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã, tên hoặc địa chỉ…"
    />
  );
}
