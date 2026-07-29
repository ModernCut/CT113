import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { dinhDangNgay } from '@/lib/format';
import { hocKyService, namHocService } from '@/services';
import type { HocKy } from '@/types';
import { maDanhMuc, ngay, ngayKetThucSauNgayBatDau, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã học kỳ'),
  ten: tenDanhMuc('Tên học kỳ', 50),
  maNamHoc: z.string().min(1, 'Vui lòng chọn năm học'),
  ngayBatDau: ngay('Ngày bắt đầu'),
  ngayKetThuc: ngay('Ngày kết thúc'),
  soThang: z.coerce.number().int().min(1, 'Số tháng tối thiểu là 1').max(12, 'Số tháng tối đa là 12'),
}).refine(ngayKetThucSauNgayBatDau, { message: 'Ngày kết thúc phải sau ngày bắt đầu', path: ['ngayKetThuc'] });

type FormData = z.infer<typeof schema>;

export function HocKyPage() {
  const { data: dsNamHoc = [] } = useQuery({ queryKey: ['namHoc', 'all'], queryFn: () => namHocService.tatCa() });

  const tenNamHoc = useMemo(
    () => Object.fromEntries(dsNamHoc.map((n) => [n.maSo, n.ten])),
    [dsNamHoc],
  );

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã học kỳ', loai: 'text', placeholder: 'HK1-2026', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
    { khoa: 'ten', nhan: 'Tên học kỳ', loai: 'text', placeholder: 'Học kỳ 1' },
    {
      khoa: 'maNamHoc', nhan: 'Năm học', loai: 'select',
      tuyChon: dsNamHoc.map((n) => ({ value: n.maSo, label: n.ten })),
    },
    {
      khoa: 'soThang', nhan: 'Số tháng của học kỳ', loai: 'number', min: 1, max: 12,
      ghiChu: 'Dùng trong công thức tính lệ phí: đơn giá/tháng × số tháng (BR-03)',
    },
    { khoa: 'ngayBatDau', nhan: 'Ngày bắt đầu', loai: 'date' },
    { khoa: 'ngayKetThuc', nhan: 'Ngày kết thúc', loai: 'date' },
  ];

  const cot: CotBang<HocKy>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Học kỳ', sapXep: true },
    { khoa: 'maNamHoc', tieuDe: 'Năm học', sapXep: true, render: (r) => tenNamHoc[r.maNamHoc] ?? r.maNamHoc },
    { khoa: 'ngayBatDau', tieuDe: 'Bắt đầu', sapXep: true, render: (r) => dinhDangNgay(r.ngayBatDau) },
    { khoa: 'ngayKetThuc', tieuDe: 'Kết thúc', sapXep: true, render: (r) => dinhDangNgay(r.ngayKetThuc) },
    { khoa: 'soThang', tieuDe: 'Số tháng', sapXep: true, canPhai: true },
  ];

  return (
    <CrudPage<HocKy, FormData>
      tieuDe="Học kỳ"
      moTa="Danh mục học kỳ — cơ sở tính lệ phí lưu trú theo BR-03"
      tenThucThe="học kỳ"
      service={hocKyService}
      queryKey="hocKy"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `${r.ten} (${tenNamHoc[r.maNamHoc] ?? r.maNamHoc})`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', maNamHoc: '', ngayBatDau: '', ngayKetThuc: '', soThang: 5 }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên học kỳ…"
      boLocThem={(bang) => (
        <Select value={bang.boLoc.maNamHoc ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maNamHoc', v)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Năm học" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả năm học</SelectItem>
            {dsNamHoc.map((n) => <SelectItem key={n.maSo} value={n.maSo}>{n.ten}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    />
  );
}
