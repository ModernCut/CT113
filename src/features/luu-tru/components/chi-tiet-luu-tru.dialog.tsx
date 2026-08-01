import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bed, CalendarClock, DoorClosed, DoorOpen, GraduationCap, History, Repeat, User,
} from 'lucide-react';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GIOI_TINH_META, LY_DO_KET_THUC_META, TRANG_THAI_HOC_VU_META, TRANG_THAI_XEP_PHONG_META,
} from '@/config/enums';
import { TimelineXuLy } from '@/features/xet-duyet/components/timeline-xu-ly';
import { dinhDangNgay, dinhDangNgayGio } from '@/lib/format';
import { luuTruService } from '@/services';

interface ChiTietLuuTruDialogProps {
  maXepPhong: string | null;
  onDong: () => void;
  onCheckIn: (maXepPhong: string) => void;
  onCheckOut: (maXepPhong: string) => void;
  onChuyenPhong: (maXepPhong: string) => void;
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
 * Chi tiết một bản ghi lưu trú: thông tin sinh viên, chỗ ở, mốc thời gian,
 * timeline và các lần xếp phòng trước đó.
 *
 * Nút hành động đặt ngay trong hộp thoại để nhân viên đọc xong là xử lý luôn,
 * không phải đóng lại rồi tìm đúng dòng đó trên bảng.
 */
export function ChiTietLuuTruDialog({
  maXepPhong, onDong, onCheckIn, onCheckOut, onChuyenPhong, dangXuLy = false,
}: ChiTietLuuTruDialogProps) {
  const { data: lt, isLoading } = useQuery({
    queryKey: ['luuTru', 'chiTiet', maXepPhong],
    queryFn: () => luuTruService.chiTiet(maXepPhong!),
    enabled: Boolean(maXepPhong),
  });

  if (!maXepPhong) return null;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent className="max-w-3xl">
        {isLoading || !lt ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 rounded-lg" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span>{lt.hoTenSinhVien}</span>
                <span className="text-base font-normal tabular-nums text-muted-foreground">
                  {lt.maSinhVien}
                </span>
                <StatusBadge giaTri={lt.trangThai} meta={TRANG_THAI_XEP_PHONG_META} />
              </DialogTitle>
              <DialogDescription>
                {lt.maXepPhong} · {lt.maGiuong} · {lt.tenHocKy}
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="thong-tin">
              <TabsList>
                <TabsTrigger value="thong-tin">Thông tin</TabsTrigger>
                <TabsTrigger value="lich-su">
                  Lịch sử lưu trú
                  {lt.lichSu.length > 0 && <Badge variant="secondary">{lt.lichSu.length}</Badge>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="thong-tin" className="space-y-5 max-h-[55vh] overflow-y-auto pr-1">
                <Muc tieuDe="Thông tin sinh viên" icon={User}>
                  <Dong nhan="Họ tên">{lt.sinhVien.hoTen}</Dong>
                  <Dong nhan="Mã số">{lt.sinhVien.maSo}</Dong>
                  <Dong nhan="Giới tính">
                    <StatusBadge giaTri={lt.sinhVien.gioiTinh as 'NAM' | 'NU'} meta={GIOI_TINH_META} />
                  </Dong>
                  <Dong nhan="Ngày sinh">{dinhDangNgay(lt.sinhVien.ngaySinh)}</Dong>
                  <Dong nhan="Điện thoại">{lt.sinhVien.soDienThoai}</Dong>
                  <Dong nhan="Email">{lt.sinhVien.email ?? '—'}</Dong>
                  <Dong nhan="Trạng thái học vụ">
                    <StatusBadge
                      giaTri={lt.sinhVien.trangThaiHocVu as 'DANG_HOC'}
                      meta={TRANG_THAI_HOC_VU_META}
                    />
                  </Dong>
                  <Dong nhan="Địa chỉ">{lt.sinhVien.diaChi}</Dong>
                </Muc>

                <Muc tieuDe="Thông tin học vụ" icon={GraduationCap}>
                  <Dong nhan="Lớp">{lt.hocVu.tenLop || '—'}</Dong>
                  <Dong nhan="Ngành">{lt.hocVu.tenNganh || '—'}</Dong>
                  <Dong nhan="Khóa">{lt.hocVu.tenKhoaHoc || '—'}</Dong>
                  <Dong nhan="Đơn vị đào tạo">{lt.hocVu.tenDonViDaoTao || '—'}</Dong>
                </Muc>

                {lt.phong && (
                  <Muc tieuDe="Chỗ ở hiện tại" icon={Bed}>
                    <Dong nhan="Phòng">{lt.phong.maSo} — {lt.phong.ten}</Dong>
                    <Dong nhan="Giường">{lt.maGiuong}</Dong>
                    <Dong nhan="Loại phòng">{lt.phong.tenLoaiPhong}</Dong>
                    <Dong nhan="Khu · Dãy">{lt.phong.tenKhuKtx} · {lt.phong.tenDayNha}</Dong>
                    <Dong nhan="Tầng">{lt.phong.tang}</Dong>
                    <Dong nhan="Sức chứa">{lt.phong.sucChua} giường</Dong>
                  </Muc>
                )}

                <Muc tieuDe="Mốc thời gian" icon={CalendarClock}>
                  <Dong nhan="Hiệu lực từ">{dinhDangNgayGio(lt.ngayVao)}</Dong>
                  <Dong nhan="Kết thúc dự kiến">
                    {lt.ngayKetThucDuKien ? dinhDangNgay(lt.ngayKetThucDuKien) : '—'}
                  </Dong>
                  <Dong nhan="Nhận phòng">
                    {lt.thoiDiemNhanPhong ? dinhDangNgayGio(lt.thoiDiemNhanPhong) : 'Chưa nhận phòng'}
                  </Dong>
                  <Dong nhan="Số ngày đã ở">{lt.soNgayDaO} ngày</Dong>
                  <Dong nhan="Trả phòng">
                    {lt.thoiDiemTraPhong ? dinhDangNgayGio(lt.thoiDiemTraPhong) : '—'}
                  </Dong>
                  <Dong nhan="Lý do kết thúc">
                    {lt.lyDoKetThuc
                      ? <StatusBadge giaTri={lt.lyDoKetThuc} meta={LY_DO_KET_THUC_META} />
                      : '—'}
                  </Dong>
                </Muc>

                {(lt.ghiChuNhanPhong || lt.ghiChuTraPhong) && (
                  <div className="space-y-2">
                    {lt.ghiChuNhanPhong && (
                      <p className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-sm">
                        <span className="font-medium">Ghi chú nhận phòng: </span>{lt.ghiChuNhanPhong}
                      </p>
                    )}
                    {lt.ghiChuTraPhong && (
                      <p className="rounded-md border border-muted bg-muted px-3 py-2 text-sm">
                        <span className="font-medium">Ghi chú trả phòng: </span>{lt.ghiChuTraPhong}
                      </p>
                    )}
                  </div>
                )}

                {lt.lichSuXepPhong.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                      <History className="h-4 w-4 text-muted-foreground" />
                      Các lần xếp phòng khác ({lt.lichSuXepPhong.length})
                    </h3>
                    <ul className="space-y-1.5">
                      {lt.lichSuXepPhong.map((x) => (
                        <li
                          key={x.maXepPhong}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                        >
                          <span className="tabular-nums">{x.maGiuong}</span>
                          <span className="text-xs text-muted-foreground">
                            {dinhDangNgay(x.ngayVao)}
                            {x.ngayRa && ` → ${dinhDangNgay(x.ngayRa)}`}
                          </span>
                          <StatusBadge giaTri={x.trangThai} meta={TRANG_THAI_XEP_PHONG_META} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </TabsContent>

              <TabsContent value="lich-su" className="max-h-[55vh] overflow-y-auto pr-1">
                <TimelineXuLy lichSu={lt.lichSu} />
              </TabsContent>
            </Tabs>

            <DialogFooter className="border-t pt-4">
              <Button variant="outline" onClick={onDong} disabled={dangXuLy}>Đóng</Button>
              {lt.checkInDuoc && (
                <Button onClick={() => onCheckIn(lt.maXepPhong)} disabled={dangXuLy}>
                  <DoorOpen /> Nhận phòng
                </Button>
              )}
              {lt.chuyenPhongDuoc && (
                <Button
                  variant="outline"
                  onClick={() => onChuyenPhong(lt.maXepPhong)}
                  disabled={dangXuLy}
                >
                  <Repeat /> Chuyển phòng
                </Button>
              )}
              {lt.checkOutDuoc && (
                <Button
                  variant="destructive"
                  onClick={() => onCheckOut(lt.maXepPhong)}
                  disabled={dangXuLy}
                >
                  <DoorClosed /> Trả phòng
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
