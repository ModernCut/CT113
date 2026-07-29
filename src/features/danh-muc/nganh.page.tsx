import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { donViDaoTaoService, lopService, nganhService } from '@/services';
import type { Nganh } from '@/types';
import { maDanhMuc, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã ngành'),
  ten: tenDanhMuc('Tên ngành', 150),
  maDonViDaoTao: z.string().min(1, 'Vui lòng chọn đơn vị đào tạo'),
});
type FormData = z.infer<typeof schema>;

export function NganhPage() {
  const { data: dsDvdt = [] } = useQuery({ queryKey: ['donViDaoTao', 'all'], queryFn: () => donViDaoTaoService.tatCa() });
  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });

  const tenDvdt = useMemo(() => Object.fromEntries(dsDvdt.map((d) => [d.maSo, d.ten])), [dsDvdt]);

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã ngành', loai: 'text', placeholder: 'KTPM', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
    { khoa: 'ten', nhan: 'Tên ngành', loai: 'text', placeholder: 'Kỹ thuật Phần mềm' },
    {
      khoa: 'maDonViDaoTao', nhan: 'Đơn vị đào tạo', loai: 'select', rongToanBo: true,
      tuyChon: dsDvdt.map((d) => ({ value: d.maSo, label: d.ten })),
    },
  ];

  const cot: CotBang<Nganh>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên ngành', sapXep: true },
    { khoa: 'maDonViDaoTao', tieuDe: 'Đơn vị đào tạo', sapXep: true, render: (r) => tenDvdt[r.maDonViDaoTao] ?? r.maDonViDaoTao },
    {
      khoa: 'soLop', tieuDe: 'Số lớp', canPhai: true,
      render: (r) => {
        const n = dsLop.filter((l) => l.maNganh === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<Nganh, FormData>
      tieuDe="Ngành học"
      moTa="Danh mục ngành đào tạo, trực thuộc đơn vị đào tạo"
      tenThucThe="ngành"
      service={nganhService}
      queryKey="nganh"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `ngành ${r.ten}`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', maDonViDaoTao: '' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên ngành…"
      boLocThem={(bang) => (
        <Select value={bang.boLoc.maDonViDaoTao ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maDonViDaoTao', v)}>
          <SelectTrigger className="w-[220px]"><SelectValue placeholder="Đơn vị đào tạo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả đơn vị</SelectItem>
            {dsDvdt.map((d) => <SelectItem key={d.maSo} value={d.maSo}>{d.ten}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    />
  );
}
