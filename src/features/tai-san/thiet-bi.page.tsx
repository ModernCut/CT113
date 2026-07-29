import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PackageOpen } from 'lucide-react';
import { z } from 'zod';
import { CrudPage, type TruongForm } from '@/components/shared/crud';
import { type CotBang } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TINH_TRANG_THIET_BI_META, TinhTrangThietBi, toOptions } from '@/config/enums';
import { dinhDangNgay, dinhDangTien } from '@/lib/format';
import { loaiThietBiService, phongService, thietBiService, VI_TRI_KHO } from '@/services';
import type { ThietBi } from '@/types';
import { maDanhMuc, ngay } from '@/features/danh-muc/schema.helpers';

const TRONG_KHO = '__KHO__';

const schema = z.object({
  maSo: maDanhMuc('Mã thiết bị').max(15),
  maLoaiThietBi: z.string().min(1, 'Vui lòng chọn loại thiết bị'),
  maPhong: z.string(),
  ngayTrangBi: ngay('Ngày trang bị'),
  tinhTrang: z.nativeEnum(TinhTrangThietBi),
  ghiChu: z.string().max(255).optional(),
});
type FormData = z.infer<typeof schema>;

export function ThietBiPage() {
  const { data: dsLoai = [] } = useQuery({ queryKey: ['loaiThietBi', 'all'], queryFn: () => loaiThietBiService.tatCa() });
  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });

  const loaiTheoMa = useMemo(() => Object.fromEntries(dsLoai.map((l) => [l.maSo, l])), [dsLoai]);

  const truong: TruongForm[] = [
    { khoa: 'maSo', nhan: 'Mã thiết bị', loai: 'text', placeholder: 'TB01234', khoaKhiSua: true },
    {
      khoa: 'maLoaiThietBi', nhan: 'Loại thiết bị', loai: 'select',
      tuyChon: dsLoai.map((l) => ({ value: l.maSo, label: `${l.ten} — ${dinhDangTien(l.giaTri)}` })),
    },
    {
      khoa: 'maPhong', nhan: 'Vị trí', loai: 'select',
      tuyChon: [
        { value: TRONG_KHO, label: 'Trong kho (chưa phân bổ)' },
        ...dsPhong
          .filter((p) => p.tinhTrang !== 'NGUNG_KHAI_THAC')
          .map((p) => ({ value: p.maSo, label: `${p.maSo} — ${p.ten}` })),
      ],
      ghiChu: 'Để "Trong kho" nếu thiết bị chưa được cấp phát cho phòng nào',
    },
    { khoa: 'ngayTrangBi', nhan: 'Ngày trang bị', loai: 'date' },
    { khoa: 'tinhTrang', nhan: 'Tình trạng', loai: 'select', tuyChon: toOptions(TINH_TRANG_THIET_BI_META) },
    { khoa: 'ghiChu', nhan: 'Ghi chú', loai: 'textarea', placeholder: 'Tình trạng cụ thể, số seri…' },
  ];

  const cot: CotBang<ThietBi>[] = [
    { khoa: 'maSo', tieuDe: 'Mã TB', sapXep: true, className: 'font-medium tabular-nums' },
    {
      khoa: 'maLoaiThietBi', tieuDe: 'Loại thiết bị', sapXep: true,
      render: (r) => loaiTheoMa[r.maLoaiThietBi]?.ten ?? r.maLoaiThietBi,
    },
    {
      khoa: 'maPhong', tieuDe: 'Vị trí', sapXep: true,
      render: (r) => r.maPhong
        ? <span className="tabular-nums">{r.maPhong}</span>
        : <Badge variant="secondary" className="gap-1"><PackageOpen className="h-3 w-3" /> Trong kho</Badge>,
    },
    {
      khoa: 'giaTri', tieuDe: 'Giá trị', canPhai: true,
      render: (r) => dinhDangTien(loaiTheoMa[r.maLoaiThietBi]?.giaTri ?? 0),
    },
    { khoa: 'ngayTrangBi', tieuDe: 'Ngày trang bị', sapXep: true, render: (r) => dinhDangNgay(r.ngayTrangBi) },
    {
      khoa: 'tinhTrang', tieuDe: 'Tình trạng', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.tinhTrang} meta={TINH_TRANG_THIET_BI_META} />,
    },
  ];

  return (
    <CrudPage<ThietBi, FormData>
      tieuDe="Thiết bị"
      moTa="Toàn bộ tài sản trong ký túc xá, gồm thiết bị đã lắp đặt và thiết bị còn trong kho"
      tenThucThe="thiết bị"
      service={thietBiService}
      queryKey="thietBi"
      layKhoa={(r) => r.maSo}
      layNhan={(r) => `thiết bị ${r.maSo} (${loaiTheoMa[r.maLoaiThietBi]?.ten ?? ''})`}
      cot={cot}
      truong={truong}
      schema={schema}
      giaTriMacDinh={{
        maSo: '', maLoaiThietBi: '', maPhong: TRONG_KHO,
        ngayTrangBi: new Date().toISOString().slice(0, 10), tinhTrang: 'TOT', ghiChu: '',
      }}
      sangForm={(r) => ({ ...r, maPhong: r.maPhong ?? TRONG_KHO, ghiChu: r.ghiChu ?? '' })}
      tuForm={(d) => ({
        ...d,
        maPhong: d.maPhong === TRONG_KHO ? undefined : d.maPhong,
        ghiChu: d.ghiChu || undefined,
      })}
      sapXepMacDinh="maSo"
      placeholderTimKiem="Tìm theo mã thiết bị, mã phòng, ghi chú…"
      boLocThem={(bang) => (
        <>
          <Select value={bang.boLoc.maLoaiThietBi ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maLoaiThietBi', v)}>
            <SelectTrigger className="w-[190px]"><SelectValue placeholder="Loại thiết bị" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả loại</SelectItem>
              {dsLoai.map((l) => <SelectItem key={l.maSo} value={l.maSo}>{l.ten}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={bang.boLoc.viTri ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('viTri', v)}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder="Vị trí" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Mọi vị trí</SelectItem>
              <SelectItem value={VI_TRI_KHO}>Trong kho</SelectItem>
              {dsPhong.slice(0, 200).map((p) => <SelectItem key={p.maSo} value={p.maSo}>{p.maSo}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={bang.boLoc.tinhTrang ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('tinhTrang', v)}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Tình trạng" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả tình trạng</SelectItem>
              {toOptions(TINH_TRANG_THIET_BI_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </>
      )}
    />
  );
}
