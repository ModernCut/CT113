import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GIOI_TINH_META, GioiTinh, toOptions } from '@/config/enums';
import { loaiPhongService, phongService } from '@/services';
import type { LoaiPhong } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã loại phòng'),
  tenLoai: tenDanhMuc('Tên loại phòng', 100),
  phanLoaiNamNu: z.nativeEnum(GioiTinh, { required_error: 'Vui lòng chọn phân loại nam/nữ' }),
  sucChua: z.coerce.number().int().min(1, 'Sức chứa tối thiểu là 1').max(20, 'Sức chứa tối đa là 20'),
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã loại phòng', loai: 'text', placeholder: 'LP-N10', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'tenLoai', nhan: 'Tên loại phòng', loai: 'text', placeholder: 'Phòng nam 10 người' },
  {
    khoa: 'phanLoaiNamNu', nhan: 'Phân loại nam/nữ', loai: 'select',
    tuyChon: toOptions(GIOI_TINH_META),
    ghiChu: 'Dùng để lọc phòng phù hợp giới tính sinh viên (BR-01)',
  },
  { khoa: 'sucChua', nhan: 'Sức chứa mặc định', loai: 'number', min: 1, max: 20,
    ghiChu: 'Số giường mặc định khi tạo phòng mới thuộc loại này' },
];

export function LoaiPhongPage() {
  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });

  const cot: CotBang<LoaiPhong>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'tenLoai', tieuDe: 'Tên loại phòng', sapXep: true },
    {
      khoa: 'phanLoaiNamNu', tieuDe: 'Phân loại', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.phanLoaiNamNu} meta={GIOI_TINH_META} />,
    },
    { khoa: 'sucChua', tieuDe: 'Sức chứa', sapXep: true, canPhai: true },
    {
      khoa: 'soPhong', tieuDe: 'Số phòng áp dụng', canPhai: true,
      render: (r) => {
        const n = dsPhong.filter((p) => p.maLoaiPhong === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<LoaiPhong, FormData>
      tieuDe="Loại phòng"
      moTa="Định nghĩa sức chứa và phân loại nam/nữ cho từng loại phòng"
      tenThucThe="loại phòng"
      service={loaiPhongService}
      queryKey="loaiPhong"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.tenLoai}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', tenLoai: '', phanLoaiNamNu: 'NAM', sucChua: 4 }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã hoặc tên loại phòng…"
      boLocThem={(bang) => (
        <Select value={bang.boLoc.phanLoaiNamNu ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('phanLoaiNamNu', v)}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Phân loại" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả phân loại</SelectItem>
            {toOptions(GIOI_TINH_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
    />
  );
}
