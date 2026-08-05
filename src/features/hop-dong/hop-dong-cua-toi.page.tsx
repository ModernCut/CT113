import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle, Bed, CalendarClock, Clock, FileSignature, History, Info,
} from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TRANG_THAI_HOP_DONG_HIEN_THI_META, TRANG_THAI_XEP_PHONG_META,
} from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { TimelineXuLy } from '@/features/xet-duyet/components/timeline-xu-ly';
import { dinhDangNgay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { hopDongService } from '@/services';
import type { HopDongCoThongTin } from '@/services';

/**
 * Cảnh báo thời hạn — nội dung suy từ `trangThaiHienThi` mà service đã tính,
 * không tự so sánh lại ngày tháng ở đây (một nguồn sự thật).
 */
function CanhBaoThoiHan({ hd }: { hd: HopDongCoThongTin }) {
  if (hd.trangThaiHienThi === 'SAP_HET_HAN') {
    return (
      <p className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <span>
          <strong>Hợp đồng sắp hết hạn</strong> — còn {hd.soNgayConLai} ngày, tới
          ngày {dinhDangNgay(hd.ngayKetThuc)}. Liên hệ Ban quản lý ký túc xá nếu bạn
          muốn tiếp tục ở lại.
        </span>
      </p>
    );
  }
  if (hd.trangThaiHienThi === 'DA_HET_HAN') {
    return (
      <p className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
        <span>
          <strong>Hợp đồng đã hết hạn</strong> từ ngày {dinhDangNgay(hd.ngayKetThuc)}
          {hd.soNgayConLai < 0 && ` (quá ${-hd.soNgayConLai} ngày)`}. Vui lòng liên hệ
          Ban quản lý để làm thủ tục tiếp theo.
        </span>
      </p>
    );
  }
  return null;
}

function O({ nhan, giaTri, phu }: { nhan: string; giaTri: string; phu?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{nhan}</p>
      <p className="font-medium tabular-nums">{giaTri}</p>
      {phu && <p className="text-xs text-muted-foreground">{phu}</p>}
    </div>
  );
}

/** Một thẻ hợp đồng, kèm lịch sử lưu trú và nhật ký của chính hợp đồng đó. */
function TheHopDong({ hd, maSinhVien }: { hd: HopDongCoThongTin; maSinhVien: string }) {
  const { data: chiTiet } = useQuery({
    queryKey: ['hopDong', 'chiTietSv', hd.maHopDong, maSinhVien],
    queryFn: () => hopDongService.chiTietChoSinhVien(hd.maHopDong, maSinhVien),
  });

  const conHieuLuc = hd.trangThai === 'DANG_HIEU_LUC';

  return (
    <Card
      className={cn(
        hd.trangThaiHienThi === 'SAP_HET_HAN' && 'border-warning/50',
        hd.trangThaiHienThi === 'DA_HET_HAN' && 'border-destructive/40',
        conHieuLuc && hd.trangThaiHienThi === 'DANG_HIEU_LUC' && 'border-success/40',
      )}
    >
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium tabular-nums">{hd.maHopDong}</span>
              <StatusBadge
                giaTri={hd.trangThaiHienThi}
                meta={TRANG_THAI_HOP_DONG_HIEN_THI_META}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Ký ngày {dinhDangNgay(hd.ngayKy)}
            </p>
          </div>
          {conHieuLuc && hd.soNgayConLai >= 0 && (
            <Badge variant={hd.trangThaiHienThi === 'SAP_HET_HAN' ? 'warning' : 'muted'}>
              Còn {hd.soNgayConLai} ngày
            </Badge>
          )}
        </div>

        <CanhBaoThoiHan hd={hd} />

        {/* ⭐ ADR-001 — hai cột phòng tách bạch, có giải thích cho sinh viên */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border bg-muted/40 p-3">
            <p className="text-xs text-muted-foreground">Phòng ghi trên hợp đồng</p>
            <p className="mt-0.5 font-medium tabular-nums">{hd.maPhong}</p>
            <p className="text-xs text-muted-foreground">
              {hd.tenPhongLucKy} · {hd.tenLoaiPhongLucKy}
            </p>
          </div>
          <div
            className={cn(
              'rounded-lg border p-3',
              hd.daChuyenPhong ? 'border-info/50 bg-info/10' : 'bg-muted/40',
            )}
          >
            <p className="text-xs text-muted-foreground">Phòng bạn đang ở</p>
            <p className="mt-0.5 font-medium tabular-nums">
              {hd.phongHienTai ?? 'Không còn lưu trú'}
            </p>
            <p className="text-xs text-muted-foreground">{hd.giuongHienTai ?? '—'}</p>
          </div>
        </div>

        {hd.daChuyenPhong && (
          <p className="flex items-start gap-2 rounded-md border border-info/40 bg-info/10 px-3 py-2 text-xs">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" />
            <span>
              Bạn đã chuyển sang phòng khác. Hợp đồng vẫn ghi phòng lúc ký — đây là
              bình thường, chỗ ở thực tế của bạn là phòng bên phải.
            </span>
          </p>
        )}

        <div className="grid gap-4 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <O nhan="Hiệu lực từ" giaTri={dinhDangNgay(hd.ngayBatDau)} />
          <O nhan="Đến ngày" giaTri={dinhDangNgay(hd.ngayKetThuc)} />
          <O nhan="Giường ban đầu" giaTri={hd.maGiuongBanDau ?? '—'} />
          <O nhan="Đơn đăng ký" giaTri={hd.maDon ?? '—'} />
        </div>

        {hd.ghiChu && (
          <p className="whitespace-pre-line rounded-md bg-muted px-3 py-2 text-sm">
            <span className="font-medium">Ghi chú: </span>{hd.ghiChu}
          </p>
        )}

        {/* Lịch sử lưu trú thuộc hợp đồng này — một hợp đồng bao nhiều lần xếp phòng */}
        {chiTiet && chiTiet.lichSuLuuTru.length > 0 && (
          <section className="space-y-2 border-t pt-3">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Bed className="h-4 w-4 text-muted-foreground" />
              Chỗ ở theo hợp đồng này ({chiTiet.lichSuLuuTru.length})
            </h3>
            <ul className="space-y-1.5">
              {chiTiet.lichSuLuuTru.map((x) => (
                <li
                  key={x.maXepPhong}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
                >
                  <span className="tabular-nums">{x.maPhong} · {x.maGiuong}</span>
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
          </section>
        )}

        {chiTiet && chiTiet.lichSu.length > 0 && (
          <section className="space-y-2 border-t pt-3">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <History className="h-4 w-4 text-muted-foreground" />
              Diễn biến hợp đồng
            </h3>
            <TimelineXuLy lichSu={chiTiet.lichSu} />
          </section>
        )}
      </CardContent>
    </Card>
  );
}

export function HopDongCuaToiPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maSv = nguoiDung?.maSinhVien ?? '';

  const { data: ds = [], isLoading } = useQuery({
    queryKey: ['hopDong', 'cuaSinhVien', maSv],
    queryFn: () => hopDongService.cuaSinhVien(maSv),
    enabled: Boolean(maSv),
  });

  if (!maSv) {
    return (
      <Card>
        <EmptyState
          icon={FileSignature}
          tieuDe="Tài khoản chưa gắn hồ sơ sinh viên"
          moTa="Chức năng này chỉ dành cho tài khoản sinh viên."
        />
      </Card>
    );
  }

  const conHieuLuc = ds.filter((h) => h.trangThai === 'DANG_HIEU_LUC');
  const daKetThuc = ds.filter((h) => h.trangThai !== 'DANG_HIEU_LUC');

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Hợp đồng của tôi"
        moTa="Hợp đồng lưu trú ký với Ban quản lý ký túc xá"
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : ds.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileSignature}
            tieuDe="Bạn chưa có hợp đồng lưu trú nào"
            moTa="Hợp đồng được Ban quản lý lập sau khi hồ sơ đăng ký của bạn được duyệt và đã được cấp giường."
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {conHieuLuc.length > 0 && (
            <div className="space-y-3">
              {conHieuLuc.map((hd) => (
                <TheHopDong key={hd.maHopDong} hd={hd} maSinhVien={maSv} />
              ))}
            </div>
          )}

          {daKetThuc.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <CalendarClock className="h-4 w-4" />
                Hợp đồng trước đây ({daKetThuc.length})
              </h2>
              {daKetThuc.map((hd) => (
                <TheHopDong key={hd.maHopDong} hd={hd} maSinhVien={maSv} />
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
