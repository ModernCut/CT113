import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bed, Ban, RotateCcw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  GIOI_TINH_META, TRANG_THAI_GIUONG_META, TRANG_THAI_PHONG_META, type TrangThaiGiuong,
} from '@/config/enums';
import { cn } from '@/lib/utils';
import { dinhDangNgay } from '@/lib/format';
import { dayNhaService, giuongService, loaiPhongService, phongService } from '@/services';
import { LoiNghiepVu, type Giuong } from '@/types';

/** Màu nền của ô giường trong sơ đồ, theo trạng thái BR-02. */
const MAU_GIUONG: Record<TrangThaiGiuong, string> = {
  TRONG: 'border-success/40 bg-success/10 hover:bg-success/20 text-success',
  TAM_GIU: 'border-warning/40 bg-warning/10 text-warning',
  TAM_GIU_CHO_DUYET: 'border-warning/60 bg-warning/20 text-warning',
  DA_CAP: 'border-info/40 bg-info/10 text-info',
  NGUNG_KHAI_THAC: 'border-border bg-muted text-muted-foreground line-through',
};

export function PhongDetailPage() {
  const { maPhong = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dangNgung, setDangNgung] = useState<Giuong | null>(null);

  const { data: phong, isLoading } = useQuery({
    queryKey: ['phong', 'chiTiet', maPhong],
    queryFn: () => phongService.chiTietCoThongKe(maPhong),
  });
  const { data: giuong = [], isLoading: dangTaiGiuong } = useQuery({
    queryKey: ['giuong', 'theoPhong', maPhong],
    queryFn: () => giuongService.theoPhong(maPhong),
  });
  const { data: dsDayNha = [] } = useQuery({ queryKey: ['dayNha', 'all'], queryFn: () => dayNhaService.tatCa() });
  const { data: dsLoaiPhong = [] } = useQuery({ queryKey: ['loaiPhong', 'all'], queryFn: () => loaiPhongService.tatCa() });

  const doiNgungMutation = useMutation({
    mutationFn: ({ ma, ngung }: { ma: string; ngung: boolean }) =>
      giuongService.doiNgungKhaiThac(ma, ngung, ngung ? 'Ngừng khai thác theo quyết định quản trị' : undefined),
    onSuccess: (_, bien) => {
      queryClient.invalidateQueries({ queryKey: ['giuong'] });
      queryClient.invalidateQueries({ queryKey: ['phong'] });
      toast.success(bien.ngung ? 'Đã ngừng khai thác giường' : 'Đã đưa giường trở lại quỹ khả dụng');
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại', { duration: 7000 }),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[104px] rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!phong) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate('/luu-tru/phong')}><ArrowLeft /> Quay lại</Button>
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          Không tìm thấy phòng có mã “{maPhong}”.
        </CardContent></Card>
      </div>
    );
  }

  const tenDay = dsDayNha.find((d) => d.maSo === phong.maDayNha)?.ten ?? phong.maDayNha;
  const tenLoai = dsLoaiPhong.find((l) => l.maSo === phong.maLoaiPhong)?.tenLoai ?? phong.maLoaiPhong;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate('/luu-tru/phong')} aria-label="Quay lại">
          <ArrowLeft />
        </Button>
        <PageHeader
          className="flex-1"
          tieuDe={`Phòng ${phong.maSo}`}
          moTa={`${tenDay} · Tầng ${phong.tang} · ${tenLoai}`}
          hanhDong={
            <>
              <StatusBadge giaTri={phong.gioiTinhPhucVu} meta={GIOI_TINH_META} />
              <StatusBadge giaTri={phong.tinhTrang} meta={TRANG_THAI_PHONG_META} />
            </>
          }
        />
      </div>

      {/* Quỹ chỗ — BR-01 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Giường thiết kế" giaTri={phong.soGiuongThietKe} icon={Bed} />
        <StatCard nhan="Đã cấp" giaTri={phong.soGiuongDaCap} icon={Bed} mauIcon="text-info bg-info/10" />
        <StatCard nhan="Đang tạm giữ" giaTri={phong.soGiuongDangTamGiu} icon={Bed} mauIcon="text-warning bg-warning/10" />
        <StatCard
          nhan="Chỗ khả dụng" giaTri={phong.soChoKhaDung} icon={Bed}
          mauIcon="text-success bg-success/10"
          moTa="Tính lại tại thời điểm truy vấn (BR-01)"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sơ đồ giường</CardTitle>
          <CardDescription>
            Mã giường theo quy tắc BR-08: [Mã phòng]-G[STT]. Chỉ giường đang “Trống” mới được ngừng khai thác.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {dangTaiGiuong ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: phong.sucChua }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {giuong.map((g) => (
                <div
                  key={g.maGiuong}
                  className={cn('flex flex-col gap-2 rounded-lg border-2 p-3 transition-colors', MAU_GIUONG[g.trangThai])}
                >
                  <div className="flex items-center justify-between">
                    <Bed className="h-4 w-4" />
                    <span className="text-xs font-semibold tabular-nums">#{String(g.stt).padStart(2, '0')}</span>
                  </div>
                  <p className="text-[11px] font-medium tabular-nums break-all">{g.maGiuong}</p>
                  <StatusBadge giaTri={g.trangThai} meta={TRANG_THAI_GIUONG_META} className="w-fit text-[10px]" />

                  {g.trangThai === 'TRONG' && (
                    <Button
                      variant="ghost" size="sm" className="h-7 text-xs -mx-1"
                      onClick={() => setDangNgung(g)}
                    >
                      <Ban className="h-3 w-3" /> Ngừng khai thác
                    </Button>
                  )}
                  {g.trangThai === 'NGUNG_KHAI_THAC' && (
                    <>
                      {g.ghiChu && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-[10px] truncate cursor-help">{g.ghiChu}</p>
                          </TooltipTrigger>
                          <TooltipContent>{g.ghiChu}</TooltipContent>
                        </Tooltip>
                      )}
                      <Button
                        variant="ghost" size="sm" className="h-7 text-xs -mx-1"
                        onClick={() => doiNgungMutation.mutate({ ma: g.maGiuong, ngung: false })}
                      >
                        <RotateCcw className="h-3 w-3" /> Khôi phục
                      </Button>
                    </>
                  )}
                  {(g.trangThai === 'DA_CAP' || g.trangThai === 'TAM_GIU' || g.trangThai === 'TAM_GIU_CHO_DUYET') && (
                    <p className="text-[10px]">Không thể thao tác</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Chú giải */}
          <div className="flex flex-wrap items-center gap-3 border-t pt-3">
            <span className="text-xs text-muted-foreground">Chú giải:</span>
            {(Object.keys(TRANG_THAI_GIUONG_META) as TrangThaiGiuong[]).map((k) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className={cn('h-3 w-3 rounded border-2', MAU_GIUONG[k])} />
                <span className="text-xs text-muted-foreground">{TRANG_THAI_GIUONG_META[k].label}</span>
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Thông tin phòng</CardTitle></CardHeader>
        <CardContent className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {[
            ['Mã phòng', phong.maSo],
            ['Tên hiển thị', phong.ten],
            ['Dãy nhà', tenDay],
            ['Tầng', String(phong.tang)],
            ['Số phòng', phong.soPhong],
            ['Loại phòng', tenLoai],
            ['Sức chứa', `${phong.sucChua} giường`],
            ['Ngày tạo', dinhDangNgay(phong.ngayTao)],
            ['Cập nhật lần cuối', dinhDangNgay(phong.ngayCapNhat)],
          ].map(([nhan, giaTri]) => (
            <div key={nhan} className="flex justify-between gap-4 border-b pb-2">
              <span className="text-muted-foreground">{nhan}</span>
              <span className="font-medium text-right">{giaTri}</span>
            </div>
          ))}
          <div className="flex justify-between gap-4 border-b pb-2">
            <span className="text-muted-foreground">Sinh viên đang ở</span>
            <Badge variant={phong.soSinhVienDangO > 0 ? 'info' : 'muted'}>{phong.soSinhVienDangO}</Badge>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        moKhi={Boolean(dangNgung)}
        onDoiTrangThai={(mo) => !mo && setDangNgung(null)}
        tieuDe="Ngừng khai thác giường?"
        nhanXacNhan="Ngừng khai thác"
        moTa={
          <span>
            Giường <strong>{dangNgung?.maGiuong}</strong> sẽ bị loại khỏi quỹ chỗ khả dụng và
            không xuất hiện khi sinh viên chọn phòng.
            <br />
            <span className="text-xs">Bạn có thể khôi phục lại bất cứ lúc nào.</span>
          </span>
        }
        onXacNhan={async () => {
          if (dangNgung) await doiNgungMutation.mutateAsync({ ma: dangNgung.maGiuong, ngung: true });
        }}
      />
    </div>
  );
}
