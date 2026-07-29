import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRightLeft, Boxes, PackageOpen, PackagePlus, PackageMinus, Wallet, Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TINH_TRANG_THIET_BI_META } from '@/config/enums';
import { dinhDangNgay, dinhDangSo, dinhDangTien } from '@/lib/format';
import { loaiThietBiService, phongService, thietBiService } from '@/services';
import { LoiNghiepVu, type ThietBi } from '@/types';

type ThaoTac = 'PHAN_BO' | 'THU_HOI' | 'DIEU_CHUYEN';

/**
 * MÀN HÌNH PHÂN BỔ TÀI SẢN.
 *
 * Hai cột: bên trái là KHO (thiết bị chưa cấp phát), bên phải là thiết bị của
 * phòng đang chọn. Cho phép chọn nhiều và thao tác hàng loạt — đây là cách
 * ban quản lý thực sự làm việc khi nhận lô thiết bị mới hoặc dọn phòng cuối kỳ.
 */
export function PhanBoTaiSanPage() {
  const queryClient = useQueryClient();
  const [maPhong, setMaPhong] = useState('');
  const [chonKho, setChonKho] = useState<Set<string>>(new Set());
  const [chonPhong, setChonPhong] = useState<Set<string>>(new Set());
  const [thaoTac, setThaoTac] = useState<ThaoTac | null>(null);
  const [phongDich, setPhongDich] = useState('');

  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });
  const { data: dsLoai = [] } = useQuery({ queryKey: ['loaiThietBi', 'all'], queryFn: () => loaiThietBiService.tatCa() });
  const { data: thongKe } = useQuery({ queryKey: ['thietBi', 'thongKe'], queryFn: () => thietBiService.thongKe() });
  const { data: kho = [], isLoading: tKho } = useQuery({
    queryKey: ['thietBi', 'kho'], queryFn: () => thietBiService.trongKho(),
  });
  const { data: cuaPhong = [], isLoading: tPhong } = useQuery({
    queryKey: ['thietBi', 'theoPhong', maPhong],
    queryFn: () => thietBiService.theoPhong(maPhong),
    enabled: Boolean(maPhong),
  });

  const loaiTheoMa = useMemo(() => Object.fromEntries(dsLoai.map((l) => [l.maSo, l])), [dsLoai]);
  const phongKhaiThac = useMemo(() => dsPhong.filter((p) => p.tinhTrang !== 'NGUNG_KHAI_THAC'), [dsPhong]);

  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['thietBi'] });
    setChonKho(new Set());
    setChonPhong(new Set());
    setThaoTac(null);
    setPhongDich('');
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (thaoTac === 'PHAN_BO') return thietBiService.phanBo([...chonKho], maPhong);
      if (thaoTac === 'THU_HOI') return thietBiService.thuHoi([...chonPhong], 'Thu hồi về kho');
      if (thaoTac === 'DIEU_CHUYEN') return thietBiService.dieuChuyen([...chonPhong], phongDich);
      return 0;
    },
    onSuccess: (dem) => {
      const nhan = thaoTac === 'PHAN_BO' ? 'phân bổ' : thaoTac === 'THU_HOI' ? 'thu hồi' : 'điều chuyển';
      toast.success(`Đã ${nhan} ${dem} thiết bị`);
      lamMoi();
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại', { duration: 7000 }),
  });

  const doiChon = (tap: Set<string>, setTap: (s: Set<string>) => void, ma: string) => {
    const moi = new Set(tap);
    if (moi.has(ma)) moi.delete(ma); else moi.add(ma);
    setTap(moi);
  };

  const bangThietBi = (
    ds: ThietBi[], chon: Set<string>, setChon: (s: Set<string>) => void, dangTai: boolean, hienViTri: boolean,
  ) => (
    <div className="max-h-[420px] overflow-auto">
      <Table>
        <TableHeader className="sticky top-0 z-10">
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                checked={ds.length > 0 && chon.size === ds.length}
                onCheckedChange={(c) => setChon(c ? new Set(ds.map((t) => t.maSo)) : new Set())}
                aria-label="Chọn tất cả"
              />
            </TableHead>
            <TableHead>Mã TB</TableHead>
            <TableHead>Loại thiết bị</TableHead>
            {hienViTri && <TableHead>Ngày trang bị</TableHead>}
            <TableHead>Tình trạng</TableHead>
            <TableHead className="text-right">Giá trị</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dangTai ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={hienViTri ? 6 : 5}><Skeleton className="h-4" /></TableCell>
              </TableRow>
            ))
          ) : ds.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={hienViTri ? 6 : 5} className="p-0">
                <EmptyState icon={Boxes} tieuDe="Không có thiết bị" />
              </TableCell>
            </TableRow>
          ) : (
            ds.map((t) => (
              <TableRow
                key={t.maSo}
                data-state={chon.has(t.maSo) ? 'selected' : undefined}
                className="cursor-pointer"
                onClick={() => doiChon(chon, setChon, t.maSo)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={chon.has(t.maSo)}
                    onCheckedChange={() => doiChon(chon, setChon, t.maSo)}
                    aria-label={`Chọn ${t.maSo}`}
                  />
                </TableCell>
                <TableCell className="font-medium tabular-nums">{t.maSo}</TableCell>
                <TableCell>{loaiTheoMa[t.maLoaiThietBi]?.ten ?? t.maLoaiThietBi}</TableCell>
                {hienViTri && <TableCell className="text-xs">{dinhDangNgay(t.ngayTrangBi)}</TableCell>}
                <TableCell><StatusBadge giaTri={t.tinhTrang} meta={TINH_TRANG_THIET_BI_META} /></TableCell>
                <TableCell className="text-right tabular-nums text-xs">
                  {dinhDangTien(loaiTheoMa[t.maLoaiThietBi]?.giaTri ?? 0)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Phân bổ tài sản"
        moTa="Cấp phát thiết bị từ kho cho phòng, thu hồi về kho hoặc điều chuyển giữa các phòng"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Tổng thiết bị" giaTri={dinhDangSo(thongKe?.tongSo ?? 0)} icon={Boxes} />
        <StatCard nhan="Còn trong kho" giaTri={dinhDangSo(thongKe?.trongKho ?? 0)} icon={PackageOpen}
          mauIcon="text-success bg-success/10" moTa="Sẵn sàng phân bổ" />
        <StatCard nhan="Hỏng / đang sửa" giaTri={dinhDangSo(thongKe?.hongHocSua ?? 0)} icon={Wrench}
          mauIcon="text-warning bg-warning/10" />
        <StatCard nhan="Tổng giá trị tài sản" giaTri={dinhDangTien(thongKe?.tongGiaTri ?? 0)} icon={Wallet}
          mauIcon="text-info bg-info/10" moTa="Không tính thiết bị đã thanh lý" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ── KHO ── */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PackageOpen className="h-4 w-4" /> Kho thiết bị
                </CardTitle>
                <CardDescription>Thiết bị chưa phân bổ cho phòng nào</CardDescription>
              </div>
              <Badge variant="secondary">{kho.length} thiết bị</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {bangThietBi(kho, chonKho, setChonKho, tKho, false)}
          </CardContent>
          <div className="flex items-center justify-between gap-3 border-t p-3">
            <span className="text-sm text-muted-foreground">Đã chọn {chonKho.size}</span>
            <Button
              size="sm"
              disabled={chonKho.size === 0 || !maPhong}
              onClick={() => setThaoTac('PHAN_BO')}
            >
              <PackagePlus /> Phân bổ vào phòng
            </Button>
          </div>
        </Card>

        {/* ── PHÒNG ── */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Thiết bị của phòng</CardTitle>
                <CardDescription>Chọn phòng để xem và thao tác</CardDescription>
              </div>
              <Select value={maPhong} onValueChange={(v) => { setMaPhong(v); setChonPhong(new Set()); }}>
                <SelectTrigger className="w-[190px]"><SelectValue placeholder="Chọn phòng" /></SelectTrigger>
                <SelectContent>
                  {phongKhaiThac.slice(0, 250).map((p) => (
                    <SelectItem key={p.maSo} value={p.maSo}>{p.maSo} — {p.ten}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {!maPhong ? (
              <EmptyState icon={Boxes} tieuDe="Chưa chọn phòng" moTa="Chọn một phòng ở ô bên trên để xem thiết bị." />
            ) : (
              bangThietBi(cuaPhong, chonPhong, setChonPhong, tPhong, true)
            )}
          </CardContent>
          {maPhong && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-3">
              <span className="text-sm text-muted-foreground">Đã chọn {chonPhong.size}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={chonPhong.size === 0} onClick={() => setThaoTac('DIEU_CHUYEN')}>
                  <ArrowRightLeft /> Điều chuyển
                </Button>
                <Button size="sm" variant="outline" disabled={chonPhong.size === 0} onClick={() => setThaoTac('THU_HOI')}>
                  <PackageMinus /> Thu hồi về kho
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ── Hộp thoại xác nhận ── */}
      <Dialog open={thaoTac !== null} onOpenChange={(m) => !m && setThaoTac(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {thaoTac === 'PHAN_BO' ? 'Phân bổ thiết bị vào phòng'
                : thaoTac === 'THU_HOI' ? 'Thu hồi thiết bị về kho'
                : 'Điều chuyển thiết bị sang phòng khác'}
            </DialogTitle>
            <DialogDescription>
              {thaoTac === 'PHAN_BO'
                ? `Cấp phát ${chonKho.size} thiết bị từ kho vào phòng ${maPhong}.`
                : thaoTac === 'THU_HOI'
                  ? `Đưa ${chonPhong.size} thiết bị của phòng ${maPhong} trở lại kho.`
                  : `Chuyển ${chonPhong.size} thiết bị từ phòng ${maPhong} sang phòng khác.`}
            </DialogDescription>
          </DialogHeader>

          {thaoTac === 'DIEU_CHUYEN' && (
            <div className="space-y-1.5">
              <Label>Phòng đích</Label>
              <Select value={phongDich} onValueChange={setPhongDich}>
                <SelectTrigger><SelectValue placeholder="Chọn phòng nhận thiết bị" /></SelectTrigger>
                <SelectContent>
                  {phongKhaiThac.filter((p) => p.maSo !== maPhong).slice(0, 250).map((p) => (
                    <SelectItem key={p.maSo} value={p.maSo}>{p.maSo} — {p.ten}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {thaoTac === 'THU_HOI' && (
            <p className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              Hệ thống sẽ chặn nếu thiết bị đang có yêu cầu sửa chữa chưa xử lý xong.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setThaoTac(null)}>Hủy</Button>
            <Button
              dangTai={mutation.isPending}
              disabled={thaoTac === 'DIEU_CHUYEN' && !phongDich}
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
