import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle, Bed, CalendarClock, CheckCircle2, ExternalLink, FileSignature,
  FileText, FileX2, GraduationCap, History, Pencil, User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GIOI_TINH_META, TRANG_THAI_HOC_VU_META, TRANG_THAI_HOP_DONG_HIEN_THI_META,
  TRANG_THAI_XEP_PHONG_META,
} from '@/config/enums';
import { TimelineXuLy } from '@/features/xet-duyet/components/timeline-xu-ly';
import { dinhDangNgay } from '@/lib/format';
import { hopDongService } from '@/services';
import { cn } from '@/lib/utils';

interface ChiTietHopDongDialogProps {
  maHopDong: string | null;
  onDong: () => void;
  onSua: (maHopDong: string) => void;
  onKichHoat: (maHopDong: string) => void;
  onThanhLy: (maHopDong: string) => void;
  laQuanTriVien: boolean;
  dangXuLy?: boolean;
}

function Muc({ tieuDe, icon: Icon, children }: {
  tieuDe: string; icon: typeof User; children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-muted-foreground" />{tieuDe}
      </h3>
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function Dong({ nhan, children }: { nhan: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b pb-1.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{nhan}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

/**
 * Chi tiết hợp đồng.
 *
 * Điểm quan trọng nhất của màn hình này là **tách bạch hai cột phòng** (ADR-001):
 * "Phòng lúc ký" là ảnh chụp trên văn bản, "Phòng hiện tại" đọc từ bản ghi lưu trú.
 * Khi hai giá trị khác nhau, hiện cảnh báo để người đọc không nhầm.
 */
export function ChiTietHopDongDialog({
  maHopDong, onDong, onSua, onKichHoat, onThanhLy, laQuanTriVien, dangXuLy = false,
}: ChiTietHopDongDialogProps) {
  const navigate = useNavigate();

  const { data: hd, isLoading } = useQuery({
    queryKey: ['hopDong', 'chiTiet', maHopDong],
    queryFn: () => hopDongService.chiTiet(maHopDong!),
    enabled: Boolean(maHopDong),
  });

  if (!maHopDong) return null;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent className="max-w-3xl">
        {isLoading || !hd ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 rounded-lg" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums">{hd.maHopDong}</span>
                <StatusBadge
                  giaTri={hd.trangThaiHienThi}
                  meta={TRANG_THAI_HOP_DONG_HIEN_THI_META}
                />
                {hd.trangThaiHienThi === 'SAP_HET_HAN' && (
                  <Badge variant="warning">Còn {hd.soNgayConLai} ngày</Badge>
                )}
              </DialogTitle>
              <DialogDescription>
                {hd.hoTenSinhVien} · {hd.maSinhVien} · {hd.tenLop}
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="hop-dong">
              <TabsList>
                <TabsTrigger value="hop-dong">Hợp đồng</TabsTrigger>
                <TabsTrigger value="luu-tru">
                  Lịch sử lưu trú
                  {hd.lichSuLuuTru.length > 0 && (
                    <Badge variant="secondary">{hd.lichSuLuuTru.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="nhat-ky">
                  Nhật ký
                  {hd.lichSu.length > 0 && <Badge variant="secondary">{hd.lichSu.length}</Badge>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="hop-dong" className="space-y-5 max-h-[55vh] overflow-y-auto pr-1">
                {/* ⭐ ADR-001 — hai cột phòng tách bạch */}
                <section className="space-y-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Bed className="h-4 w-4 text-muted-foreground" /> Chỗ ở
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-muted/40 p-3">
                      <p className="text-xs text-muted-foreground">Phòng lúc ký hợp đồng</p>
                      <p className="mt-0.5 font-medium tabular-nums">{hd.maPhong}</p>
                      <p className="text-xs text-muted-foreground">
                        {hd.tenPhongLucKy} · {hd.tenLoaiPhongLucKy}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Ảnh chụp trên văn bản, không đổi khi chuyển phòng
                      </p>
                    </div>
                    <div
                      className={cn(
                        'rounded-lg border p-3',
                        hd.daChuyenPhong ? 'border-warning/50 bg-warning/10' : 'bg-muted/40',
                      )}
                    >
                      <p className="text-xs text-muted-foreground">Phòng hiện tại</p>
                      <p className="mt-0.5 font-medium tabular-nums">
                        {hd.phongHienTai ?? 'Không còn lưu trú'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {hd.giuongHienTai ?? '—'}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Đọc từ bản ghi xếp phòng còn hiệu lực
                      </p>
                    </div>
                  </div>
                  {hd.daChuyenPhong && (
                    <p className="flex items-start gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                      <span>
                        Sinh viên đã chuyển khỏi phòng ghi trên hợp đồng. Đây là hành vi đúng —
                        hợp đồng giữ nguyên phòng lúc ký, chỗ ở thực tế đọc từ bản ghi lưu trú.
                      </span>
                    </p>
                  )}
                </section>

                <Muc tieuDe="Thông tin hợp đồng" icon={FileSignature}>
                  <Dong nhan="Mã hợp đồng">{hd.maHopDong}</Dong>
                  <Dong nhan="Giường ban đầu">{hd.maGiuongBanDau ?? '—'}</Dong>
                  <Dong nhan="Đơn nguồn">{hd.maDon ?? '—'}</Dong>
                  <Dong nhan="Trạng thái lưu trữ">{hd.trangThai}</Dong>
                </Muc>

                {/* Liên kết tra cứu nhanh — đóng hộp thoại rồi điều hướng để không
                    để lại lớp phủ treo trên màn hình đích */}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { onDong(); navigate(`/sinh-vien/${hd.maSinhVien}`); }}
                  >
                    <User /> Hồ sơ sinh viên
                    <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                  </Button>
                  {hd.maDon && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { onDong(); navigate(`/dang-ky/duyet-don?maDon=${hd.maDon}`); }}
                    >
                      <FileText /> Đơn đăng ký {hd.maDon}
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </Button>
                  )}
                </div>

                <Muc tieuDe="Mốc thời gian" icon={CalendarClock}>
                  <Dong nhan="Ngày ký">{dinhDangNgay(hd.ngayKy)}</Dong>
                  <Dong nhan="Bắt đầu hiệu lực">{dinhDangNgay(hd.ngayBatDau)}</Dong>
                  <Dong nhan="Kết thúc">{dinhDangNgay(hd.ngayKetThuc)}</Dong>
                  <Dong nhan="Số ngày còn lại">
                    <span className={cn(hd.soNgayConLai < 0 && 'text-destructive')}>
                      {hd.soNgayConLai < 0 ? `Quá hạn ${-hd.soNgayConLai} ngày` : `${hd.soNgayConLai} ngày`}
                    </span>
                  </Dong>
                </Muc>

                <Muc tieuDe="Thông tin sinh viên" icon={User}>
                  <Dong nhan="Họ tên">{hd.sinhVien.hoTen}</Dong>
                  <Dong nhan="Mã số">{hd.sinhVien.maSo}</Dong>
                  <Dong nhan="Giới tính">
                    <StatusBadge giaTri={hd.sinhVien.gioiTinh as 'NAM' | 'NU'} meta={GIOI_TINH_META} />
                  </Dong>
                  <Dong nhan="Ngày sinh">{dinhDangNgay(hd.sinhVien.ngaySinh)}</Dong>
                  <Dong nhan="Điện thoại">{hd.sinhVien.soDienThoai}</Dong>
                  <Dong nhan="Trạng thái học vụ">
                    <StatusBadge
                      giaTri={hd.sinhVien.trangThaiHocVu as 'DANG_HOC'}
                      meta={TRANG_THAI_HOC_VU_META}
                    />
                  </Dong>
                </Muc>

                <Muc tieuDe="Thông tin học vụ" icon={GraduationCap}>
                  <Dong nhan="Lớp">{hd.hocVu.tenLop || '—'}</Dong>
                  <Dong nhan="Ngành">{hd.hocVu.tenNganh || '—'}</Dong>
                  <Dong nhan="Khóa">{hd.hocVu.tenKhoaHoc || '—'}</Dong>
                </Muc>

                {hd.ghiChu && (
                  <p className="whitespace-pre-line rounded-md bg-muted px-3 py-2 text-sm">
                    <span className="font-medium">Ghi chú: </span>{hd.ghiChu}
                  </p>
                )}
              </TabsContent>

              <TabsContent value="luu-tru" className="max-h-[55vh] overflow-y-auto pr-1">
                {hd.lichSuLuuTru.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Chưa có bản ghi lưu trú nào gắn với hợp đồng này.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {hd.lichSuLuuTru.map((x) => (
                      <li
                        key={x.maXepPhong}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                      >
                        <span className="flex items-center gap-2">
                          <History className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="tabular-nums">{x.maPhong} · {x.maGiuong}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {dinhDangNgay(x.ngayVao)}
                          {x.ngayRa && ` → ${dinhDangNgay(x.ngayRa)}`}
                        </span>
                        <StatusBadge
                          giaTri={x.trangThai as 'DANG_O'}
                          meta={TRANG_THAI_XEP_PHONG_META}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="nhat-ky" className="max-h-[55vh] overflow-y-auto pr-1">
                <TimelineXuLy lichSu={hd.lichSu} />
              </TabsContent>
            </Tabs>

            <DialogFooter className="border-t pt-4">
              <Button variant="outline" onClick={onDong} disabled={dangXuLy}>Đóng</Button>
              {hd.suaDuoc && (
                <Button variant="outline" onClick={() => onSua(hd.maHopDong)} disabled={dangXuLy}>
                  <Pencil /> Sửa
                </Button>
              )}
              {hd.kichHoatDuoc && (
                <Button onClick={() => onKichHoat(hd.maHopDong)} disabled={dangXuLy}>
                  <CheckCircle2 /> Kích hoạt
                </Button>
              )}
              {hd.thanhLyDuoc && laQuanTriVien && (
                <Button
                  variant="destructive"
                  onClick={() => onThanhLy(hd.maHopDong)}
                  disabled={dangXuLy}
                >
                  <FileX2 /> Thanh lý
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
