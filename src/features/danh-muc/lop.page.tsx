import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { khoaHocService, lopService, nganhService, sinhVienService } from '@/services';
import type { Lop } from '@/types';
import { maDanhMuc, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã lớp'),
  ten: tenDanhMuc('Tên lớp', 150),
  maNganh: z.string().min(1, 'Vui lòng chọn ngành'),
  maKhoaHoc: z.string().min(1, 'Vui lòng chọn khóa học'),
});
type FormData = z.infer<typeof schema>;

export function LopPage() {
  const { data: dsNganh = [] } = useQuery({ queryKey: ['nganh', 'all'], queryFn: () => nganhService.tatCa() });
  const { data: dsKhoa = [] } = useQuery({ queryKey: ['khoaHoc', 'all'], queryFn: () => khoaHocService.tatCa() });
  const { data: dsSinhVien = [] } = useQuery({ queryKey: ['sinhVien', 'all'], queryFn: () => sinhVienService.tatCa() });

  const tenNganh = useMemo(() => Object.fromEntries(dsNganh.map((n) => [n.maSo, n.ten])), [dsNganh]);
  const tenKhoa = useMemo(() => Object.fromEntries(dsKhoa.map((k) => [k.maSo, k.ten])), [dsKhoa]);
  const demSvTheoLop = useMemo(() => {
    const m: Record<string, number> = {};
    for (const sv of dsSinhVien) m[sv.maLop] = (m[sv.maLop] ?? 0) + 1;
    return m;
  }, [dsSinhVien]);

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã lớp', loai: 'text', placeholder: 'KTPM261', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
    { khoa: 'ten', nhan: 'Tên lớp', loai: 'text', placeholder: 'Kỹ thuật Phần mềm K26 - Lớp 1', rongToanBo: true },
    { khoa: 'maNganh', nhan: 'Ngành', loai: 'select', tuyChon: dsNganh.map((n) => ({ value: n.maSo, label: n.ten })) },
    { khoa: 'maKhoaHoc', nhan: 'Khóa học', loai: 'select', tuyChon: dsKhoa.map((k) => ({ value: k.maSo, label: k.ten })) },
  ];

  const cot: CotBang<Lop>[] = [
    { khoa: 'maSo', tieuDe: 'Mã lớp', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên lớp', sapXep: true },
    { khoa: 'maNganh', tieuDe: 'Ngành', sapXep: true, render: (r) => tenNganh[r.maNganh] ?? r.maNganh },
    { khoa: 'maKhoaHoc', tieuDe: 'Khóa', sapXep: true, render: (r) => tenKhoa[r.maKhoaHoc] ?? r.maKhoaHoc },
    {
      khoa: 'soSinhVien', tieuDe: 'Số SV', canPhai: true,
      render: (r) => {
        const n = demSvTheoLop[r.maSo] ?? 0;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<Lop, FormData>
      tieuDe="Lớp"
      moTa="Danh mục lớp — đơn vị quản lý sinh viên"
      tenThucThe="lớp"
      service={lopService}
      queryKey="lop"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `lớp ${r.ten}`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', maNganh: '', maKhoaHoc: '' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên lớp…"
      boLocThem={(bang) => (
        <>
          <Select value={bang.boLoc.maNganh ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maNganh', v)}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Ngành" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả ngành</SelectItem>
              {dsNganh.map((n) => <SelectItem key={n.maSo} value={n.maSo}>{n.ten}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={bang.boLoc.maKhoaHoc ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maKhoaHoc', v)}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Khóa" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả khóa</SelectItem>
              {dsKhoa.map((k) => <SelectItem key={k.maSo} value={k.maSo}>{k.ten}</SelectItem>)}
            </SelectContent>
          </Select>
        </>
      )}
    />
  );
}
