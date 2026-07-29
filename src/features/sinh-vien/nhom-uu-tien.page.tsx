import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { dinhDangTien } from '@/lib/format';
import { nhomUuTienService, sinhVienService } from '@/services';
import type { NhomUuTien } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maSo: maDanhMuc('Mã nhóm'),
  ten: tenDanhMuc('Tên nhóm ưu tiên', 100),
  diem: z.coerce.number().min(0, 'Điểm ưu tiên từ 0 đến 50').max(50),
  tyLeMienGiam: z.coerce.number().min(0, 'Tỷ lệ từ 0 đến 100').max(100),
  soTienMienGiamCoDinh: z.coerce.number().min(0, 'Số tiền không được âm'),
  yeuCauMinhChung: z.boolean(),
});
type FormData = z.infer<typeof schema>;

const truong: TruongForm[] = [
  { khoa: 'maSo', nhan: 'Mã nhóm', loai: 'text', placeholder: 'UT07', khoaKhiSua: true },
  { khoa: 'ten', nhan: 'Tên nhóm ưu tiên', loai: 'text', placeholder: 'Con thương binh hạng 1/4' },
  {
    khoa: 'diem', nhan: 'Điểm ưu tiên', loai: 'number', min: 0, max: 50, buocNhay: 0.5,
    ghiChu: 'Cộng vào DiemDoiTuongChinhSach khi xét duyệt đơn (BR-04)',
  },
  {
    khoa: 'tyLeMienGiam', nhan: 'Tỷ lệ miễn giảm (%)', loai: 'number', min: 0, max: 100,
    ghiChu: 'Áp dụng trên tiền phòng khi tính lệ phí (BR-03)',
  },
  {
    khoa: 'soTienMienGiamCoDinh', nhan: 'Miễn giảm cố định (VNĐ)', loai: 'number', min: 0, buocNhay: 10000,
    ghiChu: 'Dùng khi không tính theo tỷ lệ. Để 0 nếu không áp dụng.',
  },
  {
    khoa: 'yeuCauMinhChung', nhan: 'Bắt buộc đính kèm minh chứng khi đăng ký', loai: 'checkbox', rongToanBo: true,
  },
];

export function NhomUuTienPage() {
  const { data: dsSinhVien = [] } = useQuery({ queryKey: ['sinhVien', 'all'], queryFn: () => sinhVienService.tatCa() });

  const cot: CotBang<NhomUuTien>[] = [
    { khoa: 'maSo', tieuDe: 'Mã', sapXep: true, className: 'font-medium' },
    { khoa: 'ten', tieuDe: 'Tên nhóm ưu tiên', sapXep: true },
    {
      khoa: 'diem', tieuDe: 'Điểm ưu tiên', sapXep: true, canPhai: true,
      render: (r) => <Badge variant="info">+{r.diem}</Badge>,
    },
    {
      khoa: 'tyLeMienGiam', tieuDe: 'Miễn giảm', sapXep: true, canPhai: true,
      render: (r) => r.tyLeMienGiam > 0
        ? <Badge variant="success">{Math.round(r.tyLeMienGiam * 100)}%</Badge>
        : r.soTienMienGiamCoDinh > 0
          ? <Badge variant="success">{dinhDangTien(r.soTienMienGiamCoDinh)}</Badge>
          : <span className="text-muted-foreground text-xs">Không</span>,
    },
    {
      khoa: 'yeuCauMinhChung', tieuDe: 'Cần minh chứng',
      render: (r) => <Badge variant={r.yeuCauMinhChung ? 'warning' : 'muted'}>{r.yeuCauMinhChung ? 'Bắt buộc' : 'Không'}</Badge>,
    },
    {
      khoa: 'soSinhVien', tieuDe: 'Số SV áp dụng', canPhai: true,
      render: (r) => {
        const n = dsSinhVien.filter((s) => s.maNhomUuTien === r.maSo).length;
        return <Badge variant={n > 0 ? 'info' : 'muted'}>{n}</Badge>;
      },
    },
  ];

  return (
    <CrudPage<NhomUuTien, FormData>
      tieuDe="Nhóm ưu tiên"
      moTa="Quy định điểm ưu tiên và mức miễn giảm lệ phí theo diện chính sách (BR-03, BR-04)"
      tenThucThe="nhóm ưu tiên"
      service={nhomUuTienService}
      queryKey="nhomUuTien"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `nhóm “${r.ten}”`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{
        maSo: '', ten: '', diem: 0, tyLeMienGiam: 0,
        soTienMienGiamCoDinh: 0, yeuCauMinhChung: true,
      }}
      sangForm={(r) => ({ ...r, tyLeMienGiam: Math.round(r.tyLeMienGiam * 100) })}
      tuForm={(d) => ({ ...d, tyLeMienGiam: d.tyLeMienGiam / 100 })}
      sapXepMacDinh="diem"
      placeholderTimKiem="Tìm theo mã hoặc tên nhóm…"
    />
  );
}
