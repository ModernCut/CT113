import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { khoaHocService, lopService } from '@/services';
import type { KhoaHoc } from '@/types';
import { maDanhMuc, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã khóa'),
  ten: tenDanhMuc('Tên khóa', 50),
  namNhapHoc: z.coerce.number().int().min(2000, 'Năm nhập học từ 2000 trở đi').max(2100),
  namTotNghiepDuKien: z.coerce.number().int().min(2000).max(2100),
}).refine((d) => d.namTotNghiepDuKien > d.namNhapHoc, {
  message: 'Năm tốt nghiệp dự kiến phải sau năm nhập học',
  path: ['namTotNghiepDuKien'],
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã khóa', loai: 'text', placeholder: 'K26', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'ten', nhan: 'Tên khóa', loai: 'text', placeholder: 'Khóa 26' },
  { khoa: 'namNhapHoc', nhan: 'Năm nhập học', loai: 'number', min: 2000, max: 2100 },
  { khoa: 'namTotNghiepDuKien', nhan: 'Năm tốt nghiệp dự kiến', loai: 'number', min: 2000, max: 2100 },
];

export function KhoaHocPage() {
  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });

  const cot: CotBang<KhoaHoc>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên khóa', sapXep: true },
    { khoa: 'namNhapHoc', tieuDe: 'Năm nhập học', sapXep: true, canPhai: true },
    { khoa: 'namTotNghiepDuKien', tieuDe: 'TN dự kiến', sapXep: true, canPhai: true },
    {
      khoa: 'soLop', tieuDe: 'Số lớp', canPhai: true,
      render: (r) => {
        const n = dsLop.filter((l) => l.maKhoaHoc === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<KhoaHoc, FormData>
      tieuDe="Khóa học"
      moTa="Danh mục khóa tuyển sinh (K22, K23…)"
      tenThucThe="khóa học"
      service={khoaHocService}
      queryKey="khoaHoc"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.ten}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{
        maSo: '', ten: '',
        namNhapHoc: new Date().getFullYear(), namTotNghiepDuKien: new Date().getFullYear() + 4,
      }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên khóa…"
    />
  );
}
