import { useQuery } from '@tanstack/react-query';
import { Bed, Building2, DoorOpen, Users } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from 'recharts';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TRANG_THAI_GIUONG_META, type TrangThaiGiuong } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { dinhDangSo } from '@/lib/format';
import { dayNhaService, giuongService, phongService, sinhVienService } from '@/services';

const MAU_TRANG_THAI: Record<TrangThaiGiuong, string> = {
  TRONG: 'hsl(142 71% 45%)',
  TAM_GIU: 'hsl(38 92% 50%)',
  TAM_GIU_CHO_DUYET: 'hsl(38 92% 62%)',
  DA_CAP: 'hsl(199 89% 48%)',
  NGUNG_KHAI_THAC: 'hsl(215 16% 60%)',
};

export function DashboardPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', 'tong-quan'],
    queryFn: async () => {
      const [sinhVien, phong, giuong, dayNha] = await Promise.all([
        sinhVienService.tatCa(), phongService.tatCa(), giuongService.tatCa(), dayNhaService.tatCa(),
      ]);

      // Đếm giường theo trạng thái — nền tảng cho BR-01 (quỹ chỗ khả dụng)
      const theoTrangThai = giuong.reduce<Record<string, number>>((acc, g) => {
        acc[g.trangThai] = (acc[g.trangThai] ?? 0) + 1;
        return acc;
      }, {});

      // Tỷ lệ lấp đầy theo dãy nhà
      const theoDayNha = dayNha.map((d) => {
        const phongCuaDay = phong.filter((p) => p.maDayNha === d.maSo).map((p) => p.maSo);
        const giuongCuaDay = giuong.filter((g) => phongCuaDay.includes(g.maPhong));
        const daCap = giuongCuaDay.filter((g) => g.trangThai === 'DA_CAP').length;
        return {
          ten: d.ten,
          daCap,
          conTrong: giuongCuaDay.filter((g) => g.trangThai === 'TRONG').length,
          tyLe: giuongCuaDay.length ? Math.round((daCap / giuongCuaDay.length) * 100) : 0,
        };
      });

      const daCap = theoTrangThai.DA_CAP ?? 0;
      return {
        soSinhVien: sinhVien.length,
        soPhong: phong.length,
        soGiuong: giuong.length,
        soGiuongDaCap: daCap,
        tyLeLapDay: giuong.length ? Math.round((daCap / giuong.length) * 100) : 0,
        theoTrangThai: (Object.keys(theoTrangThai) as TrangThaiGiuong[]).map((k) => ({
          ten: TRANG_THAI_GIUONG_META[k].label, giaTri: theoTrangThai[k], khoa: k,
        })),
        theoDayNha,
      };
    },
  });

  const laSinhVien = nguoiDung?.vaiTro === 'SINH_VIEN';

  return (
    <div className="space-y-6">
      <PageHeader
        tieuDe={`Xin chào, ${nguoiDung?.hoTen ?? ''}`}
        moTa={laSinhVien
          ? 'Theo dõi tình trạng đăng ký lưu trú và hóa đơn của bạn.'
          : 'Tổng quan tình hình ký túc xá tại thời điểm hiện tại.'}
      />

      {isLoading || !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[104px] rounded-xl" />)}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard nhan="Tổng sinh viên" giaTri={dinhDangSo(data.soSinhVien)} icon={Users} />
            <StatCard nhan="Tổng số phòng" giaTri={dinhDangSo(data.soPhong)} icon={DoorOpen}
              mauIcon="text-info bg-info/10" />
            <StatCard nhan="Tổng số giường" giaTri={dinhDangSo(data.soGiuong)} icon={Bed}
              mauIcon="text-warning bg-warning/10" moTa={`${dinhDangSo(data.soGiuongDaCap)} giường đã cấp`} />
            <StatCard nhan="Tỷ lệ lấp đầy" giaTri={`${data.tyLeLapDay}%`} icon={Building2}
              mauIcon="text-success bg-success/10" />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Tình trạng giường theo dãy nhà</CardTitle>
                <CardDescription>Số giường đã cấp và còn trống ở từng dãy</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.theoDayNha}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                    <XAxis dataKey="ten" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                    <RTooltip
                      contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="daCap" name="Đã cấp" fill="hsl(199 89% 48%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="conTrong" name="Còn trống" fill="hsl(142 71% 45%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Phân bố trạng thái giường</CardTitle>
                <CardDescription>Theo quy ước trạng thái tại BR-02</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={data.theoTrangThai} dataKey="giaTri" nameKey="ten"
                      cx="50%" cy="45%" innerRadius={55} outerRadius={90} paddingAngle={2}>
                      {data.theoTrangThai.map((entry) => (
                        <Cell key={entry.khoa} fill={MAU_TRANG_THAI[entry.khoa]} />
                      ))}
                    </Pie>
                    <RTooltip
                      contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
