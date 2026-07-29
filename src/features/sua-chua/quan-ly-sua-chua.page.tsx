import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle, CheckCircle2, ClipboardCheck, MoreHorizontal, PlayCircle, Wallet, Wrench, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CHUYEN_TRANG_THAI_YCSC_HOP_LE, MUC_DO_SU_CO_META, TRANG_THAI_YCSC_META, toOptions,
  type TrangThaiYeuCauSuaChua,
} from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangNgayGio, dinhDangSo, dinhDangTien, khoangCachThoiGian } from '@/lib/format';
import { nhanVienService, sinhVienService, yeuCauSuaChuaService } from '@/services';
import { LoiNghiepVu, type YeuCauSuaChua } from '@/types';

/** Nhãn và biểu tượng của từng hành động chuyển trạng thái. */
const HANH_DONG: Record<TrangThaiYeuCauSuaChua, { nhan: string; icon: typeof PlayCircle } | undefined> = {
  MOI_TAO: undefined,
  DA_TIEP_NHAN: { nhan: 'Tiếp nhận', icon: ClipboardCheck },
  DANG_XU_LY: { nhan: 'Bắt đầu xử lý', icon: PlayCircle },
  HOAN_THANH: { nhan: 'Hoàn thành', icon: CheckCircle2 },
  TU_CHOI: { nhan: 'Từ chối', icon: XCircle },
};

export function QuanLySuaChuaPage() {
  const bang = useTableState({ sapXepTheo: 'ngayYeuCau', chieuSapXep: 'desc' });
  const queryClient = useQueryClient();

  const [dangXuLy, setDangXuLy] = useState<{ yc: YeuCauSuaChua; den: TrangThaiYeuCauSuaChua } | null>(null);
  const [nhanVien, setNhanVien] = useState('');
  const [chiPhi, setChiPhi] = useState('');
  const [ghiChu, setGhiChu] = useState('');

  const { data: thongKe } = useQuery({ queryKey: ['yeuCauSuaChua', 'thongKe'], queryFn: () => yeuCauSuaChuaService.thongKe() });
  const { data: dsNhanVien = [] } = useQuery({ queryKey: ['nhanVien', 'all'], queryFn: () => nhanVienService.tatCa() });
  const { data: dsSinhVien = [] } = useQuery({ queryKey: ['sinhVien', 'all'], queryFn: () => sinhVienService.tatCa() });
  const { data, isFetching } = useQuery({
    queryKey: ['yeuCauSuaChua', bang.thamSo],
    queryFn: () => yeuCauSuaChuaService.danhSach(bang.thamSo),
  });

  const tenSv = useMemo(() => Object.fromEntries(dsSinhVien.map((s) => [s.maSo, s.hoTen])), [dsSinhVien]);
  const tenNv = useMemo(() => Object.fromEntries(dsNhanVien.map((n) => [n.maSo, n.hoTen])), [dsNhanVien]);

  const dongDialog = () => { setDangXuLy(null); setNhanVien(''); setChiPhi(''); setGhiChu(''); };

  const mutation = useMutation({
    mutationFn: () => yeuCauSuaChuaService.chuyenTrangThai({
      maYeuCau: dangXuLy!.yc.maSo,
      trangThaiMoi: dangXuLy!.den,
      maNhanVienXuLy: nhanVien || undefined,
      chiPhi: chiPhi === '' ? undefined : Number(chiPhi),
      ghiChu: ghiChu || undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['yeuCauSuaChua'] });
      queryClient.invalidateQueries({ queryKey: ['thietBi'] });
      toast.success(`Đã chuyển sang "${TRANG_THAI_YCSC_META[dangXuLy!.den].label}"`);
      dongDialog();
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại', { duration: 7000 }),
  });

  const cot: CotBang<YeuCauSuaChua>[] = [
    { khoa: 'maSo', tieuDe: 'Mã YC', sapXep: true, className: 'font-medium tabular-nums' },
    {
      khoa: 'ngayYeuCau', tieuDe: 'Ngày gửi', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="text-xs">{dinhDangNgayGio(r.ngayYeuCau)}</span>
          <span className="text-[11px] text-muted-foreground">{khoangCachThoiGian(r.ngayYeuCau)}</span>
        </span>
      ),
    },
    { khoa: 'maPhong', tieuDe: 'Phòng', sapXep: true, className: 'tabular-nums' },
    {
      khoa: 'maSinhVienBao', tieuDe: 'Người báo', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span>{tenSv[r.maSinhVienBao] ?? '—'}</span>
          <span className="text-[11px] text-muted-foreground tabular-nums">{r.maSinhVienBao}</span>
        </span>
      ),
    },
    {
      khoa: 'moTaSuCo', tieuDe: 'Mô tả sự cố', className: 'max-w-xs',
      render: (r) => <span className="line-clamp-2 text-sm">{r.moTaSuCo.split('\n')[0]}</span>,
    },
    { khoa: 'mucDo', tieuDe: 'Mức độ', sapXep: true, render: (r) => <StatusBadge giaTri={r.mucDo} meta={MUC_DO_SU_CO_META} /> },
    {
      khoa: 'maNhanVienXuLy', tieuDe: 'Người xử lý',
      render: (r) => r.maNhanVienXuLy
        ? tenNv[r.maNhanVienXuLy] ?? r.maNhanVienXuLy
        : <span className="text-xs text-muted-foreground">Chưa phân công</span>,
    },
    {
      khoa: 'trangThai', tieuDe: 'Trạng thái', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.trangThai} meta={TRANG_THAI_YCSC_META} />,
    },
    {
      khoa: 'chiPhi', tieuDe: 'Chi phí', sapXep: true, canPhai: true,
      render: (r) => r.chiPhi !== undefined ? dinhDangTien(r.chiPhi) : '—',
    },
  ];

  const den = dangXuLy?.den;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Yêu cầu sửa chữa"
        moTa="Tiếp nhận, phân công và theo dõi tiến độ xử lý sự cố"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Đang mở" giaTri={dinhDangSo(thongKe?.dangMo ?? 0)} icon={Wrench}
          moTa={`${thongKe?.moiTao ?? 0} chưa tiếp nhận`} />
        <StatCard nhan="Khẩn cấp chưa xong" giaTri={dinhDangSo(thongKe?.khanCap ?? 0)} icon={AlertTriangle}
          mauIcon="text-destructive bg-destructive/10" />
        <StatCard nhan="Đang xử lý" giaTri={dinhDangSo(thongKe?.dangXuLy ?? 0)} icon={PlayCircle}
          mauIcon="text-warning bg-warning/10" />
        <StatCard nhan="Tổng chi phí đã chi" giaTri={dinhDangTien(thongKe?.tongChiPhi ?? 0)} icon={Wallet}
          mauIcon="text-info bg-info/10" moTa={`${thongKe?.hoanThanh ?? 0} yêu cầu hoàn thành`} />
      </div>

      <DataTable
        cot={cot}
        duLieu={data?.duLieu ?? []}
        tongSo={data?.tongSo ?? 0}
        layKhoa={(r) => r.maSo}
        dangTai={isFetching}
        bang={bang}
        placeholderTimKiem="Tìm theo mã YC, mã phòng, mô tả…"
        tieuDeRong="Chưa có yêu cầu sửa chữa nào"
        boLocThem={
          <>
            <Select value={bang.boLoc.trangThai ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('trangThai', v)}>
              <SelectTrigger className="w-[170px]"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                {toOptions(TRANG_THAI_YCSC_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={bang.boLoc.mucDo ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('mucDo', v)}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Mức độ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả mức độ</SelectItem>
                {toOptions(MUC_DO_SU_CO_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={bang.boLoc.maNhanVienXuLy ?? 'ALL'} onValueChange={(v) => bang.setBoLoc('maNhanVienXuLy', v)}>
              <SelectTrigger className="w-[190px]"><SelectValue placeholder="Người xử lý" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả nhân viên</SelectItem>
                {dsNhanVien.map((n) => <SelectItem key={n.maSo} value={n.maSo}>{n.hoTen}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
        renderHanhDong={(row) => {
          const buocTiepTheo = CHUYEN_TRANG_THAI_YCSC_HOP_LE[row.trangThai];
          if (buocTiepTheo.length === 0) {
            return <span className="text-xs text-muted-foreground pr-2">Đã kết thúc</span>;
          }
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {buocTiepTheo.map((tt) => {
                  const hd = HANH_DONG[tt];
                  if (!hd) return null;
                  const Icon = hd.icon;
                  return (
                    <DropdownMenuItem
                      key={tt}
                      className={tt === 'TU_CHOI' ? 'text-destructive focus:text-destructive' : undefined}
                      onClick={() => {
                        setDangXuLy({ yc: row, den: tt });
                        setNhanVien(row.maNhanVienXuLy ?? '');
                      }}
                    >
                      <Icon /> {hd.nhan}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        }}
      />

      {/* ── Hộp thoại chuyển trạng thái ── */}
      <Dialog open={dangXuLy !== null} onOpenChange={(m) => !m && dongDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{den ? HANH_DONG[den]?.nhan : ''} yêu cầu {dangXuLy?.yc.maSo}</DialogTitle>
            <DialogDescription>
              Phòng {dangXuLy?.yc.maPhong}
              {dangXuLy?.yc.maThietBi && ` · Thiết bị ${dangXuLy.yc.maThietBi}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              {dangXuLy?.yc.moTaSuCo.split('\n')[0]}
            </div>

            {den === 'DA_TIEP_NHAN' && (
              <div className="space-y-1.5">
                <Label>Phân công nhân viên xử lý</Label>
                <Select value={nhanVien} onValueChange={setNhanVien}>
                  <SelectTrigger><SelectValue placeholder="Chọn nhân viên" /></SelectTrigger>
                  <SelectContent>
                    {dsNhanVien.map((n) => (
                      <SelectItem key={n.maSo} value={n.maSo}>{n.hoTen} — {n.chucVu}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Bắt buộc khi tiếp nhận yêu cầu.</p>
              </div>
            )}

            {den === 'HOAN_THANH' && (
              <div className="space-y-1.5">
                <Label>Chi phí sửa chữa (VNĐ)</Label>
                <Input
                  type="number" min={0} step={10000} value={chiPhi}
                  onChange={(e) => setChiPhi(e.target.value)} placeholder="0"
                />
                <p className="text-xs text-muted-foreground">
                  Bắt buộc. Nhập 0 nếu không phát sinh chi phí. Thiết bị liên quan sẽ tự chuyển về “Tốt”.
                </p>
              </div>
            )}

            {den === 'TU_CHOI' && (
              <div className="space-y-1.5">
                <Label>Lý do từ chối</Label>
                <Textarea
                  rows={3} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)}
                  placeholder="Giải thích rõ lý do để sinh viên hiểu…"
                />
                <p className={`text-xs ${ghiChu.length < 10 ? 'text-muted-foreground' : 'text-success'}`}>
                  Tối thiểu 10 ký tự ({ghiChu.length}/10)
                </p>
              </div>
            )}

            {den === 'DANG_XU_LY' && (
              <p className="text-xs text-muted-foreground">
                Thiết bị liên quan (nếu có) sẽ được chuyển sang tình trạng “Đang sửa”.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={dongDialog}>Hủy</Button>
            <Button
              dangTai={mutation.isPending}
              disabled={
                (den === 'DA_TIEP_NHAN' && !nhanVien) ||
                (den === 'HOAN_THANH' && chiPhi === '') ||
                (den === 'TU_CHOI' && ghiChu.trim().length < 10)
              }
              onClick={() => mutation.mutate()}
            >
              Xác nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
