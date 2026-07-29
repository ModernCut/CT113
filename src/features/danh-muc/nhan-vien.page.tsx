import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { dayNhaService, nhanVienService } from '@/services';
import type { NhanVienQuanLy } from '@/types';
import { emailTuyChon, maDanhMuc, soDienThoai, tenDanhMuc } from './schema.helpers';

const CHUC_VU = [
  'Trưởng ban Quản lý KTX',
  'Phó ban Quản lý KTX',
  'Nhân viên Quản lý KTX',
  'Nhân viên Kỹ thuật',
  'Nhân viên Bảo vệ',
] as const;

const schema = z.object({
  maSo: maDanhMuc('Mã nhân viên'),
  hoTen: tenDanhMuc('Họ tên', 100),
  chucVu: z.string().min(1, 'Vui lòng chọn chức vụ'),
  soDienThoai,
  email: emailTuyChon,
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã nhân viên', loai: 'text', placeholder: 'NV009', khoaKhiSua: true, ghiChu: 'Không thể sửa sau khi tạo' },
  { khoa: 'hoTen', nhan: 'Họ và tên', loai: 'text', placeholder: 'Nguyễn Văn An' },
  { khoa: 'chucVu', nhan: 'Chức vụ', loai: 'select', tuyChon: CHUC_VU.map((c) => ({ value: c, label: c })) },
  { khoa: 'soDienThoai', nhan: 'Số điện thoại', loai: 'tel', placeholder: '0912345678' },
  { khoa: 'email', nhan: 'Email', loai: 'email', placeholder: 'nv009@ktx.edu.vn', rongToanBo: true },
];

export function NhanVienPage() {
  const { data: dsDayNha = [] } = useQuery({ queryKey: ['dayNha', 'all'], queryFn: () => dayNhaService.tatCa() });

  const cot: CotBang<NhanVienQuanLy>[] = [
    { khoa: 'maSo', tieuDe: 'Mã NV', sapXep: true, className: 'font-medium' },
    { khoa: 'hoTen', tieuDe: 'Họ và tên', sapXep: true },
    { khoa: 'chucVu', tieuDe: 'Chức vụ', sapXep: true },
    { khoa: 'soDienThoai', tieuDe: 'Điện thoại', className: 'tabular-nums' },
    { khoa: 'email', tieuDe: 'Email', render: (r) => r.email ?? '—' },
    {
      khoa: 'phuTrach', tieuDe: 'Phụ trách',
      render: (r) => {
        const day = dsDayNha.filter((d) => d.maNhanVienPhuTrach === r.maSo);
        return day.length === 0
          ? <span className="text-muted-foreground text-xs">Chưa phân công</span>
          : <span className="flex flex-wrap gap-1">
              {day.map((d) => <Badge key={d.maSo} variant="info">{d.ten}</Badge>)}
            </span>;
      },
    },
  ];

  return (
    <CrudPage<NhanVienQuanLy, FormData>
      tieuDe="Nhân viên quản lý"
      moTa="Nhân sự vận hành ký túc xá — phân công phụ trách thực hiện tại màn hình Dãy nhà"
      tenThucThe="nhân viên"
      service={nhanVienService}
      queryKey="nhanVien"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => r.hoTen}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{ maSo: '', hoTen: '', chucVu: 'Nhân viên Quản lý KTX', soDienThoai: '', email: '' }}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã, tên, chức vụ, SĐT…"
    />
  );
}
