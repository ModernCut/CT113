import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bed, CalendarClock, CheckCircle2, DoorOpen, GraduationCap, MessageSquareWarning,
  Star, User, Wallet, XCircle,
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
  GIOI_TINH_META, TRANG_THAI_GIUONG_META, TRANG_THAI_HOC_VU_META,
  TRANG_THAI_HO_SO_HIEN_THI_META,
} from '@/config/enums';
import { dinhDangNgay, dinhDangNgayGio, dinhDangTien } from '@/lib/format';
import { xetDuyetService } from '@/services';
import { TimelineXuLy } from './timeline-xu-ly';

interface ChiTietHoSoDialogProps {
  maDon: string | null;
  onDong: () => void;
  onDuyet: (maDon: string) => void;
  onTuChoi: (maDon: string) => void;
  onYeuCauBoSung: (maDon: string) => void;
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
 * Hộp thoại chi tiết hồ sơ — gộp đủ bảy cụm thông tin cần để ra quyết định,
 * cộng timeline lịch sử xử lý.
 *
 * Nút hành động đặt ngay trong hộp thoại: nhân viên đọc xong hồ sơ là quyết
 * định luôn, không phải đóng lại rồi tìm đúng dòng đó trên bảng.
 */
export function ChiTietHoSoDialog({
  maDon, onDong, onDuyet, onTuChoi, onYeuCauBoSung, dangXuLy = false,
}: ChiTietHoSoDialogProps) {
  const { data: hs, isLoading } = useQuery({
    queryKey: ['xetDuyet', 'chiTiet', maDon],
    queryFn: () => xetDuyetService.chiTiet(maDon!),
    enabled: Boolean(maDon),
  });

  if (!maDon) return null;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent className="max-w-3xl">
        {isLoading || !hs ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-48 rounded-lg" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums">{hs.maDon}</span>
                <StatusBadge giaTri={hs.trangThaiHienThi} meta={TRANG_THAI_HO_SO_HIEN_THI_META} />
                {hs.laDiemTamTinh && <Badge variant="muted">Điểm tạm tính</Badge>}
              </DialogTitle>
              <DialogDescription>
                {hs.hoTenSinhVien} · {hs.maSinhVien} · {hs.tenDot}
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="ho-so">
              <TabsList>
                <TabsTrigger value="ho-so">Hồ sơ</TabsTrigger>
                <TabsTrigger value="lich-su">
                  Lịch sử xử lý
                  {hs.lichSu.length > 0 && <Badge variant="secondary">{hs.lichSu.length}</Badge>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="ho-so" className="space-y-5 max-h-[55vh] overflow-y-auto pr-1">
                <Muc tieuDe="Thông tin sinh viên" icon={User}>
                  <Dong nhan="Họ tên">{hs.sinhVien.hoTen}</Dong>
                  <Dong nhan="Mã số">{hs.sinhVien.maSo}</Dong>
                  <Dong nhan="Giới tính">
                    <StatusBadge giaTri={hs.sinhVien.gioiTinh as 'NAM' | 'NU'} meta={GIOI_TINH_META} />
                  </Dong>
                  <Dong nhan="Ngày sinh">{dinhDangNgay(hs.sinhVien.ngaySinh)}</Dong>
                  <Dong nhan="CCCD">{hs.sinhVien.cccd}</Dong>
                  <Dong nhan="Điện thoại">{hs.sinhVien.soDienThoai}</Dong>
                  <Dong nhan="Email">{hs.sinhVien.email ?? '—'}</Dong>
                  <Dong nhan="Địa chỉ">{hs.sinhVien.diaChi}</Dong>
                </Muc>

                <Muc tieuDe="Thông tin học vụ" icon={GraduationCap}>
                  <Dong nhan="Lớp">{hs.hocVu.tenLop || '—'}</Dong>
                  <Dong nhan="Ngành">{hs.hocVu.tenNganh || '—'}</Dong>
                  <Dong nhan="Khóa">{hs.hocVu.tenKhoaHoc || '—'}</Dong>
                  <Dong nhan="Đơn vị đào tạo">{hs.hocVu.tenDonViDaoTao || '—'}</Dong>
                  <Dong nhan="Trạng thái học vụ">
                    <StatusBadge
                      giaTri={hs.sinhVien.trangThaiHocVu as 'DANG_HOC'}
                      meta={TRANG_THAI_HOC_VU_META}
                    />
                  </Dong>
                  <Dong nhan="Điểm rèn luyện">{hs.sinhVien.diemRenLuyen}</Dong>
                </Muc>

                {hs.phong ? (
                  <Muc tieuDe="Thông tin phòng" icon={DoorOpen}>
                    <Dong nhan="Mã phòng">{hs.phong.maSo}</Dong>
                    <Dong nhan="Tên phòng">{hs.phong.ten}</Dong>
                    <Dong nhan="Loại phòng">{hs.phong.tenLoaiPhong}</Dong>
                    <Dong nhan="Khu · Dãy">{hs.phong.tenKhuKtx} · {hs.phong.tenDayNha}</Dong>
                    <Dong nhan="Tầng">{hs.phong.tang}</Dong>
                    <Dong nhan="Sức chứa">{hs.phong.sucChua} giường</Dong>
                    <Dong nhan="Giới tính phục vụ">
                      <StatusBadge
                        giaTri={hs.phong.gioiTinhPhucVu as 'NAM' | 'NU'}
                        meta={GIOI_TINH_META}
                      />
                    </Dong>
                  </Muc>
                ) : (
                  <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                    Hồ sơ này không còn gắn phòng/giường — giường đã được trả về quỹ chung.
                  </p>
                )}

                {hs.giuong && (
                  <Muc tieuDe="Thông tin giường" icon={Bed}>
                    <Dong nhan="Mã giường">{hs.giuong.maGiuong}</Dong>
                    <Dong nhan="Số thứ tự">{hs.giuong.stt}</Dong>
                    <Dong nhan="Trạng thái">
                      <StatusBadge
                        giaTri={hs.giuong.trangThai as 'TRONG'}
                        meta={TRANG_THAI_GIUONG_META}
                      />
                    </Dong>
                    <Dong nhan="Hạn giữ chỗ">
                      {hs.giuong.hanGiuCho ? dinhDangNgayGio(hs.giuong.hanGiuCho) : 'Không còn đếm ngược'}
                    </Dong>
                  </Muc>
                )}

                <Muc tieuDe="Thông tin ưu tiên (BR-04)" icon={Star}>
                  <Dong nhan="Nhóm ưu tiên">
                    {hs.uuTien
                      ? <Badge variant="info">{hs.uuTien.ten} · +{hs.uuTien.diem} điểm</Badge>
                      : <span className="text-xs text-muted-foreground">Không thuộc nhóm nào</span>}
                  </Dong>
                  <Dong nhan="Tổng điểm ưu tiên">
                    <span className="text-base">{hs.diemUuTien}</span>
                    {hs.laDiemTamTinh && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">(tạm tính)</span>
                    )}
                  </Dong>
                  <Dong nhan="Điểm đối tượng chính sách">{hs.diemDoiTuongChinhSach}</Dong>
                  <Dong nhan="Điểm khoảng cách địa lý">{hs.diemKhoangCachDiaLy}</Dong>
                  <Dong nhan="Điểm rèn luyện quy đổi">{hs.diemRenLuyen}</Dong>
                  <Dong nhan="Miễn giảm">{dinhDangTien(hs.mienGiam)}</Dong>
                </Muc>

                <Muc tieuDe="Thông tin đăng ký và lệ phí (BR-03)" icon={Wallet}>
                  <Dong nhan="Đợt đăng ký">{hs.tenDot}</Dong>
                  <Dong nhan="Đơn giá phòng">{dinhDangTien(hs.donGiaPhongThangSnapshot)}/tháng</Dong>
                  <Dong nhan="Số tháng học kỳ">{hs.soThangCuaHocKy}</Dong>
                  <Dong nhan="Tiền thế chân">{dinhDangTien(hs.tienTheChanTaiSan)}</Dong>
                  <Dong nhan="Tổng lệ phí">
                    <span className="text-base text-primary">{dinhDangTien(hs.tongLePhi)}</span>
                  </Dong>
                </Muc>

                <Muc tieuDe="Thông tin thời gian" icon={CalendarClock}>
                  <Dong nhan="Thời gian nộp">
                    {hs.thoiGianNop ? dinhDangNgayGio(hs.thoiGianNop) : '—'}
                  </Dong>
                  <Dong nhan="Vào trạng thái hiện tại">
                    {dinhDangNgayGio(hs.thoiDiemVaoTrangThai)}
                  </Dong>
                  <Dong nhan="Số ngày chờ">{hs.soNgayCho} ngày</Dong>
                  <Dong nhan="Thời điểm xử lý">
                    {hs.thoiDiemXuLy ? dinhDangNgayGio(hs.thoiDiemXuLy) : 'Chưa xử lý'}
                  </Dong>
                  {hs.hanBoSung && (
                    <Dong nhan="Hạn nộp bổ sung">{dinhDangNgay(hs.hanBoSung)}</Dong>
                  )}
                </Muc>

                {hs.lyDoTuChoi && (
                  <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                    <span className="font-medium">Lý do từ chối: </span>{hs.lyDoTuChoi}
                  </p>
                )}
                {hs.noiDungCanBoSung && (
                  <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
                    <span className="font-medium">Cần bổ sung: </span>{hs.noiDungCanBoSung}
                  </p>
                )}
              </TabsContent>

              <TabsContent value="lich-su" className="max-h-[55vh] overflow-y-auto pr-1">
                <TimelineXuLy lichSu={hs.lichSu} />
              </TabsContent>
            </Tabs>

            <DialogFooter className="border-t pt-4">
              {!hs.duyetDuoc && hs.lyDoKhongDuyet && (
                <p className="mr-auto max-w-sm text-left text-xs text-muted-foreground">
                  {hs.lyDoKhongDuyet}
                </p>
              )}
              <Button variant="outline" onClick={onDong} disabled={dangXuLy}>Đóng</Button>
              <Button
                variant="outline"
                onClick={() => onYeuCauBoSung(hs.maDon)}
                disabled={dangXuLy || hs.trangThai !== 'CHO_DUYET'}
              >
                <MessageSquareWarning /> Yêu cầu bổ sung
              </Button>
              <Button
                variant="destructive"
                onClick={() => onTuChoi(hs.maDon)}
                disabled={dangXuLy || !['CHO_DUYET', 'YEU_CAU_BO_SUNG'].includes(hs.trangThai)}
              >
                <XCircle /> Từ chối
              </Button>
              <Button
                onClick={() => onDuyet(hs.maDon)}
                disabled={dangXuLy || !hs.duyetDuoc}
                title={hs.lyDoKhongDuyet}
              >
                <CheckCircle2 /> Duyệt hồ sơ
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
