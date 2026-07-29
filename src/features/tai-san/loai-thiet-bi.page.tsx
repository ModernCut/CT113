import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { dinhDangTien } from '@/lib/format';
import { loaiThietBiService, thietBiService } from '@/services';
import type { LoaiThietBi } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã loại thiết bị'),
  ten: tenDanhMuc('Tên loại thiết bị', 100),
  giaTri: z.coerce.number().min(0, 'Giá trị không được âm'),
  donViTinh: z.string().min(1, 'Vui lòng nhập đơn vị tính').max(20),
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã loại thiết bị', loai: 'text', placeholder: 'LTB-MAYLANH', khoaKhiSua: true },
  { khoa: 'ten', nhan: 'Tên loại thiết bị', loai: 'text', placeholder: 'Máy lạnh treo tường' },
  {
    khoa: 'giaTri', nhan: 'Giá trị đơn vị (VNĐ)', loai: 'number', min: 0, buocNhay: 10000,
    ghiChu: 'Dùng để tính tổng giá trị tài sản và mức bồi thường khi hư hỏng',
  },
  { khoa: 'donViTinh', nhan: 'Đơn vị tính', loai: 'text', placeholder: 'Cái / Bộ / Bình' },
];

export function LoaiThietBiPage() {
  const { data: dsThietBi = [] } = useQuery({ queryKey: ['thietBi', 'all'], queryFn: () => thietBiService.tatCa() });

  const cot: CotBang<LoaiThietBi>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên loại thiết bị', sapXep: true },
    { khoa: 'donViTinh', tieuDe: 'ĐVT' },
    { khoa: 'giaTri', tieuDe: 'Giá trị đơn vị', sapXep: true, canPhai: true, render: (r) => dinhDangTien(r.giaTri) },
    {
      khoa: 'soLuong', tieuDe: 'Số lượng', canPhai: true,
      render: (r) => {
        const n = dsThietBi.filter((t) => t.maLoaiThietBi === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
    {
      khoa: 'tongGiaTri', tieuDe: 'Tổng giá trị', canPhai: true,
      render: (r) => {
        const n = dsThietBi.filter((t) => t.maLoaiThietBi === r.maSo && t.tinhTrang !== 'DA_THANH_LY').length;
        return <span className="font-medium">{dinhDangTien(n * r.giaTri)}</span>;
      },
    },
  ];

  return (
    <CrudPage<LoaiThietBi, FormData>
      tieuDe="Loại thiết bị"
      moTa="Danh mục loại tài sản trang bị trong ký túc xá"
      tenThucThe="loại thiết bị"
      service={loaiThietBiService}
      queryKey="loaiThietBi"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.ten}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', ten: '', giaTri: 0, donViTinh: 'Cái' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên loại thiết bị…"
    />
  );
}
