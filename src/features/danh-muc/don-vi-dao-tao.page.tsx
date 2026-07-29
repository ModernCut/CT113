import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { donViDaoTaoService, nganhService } from '@/services';
import type { DonViDaoTao } from '@/types';
import { maDanhMuc, tenDanhMuc } from './schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã đơn vị'),
  ten: tenDanhMuc('Tên đơn vị', 150),
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã đơn vị', loai: 'text', placeholder: 'CNTT', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'ten', nhan: 'Tên đơn vị đào tạo', loai: 'text', placeholder: 'Khoa Công nghệ Thông tin', rongToanBo: true },
];

export function DonViDaoTaoPage() {
  const { data: dsNganh = [] } = useQuery({ queryKey: ['nganh', 'all'], queryFn: () => nganhService.tatCa() });

  const cot: CotBang<DonViDaoTao>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên đơn vị đào tạo', sapXep: true },
    {
      khoa: 'soNganh', tieuDe: 'Số ngành', canPhai: true,
      render: (r) => {
        const n = dsNganh.filter((x) => x.maDonViDaoTao === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<DonViDaoTao, FormData>
      tieuDe="Đơn vị đào tạo"
      moTa="Khoa / viện quản lý các ngành học"
      tenThucThe="đơn vị đào tạo"
      service={donViDaoTaoService}
      queryKey="donViDaoTao"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.ten}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên đơn vị…"
    />
  );
}
