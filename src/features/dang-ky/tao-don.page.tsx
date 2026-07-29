import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Bed, CalendarCheck, Check, ChevronLeft, ChevronRight,
  DoorOpen, FileText, Layers, Search, XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { THOI_GIAN_GIU_CHO_GIAY } from '@/config/constants';
import { MUC_DO_LAP_DAY_META, toOptions } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangDemNguoc, dinhDangTien } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dangKyService, dayNhaService } from '@/services';
import type { GiuongChonDuoc, PhongChonDuoc } from '@/services';
import { LoiNghiepVu } from '@/types';
import { DialogXacNhan } from './components/dialog-xac-nhan';
import { DongHoGiuCho } from './components/dong-ho-giu-cho';
import { SoDoChonGiuong } from './components/so-do-chon-giuong';
import { ThePhong } from './components/the-phong';

/**
 * Diễn giải thời hạn giữ chỗ theo đúng cấu hình đang chạy.
 * Khi hạ xuống dưới một phút để demo thì phải nói "30 giây", không làm tròn
 * thành "1 phút" — người xem sẽ tưởng đồng hồ chạy sai.
 */
function moTaThoiHanGiuCho(): string {
  if (THOI_GIAN_GIU_CHO_GIAY < 60) return `${THOI_GIAN_GIU_CHO_GIAY} giây`;
  const phut = Math.floor(THOI_GIAN_GIU_CHO_GIAY / 60);
  const giay = THOI_GIAN_GIU_CHO_GIAY % 60;
  return giay === 0 ? `${phut} phút` : `${phut} phút ${giay} giây`;
}

const BUOC = [
  { so: 1, nhan: 'Đợt đăng ký', icon: CalendarCheck },
  { so: 2, nhan: 'Loại phòng', icon: Layers },
  { so: 3, nhan: 'Chọn phòng', icon: DoorOpen },
  { so: 4, nhan: 'Chọn giường', icon: Bed },
] as const;

export function TaoDonDangKyPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maSv = nguoiDung?.maSinhVien ?? '';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [buoc, setBuoc] = useState(1);
  const [maLoaiPhong, setMaLoaiPhong] = useState<string>('');
  const [phongDangXem, setPhongDangXem] = useState<PhongChonDuoc | null>(null);
  const [moXacNhan, setMoXacNhan] = useState(false);
  const [xacNhanHuyGiu, setXacNhanHuyGiu] = useState(false);

  const bang = useTableState({ soDong: 12 });

  /* ─────────────── Truy vấn ─────────────── */

  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['dangKy'] });
    queryClient.invalidateQueries({ queryKey: ['phong'] });
    queryClient.invalidateQueries({ queryKey: ['giuong'] });
  };

  const { data: dieuKien, isLoading: dangKiemTra } = useQuery({
    queryKey: ['dangKy', 'dieuKien', maSv],
    queryFn: () => dangKyService.kiemTraDieuKien(maSv),
    enabled: Boolean(maSv),
  });

  const { data: phien } = useQuery({
    queryKey: ['dangKy', 'giuChoHienTai', maSv],
    queryFn: () => dangKyService.giuChoHienTai(maSv),
    enabled: Boolean(maSv),
    // Phiên giữ chỗ là dữ liệu sống — không dùng lại bản cũ trong cache
    staleTime: 0,
  });

  const { data: dsLoaiPhong = [], isLoading: dangTaiLoai } = useQuery({
    queryKey: ['dangKy', 'loaiPhong', maSv],
    queryFn: () => dangKyService.loaiPhongKhaDung(maSv),
    enabled: Boolean(maSv) && buoc >= 2,
  });

  const { data: dsPhong, isFetching: dangTaiPhong } = useQuery({
    queryKey: ['dangKy', 'phong', maSv, maLoaiPhong, bang.thamSo],
    queryFn: () => dangKyService.phongKhaDung(maSv, maLoaiPhong, bang.thamSo),
    enabled: Boolean(maSv) && buoc >= 3,
  });

  const { data: dsGiuong = [], isLoading: dangTaiGiuong } = useQuery({
    queryKey: ['dangKy', 'soDoGiuong', phongDangXem?.maSo, maSv],
    queryFn: () => dangKyService.soDoGiuong(phongDangXem!.maSo, maSv),
    enabled: Boolean(phongDangXem) && buoc === 4,
  });

  const { data: dsDayNha = [] } = useQuery({
    queryKey: ['dayNha', 'all'],
    queryFn: () => dayNhaService.tatCa(),
  });

  /* ─────────────── Thao tác ─────────────── */

  const baoLoi = (e: unknown) =>
    toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại, vui lòng thử lại', {
      duration: 8000,
    });

  const giuChoMutation = useMutation({
    mutationFn: (maGiuong: string) => dangKyService.batDauGiuCho(maSv, maGiuong),
    onSuccess: (p) => {
      lamMoi();
      setMoXacNhan(true);
      toast.success(`Đã giữ giường ${p.maGiuong}`, {
        description: `Bạn có ${dinhDangDemNguoc(p.msConLai)} để hoàn tất đăng ký.`,
      });
    },
    onError: (e) => { lamMoi(); baoLoi(e); },
  });

  const xacNhanMutation = useMutation({
    mutationFn: (maDon: string) => dangKyService.xacNhan(maDon),
    onSuccess: (don) => {
      lamMoi();
      setMoXacNhan(false);
      toast.success(`Đã nộp hồ sơ ${don.maDon}`, {
        description: 'Hồ sơ đang chờ Ban quản lý xét duyệt. Giường vẫn được giữ cho bạn.',
      });
      navigate('/dang-ky/don-cua-toi');
    },
    onError: (e) => { lamMoi(); setMoXacNhan(false); baoLoi(e); },
  });

  const huyGiuMutation = useMutation({
    mutationFn: (maDon: string) => dangKyService.huy(maDon),
    onSuccess: () => {
      lamMoi();
      setMoXacNhan(false);
      toast.info('Đã hủy giữ chỗ', { description: 'Giường được trả về quỹ chung.' });
    },
    onError: baoLoi,
  });

  /**
   * BR-02: hết 10 phút mà chưa xác nhận thì phiên bị thu hồi.
   *
   * Cùng một mốc hạn đang được hiển thị ở hai đồng hồ (banner và hộp thoại xác
   * nhận), mỗi đồng hồ sẽ báo hết giờ một lần — khử trùng lặp tại đây để sinh
   * viên chỉ thấy đúng một thông báo.
   */
  const hetGioDaBaoRef = useRef<string | null>(null);

  const xuLyHetGio = (hanChotDaHet: string) => {
    if (hetGioDaBaoRef.current === hanChotDaHet) return;
    hetGioDaBaoRef.current = hanChotDaHet;

    setMoXacNhan(false);
    lamMoi();
    toast.error('Thời gian giữ chỗ đã hết.', {
      description: 'Giường đã được trả về quỹ chung. Vui lòng chọn lại giường.',
      duration: 9000,
    });
  };

  const chonGiuong = (g: GiuongChonDuoc) => {
    if (phien) {
      // Đang giữ giường khác: mở lại hộp thoại thay vì để service ném lỗi V-02-2
      setMoXacNhan(true);
      return;
    }
    giuChoMutation.mutate(g.maGiuong);
  };

  /* ─────────────── Trạng thái chặn ─────────────── */

  if (!maSv) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          tieuDe="Tài khoản chưa gắn hồ sơ sinh viên"
          moTa="Chức năng đăng ký lưu trú chỉ dành cho tài khoản sinh viên."
        />
      </Card>
    );
  }

  const tongSoTrang = dsPhong ? Math.max(1, Math.ceil(dsPhong.tongSo / bang.soDong)) : 1;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Đăng ký lưu trú"
        moTa={`Chọn phòng và giường phù hợp. Sau khi chọn giường, bạn có ${moTaThoiHanGiuCho()} để hoàn tất.`}
        hanhDong={
          <Button variant="outline" onClick={() => navigate('/dang-ky/don-cua-toi')}>
            <FileText /> Hồ sơ của tôi
          </Button>
        }
      />

      {/* ── Phiên giữ chỗ đang chạy ── */}
      {phien && (
        <Card className="border-warning/50">
          <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <DongHoGiuCho hanGiuCho={phien.hanGiuCho} onHetGio={xuLyHetGio} />
              <p className="text-sm text-muted-foreground">
                Giường <span className="font-medium tabular-nums text-foreground">{phien.maGiuong}</span>
                {' · '}{phien.tenLoaiPhong}
                {' · '}Tổng lệ phí {dinhDangTien(phien.tongLePhi)}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="outline"
                onClick={() => setXacNhanHuyGiu(true)}
                dangTai={huyGiuMutation.isPending}
              >
                <XCircle /> Hủy giữ chỗ
              </Button>
              <Button onClick={() => setMoXacNhan(true)}>
                <Check /> Tiếp tục xác nhận
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Thanh các bước ── */}
      <div className="flex flex-wrap items-center gap-2">
        {BUOC.map((b, i) => {
          const dat = buoc > b.so;
          const dangO = buoc === b.so;
          return (
            <div key={b.so} className="flex items-center gap-2">
              <button
                type="button"
                disabled={b.so > buoc}
                onClick={() => setBuoc(b.so)}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors',
                  dangO && 'border-primary bg-primary/10 font-medium text-primary',
                  dat && 'border-success/40 bg-success/10 text-success hover:bg-success/20',
                  !dangO && !dat && 'text-muted-foreground',
                  b.so > buoc && 'cursor-not-allowed opacity-60',
                )}
              >
                {dat ? <Check className="h-4 w-4" /> : <b.icon className="h-4 w-4" />}
                <span className="hidden sm:inline">{b.nhan}</span>
                <span className="sm:hidden">{b.so}</span>
              </button>
              {i < BUOC.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
            </div>
          );
        })}
      </div>

      {/*
        Chỉ animate lúc VÀO, không dùng AnimatePresence + exit.
        Lý do: exit animation cần requestAnimationFrame chạy tới nơi mới hoàn tất.
        Khi tab chạy nền, rAF bị tạm dừng nên với mode="wait" bước cũ không bao giờ
        thoát xong và bước mới không được gắn vào — người dùng thấy giao diện đứng
        im dù trạng thái đã đổi. Đổi key sẽ tự remount và chạy initial → animate.
      */}
      <div>
        <motion.div
          key={buoc}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18 }}
        >
          {/* ══════════ BƯỚC 1: đợt đăng ký + điều kiện BR-00 ══════════ */}
          {buoc === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Đợt đăng ký đang mở</CardTitle>
                <CardDescription>
                  Hệ thống kiểm tra điều kiện theo BR-00 trước khi cho phép tạo hồ sơ.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dangKiemTra || !dieuKien ? (
                  <div className="space-y-3">
                    <Skeleton className="h-20 rounded-lg" />
                    <Skeleton className="h-24 rounded-lg" />
                  </div>
                ) : (
                  <>
                    {dieuKien.dot ? (
                      <div className="rounded-lg border bg-muted/40 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{dieuKien.dot.tenDot}</span>
                          <Badge variant="success">Đang nhận đơn</Badge>
                        </div>
                        {dieuKien.dot.moTa && (
                          <p className="mt-1 text-sm text-muted-foreground">{dieuKien.dot.moTa}</p>
                        )}
                      </div>
                    ) : (
                      <EmptyState
                        icon={CalendarCheck}
                        tieuDe="Chưa có đợt đăng ký nào đang mở"
                        moTa="Bạn chỉ nộp được hồ sơ trong khoảng thời gian nhận đơn của một đợt đang mở."
                      />
                    )}

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Điều kiện đăng ký</p>
                      {dieuKien.dieuKien.map((d) => (
                        <div key={d.ma} className="flex items-start gap-2 text-sm">
                          <span className={cn('mt-0.5', d.dat ? 'text-success' : 'text-destructive')}>
                            {d.dat ? <Check className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                          </span>
                          <span className="min-w-0">
                            <span className={d.dat ? '' : 'text-destructive'}>{d.nhan}</span>
                            {d.chiTiet && (
                              <span className="block text-xs text-muted-foreground">{d.chiTiet}</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end border-t pt-4">
                      <Button disabled={!dieuKien.duDieuKien} onClick={() => setBuoc(2)}>
                        Chọn loại phòng <ChevronRight />
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* ══════════ BƯỚC 2: loại phòng ══════════ */}
          {buoc === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Chọn loại phòng</CardTitle>
                <CardDescription>
                  Chỉ hiển thị loại phòng phục vụ đúng giới tính trong hồ sơ của bạn (BR-01).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {dangTaiLoai ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)}
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {dsLoaiPhong.map((lp) => (
                      <motion.button
                        key={lp.maSo}
                        type="button"
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setMaLoaiPhong(lp.maSo);
                          bang.setTrang(1);
                          setBuoc(3);
                        }}
                        className={cn(
                          'rounded-xl border-2 p-4 text-left transition-colors',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          maLoaiPhong === lp.maSo ? 'border-primary bg-primary/5' : 'hover:border-primary/50',
                        )}
                      >
                        <p className="font-medium">{lp.tenLoai}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {lp.sucChua} người / phòng · {lp.soPhongPhuHop} phòng
                        </p>
                        <div className="mt-3 flex items-end justify-between gap-2">
                          <span>
                            <span className="block text-xs text-muted-foreground">Còn trống</span>
                            <span
                              className={cn(
                                'text-lg font-semibold tabular-nums',
                                lp.soChoKhaDung > 0 ? 'text-success' : 'text-destructive',
                              )}
                            >
                              {lp.soChoKhaDung} chỗ
                            </span>
                          </span>
                          <span className="text-right">
                            <span className="block text-xs text-muted-foreground">Đơn giá</span>
                            <span className="font-medium tabular-nums">{dinhDangTien(lp.donGiaThang)}</span>
                          </span>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}

                <div className="flex justify-between border-t pt-4">
                  <Button variant="outline" onClick={() => setBuoc(1)}><ChevronLeft /> Quay lại</Button>
                  <Button
                    variant="ghost"
                    onClick={() => { setMaLoaiPhong(''); bang.setTrang(1); setBuoc(3); }}
                  >
                    Xem tất cả phòng <ChevronRight />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ══════════ BƯỚC 3: danh sách phòng ══════════ */}
          {buoc === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Chọn phòng</CardTitle>
                <CardDescription>
                  Số chỗ còn trống được tính lại tại thời điểm bạn mở màn hình này (BR-01).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={bang.timKiemRaw}
                      onChange={(e) => { bang.setTimKiem(e.target.value); bang.setTrang(1); }}
                      placeholder="Tìm theo mã phòng, dãy nhà…"
                      className="pl-8"
                    />
                  </div>

                  <Select
                    value={bang.boLoc.maDayNha ?? 'ALL'}
                    onValueChange={(v) => bang.setBoLoc('maDayNha', v)}
                  >
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="Dãy nhà" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Tất cả dãy nhà</SelectItem>
                      {dsDayNha.map((d) => (
                        <SelectItem key={d.maSo} value={d.maSo}>{d.ten}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={bang.boLoc.mucDoLapDay ?? 'ALL'}
                    onValueChange={(v) => bang.setBoLoc('mucDoLapDay', v)}
                  >
                    <SelectTrigger className="w-[160px]"><SelectValue placeholder="Tình trạng" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Mọi tình trạng</SelectItem>
                      {toOptions(MUC_DO_LAP_DAY_META).map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {bang.coBoLocDangDung && (
                    <Button variant="ghost" size="sm" onClick={bang.xoaBoLoc}>Xóa lọc</Button>
                  )}
                </div>

                {dangTaiPhong ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
                  </div>
                ) : (dsPhong?.duLieu.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={DoorOpen}
                    tieuDe="Không có phòng nào phù hợp"
                    moTa="Thử bỏ bớt bộ lọc hoặc chọn loại phòng khác."
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {dsPhong?.duLieu.map((p) => (
                      <ThePhong
                        key={p.maSo}
                        phong={p}
                        dangChon={phongDangXem?.maSo === p.maSo}
                        onChon={(chon) => { setPhongDangXem(chon); setBuoc(4); }}
                      />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                  <Button variant="outline" onClick={() => setBuoc(2)}><ChevronLeft /> Quay lại</Button>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      Trang {bang.trang}/{tongSoTrang} · {dsPhong?.tongSo ?? 0} phòng
                    </span>
                    <Button
                      variant="outline" size="icon-sm" aria-label="Trang trước"
                      disabled={bang.trang <= 1} onClick={() => bang.setTrang(bang.trang - 1)}
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="outline" size="icon-sm" aria-label="Trang sau"
                      disabled={bang.trang >= tongSoTrang} onClick={() => bang.setTrang(bang.trang + 1)}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ══════════ BƯỚC 4: sơ đồ giường ══════════ */}
          {buoc === 4 && phongDangXem && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">
                      Sơ đồ giường — phòng {phongDangXem.maSo}
                    </CardTitle>
                    <CardDescription>
                      {phongDangXem.tenDayNha} · Tầng {phongDangXem.tang} · {phongDangXem.tenLoaiPhong}
                      {' · '}{dinhDangTien(phongDangXem.donGiaThang)}/tháng
                    </CardDescription>
                  </div>
                  <Badge variant={phongDangXem.soChoKhaDung > 0 ? 'success' : 'destructive'}>
                    Còn {phongDangXem.soChoKhaDung}/{phongDangXem.soGiuongThietKe} giường
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <SoDoChonGiuong
                  giuong={dsGiuong}
                  maGiuongDangChon={phien?.maGiuong}
                  dangTai={dangTaiGiuong || giuChoMutation.isPending}
                  sucChua={phongDangXem.sucChua}
                  onChon={chonGiuong}
                />

                <div className="flex justify-between border-t pt-4">
                  <Button variant="outline" onClick={() => setBuoc(3)}>
                    <ArrowLeft /> Chọn phòng khác
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </div>

      <DialogXacNhan
        moKhi={moXacNhan}
        onDoiTrangThai={setMoXacNhan}
        phien={phien ?? null}
        tenSinhVien={nguoiDung?.hoTen ?? ''}
        maSinhVien={maSv}
        dangLuu={xacNhanMutation.isPending}
        onXacNhan={() => phien && xacNhanMutation.mutate(phien.maDon)}
        onHetGio={xuLyHetGio}
      />

      <ConfirmDialog
        moKhi={xacNhanHuyGiu}
        onDoiTrangThai={(m) => !m && setXacNhanHuyGiu(false)}
        tieuDe="Hủy giữ chỗ?"
        nguyHiem
        nhanXacNhan="Hủy giữ chỗ"
        nhanHuy="Giữ tiếp"
        moTa={
          <span>
            Giường <strong>{phien?.maGiuong}</strong> sẽ được trả về quỹ chung ngay lập tức và
            sinh viên khác có thể chọn.
            <br />
            <span className="text-xs">Hồ sơ tạm chưa nộp sẽ bị xóa.</span>
          </span>
        }
        onXacNhan={async () => {
          if (phien) await huyGiuMutation.mutateAsync(phien.maDon);
          setXacNhanHuyGiu(false);
        }}
      />
    </div>
  );
}
