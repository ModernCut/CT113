import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bed, ClipboardList, DoorOpen, FileUp, Plus, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TRANG_THAI_DON_META } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { dinhDangNgay, dinhDangNgayGio, dinhDangTien } from '@/lib/format';
import { dangKyService } from '@/services';
import type { DonCuaToi } from '@/services';
import { LoiNghiepVu } from '@/types';
import { DongHoGiuCho } from './components/dong-ho-giu-cho';

/** Một dòng thông tin trong thẻ hồ sơ. */
function O({ nhan, giaTri }: { nhan: string; giaTri: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{nhan}</p>
      <p className="font-medium tabular-nums">{giaTri}</p>
    </div>
  );
}

export function DonCuaToiPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maSv = nguoiDung?.maSinhVien ?? '';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [dangHuy, setDangHuy] = useState<DonCuaToi | null>(null);

  const { data: ds = [], isLoading } = useQuery({
    queryKey: ['dangKy', 'donCuaToi', maSv],
    queryFn: () => dangKyService.donCuaToi(maSv),
    enabled: Boolean(maSv),
    staleTime: 0,
  });

  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['dangKy'] });
    queryClient.invalidateQueries({ queryKey: ['phong'] });
    queryClient.invalidateQueries({ queryKey: ['giuong'] });
  };

  const huyMutation = useMutation({
    mutationFn: (maDon: string) => dangKyService.huy(maDon),
    onSuccess: () => {
      lamMoi();
      toast.success('Đã hủy đăng ký', { description: 'Giường đã được trả về quỹ chung.' });
    },
    onError: (e) =>
      toast.error(e instanceof LoiNghiepVu ? e.message : 'Không hủy được hồ sơ', { duration: 8000 }),
  });

  /**
   * BR-05: "Yêu cầu bổ sung" chỉ đi tiếp được sang "Chờ duyệt", và chỉ sinh viên
   * mới kích hoạt được bước đó. Không có nút này thì hồ sơ bị Ban quản lý trả về
   * sẽ kẹt vĩnh viễn — nhân viên không duyệt thẳng được.
   */
  const nopBoSungMutation = useMutation({
    mutationFn: (maDon: string) => dangKyService.nopBoSung(maDon),
    onSuccess: (don) => {
      lamMoi();
      toast.success(`Đã nộp bổ sung cho hồ sơ ${don.maDon}`, {
        description: 'Hồ sơ quay lại hàng đợi chờ duyệt. Giường của bạn vẫn được giữ nguyên.',
      });
    },
    onError: (e) =>
      toast.error(e instanceof LoiNghiepVu ? e.message : 'Không nộp bổ sung được', { duration: 8000 }),
  });

  /** BR-02: hết giờ giữ chỗ thì hồ sơ tạm biến mất — tải lại danh sách cho khớp. */
  const hetGioDaBaoRef = useRef<string | null>(null);

  const xuLyHetGio = (hanChotDaHet: string) => {
    if (hetGioDaBaoRef.current === hanChotDaHet) return;
    hetGioDaBaoRef.current = hanChotDaHet;

    lamMoi();
    toast.error('Thời gian giữ chỗ đã hết.', {
      description: 'Hồ sơ tạm đã bị hủy và giường được trả về quỹ chung.',
      duration: 9000,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Hồ sơ đăng ký của tôi"
        moTa="Theo dõi trạng thái hồ sơ và thời gian giữ chỗ còn lại"
        hanhDong={
          <Button onClick={() => navigate('/dang-ky/tao-don')}>
            <Plus /> Đăng ký lưu trú
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      ) : ds.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            tieuDe="Bạn chưa có hồ sơ đăng ký nào"
            moTa="Khi có đợt đăng ký đang mở, hãy chọn phòng và giường để tạo hồ sơ."
            hanhDong={
              <Button onClick={() => navigate('/dang-ky/tao-don')}>
                <Plus /> Đăng ký lưu trú
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {ds.map((d) => (
            <Card key={d.maDon} className={d.hanGiuCho ? 'border-warning/50' : undefined}>
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium tabular-nums">{d.maDon}</span>
                      <StatusBadge giaTri={d.trangThai} meta={TRANG_THAI_DON_META} />
                      {d.hanGiuCho && <DongHoGiuCho hanGiuCho={d.hanGiuCho} gonGang />}
                    </div>
                    <p className="text-xs text-muted-foreground">{d.tenDot}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {d.trangThai === 'YEU_CAU_BO_SUNG' && (
                      <Button
                        size="sm"
                        onClick={() => nopBoSungMutation.mutate(d.maDon)}
                        dangTai={nopBoSungMutation.isPending
                          && nopBoSungMutation.variables === d.maDon}
                      >
                        <FileUp /> Nộp bổ sung
                      </Button>
                    )}
                    {d.huyDuoc && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDangHuy(d)}
                        dangTai={huyMutation.isPending && dangHuy?.maDon === d.maDon}
                      >
                        <XCircle /> Hủy đăng ký
                      </Button>
                    )}
                  </div>
                </div>

                {/* Đồng hồ đầy đủ chỉ hiện ở hồ sơ đang trong phiên giữ chỗ */}
                {d.hanGiuCho && <DongHoGiuCho hanGiuCho={d.hanGiuCho} onHetGio={xuLyHetGio} />}

                <div className="grid gap-4 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
                  <O
                    nhan="Ngày đăng ký"
                    giaTri={dinhDangNgayGio(d.thoiGianNop ?? d.ngayTao)}
                  />
                  <O nhan="Phòng" giaTri={d.maPhong ? `${d.maPhong} · ${d.tenLoaiPhong ?? ''}` : '—'} />
                  <O nhan="Giường" giaTri={d.maGiuong ?? '—'} />
                  <O nhan="Tổng lệ phí" giaTri={dinhDangTien(d.tongLePhi)} />
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <DoorOpen className="h-3.5 w-3.5" />
                    Đơn giá {dinhDangTien(d.donGiaPhongThangSnapshot)}/tháng × {d.soThangCuaHocKy} tháng
                  </span>
                  <span className="flex items-center gap-1">
                    <Bed className="h-3.5 w-3.5" />
                    Điểm ưu tiên {d.diemUuTien}{d.laDiemTamTinh && ' (tạm tính)'}
                  </span>
                  {d.mienGiam > 0 && <span>Miễn giảm {dinhDangTien(d.mienGiam)}</span>}
                </div>

                {d.lyDoTuChoi && (
                  <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                    <span className="font-medium">Lý do từ chối: </span>{d.lyDoTuChoi}
                  </p>
                )}

                {/* Yêu cầu bổ sung là việc sinh viên PHẢI làm — không để lẫn vào chân thẻ */}
                {d.noiDungCanBoSung && (
                  <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
                    <p><span className="font-medium">Cần bổ sung: </span>{d.noiDungCanBoSung}</p>
                    {d.hanBoSung && (
                      <p className="mt-1 text-xs">
                        Hạn nộp: <strong>{dinhDangNgay(d.hanBoSung)}</strong>
                        {' · '}Giường của bạn vẫn được giữ trong thời gian này.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        moKhi={Boolean(dangHuy)}
        onDoiTrangThai={(m) => !m && setDangHuy(null)}
        tieuDe="Hủy đăng ký?"
        nguyHiem
        nhanXacNhan="Hủy đăng ký"
        nhanHuy="Giữ lại"
        moTa={
          <span>
            Hồ sơ <strong>{dangHuy?.maDon}</strong> sẽ bị hủy
            {dangHuy?.maGiuong && <> và giường <strong>{dangHuy.maGiuong}</strong> được trả về quỹ chung</>}.
            <br />
            <span className="text-xs">
              {dangHuy?.trangThai === 'NHAP'
                ? 'Hồ sơ tạm chưa nộp sẽ bị xóa hoàn toàn.'
                : 'Hồ sơ được giữ lại ở trạng thái “Đã hủy” để truy vết. Bạn có thể đăng ký lại nếu đợt vẫn đang mở.'}
            </span>
          </span>
        }
        onXacNhan={async () => {
          if (dangHuy) await huyMutation.mutateAsync(dangHuy.maDon);
          setDangHuy(null);
        }}
      />
    </div>
  );
}
