import { useQuery } from '@tanstack/react-query';
import { Plus, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { MUC_DO_SU_CO_META, TRANG_THAI_YCSC_META } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { dinhDangNgayGio, dinhDangTien, khoangCachThoiGian } from '@/lib/format';
import { yeuCauSuaChuaService } from '@/services';

export function YeuCauCuaToiPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const navigate = useNavigate();
  const maSv = nguoiDung?.maSinhVien ?? '';

  const { data: ds = [], isLoading } = useQuery({
    queryKey: ['yeuCauSuaChua', 'cuaSinhVien', maSv],
    queryFn: () => yeuCauSuaChuaService.cuaSinhVien(maSv),
    enabled: Boolean(maSv),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe="Yêu cầu sửa chữa của tôi"
        moTa="Theo dõi tiến độ xử lý các sự cố bạn đã báo"
        hanhDong={
          <Button onClick={() => navigate('/sua-chua/tao-yeu-cau')}>
            <Plus /> Gửi yêu cầu mới
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : ds.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wrench}
            tieuDe="Bạn chưa gửi yêu cầu sửa chữa nào"
            moTa="Khi phòng hoặc thiết bị gặp sự cố, hãy gửi yêu cầu để ban quản lý xử lý."
            hanhDong={<Button onClick={() => navigate('/sua-chua/tao-yeu-cau')}><Plus /> Gửi yêu cầu</Button>}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {ds.map((y) => (
            <Card key={y.maSo}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium tabular-nums">{y.maSo}</span>
                      <StatusBadge giaTri={y.trangThai} meta={TRANG_THAI_YCSC_META} />
                      <StatusBadge giaTri={y.mucDo} meta={MUC_DO_SU_CO_META} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Phòng {y.maPhong}
                      {y.maThietBi && ` · Thiết bị ${y.maThietBi}`}
                      {' · Gửi '}{khoangCachThoiGian(y.ngayYeuCau)}
                    </p>
                  </div>
                  {y.chiPhi !== undefined && (
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Chi phí sửa chữa</p>
                      <p className="font-medium tabular-nums">{dinhDangTien(y.chiPhi)}</p>
                    </div>
                  )}
                </div>

                <p className="whitespace-pre-line text-sm">{y.moTaSuCo}</p>

                <div className="flex flex-wrap gap-x-6 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
                  <span>Ngày gửi: {dinhDangNgayGio(y.ngayYeuCau)}</span>
                  {y.ngayHoanThanh && <span>Hoàn thành: {dinhDangNgayGio(y.ngayHoanThanh)}</span>}
                  {y.maNhanVienXuLy && <span>Người xử lý: {y.maNhanVienXuLy}</span>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
