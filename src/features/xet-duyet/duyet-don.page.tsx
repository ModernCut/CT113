import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2, ClipboardCheck, ClipboardList, Clock, Eye, MessageSquareWarning,
  MoreHorizontal, XCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TRANG_THAI_HO_SO_HIEN_THI_META, toOptions } from '@/config/enums';
import { useTableState } from '@/hooks/use-table-state';
import { dinhDangNgayGio, dinhDangSo } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { HoSoXetDuyet } from '@/services';
import { ChiTietHoSoDialog } from './components/chi-tiet-ho-so.dialog';
import { DialogXuLy, type CheDoXuLy } from './components/dialog-xu-ly';
import { useXetDuyet } from './use-xet-duyet';

/** Hồ sơ đang chờ người xử lý — chỉ những trạng thái này mới thao tác được. */
const DANG_CHO_XU_LY = ['CHO_DUYET', 'YEU_CAU_BO_SUNG'];

export function DuyetDonPage() {
  const bang = useTableState({ soDong: 20 });
  const xd = useXetDuyet(bang);

  /*
   * Cho phép mở thẳng một hồ sơ qua đường dẫn `?maDon=...`, phục vụ liên kết tra
   * cứu nhanh từ màn hình Hợp đồng. Đọc query một lần lúc dựng state để người
   * dùng đóng hộp thoại thì nó không tự mở lại.
   */
  const [thamSoUrl] = useSearchParams();
  const [xemChiTiet, setXemChiTiet] = useState<string | null>(
    () => thamSoUrl.get('maDon'),
  );
  const [xacNhanDuyet, setXacNhanDuyet] = useState<HoSoXetDuyet | null>(null);
  const [xacNhanDuyetLoat, setXacNhanDuyetLoat] = useState(false);
  const [cheDoXuLy, setCheDoXuLy] = useState<CheDoXuLy | null>(null);
  /** null khi đang xử lý hàng loạt; có giá trị khi xử lý một hồ sơ. */
  const [maDonDangXuLy, setMaDonDangXuLy] = useState<string | null>(null);

  const moXuLy = (cheDo: CheDoXuLy, maDon: string | null) => {
    setMaDonDangXuLy(maDon);
    setCheDoXuLy(cheDo);
  };

  const dongXuLy = () => { setCheDoXuLy(null); setMaDonDangXuLy(null); };

  const xacNhanXuLy = ({ lyDo, hanBoSung }: { lyDo: string; hanBoSung: string }) => {
    const dsMaDon = maDonDangXuLy ? [maDonDangXuLy] : xd.daChon;

    if (cheDoXuLy === 'TU_CHOI') {
      if (dsMaDon.length === 1) xd.tuChoi.mutate({ maDon: dsMaDon[0], lyDo });
      else xd.tuChoiHangLoat.mutate({ dsMaDon, lyDo });
    } else {
      // BR-06 chỉ cho yêu cầu bổ sung trên từng hồ sơ: nội dung cần bổ sung
      // phải nói đúng giấy tờ còn thiếu của hồ sơ đó
      xd.yeuCauBoSung.mutate({
        maDon: dsMaDon[0],
        noiDung: lyDo,
        hanBoSung: new Date(`${hanBoSung}T23:59:59`).toISOString(),
      });
    }
    dongXuLy();
    setXemChiTiet(null);
  };

  const cot: CotBang<HoSoXetDuyet>[] = [
    {
      khoa: 'maDon', tieuDe: 'Mã hồ sơ', sapXep: true,
      render: (r) => (
        <span className="flex flex-col">
          <span className="font-medium tabular-nums">{r.maDon}</span>
          <span className="text-xs text-muted-foreground">{r.tenDot}</span>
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
      khoa: 'maPhong', tieuDe: 'Phòng · Giường', sapXep: true,
      render: (r) => (r.maGiuong ? (
        <span className="flex flex-col">
          <span className="tabular-nums">
            <span className="font-medium">{r.maPhong}</span>
            <span className="mx-1 text-muted-foreground">·</span>
            {/* Chỉ hiện phần STT của mã giường: tiền tố luôn trùng mã phòng ngay bên cạnh */}
            <span>G{String(r.maGiuong).split('-G')[1] ?? ''}</span>
          </span>
          <span className="text-xs text-muted-foreground">{r.tenLoaiPhong}</span>
        </span>
      ) : <span className="text-xs text-muted-foreground">Đã trả giường</span>),
    },
    {
      khoa: 'diemUuTien', tieuDe: 'Điểm ƯT', sapXep: true, canPhai: true,
      render: (r) => (
        <span className="inline-flex items-center gap-1">
          <Badge variant={r.diemUuTien >= 20 ? 'info' : 'muted'}>{r.diemUuTien}</Badge>
          {r.laDiemTamTinh && <span className="text-[10px] text-muted-foreground">tạm</span>}
        </span>
      ),
    },
    {
      khoa: 'thoiGianNop', tieuDe: 'Ngày đăng ký', sapXep: true,
      render: (r) => (
        <span className="flex flex-col text-xs">
          <span>{dinhDangNgayGio(r.thoiGianNop ?? r.ngayTao)}</span>
          {DANG_CHO_XU_LY.includes(r.trangThai) && (
            <span className={cn(r.trangThaiHienThi === 'HET_HAN' && 'text-destructive font-medium')}>
              Chờ {r.soNgayCho} ngày
            </span>
          )}
        </span>
      ),
    },
    {
      khoa: 'trangThaiHienThi', tieuDe: 'Trạng thái', sapXep: true,
      render: (r) => <StatusBadge giaTri={r.trangThaiHienThi} meta={TRANG_THAI_HO_SO_HIEN_THI_META} />,
    },
  ];

  const soChon = xd.daChon.length;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Duyệt đơn đăng ký"
        moTa="Hàng đợi sắp theo điểm ưu tiên giảm dần, đồng điểm thì hồ sơ nộp sớm đứng trước (BR-04)"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard nhan="Tổng hồ sơ" giaTri={dinhDangSo(xd.thongKe?.tongSo ?? 0)} icon={ClipboardList} />
        <StatCard nhan="Chờ duyệt" giaTri={dinhDangSo(xd.thongKe?.choDuyet ?? 0)} icon={ClipboardCheck}
          mauIcon="text-info bg-info/10" />
        <StatCard nhan="Yêu cầu bổ sung" giaTri={dinhDangSo(xd.thongKe?.yeuCauBoSung ?? 0)}
          icon={MessageSquareWarning} mauIcon="text-warning bg-warning/10" />
        <StatCard nhan="Hết hạn xử lý" giaTri={dinhDangSo(xd.thongKe?.hetHan ?? 0)} icon={Clock}
          mauIcon="text-destructive bg-destructive/10" moTa="Quá 7 ngày chưa xử lý" />
        <StatCard nhan="Đã duyệt" giaTri={dinhDangSo(xd.thongKe?.daDuyet ?? 0)} icon={CheckCircle2}
          mauIcon="text-success bg-success/10" />
      </div>

      {/* Thanh thao tác hàng loạt — chỉ hiện khi thực sự có hồ sơ được chọn */}
      {soChon > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-primary/40 bg-primary/5 px-4 py-3"
        >
          <span className="text-sm">
            Đã chọn <strong className="tabular-nums">{soChon}</strong> hồ sơ
          </span>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => xd.setDaChon([])}>Bỏ chọn</Button>
            <Button
              variant="outline" size="sm"
              onClick={() => moXuLy('TU_CHOI', null)}
              disabled={xd.dangXuLy}
            >
              <XCircle /> Từ chối {soChon} hồ sơ
            </Button>
            <Button size="sm" onClick={() => setXacNhanDuyetLoat(true)} disabled={xd.dangXuLy}>
              <CheckCircle2 /> Duyệt {soChon} hồ sơ
            </Button>
          </div>
        </motion.div>
      )}

      <DataTable
        cot={cot}
        duLieu={xd.data?.duLieu ?? []}
        tongSo={xd.data?.tongSo ?? 0}
        layKhoa={(r) => r.maDon}
        dangTai={xd.isFetching}
        bang={bang}
        onBamDong={(r) => setXemChiTiet(r.maDon)}
        placeholderTimKiem="Tìm mã hồ sơ, MSSV, họ tên, giường…"
        tieuDeRong="Không có hồ sơ nào"
        moTaRong="Khi sinh viên nộp đơn, hồ sơ sẽ xuất hiện tại đây."
        chonNhieu={{
          daChon: xd.daChon,
          onDoiChon: xd.setDaChon,
          khongChonDuoc: (r) => (r.duyetDuoc ? null : r.lyDoKhongDuyet ?? 'Hồ sơ này không xử lý được'),
        }}
        boLocThem={
          <Select
            value={bang.boLoc.trangThai ?? 'ALL'}
            onValueChange={(v) => bang.setBoLoc('trangThai', v)}
          >
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              {toOptions(TRANG_THAI_HO_SO_HIEN_THI_META)
                // "Hết hạn" là trạng thái tính toán, không lọc trực tiếp trên trường lưu trữ
                .filter((o) => o.value !== 'HET_HAN' && o.value !== 'NHAP')
                .map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        }
        renderHanhDong={(row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setXemChiTiet(row.maDon)}>
                <Eye /> Xem chi tiết
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!row.duyetDuoc}
                title={row.lyDoKhongDuyet}
                onClick={() => setXacNhanDuyet(row)}
              >
                <CheckCircle2 /> Duyệt hồ sơ
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={row.trangThai !== 'CHO_DUYET'}
                onClick={() => moXuLy('YEU_CAU_BO_SUNG', row.maDon)}
              >
                <MessageSquareWarning /> Yêu cầu bổ sung
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                disabled={!DANG_CHO_XU_LY.includes(row.trangThai)}
                onClick={() => moXuLy('TU_CHOI', row.maDon)}
              >
                <XCircle /> Từ chối
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <ChiTietHoSoDialog
        maDon={xemChiTiet}
        onDong={() => setXemChiTiet(null)}
        dangXuLy={xd.dangXuLy}
        onDuyet={(maDon) => {
          const hs = xd.data?.duLieu.find((h) => h.maDon === maDon);
          if (hs) setXacNhanDuyet(hs);
        }}
        onTuChoi={(maDon) => moXuLy('TU_CHOI', maDon)}
        onYeuCauBoSung={(maDon) => moXuLy('YEU_CAU_BO_SUNG', maDon)}
      />

      <DialogXuLy
        cheDo={cheDoXuLy}
        onDong={dongXuLy}
        soHoSo={maDonDangXuLy ? 1 : soChon}
        maDon={maDonDangXuLy ?? undefined}
        dangLuu={xd.dangXuLy}
        onXacNhan={xacNhanXuLy}
      />

      <ConfirmDialog
        moKhi={Boolean(xacNhanDuyet)}
        onDoiTrangThai={(m) => !m && setXacNhanDuyet(null)}
        tieuDe="Duyệt hồ sơ này?"
        nhanXacNhan="Duyệt hồ sơ"
        moTa={
          <span>
            Hồ sơ <strong>{xacNhanDuyet?.maDon}</strong> của{' '}
            <strong>{xacNhanDuyet?.hoTenSinhVien}</strong> sẽ được duyệt.
            <br />
            <span className="text-xs">
              Giường <strong>{xacNhanDuyet?.maGiuong}</strong> chuyển sang “Đã cấp” và hệ thống
              sinh bản ghi xếp phòng. Sinh viên sẽ không đăng ký được nữa trong đợt này.
            </span>
          </span>
        }
        onXacNhan={async () => {
          if (xacNhanDuyet) await xd.duyet.mutateAsync(xacNhanDuyet.maDon);
          setXacNhanDuyet(null);
          setXemChiTiet(null);
        }}
      />

      <ConfirmDialog
        moKhi={xacNhanDuyetLoat}
        onDoiTrangThai={(m) => !m && setXacNhanDuyetLoat(false)}
        tieuDe={`Duyệt ${soChon} hồ sơ đã chọn?`}
        nhanXacNhan={`Duyệt ${soChon} hồ sơ`}
        moTa={
          <span>
            Toàn bộ <strong>{soChon}</strong> hồ sơ sẽ được duyệt, giường tương ứng chuyển sang
            “Đã cấp” và sinh bản ghi xếp phòng.
            <br />
            <span className="text-xs">
              Hồ sơ nào không duyệt được sẽ được bỏ qua và báo lại — các hồ sơ còn lại vẫn
              được xử lý bình thường.
            </span>
          </span>
        }
        onXacNhan={async () => {
          await xd.duyetHangLoat.mutateAsync(xd.daChon);
          setXacNhanDuyetLoat(false);
        }}
      />
    </div>
  );
}
