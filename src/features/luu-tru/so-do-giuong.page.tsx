import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { TRANG_THAI_GIUONG_META, type TrangThaiGiuong } from '@/config/enums';
import { cn } from '@/lib/utils';
import { dayNhaService, giuongService, khuKtxService, phongService } from '@/services';
import { Bed, DoorOpen, Layers } from 'lucide-react';

const MAU_O: Record<TrangThaiGiuong, string> = {
  TRONG: 'bg-success',
  TAM_GIU: 'bg-warning',
  TAM_GIU_CHO_DUYET: 'bg-warning/60',
  DA_CAP: 'bg-info',
  NGUNG_KHAI_THAC: 'bg-muted-foreground/40',
};

/**
 * SƠ ĐỒ GIƯỜNG TOÀN DÃY NHÀ.
 *
 * Trực quan hóa quỹ chỗ theo tầng → phòng → giường. Mỗi ô vuông nhỏ là một giường,
 * màu sắc theo trạng thái BR-02. Đây là màn hình giúp Ban quản lý nắm nhanh
 * tình hình lấp đầy mà không phải mở từng phòng.
 */
export function SoDoGiuongPage() {
  const navigate = useNavigate();
  const [maKhu, setMaKhu] = useState<string>('');
  const [maDay, setMaDay] = useState<string>('');

  const { data: dsKhu = [] } = useQuery({ queryKey: ['khuKtx', 'all'], queryFn: () => khuKtxService.tatCa() });
  const { data: dsDayNha = [] } = useQuery({ queryKey: ['dayNha', 'all'], queryFn: () => dayNhaService.tatCa() });
  const { data: dsPhong = [], isLoading: tPhong } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });
  const { data: dsGiuong = [], isLoading: tGiuong } = useQuery({ queryKey: ['giuong', 'all'], queryFn: () => giuongService.tatCa() });

  const khuHienTai = maKhu || dsKhu[0]?.maSo || '';
  const dayTheoKhu = useMemo(() => dsDayNha.filter((d) => d.maKhuKtx === khuHienTai), [dsDayNha, khuHienTai]);
  const dayHienTai = dayTheoKhu.some((d) => d.maSo === maDay) ? maDay : dayTheoKhu[0]?.maSo || '';

  const giuongTheoPhong = useMemo(() => {
    const m: Record<string, typeof dsGiuong> = {};
    for (const g of dsGiuong) (m[g.maPhong] ??= []).push(g);
    for (const k of Object.keys(m)) m[k].sort((a, b) => a.stt - b.stt);
    return m;
  }, [dsGiuong]);

  /** Nhóm phòng của dãy đang chọn theo tầng, sắp xếp giảm dần (tầng cao ở trên như tòa nhà thật). */
  const theoTang = useMemo(() => {
    const phongCuaDay = dsPhong.filter((p) => p.maDayNha === dayHienTai);
    const m: Record<number, typeof dsPhong> = {};
    for (const p of phongCuaDay) (m[p.tang] ??= []).push(p);
    return Object.entries(m)
      .map(([tang, phong]) => ({ tang: Number(tang), phong: [...phong].sort((a, b) => a.soPhong.localeCompare(b.soPhong)) }))
      .sort((a, b) => b.tang - a.tang);
  }, [dsPhong, dayHienTai]);

  const thongKe = useMemo(() => {
    const maPhongCuaDay = dsPhong.filter((p) => p.maDayNha === dayHienTai).map((p) => p.maSo);
    const g = dsGiuong.filter((x) => maPhongCuaDay.includes(x.maPhong));
    return {
      soPhong: maPhongCuaDay.length,
      soTang: theoTang.length,
      tongGiuong: g.length,
      khaDung: g.filter((x) => x.trangThai === 'TRONG').length,
    };
  }, [dsPhong, dsGiuong, dayHienTai, theoTang.length]);

  const dangTai = tPhong || tGiuong;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Sơ đồ giường"
        moTa="Trực quan hóa quỹ chỗ theo tầng — mỗi ô là một giường, màu theo trạng thái BR-02"
        hanhDong={
          <>
            <Select value={khuHienTai} onValueChange={(v) => { setMaKhu(v); setMaDay(''); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Chọn khu" /></SelectTrigger>
              <SelectContent>
                {dsKhu.map((k) => <SelectItem key={k.maSo} value={k.maSo}>{k.ten}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={dayHienTai} onValueChange={setMaDay}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Chọn dãy" /></SelectTrigger>
              <SelectContent>
                {dayTheoKhu.map((d) => <SelectItem key={d.maSo} value={d.maSo}>{d.ten}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard nhan="Số tầng" giaTri={thongKe.soTang} icon={Layers} />
        <StatCard nhan="Số phòng" giaTri={thongKe.soPhong} icon={DoorOpen} mauIcon="text-info bg-info/10" />
        <StatCard nhan="Tổng giường" giaTri={thongKe.tongGiuong} icon={Bed} mauIcon="text-warning bg-warning/10" />
        <StatCard nhan="Giường khả dụng" giaTri={thongKe.khaDung} icon={Bed} mauIcon="text-success bg-success/10" />
      </div>

      {/* Chú giải */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-card px-4 py-3">
        <span className="text-sm font-medium">Chú giải</span>
        {(Object.keys(TRANG_THAI_GIUONG_META) as TrangThaiGiuong[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cn('h-3.5 w-3.5 rounded-sm', MAU_O[k])} />
            <span className="text-xs text-muted-foreground">{TRANG_THAI_GIUONG_META[k].label}</span>
          </span>
        ))}
      </div>

      {dangTai ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : theoTang.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            tieuDe="Dãy nhà này chưa có phòng"
            moTa="Thêm phòng tại màn hình Quản lý phòng để hiển thị sơ đồ."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {theoTang.map(({ tang, phong }) => (
            <Card key={tang}>
              <CardHeader className="py-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Tầng {tang} · {phong.length} phòng
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                {phong.map((p) => {
                  const g = giuongTheoPhong[p.maSo] ?? [];
                  const trong = g.filter((x) => x.trangThai === 'TRONG').length;
                  return (
                    <button
                      key={p.maSo}
                      type="button"
                      onClick={() => navigate(`/luu-tru/phong/${p.maSo}`)}
                      className="w-[132px] space-y-2 rounded-lg border p-2.5 text-left transition-colors hover:border-primary hover:bg-accent"
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold tabular-nums">{p.maSo}</span>
                        <span className={cn('text-[10px] tabular-nums', trong > 0 ? 'text-success' : 'text-muted-foreground')}>
                          {trong}/{g.length}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {g.map((x) => (
                          <Tooltip key={x.maGiuong}>
                            <TooltipTrigger asChild>
                              <span className={cn('h-4 w-4 rounded-sm', MAU_O[x.trangThai])} />
                            </TooltipTrigger>
                            <TooltipContent>
                              {x.maGiuong} — {TRANG_THAI_GIUONG_META[x.trangThai].label}
                            </TooltipContent>
                          </Tooltip>
                        ))}
                      </div>
                      <p className="truncate text-[10px] text-muted-foreground">{p.ten}</p>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
