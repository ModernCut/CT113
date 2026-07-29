import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, LayoutGrid, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { CrudFormDialog, type TruongForm } from '@/components/shared/crud';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { sinhMaPhong } from '@/config/constants';
import {
  GIOI_TINH_META, GioiTinh, TRANG_THAI_PHONG_META, TrangThaiPhong, toOptions,
} from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { cn } from '@/lib/utils';
import { dayNhaService, khuKtxService, loaiPhongService, phongService } from '@/services';
import { LoiNghiepVu, type PhongCoThongKe } from '@/types';
import { maDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  ten: z.string().min(1, 'Vui lòng nhập tên phòng').max(50),
  maDayNha: z.string().min(1, 'Vui lòng chọn dãy nhà'),
  maLoaiPhong: z.string().min(1, 'Vui lòng chọn loại phòng'),
  tang: z.coerce.number().int().min(1, 'Tầng phải từ 1 trở lên').max(30),
  soPhong: maDanhMuc('Số phòng').max(10),
  sucChua: z.coerce.number().int().min(1, 'Sức chứa tối thiểu là 1').max(20),
  gioiTinhPhucVu: z.nativeEnum(GioiTinh),
  tinhTrang: z.nativeEnum(TrangThaiPhong),
});
type FormData = z.infer<typeof schema>;

/** Thanh trực quan hóa quỹ chỗ của phòng — BR-01. */
function ThanhQuyCho({ p }: { p: PhongCoThongKe }) {
  const tong = Math.max(p.soGiuongThietKe, 1);
  const phan = [
    { nhan: 'Đã cấp', so: p.soGiuongDaCap, mau: 'bg-info' },
    { nhan: 'Tạm giữ', so: p.soGiuongDangTamGiu, mau: 'bg-warning' },
    { nhan: 'Ngừng khai thác', so: p.soGiuongNgungKhaiThac, mau: 'bg-muted-foreground/50' },
    { nhan: 'Khả dụng', so: p.soChoKhaDung, mau: 'bg-success' },
  ].filter((x) => x.so > 0);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-2 min-w-[140px]">
          <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-muted">
            {phan.map((x) => (
              <div key={x.nhan} className={cn('h-full', x.mau)} style={{ width: `${(x.so / tong) * 100}%` }} />
            ))}
          </div>
          <span className={cn('text-xs tabular-nums font-medium', p.soChoKhaDung > 0 ? 'text-success' : 'text-muted-foreground')}>
            {p.soChoKhaDung}/{p.soGiuongThietKe}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <div className="space-y-0.5">
          {phan.map((x) => <div key={x.nhan}>{x.nhan}: {x.so}</div>)}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

export function PhongListPage() {
  const bang = useTableState({ sapXepTheo: 'maSo' });
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [moForm, setMoForm] = useState(false);
  const [dangSua, setDangSua] = useState<PhongCoThongKe | null>(null);
  const [dangXoa, setDangXoa] = useState<PhongCoThongKe | null>(null);

  const { data: dsKhu = [] } = useQuery({ queryKey: ['khuKtx', 'all'], queryFn: () => khuKtxService.tatCa() });
  const { data: dsDayNha = [] } = useQuery({ queryKey: ['dayNha', 'all'], queryFn: () => dayNhaService.tatCa() });
  const { data: dsLoaiPhong = [] } = useQuery({ queryKey: ['loaiPhong', 'all'], queryFn: () => loaiPhongService.tatCa() });

  const { data, isFetching } = useQuery({
    queryKey: ['phong', 'thongKe', bang.thamSo],
    queryFn: () => phongService.danhSachCoThongKe(bang.thamSo),
  });

  const tenDay = useMemo(() => Object.fromEntries(dsDayNha.map((d) => [d.maSo, d.ten])), [dsDayNha]);
  const tenLoai = useMemo(() => Object.fromEntries(dsLoaiPhong.map((l) => [l.maSo, l.tenLoai])), [dsLoaiPhong]);

  // Lọc dãy nhà theo khu đang chọn để hai bộ lọc phối hợp với nhau
  const dayTheoKhu = useMemo(() => {
    const khu = bang.boLoc.maKhuKtx;
    return !khu || khu === 'ALL' ? dsDayNha : dsDayNha.filter((d) => d.maKhuKtx === khu);
  }, [dsDayNha, bang.boLoc.maKhuKtx]);

  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['phong'] });
    queryClient.invalidateQueries({ queryKey: ['giuong'] });
  };

  const luuMutation = useMutation({
    mutationFn: async (d: FormData) =>
      dangSua ? phongService.capNhat(dangSua.maSo, d) : phongService.taoMoi(d as never),
    onSuccess: (p) => {
      lamMoi();
      setMoForm(false);
      toast.success(
        dangSua ? `Đã cập nhật phòng ${p.maSo}` : `Đã tạo phòng ${p.maSo}`,
        { description: dangSua ? undefined : `Hệ thống đã tự sinh ${p.sucChua} giường theo quy tắc BR-08.` },
      );
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra', { duration: 7000 }),
  });

  const xoaMutation = useMutation({
    mutationFn: (ma: string) => phongService.xoa(ma),
    onSuccess: () => { lamMoi(); toast.success('Đã xóa phòng và toàn bộ giường thuộc phòng'); },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Không thể xóa phòng', { duration: 7000 }),
  });

  const truong: TruongForm[] = [
    {
      khoa: 'maDayNha', nhan: 'Dãy nhà', loai: 'select', khoaKhiSua: true,
      tuyChon: dsDayNha.map((d) => ({ value: d.maSo, label: `${d.ten} (${d.soTang} tầng)` })),
      ghiChu: 'Mã phòng = [Mã dãy]-[Tầng][Số phòng] — BR-08',
    },
    { khoa: 'tang', nhan: 'Tầng', loai: 'number', min: 1, max: 30, khoaKhiSua: true },
    { khoa: 'soPhong', nhan: 'Số phòng', loai: 'text', placeholder: '01', khoaKhiSua: true, ghiChu: 'VD: 01 → mã phòng A1-101' },
    { khoa: 'ten', nhan: 'Tên hiển thị', loai: 'text', placeholder: 'Phòng 101' },
    {
      khoa: 'maLoaiPhong', nhan: 'Loại phòng', loai: 'select',
      tuyChon: dsLoaiPhong.map((l) => ({ value: l.maSo, label: `${l.tenLoai} (${l.sucChua} chỗ)` })),
    },
    {
      khoa: 'sucChua', nhan: 'Sức chứa (số giường)', loai: 'number', min: 1, max: 20,
      ghiChu: 'Tăng/giảm sẽ tự thêm hoặc gỡ giường. Chỉ gỡ được giường đang Trống (BR-08).',
    },
    {
      khoa: 'gioiTinhPhucVu', nhan: 'Giới tính phục vụ', loai: 'select',
      tuyChon: toOptions(GIOI_TINH_META),
      ghiChu: 'Sinh viên chỉ thấy phòng khớp giới tính của mình (BR-01)',
    },
    { khoa: 'tinhTrang', nhan: 'Tình trạng', loai: 'select', tuyChon: toOptions(TRANG_THAI_PHONG_META) },
  ];

  const cot: CotBang<PhongCoThongKe>[] = [
    { khoa: 'maSo', tieuDe: 'Mã phòng', sapXep: true, className: 'font-medium' },
    { khoa: 'maDayNha', tieuDe: 'Dãy nhà', sapXep: true, render: (r) => tenDay[r.maDayNha] ?? r.maDayNha },
    { khoa: 'tang', tieuDe: 'Tầng', sapXep: true, canPhai: true },
    { khoa: 'maLoaiPhong', tieuDe: 'Loại phòng', sapXep: true, render: (r) => tenLoai[r.maLoaiPhong] ?? r.maLoaiPhong },
    {
      khoa: 'gioiTinhPhucVu', tieuDe: 'Phục vụ', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.gioiTinhPhucVu} meta={GIOI_TINH_META} />,
    },
    { khoa: 'soChoKhaDung', tieuDe: 'Quỹ chỗ khả dụng', render: (r) => <ThanhQuyCho p={r} /> },
    {
      khoa: 'tinhTrang', tieuDe: 'Tình trạng', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.tinhTrang} meta={TRANG_THAI_PHONG_META} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Quản lý phòng"
        moTa="Mã phòng sinh tự động theo BR-08. Tạo phòng sẽ tự sinh đủ số giường theo sức chứa."
        hanhDong={
          <>
            <Button variant="outline" onClick={() => navigate('/luu-tru/so-do')}>
              <LayoutGrid /> Sơ đồ giường
            </Button>
            <Button onClick={() => { setDangSua(null); setMoForm(true); }}>
              <Plus /> Thêm phòng
            </Button>
          </>
        }
      />

      <DataTable
        cot={cot}
        duLieu={data?.duLieu ?? []}
        tongSo={data?.tongSo ?? 0}
        layKhoa={(r) => r.maSo}
        dangTai={isFetching}
        bang={bang}
        placeholderTimKiem="Tìm theo mã hoặc tên phòng…"
        onBamDong={(r) => navigate(`/luu-tru/phong/${r.maSo}`)}
        tieuDeRong="Chưa có phòng nào"
        moTaRong="Bấm “Thêm phòng” để tạo phòng đầu tiên."
        boLocThem={
          <>
            <Select
              value={bang.boLoc.maKhuKtx ?? 'ALL'}
              onValueChange={(v) => { bang.setBoLoc('maKhuKtx', v); bang.setBoLoc('maDayNha', 'ALL'); }}
            >
              <SelectTrigger className="w-[170px]"><SelectValue placeholder="Khu" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả khu</SelectItem>
                {dsKhu.map((k) => <SelectItem key={k.maSo} value={k.maSo}>{k.ten}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={bang.boLoc.maDayNha ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maDayNha', v)}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Dãy nhà" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả dãy</SelectItem>
                {dayTheoKhu.map((d) => <SelectItem key={d.maSo} value={d.maSo}>{d.ten}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={bang.boLoc.gioiTinhPhucVu ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('gioiTinhPhucVu', v)}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Phục vụ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Nam và nữ</SelectItem>
                {toOptions(GIOI_TINH_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>

            <Select value={bang.boLoc.tinhTrang ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('tinhTrang', v)}>
              <SelectTrigger className="w-[170px]"><SelectValue placeholder="Tình trạng" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả tình trạng</SelectItem>
                {toOptions(TRANG_THAI_PHONG_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
        renderHanhDong={(row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/luu-tru/phong/${row.maSo}`)}>
                <Eye /> Xem chi tiết &amp; giường
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setDangSua(row); setMoForm(true); }}>
                <Pencil /> Chỉnh sửa
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDangXoa(row)}>
                <Trash2 /> Xóa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <CrudFormDialog<FormData>
        moKhi={moForm}
        onDoiTrangThai={setMoForm}
        tieuDe={dangSua ? `Chỉnh sửa phòng ${dangSua.maSo}` : 'Thêm phòng mới'}
        moTa={dangSua
          ? 'Dãy nhà, tầng và số phòng bị khóa vì cấu thành mã phòng (BR-08).'
          : `Mã phòng sẽ được sinh tự động, ví dụ ${sinhMaPhong('A1', 1, '01')}.`}
        truong={truong}
        schema={schema}
        giaTriMacDinh={{
          ten: '', maDayNha: '', maLoaiPhong: '', tang: 1, soPhong: '',
          sucChua: 4, gioiTinhPhucVu: 'NAM', tinhTrang: 'DANG_KHAI_THAC',
        }}
        giaTriBanDau={dangSua}
        dangLuu={luuMutation.isPending}
        onLuu={(d) => luuMutation.mutate(d)}
      />

      <ConfirmDialog
        moKhi={Boolean(dangXoa)}
        onDoiTrangThai={(mo) => !mo && setDangXoa(null)}
        tieuDe="Xóa phòng?"
        nguyHiem
        nhanXacNhan="Xóa phòng"
        moTa={
          <span>
            Bạn sắp xóa phòng <strong>{dangXoa?.maSo}</strong> cùng <strong>{dangXoa?.soGiuongThietKe} giường</strong> thuộc phòng.
            <br />
            <span className="text-xs">
              BR-08: hệ thống sẽ chặn nếu còn giường đã cấp, tạm giữ hoặc ngừng khai thác.
            </span>
          </span>
        }
        onXacNhan={async () => { if (dangXoa) await xoaMutation.mutateAsync(dangXoa.maSo); }}
      />
    </div>
  );
}
