import { useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Clock, Eye, FileSignature, FileText, FileX2,
  MoreHorizontal, Pencil, Plus, Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TRANG_THAI_HOP_DONG_HIEN_THI_META, TRANG_THAI_HOP_DONG_META, toOptions } from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangNgay, dinhDangSo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { HopDongCoThongTin } from '@/services';
import { ChiTietHopDongDialog } from './components/chi-tiet-hop-dong.dialog';
import { DialogHopDong } from './components/dialog-hop-dong';
import { DialogThanhLy } from './components/dialog-thanh-ly';
import { useHopDong } from './use-hop-dong';

export function QuanLyHopDongPage() {
  const bang = useTableState({ soDong: 20 });
  const hd = useHopDong(bang);

  const [moForm, setMoForm] = useState(false);
  const [dangSua, setDangSua] = useState<HopDongCoThongTin | null>(null);
  const [xemChiTiet, setXemChiTiet] = useState<string | null>(null);
  const [xacNhanKichHoat, setXacNhanKichHoat] = useState<HopDongCoThongTin | null>(null);
  const [dangThanhLy, setDangThanhLy] = useState<HopDongCoThongTin | null>(null);
  const [dangXoa, setDangXoa] = useState<HopDongCoThongTin | null>(null);

  const tim = (maHopDong: string) =>
    hd.data?.duLieu.find((h) => h.maHopDong === maHopDong) ?? null;

  const moTao = () => { setDangSua(null); setMoForm(true); };
  const moSua = (row: HopDongCoThongTin) => { setDangSua(row); setMoForm(true); };

  const cot: CotBang<HopDongCoThongTin>[] = [
    {
      khoa: 'maHopDong', tieuDe: 'Mã hợp đồng', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium tabular-nums">{r.maHopDong}</span>
          <span className="text-xs text-muted-foreground">
            Ký {dinhDangNgay(r.ngayKy)}
          </span>
        </span>
      ),
    },
    {
      khoa: 'hoTenSinhVien', tieuDe: 'Sinh viên', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium">{r.hoTenSinhVien}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {r.maSinhVien} · {r.tenLop}
          </span>
        </span>
      ),
    },
    {
      /*
       * Hai cột phòng tách bạch (ADR-001): mã trên hợp đồng là ảnh chụp lúc ký,
       * dòng dưới là chỗ ở thật đọc từ bản ghi lưu trú. Khi lệch nhau thì cảnh báo.
       */
      khoa: 'maPhong', tieuDe: 'Phòng lúc ký · hiện tại', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="tabular-nums font-medium">{r.maPhong}</span>
          {r.daChuyenPhong ? (
            <span className="flex items-center gap-1 text-xs text-warning">
              <AlertTriangle className="h-3 w-3" />
              Nay ở {r.phongHienTai}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {r.phongHienTai ? 'Không đổi' : 'Không còn lưu trú'}
            </span>
          )}
        </span>
      ),
    },
    {
      khoa: 'ngayKetThuc', tieuDe: 'Thời hạn', sapXep: true,
      render: (r) => (
        <span className="flex flex-col text-xs">
          <span>{dinhDangNgay(r.ngayBatDau)} → {dinhDangNgay(r.ngayKetThuc)}</span>
          <span
            className={cn(
              r.trangThaiHienThi === 'SAP_HET_HAN' && 'text-warning font-medium',
              r.trangThaiHienThi === 'DA_HET_HAN' && 'text-destructive font-medium',
            )}
          >
            {r.soNgayConLai < 0
              ? `Quá hạn ${-r.soNgayConLai} ngày`
              : `Còn ${r.soNgayConLai} ngày`}
          </span>
        </span>
      ),
    },
    {
      khoa: 'trangThaiHienThi', tieuDe: 'Trạng thái', sapXep: true,
      render: (r) => (
        <StatusBadge giaTri={r.trangThaiHienThi} meta={TRANG_THAI_HOP_DONG_HIEN_THI_META} />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Quản lý hợp đồng lưu trú"
        moTa="Hợp đồng ghi phòng tại thời điểm ký; phòng hiện tại luôn đọc từ bản ghi xếp phòng (ADR-001)"
        hanhDong={
          <Button onClick={moTao} disabled={hd.ungVien.length === 0}>
            <Plus /> Tạo hợp đồng
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard nhan="Tổng hợp đồng" giaTri={dinhDangSo(hd.thongKe?.tongSo ?? 0)} icon={FileText} />
        <StatCard nhan="Dự thảo" giaTri={dinhDangSo(hd.thongKe?.duThao ?? 0)} icon={Pencil}
          mauIcon="text-muted-foreground bg-muted" moTa="Chờ kích hoạt" />
        <StatCard nhan="Đang hiệu lực" giaTri={dinhDangSo(hd.thongKe?.dangHieuLuc ?? 0)}
          icon={CheckCircle2} mauIcon="text-success bg-success/10" />
        <StatCard nhan="Sắp hết hạn" giaTri={dinhDangSo(hd.thongKe?.sapHetHan ?? 0)} icon={Clock}
          mauIcon="text-warning bg-warning/10" moTa="Còn ≤ 30 ngày" />
        <StatCard nhan="Đã thanh lý" giaTri={dinhDangSo(hd.thongKe?.daThanhLy ?? 0)} icon={FileX2}
          mauIcon="text-secondary-foreground bg-secondary" />
      </div>

      {hd.ungVien.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground">
          <FileSignature className="h-4 w-4 shrink-0" />
          Có <strong className="text-foreground tabular-nums">{hd.ungVien.length}</strong> sinh
          viên đã được cấp giường nhưng chưa có hợp đồng.
        </p>
      )}

      <DataTable
        cot={cot}
        duLieu={hd.data?.duLieu ?? []}
        tongSo={hd.data?.tongSo ?? 0}
        layKhoa={(r) => r.maHopDong}
        dangTai={hd.isFetching}
        bang={bang}
        onBamDong={(r) => setXemChiTiet(r.maHopDong)}
        placeholderTimKiem="Tìm mã hợp đồng, MSSV, họ tên, phòng…"
        tieuDeRong="Chưa có hợp đồng nào"
        moTaRong="Bấm “Tạo hợp đồng” để lập bản dự thảo đầu tiên cho sinh viên đã được cấp giường."
        boLocThem={
          <Select
            value={bang.boLoc.trangThai ?? 'ALL'}
            onValueChange={(v) => bang.setBoLoc('trangThai', v)}
          >
            <SelectTrigger className="w-[190px]"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {/* Chỉ lọc theo trạng thái LƯU TRỮ — "sắp/đã hết hạn" là trường tính toán */}
              {toOptions(TRANG_THAI_HOP_DONG_META).map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        renderHanhDong={(row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => setXemChiTiet(row.maHopDong)}>
                <Eye /> Xem chi tiết
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={!row.suaDuoc} onClick={() => moSua(row)}>
                <Pencil /> Sửa dự thảo
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!row.kichHoatDuoc}
                onClick={() => setXacNhanKichHoat(row)}
              >
                <CheckCircle2 /> Kích hoạt
              </DropdownMenuItem>
              {/* UC-23: thanh lý và xóa chỉ dành cho Quản trị viên */}
              {hd.laQuanTriVien && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={!row.thanhLyDuoc}
                    onClick={() => setDangThanhLy(row)}
                  >
                    <FileX2 /> Thanh lý
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    disabled={!row.xoaDuoc}
                    onClick={() => setDangXoa(row)}
                  >
                    <Trash2 /> Xóa dự thảo
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <DialogHopDong
        moKhi={moForm}
        onDong={() => setMoForm(false)}
        dangSua={dangSua}
        ungVien={hd.ungVien}
        dangLuu={hd.dangXuLy}
        onLuu={(d) => {
          if (dangSua) {
            hd.capNhat.mutate({
              maHopDong: dangSua.maHopDong,
              duLieu: {
                ngayKy: d.ngayKy, ngayBatDau: d.ngayBatDau,
                ngayKetThuc: d.ngayKetThuc, ghiChu: d.ghiChu,
              },
            });
          } else {
            hd.taoMoi.mutate({
              maSinhVien: d.maSinhVien, ngayKy: d.ngayKy,
              ngayBatDau: d.ngayBatDau, ngayKetThuc: d.ngayKetThuc, ghiChu: d.ghiChu,
            });
          }
          setMoForm(false);
        }}
      />

      <ChiTietHopDongDialog
        maHopDong={xemChiTiet}
        onDong={() => setXemChiTiet(null)}
        laQuanTriVien={hd.laQuanTriVien}
        dangXuLy={hd.dangXuLy}
        onSua={(ma) => { const r = tim(ma); if (r) { setXemChiTiet(null); moSua(r); } }}
        onKichHoat={(ma) => setXacNhanKichHoat(tim(ma))}
        onThanhLy={(ma) => { setXemChiTiet(null); setDangThanhLy(tim(ma)); }}
      />

      <DialogThanhLy
        hopDong={dangThanhLy}
        onDong={() => setDangThanhLy(null)}
        dangLuu={hd.dangXuLy}
        onXacNhan={(lyDo) => {
          if (dangThanhLy) hd.thanhLy.mutate({ maHopDong: dangThanhLy.maHopDong, lyDo });
          setDangThanhLy(null);
        }}
      />

      <ConfirmDialog
        moKhi={Boolean(xacNhanKichHoat)}
        onDoiTrangThai={(m) => !m && setXacNhanKichHoat(null)}
        tieuDe="Kích hoạt hợp đồng?"
        nhanXacNhan="Kích hoạt"
        moTa={
          <span>
            Hợp đồng <strong>{xacNhanKichHoat?.maHopDong}</strong> của{' '}
            <strong>{xacNhanKichHoat?.hoTenSinhVien}</strong> sẽ chuyển sang “Đang hiệu lực”.
            <br />
            <span className="text-xs">
              Sau khi kích hoạt, nội dung hợp đồng không sửa được nữa — muốn thay đổi thì
              phải thanh lý và lập hợp đồng mới.
            </span>
          </span>
        }
        onXacNhan={async () => {
          if (xacNhanKichHoat) await hd.kichHoat.mutateAsync(xacNhanKichHoat.maHopDong);
          setXacNhanKichHoat(null);
          setXemChiTiet(null);
        }}
      />

      <ConfirmDialog
        moKhi={Boolean(dangXoa)}
        onDoiTrangThai={(m) => !m && setDangXoa(null)}
        tieuDe="Xóa bản dự thảo?"
        nguyHiem
        nhanXacNhan="Xóa"
        moTa={
          <span>
            Bản dự thảo <strong>{dangXoa?.maHopDong}</strong> sẽ bị xóa vĩnh viễn.
            <br />
            <span className="text-xs">
              Liên kết tới bản ghi xếp phòng được gỡ bỏ và sinh viên quay lại danh sách
              đủ điều kiện ký hợp đồng.
            </span>
          </span>
        }
        onXacNhan={async () => {
          if (dangXoa) await hd.xoa.mutateAsync(dangXoa.maHopDong);
          setDangXoa(null);
        }}
      />
    </div>
  );
}
