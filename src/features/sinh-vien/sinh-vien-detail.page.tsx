import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Bed, CalendarDays, GraduationCap, Mail, MapPin, Phone, ShieldAlert, Wrench,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GIOI_TINH_META, MUC_DO_KY_LUAT_META, MUC_DO_SU_CO_META, MUC_DO_KY_LUAT_CHAN_DANG_KY,
  TRANG_THAI_HOC_VU_META, TRANG_THAI_YCSC_META,
} from '@/config/enums';
import { dinhDangNgay, dinhDangNgayGio, dinhDangTien } from '@/lib/format';
import {
  khoaHocService, kyLuatService, lopService, nganhService,
  nhomUuTienService, sinhVienService, yeuCauSuaChuaService,
} from '@/services';

/** Kỷ luật còn hiệu lực tại thời điểm hiện tại — cơ sở cho BR-00 điều kiện (4). */
function conHieuLuc(ngayHieuLuc: string, ngayHetHieuLuc: string): boolean {
  const now = Date.now();
  return new Date(ngayHieuLuc).getTime() <= now && now <= new Date(ngayHetHieuLuc).getTime();
}

export function SinhVienDetailPage() {
  const { maSo = '' } = useParams();
  const navigate = useNavigate();

  const { data: sv, isLoading } = useQuery({
    queryKey: ['sinhVien', 'chiTiet', maSo],
    queryFn: () => sinhVienService.chiTiet(maSo),
  });
  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });
  const { data: dsNganh = [] } = useQuery({ queryKey: ['nganh', 'all'], queryFn: () => nganhService.tatCa() });
  const { data: dsKhoa = [] } = useQuery({ queryKey: ['khoaHoc', 'all'], queryFn: () => khoaHocService.tatCa() });
  const { data: dsNhom = [] } = useQuery({ queryKey: ['nhomUuTien', 'all'], queryFn: () => nhomUuTienService.tatCa() });
  const { data: dsKyLuat = [] } = useQuery({ queryKey: ['kyLuat', 'all'], queryFn: () => kyLuatService.tatCa() });
  const { data: dsYeuCau = [] } = useQuery({
    queryKey: ['yeuCauSuaChua', 'cuaSinhVien', maSo],
    queryFn: () => yeuCauSuaChuaService.cuaSinhVien(maSo),
    enabled: Boolean(maSo),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!sv) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate('/sinh-vien')}><ArrowLeft /> Quay lại</Button>
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          Không tìm thấy sinh viên có mã “{maSo}”.
        </CardContent></Card>
      </div>
    );
  }

  const lop = dsLop.find((l) => l.maSo === sv.maLop);
  const nganh = dsNganh.find((n) => n.maSo === lop?.maNganh);
  const khoa = dsKhoa.find((k) => k.maSo === lop?.maKhoaHoc);
  const nhom = dsNhom.find((n) => n.maSo === sv.maNhomUuTien);

  const kyLuatCuaSv = dsKyLuat
    .filter((k) => k.maSinhVien === sv.maSo)
    .sort((a, b) => b.ngayHieuLuc.localeCompare(a.ngayHieuLuc));
  const kyLuatChan = kyLuatCuaSv.find(
    (k) => MUC_DO_KY_LUAT_CHAN_DANG_KY.includes(k.mucDo) && conHieuLuc(k.ngayHieuLuc, k.ngayHetHieuLuc),
  );

  /** BR-00: kiểm tra nhanh điều kiện đăng ký để nhân viên nắm ngay tình trạng sinh viên. */
  const dieuKien = [
    { nhan: 'Trạng thái học vụ là “Đang học”', dat: sv.trangThaiHocVu === 'DANG_HOC' },
    { nhan: 'Không có kỷ luật “Buộc rời KTX” còn hiệu lực', dat: !kyLuatChan },
  ];
  const duDieuKien = dieuKien.every((d) => d.dat);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate('/sinh-vien')} aria-label="Quay lại">
          <ArrowLeft />
        </Button>
        <PageHeader
          className="flex-1"
          tieuDe={sv.hoTen}
          moTa={`${sv.maSo} · ${lop?.ten ?? sv.maLop}`}
          hanhDong={
            <>
              <StatusBadge giaTri={sv.gioiTinh} meta={GIOI_TINH_META} />
              <StatusBadge giaTri={sv.trangThaiHocVu} meta={TRANG_THAI_HOC_VU_META} />
            </>
          }
        />
      </div>

      {/* Tình trạng đủ điều kiện đăng ký — BR-00 */}
      <Card className={duDieuKien ? 'border-success/40' : 'border-destructive/40'}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {duDieuKien ? 'Đủ điều kiện đăng ký lưu trú' : 'Chưa đủ điều kiện đăng ký lưu trú'}
          </CardTitle>
          <CardDescription>
            Kiểm tra sơ bộ theo BR-00. Điều kiện công nợ và đơn trùng sẽ được bổ sung ở phase P3–P4.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {dieuKien.map((d) => (
            <div key={d.nhan} className="flex items-center gap-2 text-sm">
              <span className={d.dat ? 'text-success' : 'text-destructive'}>{d.dat ? '✓' : '✕'}</span>
              <span className={d.dat ? '' : 'text-destructive'}>{d.nhan}</span>
            </div>
          ))}
          {kyLuatChan && (
            <p className="pt-1 text-xs text-destructive">
              Kỷ luật “{MUC_DO_KY_LUAT_META[kyLuatChan.mucDo].label}” có hiệu lực đến {dinhDangNgay(kyLuatChan.ngayHetHieuLuc)}.
            </p>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="thong-tin">
        <TabsList>
          <TabsTrigger value="thong-tin">Thông tin</TabsTrigger>
          <TabsTrigger value="ky-luat">
            Kỷ luật {kyLuatCuaSv.length > 0 && <Badge variant="secondary">{kyLuatCuaSv.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="sua-chua">
            Yêu cầu sửa chữa {dsYeuCau.length > 0 && <Badge variant="secondary">{dsYeuCau.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="luu-tru">Lịch sử lưu trú</TabsTrigger>
        </TabsList>

        {/* ── Thông tin ── */}
        <TabsContent value="thong-tin">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Thông tin cá nhân</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  [<Phone key="p" className="h-4 w-4" />, 'Số điện thoại', sv.soDienThoai],
                  [<Mail key="m" className="h-4 w-4" />, 'Email', sv.email ?? '—'],
                  [<CalendarDays key="c" className="h-4 w-4" />, 'Ngày sinh', dinhDangNgay(sv.ngaySinh)],
                  [<MapPin key="d" className="h-4 w-4" />, 'Địa chỉ thường trú', sv.diaChi],
                ].map(([icon, nhan, giaTri], i) => (
                  <div key={i} className="flex items-start justify-between gap-4 border-b pb-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground">{icon}{nhan}</span>
                    <span className="text-right font-medium">{giaTri}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Số CCCD</span>
                  <span className="font-medium tabular-nums">{sv.cccd}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <GraduationCap className="h-4 w-4" /> Thông tin học vụ
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  ['Lớp', lop?.ten ?? sv.maLop],
                  ['Ngành', nganh?.ten ?? '—'],
                  ['Khóa', khoa?.ten ?? '—'],
                ].map(([nhan, giaTri]) => (
                  <div key={nhan} className="flex items-center justify-between gap-4 border-b pb-2.5">
                    <span className="text-muted-foreground">{nhan}</span>
                    <span className="text-right font-medium">{giaTri}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 border-b pb-2.5">
                  <span className="text-muted-foreground">Điểm rèn luyện</span>
                  <Badge variant={sv.diemRenLuyen >= 80 ? 'success' : sv.diemRenLuyen >= 65 ? 'warning' : 'destructive'}>
                    {sv.diemRenLuyen}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Nhóm ưu tiên</span>
                  {nhom
                    ? <Badge variant="info">{nhom.ten} · +{nhom.diem} điểm</Badge>
                    : <span className="text-muted-foreground text-xs">Không thuộc nhóm nào</span>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Kỷ luật ── */}
        <TabsContent value="ky-luat">
          <Card>
            {kyLuatCuaSv.length === 0 ? (
              <EmptyState icon={ShieldAlert} tieuDe="Sinh viên chưa có kỷ luật nào" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã</TableHead>
                    <TableHead>Mức độ</TableHead>
                    <TableHead>Lý do</TableHead>
                    <TableHead>Hiệu lực</TableHead>
                    <TableHead>Tình trạng</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kyLuatCuaSv.map((k) => {
                    const con = conHieuLuc(k.ngayHieuLuc, k.ngayHetHieuLuc);
                    return (
                      <TableRow key={k.maSo}>
                        <TableCell className="font-medium">{k.maSo}</TableCell>
                        <TableCell><StatusBadge giaTri={k.mucDo} meta={MUC_DO_KY_LUAT_META} /></TableCell>
                        <TableCell className="max-w-md">{k.lyDo}</TableCell>
                        <TableCell className="whitespace-nowrap text-xs">
                          {dinhDangNgay(k.ngayHieuLuc)} – {dinhDangNgay(k.ngayHetHieuLuc)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={con ? 'destructive' : 'muted'}>
                            {con ? 'Còn hiệu lực' : 'Đã hết hiệu lực'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* ── Yêu cầu sửa chữa ── */}
        <TabsContent value="sua-chua">
          <Card>
            {dsYeuCau.length === 0 ? (
              <EmptyState icon={Wrench} tieuDe="Sinh viên chưa gửi yêu cầu sửa chữa nào" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã</TableHead>
                    <TableHead>Ngày gửi</TableHead>
                    <TableHead>Phòng</TableHead>
                    <TableHead>Mô tả sự cố</TableHead>
                    <TableHead>Mức độ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead className="text-right">Chi phí</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dsYeuCau.map((y) => (
                    <TableRow key={y.maSo}>
                      <TableCell className="font-medium">{y.maSo}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{dinhDangNgayGio(y.ngayYeuCau)}</TableCell>
                      <TableCell className="tabular-nums">{y.maPhong}</TableCell>
                      <TableCell className="max-w-sm truncate">{y.moTaSuCo.split('\n')[0]}</TableCell>
                      <TableCell><StatusBadge giaTri={y.mucDo} meta={MUC_DO_SU_CO_META} /></TableCell>
                      <TableCell><StatusBadge giaTri={y.trangThai} meta={TRANG_THAI_YCSC_META} /></TableCell>
                      <TableCell className="text-right tabular-nums">
                        {y.chiPhi !== undefined ? dinhDangTien(y.chiPhi) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        {/* ── Lịch sử lưu trú ── */}
        <TabsContent value="luu-tru">
          <Card>
            <EmptyState
              icon={Bed}
              tieuDe="Chưa có dữ liệu lưu trú"
              moTa="Lịch sử xếp phòng sẽ hiển thị tại đây sau khi hoàn thành phase P3 (Lõi nghiệp vụ)."
            />
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
