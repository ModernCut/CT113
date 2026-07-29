import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MUC_DO_KY_LUAT_META, MucDoKyLuat, toOptions } from '@/config/enums';
import { dinhDangNgay } from '@/lib/format';
import { kyLuatService, sinhVienService } from '@/services';
import type { KyLuat } from '@/types';
import { maDanhMuc, ngay } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã kỷ luật'),
  maSinhVien: z.string().min(1, 'Vui lòng chọn sinh viên'),
  mucDo: z.nativeEnum(MucDoKyLuat, { required_error: 'Vui lòng chọn mức độ' }),
  lyDo: z.string().min(10, 'Lý do phải có ít nhất 10 ký tự').max(500),
  ngayHieuLuc: ngay('Ngày hiệu lực'),
  ngayHetHieuLuc: ngay('Ngày hết hiệu lực'),
  maNguoiLap: z.string().min(1),
}).refine((d) => new Date(d.ngayHetHieuLuc) > new Date(d.ngayHieuLuc), {
  message: 'Ngày hết hiệu lực phải sau ngày hiệu lực',
  path: ['ngayHetHieuLuc'],
});
type FormData = z.infer<typeof schema>;

function conHieuLuc(k: KyLuat): boolean {
  const now = Date.now();
  return new Date(k.ngayHieuLuc).getTime() <= now && now <= new Date(k.ngayHetHieuLuc).getTime();
}

export function KyLuatPage() {
  const { data: dsSinhVien = [] } = useQuery({ queryKey: ['sinhVien', 'all'], queryFn: () => sinhVienService.tatCa() });
  const tenSv = useMemo(
    () => Object.fromEntries(dsSinhVien.map((s) => [s.maSo, s.hoTen])),
    [dsSinhVien],
  );

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã kỷ luật', loai: 'text', placeholder: 'KL015', khoaKhiSua: true },
    {
      khoa: 'maSinhVien', nhan: 'Sinh viên', loai: 'select',
      tuyChon: dsSinhVien.slice(0, 300).map((s) => ({ value: s.maSo, label: `${s.maSo} — ${s.hoTen}` })),
    },
    {
      khoa: 'mucDo', nhan: 'Mức độ kỷ luật', loai: 'select',
      tuyChon: toOptions(MUC_DO_KY_LUAT_META),
      ghiChu: 'Mức "Buộc rời KTX" sẽ chặn sinh viên đăng ký lưu trú (BR-00)',
    },
    { khoa: 'ngayHieuLuc', nhan: 'Ngày hiệu lực', loai: 'date' },
    { khoa: 'ngayHetHieuLuc', nhan: 'Ngày hết hiệu lực', loai: 'date' },
    { khoa: 'lyDo', nhan: 'Lý do kỷ luật', loai: 'textarea', placeholder: 'Mô tả cụ thể hành vi vi phạm…' },
  ];

  const cot: CotBang<KyLuat>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    {
      khoa: 'maSinhVien', tieuDe: 'Sinh viên', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{tenSv[r.maSinhVien] ?? '—'}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{r.maSinhVien}</span>
        </span>
      ),
    },
    { khoa: 'mucDo', tieuDe: 'Mức độ', sapXep: true, render: (r) => <StatusBadge giaTri={r.mucDo} meta={MUC_DO_KY_LUAT_META} /> },
    { khoa: 'lyDo', tieuDe: 'Lý do', className: 'max-w-sm' },
    {
      khoa: 'ngayHieuLuc', tieuDe: 'Hiệu lực', sapXep: true,
      render: (r) => (
        <span className="whitespace-nowrap text-xs">
          {dinhDangNgay(r.ngayHieuLuc)} – {dinhDangNgay(r.ngayHetHieuLuc)}
        </span>
      ),
    },
    {
      khoa: 'tinhTrang', tieuDe: 'Tình trạng',
      render: (r) => (
        <Badge variant={conHieuLuc(r) ? 'destructive' : 'muted'}>
          {conHieuLuc(r) ? 'Còn hiệu lực' : 'Đã hết hiệu lực'}
        </Badge>
      ),
    },
  ];

  return (
    <CrudPage<KyLuat, FormData>
      tieuDe="Kỷ luật sinh viên"
      moTa="Kỷ luật mức “Buộc rời KTX” còn hiệu lực sẽ chặn sinh viên đăng ký lưu trú (BR-00)"
      tenThucThe="kỷ luật"
      service={kyLuatService}
      queryKey="kyLuat"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `kỷ luật ${r.maSo} của ${tenSv[r.maSinhVien] ?? r.maSinhVien}`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{
        maSo: '', maSinhVien: '', mucDo: 'KHIEN_TRACH', lyDo: '',
        ngayHieuLuc: '', ngayHetHieuLuc: '', maNguoiLap: 'ND003',
      }}
      sapXepMacDinh="ngayHieuLuc"
      placeholderTimKiem="Tìm theo mã, MSSV hoặc lý do…"
      boLocThem={(bang) => (
        <Select value={bang.boLoc.mucDo ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('mucDo', v)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Mức độ" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả mức độ</SelectItem>
            {toOptions(MUC_DO_KY_LUAT_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    />
  );
}
