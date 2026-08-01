import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DoorClosed, DoorOpen, Eye, LogIn, MoreHorizontal, Repeat, Trash2, Users,
} from 'lucide-react';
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
import { TRANG_THAI_XEP_PHONG_META, toOptions } from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangNgay, dinhDangSo } from '@/lib/format';
import type { LuuTruCoThongTin } from '@/services';
import { ChiTietLuuTruDialog } from './components/chi-tiet-luu-tru.dialog';
import { DialogChuyenPhong } from './components/dialog-chuyen-phong';
import { DialogNhanTraPhong, type CheDoNhanTra } from './components/dialog-nhan-tra-phong';
import { useLuuTru } from './use-luu-tru';

export function QuanLyLuuTruPage() {
  const bang = useTableState({ soDong: 20 });
  const lt = useLuuTru(bang);

  const [xemChiTiet, setXemChiTiet] = useState<string | null>(null);
  const [cheDo, setCheDo] = useState<CheDoNhanTra | null>(null);
  /** null khi thao tác hàng loạt; có giá trị khi thao tác trên một bản ghi. */
  const [muc, setMuc] = useState<LuuTruCoThongTin | null>(null);
  const [chuyenPhong, setChuyenPhong] = useState<LuuTruCoThongTin | null>(null);

  const timMuc = (maXepPhong: string) =>
    lt.data?.duLieu.find((r) => r.maXepPhong === maXepPhong) ?? null;

  const moNhanTra = (cd: CheDoNhanTra, row: LuuTruCoThongTin | null) => {
    setMuc(row);
    setCheDo(cd);
  };

  const dongNhanTra = () => { setCheDo(null); setMuc(null); };

  const xacNhanNhanTra = ({ lyDo, ghiChu }: { lyDo: Parameters<typeof lt.checkOut.mutate>[0]['lyDo']; ghiChu?: string }) => {
    const ds = muc ? [muc.maXepPhong] : lt.daChon;

    if (cheDo === 'CHECK_IN') lt.checkIn.mutate({ maXepPhong: ds[0], ghiChu });
    else if (cheDo === 'HUY_CHO') lt.huyChoChuaNhan.mutate({ maXepPhong: ds[0], ghiChu });
    else if (ds.length === 1) lt.checkOut.mutate({ maXepPhong: ds[0], lyDo, ghiChu });
    else lt.checkOutHangLoat.mutate({ ds, lyDo, ghiChu });

    dongNhanTra();
    setXemChiTiet(null);
  };

  const cot: CotBang<LuuTruCoThongTin>[] = [
    {
      khoa: 'maSinhVien', tieuDe: 'Sinh viên', sapXep: true,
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
      khoa: 'maPhong', tieuDe: 'Phòng · Giường', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="tabular-nums">
            <span className="font-medium">{r.maPhong}</span>
            <span className="mx-1 text-muted-foreground">·</span>
            <span>G{String(r.sttGiuong).padStart(2, '0')}</span>
          </span>
          <span className="text-xs text-muted-foreground">{r.tenLoaiPhong}</span>
        </span>
      ),
    },
    {
      khoa: 'thoiDiemNhanPhong', tieuDe: 'Ngày nhận phòng', sapXep: true,
      render: (r) => (r.thoiDiemNhanPhong ? (
        <span className="flex flex-col text-xs">
          <span>{dinhDangNgay(r.thoiDiemNhanPhong)}</span>
          <span className="text-muted-foreground">Đã ở {r.soNgayDaO} ngày</span>
        </span>
      ) : <span className="text-xs text-muted-foreground">Chưa nhận</span>),
    },
    {
      khoa: 'ngayKetThucDuKien', tieuDe: 'Kết thúc dự kiến', sapXep: true,
      render: (r) => (
        <span className="flex flex-col text-xs">
          <span>{r.ngayKetThucDuKien ? dinhDangNgay(r.ngayKetThucDuKien) : '—'}</span>
          <span className="text-muted-foreground">{r.tenHocKy}</span>
        </span>
      ),
    },
    {
      khoa: 'trangThai', tieuDe: 'Trạng thái', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.trangThai} meta={TRANG_THAI_XEP_PHONG_META} />,
    },
  ];

  const soChon = lt.daChon.length;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Quản lý lưu trú"
        moTa="Nhận phòng, trả phòng và chuyển phòng cho sinh viên đã được xếp chỗ"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Đang lưu trú" giaTri={dinhDangSo(lt.thongKe?.dangO ?? 0)} icon={Users}
          mauIcon="text-success bg-success/10" />
        <StatCard nhan="Chờ nhận phòng" giaTri={dinhDangSo(lt.thongKe?.choNhanPhong ?? 0)} icon={LogIn}
          mauIcon="text-warning bg-warning/10" moTa="Đã có chỗ, chưa tới nhận" />
        <StatCard nhan="Đã trả phòng" giaTri={dinhDangSo(lt.thongKe?.daTraPhong ?? 0)} icon={DoorClosed}
          mauIcon="text-muted-foreground bg-muted" />
        <StatCard nhan="Đã chuyển phòng" giaTri={dinhDangSo(lt.thongKe?.daChuyenPhong ?? 0)} icon={Repeat}
          mauIcon="text-info bg-info/10" moTa="Bản ghi lịch sử" />
      </div>

      {soChon > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-primary/40 bg-primary/5 px-4 py-3"
        >
          <span className="text-sm">
            Đã chọn <strong className="tabular-nums">{soChon}</strong> sinh viên đang ở
          </span>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => lt.setDaChon([])}>Bỏ chọn</Button>
            <Button
              variant="destructive" size="sm"
              onClick={() => moNhanTra('CHECK_OUT', null)}
              disabled={lt.dangXuLy}
            >
              <DoorClosed /> Trả phòng {soChon} sinh viên
            </Button>
          </div>
        </motion.div>
      )}

      <DataTable
        cot={cot}
        duLieu={lt.data?.duLieu ?? []}
        tongSo={lt.data?.tongSo ?? 0}
        layKhoa={(r) => r.maXepPhong}
        dangTai={lt.isFetching}
        bang={bang}
        onBamDong={(r) => setXemChiTiet(r.maXepPhong)}
        placeholderTimKiem="Tìm MSSV, họ tên, phòng, giường…"
        tieuDeRong="Chưa có sinh viên nào được xếp chỗ"
        moTaRong="Hồ sơ được duyệt ở màn hình Duyệt đơn sẽ xuất hiện tại đây."
        chonNhieu={{
          daChon: lt.daChon,
          onDoiChon: lt.setDaChon,
          // Chỉ cho chọn hàng loạt bản ghi trả phòng được — thao tác hàng loạt
          // duy nhất ở màn hình này là check-out
          khongChonDuoc: (r) => (r.checkOutDuoc
            ? null
            : r.trangThai === 'CHO_NHAN_PHONG'
              ? 'Sinh viên chưa nhận phòng'
              : 'Bản ghi đã kết thúc'),
        }}
        boLocThem={
          <Select
            value={bang.boLoc.trangThai ?? 'ALL'}
            onValueChange={(v) => bang.setBoLoc('trangThai', v)}
          >
            <SelectTrigger className="w-[190px]"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {toOptions(TRANG_THAI_XEP_PHONG_META).map((o) => (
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
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setXemChiTiet(row.maXepPhong)}>
                <Eye /> Xem chi tiết
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!row.checkInDuoc}
                onClick={() => moNhanTra('CHECK_IN', row)}
              >
                <DoorOpen /> Nhận phòng
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!row.chuyenPhongDuoc}
                onClick={() => setChuyenPhong(row)}
              >
                <Repeat /> Chuyển phòng
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!row.checkOutDuoc}
                onClick={() => moNhanTra('CHECK_OUT', row)}
              >
                <DoorClosed /> Trả phòng
              </DropdownMenuItem>
              {row.trangThai === 'CHO_NHAN_PHONG' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => moNhanTra('HUY_CHO', row)}
                  >
                    <Trash2 /> Thu hồi chỗ chưa nhận
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <ChiTietLuuTruDialog
        maXepPhong={xemChiTiet}
        onDong={() => setXemChiTiet(null)}
        dangXuLy={lt.dangXuLy}
        onCheckIn={(ma) => moNhanTra('CHECK_IN', timMuc(ma))}
        onCheckOut={(ma) => moNhanTra('CHECK_OUT', timMuc(ma))}
        onChuyenPhong={(ma) => { setChuyenPhong(timMuc(ma)); setXemChiTiet(null); }}
      />

      <DialogNhanTraPhong
        cheDo={cheDo}
        onDong={dongNhanTra}
        soBanGhi={muc ? 1 : soChon}
        moTaMuc={muc ? `${muc.hoTenSinhVien} · ${muc.maGiuong}` : undefined}
        dangLuu={lt.dangXuLy}
        onXacNhan={xacNhanNhanTra}
      />

      <DialogChuyenPhong
        // Remount khi đổi sinh viên để lựa chọn phòng/giường của lần trước không sót lại
        key={chuyenPhong?.maXepPhong ?? 'dong'}
        luuTru={chuyenPhong}
        onDong={() => setChuyenPhong(null)}
        dangLuu={lt.dangXuLy}
        onXacNhan={({ maGiuongMoi, lyDo }) => {
          if (chuyenPhong) {
            lt.chuyenPhong.mutate({ maXepPhong: chuyenPhong.maXepPhong, maGiuongMoi, lyDo });
          }
          setChuyenPhong(null);
        }}
      />
    </div>
  );
}
