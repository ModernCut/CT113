import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock, CalendarPlus, CheckCircle2, ClipboardList, Lock, MoreHorizontal,
  Pencil, Plus, Send, Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { CrudFormDialog, type TruongForm } from '@/components/shared/crud';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  TRANG_THAI_DOT_HIEN_THI_META, TrangThaiDot, toOptions,
} from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangNgayGio, dinhDangSo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dotDangKyService, hocKyService, namHocService } from '@/services';
import type { DotDangKyCoThongKe } from '@/services';
import { LoiNghiepVu } from '@/types';
import { maDanhMuc, tenDanhMuc } from '@/features/danh-muc/schema.helpers';

const schema = z.object({
  maDot: maDanhMuc('Mã đợt').max(30),
  tenDot: tenDanhMuc('Tên đợt', 150),
  maHocKy: z.string().min(1, 'Vui lòng chọn học kỳ'),
  ngayMoDon: z.string().min(1, 'Vui lòng chọn thời điểm mở đơn'),
  ngayDongDon: z.string().min(1, 'Vui lòng chọn thời điểm đóng đơn'),
  trangThai: z.nativeEnum(TrangThaiDot),
  moTa: z.string().max(500).optional(),
}).refine((d) => new Date(d.ngayDongDon) > new Date(d.ngayMoDon), {
  message: 'Thời điểm đóng đơn phải sau thời điểm mở đơn',
  path: ['ngayDongDon'],
});
type FormData = z.infer<typeof schema>;

/** Chuyển ISO sang giá trị cho input[type=datetime-local] (giờ địa phương). */
function sangDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  const bu = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return bu.toISOString().slice(0, 16);
}

export function DotDangKyPage() {
  const bang = useTableState({ sapXepTheo: 'ngayMoDon', chieuSapXep: 'desc' });
  const queryClient = useQueryClient();

  const [moForm, setMoForm] = useState(false);
  const [dangSua, setDangSua] = useState<DotDangKyCoThongKe | null>(null);
  const [dangXoa, setDangXoa] = useState<DotDangKyCoThongKe | null>(null);
  const [dangCongBo, setDangCongBo] = useState<DotDangKyCoThongKe | null>(null);
  const [dangDong, setDangDong] = useState<DotDangKyCoThongKe | null>(null);

  const { data: dsHocKy = [] } = useQuery({ queryKey: ['hocKy', 'all'], queryFn: () => hocKyService.tatCa() });
  const { data: dsNamHoc = [] } = useQuery({ queryKey: ['namHoc', 'all'], queryFn: () => namHocService.tatCa() });
  const { data: thongKe } = useQuery({ queryKey: ['dotDangKy', 'thongKe'], queryFn: () => dotDangKyService.thongKe() });
  const { data, isFetching } = useQuery({
    queryKey: ['dotDangKy', 'thongKe', bang.thamSo],
    queryFn: () => dotDangKyService.danhSachCoThongKe(bang.thamSo),
  });

  const nhanHocKy = useMemo(() => Object.fromEntries(
    dsHocKy.map((h) => {
      const nh = dsNamHoc.find((n) => n.maSo === h.maNamHoc);
      return [h.maSo, `${h.ten} — ${nh?.ten ?? h.maNamHoc}`];
    }),
  ), [dsHocKy, dsNamHoc]);

  const lamMoi = () => queryClient.invalidateQueries({ queryKey: ['dotDangKy'] });
  const baoLoi = (e: unknown) =>
    toast.error(e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra', { duration: 8000 });

  const luuMutation = useMutation({
    mutationFn: async (d: FormData) => {
      const payload = {
        ...d,
        moTa: d.moTa || undefined,
        ngayMoDon: new Date(d.ngayMoDon).toISOString(),
        ngayDongDon: new Date(d.ngayDongDon).toISOString(),
      };
      return dangSua
        ? dotDangKyService.capNhat(dangSua.maDot, payload)
        : dotDangKyService.taoMoi(payload as never);
    },
    onSuccess: () => { lamMoi(); setMoForm(false); toast.success(dangSua ? 'Đã cập nhật đợt đăng ký' : 'Đã tạo đợt đăng ký'); },
    onError: baoLoi,
  });

  const congBoMutation = useMutation({
    mutationFn: (ma: string) => dotDangKyService.congBo(ma),
    onSuccess: () => { lamMoi(); toast.success('Đã công bố đợt đăng ký', { description: 'Sinh viên sẽ thấy đợt này khi tới thời điểm mở đơn.' }); },
    onError: baoLoi,
  });

  const dongMutation = useMutation({
    mutationFn: ({ ma, boQua }: { ma: string; boQua: boolean }) => dotDangKyService.dongDot(ma, boQua),
    onSuccess: () => { lamMoi(); toast.success('Đã đóng đợt đăng ký'); },
    onError: baoLoi,
  });

  const xoaMutation = useMutation({
    mutationFn: (ma: string) => dotDangKyService.xoa(ma),
    onSuccess: () => { lamMoi(); toast.success('Đã xóa đợt đăng ký'); },
    onError: baoLoi,
  });

  const truong: TruongForm[] = [
    { khoa: 'maDot', nhan: 'Mã đợt', loai: 'text', placeholder: 'DOT-HK2-2026', khoaKhiSua: true },
    { khoa: 'tenDot', nhan: 'Tên đợt', loai: 'text', placeholder: 'Đợt 1 — Học kỳ 2 năm học 2026-2027' },
    {
      khoa: 'maHocKy', nhan: 'Học kỳ', loai: 'select',
      tuyChon: dsHocKy.map((h) => ({ value: h.maSo, label: nhanHocKy[h.maSo] ?? h.maSo })),
      ghiChu: 'BR-00: mỗi học kỳ chỉ được có tối đa 1 đợt đang mở',
    },
    { khoa: 'trangThai', nhan: 'Trạng thái', loai: 'select', tuyChon: toOptions({
      NHAP: { label: 'Nháp — chưa công bố', variant: 'muted' },
      DANG_MO: { label: 'Đang mở — sinh viên thấy được', variant: 'success' },
      DA_DONG: { label: 'Đã đóng', variant: 'secondary' },
    }) },
    { khoa: 'ngayMoDon', nhan: 'Thời điểm mở đơn', loai: 'text', placeholder: 'YYYY-MM-DDTHH:mm' },
    { khoa: 'ngayDongDon', nhan: 'Thời điểm đóng đơn', loai: 'text', placeholder: 'YYYY-MM-DDTHH:mm' },
    { khoa: 'moTa', nhan: 'Mô tả', loai: 'textarea', placeholder: 'Hướng dẫn dành cho sinh viên…' },
  ];

  const cot: CotBang<DotDangKyCoThongKe>[] = [
    { khoa: 'maDot', tieuDe: 'Mã đợt', sapXep: true, className: 'font-medium' },
    {
      khoa: 'tenDot', tieuDe: 'Tên đợt', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.tenDot}</span>
          <span className="text-xs text-muted-foreground">{nhanHocKy[r.maHocKy] ?? r.maHocKy}</span>
        </span>
      ),
    },
    {
      khoa: 'ngayMoDon', tieuDe: 'Thời gian nhận đơn', sapXep: true,
      render: (r) => (
        <span className="flex flex-col text-xs">
          <span>Mở: {dinhDangNgayGio(r.ngayMoDon)}</span>
          <span>Đóng: {dinhDangNgayGio(r.ngayDongDon)}</span>
        </span>
      ),
    },
    {
      khoa: 'trangThaiHienThi', tieuDe: 'Trạng thái', sapXep: true,
      render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge giaTri={r.trangThaiHienThi} meta={TRANG_THAI_DOT_HIEN_THI_META} />
          {r.dangNhanDon && r.soNgayConLai >= 0 && (
            <span className={cn('text-[11px]', r.soNgayConLai <= 3 ? 'text-warning font-medium' : 'text-muted-foreground')}>
              Còn {r.soNgayConLai} ngày
            </span>
          )}
        </div>
      ),
    },
    {
      khoa: 'soDon', tieuDe: 'Số đơn', sapXep: true, canPhai: true,
      render: (r) => (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex items-center gap-1 cursor-help">
              <Badge variant={r.soDon > 0 ? 'info' : 'muted'}>{dinhDangSo(r.soDon)}</Badge>
              {r.soDonChoDuyet > 0 && <Badge variant="warning">{r.soDonChoDuyet} chờ</Badge>}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <div className="space-y-0.5">
              <div>Chờ duyệt / bổ sung: {r.soDonChoDuyet}</div>
              <div>Đã duyệt: {r.soDonDaDuyet}</div>
              <div>Từ chối / hủy: {r.soDonTuChoi}</div>
            </div>
          </TooltipContent>
        </Tooltip>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Đợt đăng ký ký túc xá"
        moTa="Mỗi học kỳ chỉ được có tối đa một đợt đang mở tại một thời điểm (BR-00)"
        hanhDong={
          <Button onClick={() => { setDangSua(null); setMoForm(true); }}>
            <Plus /> Tạo đợt mới
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Tổng số đợt" giaTri={thongKe?.tongSo ?? 0} icon={CalendarClock} />
        <StatCard nhan="Đang nhận đơn" giaTri={thongKe?.dangNhanDon ?? 0} icon={CheckCircle2}
          mauIcon="text-success bg-success/10" moTa="Sinh viên nộp đơn được ngay" />
        <StatCard nhan="Sắp mở" giaTri={thongKe?.sapMo ?? 0} icon={CalendarPlus}
          mauIcon="text-info bg-info/10" moTa="Đã công bố, chưa tới ngày mở" />
        <StatCard nhan="Đơn chờ duyệt" giaTri={dinhDangSo(thongKe?.donChoDuyetTrongDotMo ?? 0)} icon={ClipboardList}
          mauIcon="text-warning bg-warning/10" moTa="Trong đợt đang mở" />
      </div>

      <DataTable
        cot={cot}
        duLieu={data?.duLieu ?? []}
        tongSo={data?.tongSo ?? 0}
        layKhoa={(r) => r.maDot}
        dangTai={isFetching}
        bang={bang}
        placeholderTimKiem="Tìm theo mã hoặc tên đợt…"
        tieuDeRong="Chưa có đợt đăng ký nào"
        moTaRong="Bấm “Tạo đợt mới” để mở đợt đăng ký đầu tiên."
        boLocThem={
          <>
            <Select value={bang.boLoc.maHocKy ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maHocKy', v)}>
              <SelectTrigger className="w-[230px]"><SelectValue placeholder="Học kỳ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả học kỳ</SelectItem>
                {dsHocKy.map((h) => <SelectItem key={h.maSo} value={h.maSo}>{nhanHocKy[h.maSo]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={bang.boLoc.trangThaiHienThi ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('trangThaiHienThi', v)}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                {toOptions(TRANG_THAI_DOT_HIEN_THI_META).map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        renderHanhDong={(row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => { setDangSua(row); setMoForm(true); }}>
                <Pencil /> Chỉnh sửa
              </DropdownMenuItem>
              {row.trangThai === 'NHAP' && (
                <DropdownMenuItem onClick={() => setDangCongBo(row)}>
                  <Send /> Công bố đợt
                </DropdownMenuItem>
              )}
              {row.trangThai === 'DANG_MO' && (
                <DropdownMenuItem onClick={() => setDangDong(row)}>
                  <Lock /> Đóng đợt
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setDangXoa(row)}
              >
                <Trash2 /> Xóa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <CrudFormDialog<FormData>
        moKhi={moForm}
        onDoiTrangThai={setMoForm}
        tieuDe={dangSua ? `Chỉnh sửa ${dangSua.maDot}` : 'Tạo đợt đăng ký mới'}
        moTa="Thời điểm nhập theo định dạng YYYY-MM-DDTHH:mm, ví dụ 2026-09-01T08:00"
        truong={truong}
        schema={schema}
        giaTriMacDinh={{
          maDot: '', tenDot: '', maHocKy: '', trangThai: 'NHAP',
          ngayMoDon: '', ngayDongDon: '', moTa: '',
        }}
        giaTriBanDau={dangSua ? {
          ...dangSua,
          ngayMoDon: sangDatetimeLocal(dangSua.ngayMoDon),
          ngayDongDon: sangDatetimeLocal(dangSua.ngayDongDon),
          moTa: dangSua.moTa ?? '',
        } : null}
        dangLuu={luuMutation.isPending}
        onLuu={(d) => luuMutation.mutate(d)}
      />

      <ConfirmDialog
        moKhi={Boolean(dangCongBo)}
        onDoiTrangThai={(m) => !m && setDangCongBo(null)}
        tieuDe="Công bố đợt đăng ký?"
        nhanXacNhan="Công bố"
        moTa={
          <span>
            Đợt <strong>{dangCongBo?.tenDot}</strong> sẽ chuyển sang trạng thái “Đang mở”.
            <br />
            <span className="text-xs">
              Sinh viên chỉ nộp được đơn khi tới thời điểm mở đơn ({dinhDangNgayGio(dangCongBo?.ngayMoDon ?? '')}).
              Hệ thống sẽ chặn nếu học kỳ này đã có đợt khác đang mở (BR-00).
            </span>
          </span>
        }
        onXacNhan={async () => { if (dangCongBo) await congBoMutation.mutateAsync(dangCongBo.maDot); }}
      />

      <ConfirmDialog
        moKhi={Boolean(dangDong)}
        onDoiTrangThai={(m) => !m && setDangDong(null)}
        tieuDe="Đóng đợt đăng ký?"
        nhanXacNhan={dangDong && dangDong.soDonChoDuyet > 0 ? 'Vẫn đóng đợt' : 'Đóng đợt'}
        nguyHiem={Boolean(dangDong && dangDong.soDonChoDuyet > 0)}
        moTa={
          <span>
            Đợt <strong>{dangDong?.tenDot}</strong> sẽ ngừng nhận đơn mới.
            {dangDong && dangDong.soDonChoDuyet > 0 && (
              <>
                <br />
                <span className="text-destructive">
                  Cảnh báo: còn {dangDong.soDonChoDuyet} đơn chưa xử lý xong.
                </span>
              </>
            )}
          </span>
        }
        onXacNhan={async () => {
          if (dangDong) await dongMutation.mutateAsync({ ma: dangDong.maDot, boQua: dangDong.soDonChoDuyet > 0 });
        }}
      />

      <ConfirmDialog
        moKhi={Boolean(dangXoa)}
        onDoiTrangThai={(m) => !m && setDangXoa(null)}
        tieuDe="Xóa đợt đăng ký?"
        nguyHiem
        nhanXacNhan="Xóa"
        moTa={
          <span>
            Bạn sắp xóa đợt <strong>{dangXoa?.tenDot}</strong>.
            <br />
            <span className="text-xs">Hệ thống sẽ chặn nếu đợt đã phát sinh đơn đăng ký.</span>
          </span>
        }
        onXacNhan={async () => { if (dangXoa) await xoaMutation.mutateAsync(dangXoa.maDot); }}
      />
    </div>
  );
}
