import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { dinhDangNgay } from '@/lib/format';
import { namHocService } from '@/services';
import type { NamHoc } from '@/types';
import { maDanhMuc, ngay, ngayKetThucSauNgayBatDau, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã năm học'),
  ten: tenDanhMuc('Tên năm học', 20),
  namBatDau: z.coerce.number().int().min(2000, 'Năm bắt đầu từ 2000 trở đi').max(2100),
  namKetThuc: z.coerce.number().int().min(2000).max(2100),
  ngayBatDau: ngay('Ngày bắt đầu'),
  ngayKetThuc: ngay('Ngày kết thúc'),
  laHienTai: z.boolean(),
})
  .refine((d) => d.namKetThuc === d.namBatDau + 1, {
    message: 'Năm kết thúc phải liền sau năm bắt đầu (VD: 2025 → 2026)',
    path: ['namKetThuc'],
  })
  .refine(ngayKetThucSauNgayBatDau, {
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
    path: ['ngayKetThuc'],
  });

type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã năm học', loai: 'text', placeholder: 'NH-2026', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'ten', nhan: 'Tên năm học', loai: 'text', placeholder: '2026-2027' },
  { khoa: 'namBatDau', nhan: 'Năm bắt đầu', loai: 'number', min: 2000, max: 2100 },
  { khoa: 'namKetThuc', nhan: 'Năm kết thúc', loai: 'number', min: 2000, max: 2100 },
  { khoa: 'ngayBatDau', nhan: 'Ngày bắt đầu', loai: 'date' },
  { khoa: 'ngayKetThuc', nhan: 'Ngày kết thúc', loai: 'date' },
  { khoa: 'laHienTai', nhan: 'Đặt làm năm học hiện tại', loai: 'checkbox', rongToanBo: true },
];

const cot: CotBang<NamHoc>[] = [
  { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
  {
    khoa: 'ten', tieuDe: 'Năm học', sapXep: true,
    render: (r) => (
      <span className="flex items-center gap-2">
        {r.ten}
        {r.laHienTai && (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="h-3 w-3" /> Hiện tại
          </Badge>
        )}
      </span>
    ),
  },
  { khoa: 'ngayBatDau', tieuDe: 'Ngày bắt đầu', sapXep: true, render: (r) => dinhDangNgay(r.ngayBatDau) },
  { khoa: 'ngayKetThuc', tieuDe: 'Ngày kết thúc', sapXep: true, render: (r) => dinhDangNgay(r.ngayKetThuc) },
];

export function NamHocPage() {
  return (
    <CrudPage<NamHoc, FormData>
      tieuDe="Năm học"
      moTa="Danh mục năm học — mỗi năm học chứa nhiều học kỳ"
      tenThucThe="năm học"
      service={namHocService}
      queryKey="namHoc"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `năm học ${r.ten}`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{
        maSo: '', ten: '', namBatDau: new Date().getFullYear(), namKetThuc: new Date().getFullYear() + 1,
        ngayBatDau: '', ngayKetThuc: '', laHienTai: false,
      }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên năm học…"
    />
  );
}
