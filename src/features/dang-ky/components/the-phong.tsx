import { motion } from 'framer-motion';
import { Bed, Building2, DoorOpen } from 'lucide-react';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { MUC_DO_LAP_DAY_META } from '@/config/enums';
import { dinhDangTien } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PhongChonDuoc } from '@/services';

interface ThePhongProps {
  phong: PhongChonDuoc;
  dangChon: boolean;
  onChon: (phong: PhongChonDuoc) => void;
}

/** Viền thẻ đổi màu theo mức lấp đầy: xanh còn chỗ · vàng sắp đầy · đỏ đã đầy. */
const VIEN_THEO_MUC_DO: Record<PhongChonDuoc['mucDoLapDay'], string> = {
  CON_NHIEU: 'border-success/40 hover:border-success',
  SAP_DAY: 'border-warning/50 hover:border-warning',
  DAY: 'border-destructive/30',
};

export function ThePhong({ phong, dangChon, onChon }: ThePhongProps) {
  const khoa = !phong.chonDuoc;

  return (
    <motion.button
      type="button"
      whileHover={khoa ? undefined : { y: -3 }}
      whileTap={khoa ? undefined : { scale: 0.98 }}
      disabled={khoa}
      onClick={() => onChon(phong)}
      aria-label={`Phòng ${phong.maSo}, còn ${phong.soChoKhaDung} chỗ`}
      className={cn(
        'w-full text-left rounded-xl transition-colors focus-visible:outline-none',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        khoa && 'cursor-not-allowed opacity-60',
      )}
    >
      <Card
        className={cn(
          'h-full border-2 transition-colors',
          VIEN_THEO_MUC_DO[phong.mucDoLapDay],
          dangChon && 'border-primary ring-2 ring-primary/30',
        )}
      >
        <CardContent className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold tabular-nums">{phong.maSo}</p>
              <p className="truncate text-xs text-muted-foreground">{phong.tenLoaiPhong}</p>
            </div>
            <StatusBadge giaTri={phong.mucDoLapDay} meta={MUC_DO_LAP_DAY_META} />
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />{phong.tenDayNha} · Tầng {phong.tang}
            </span>
            <span className="flex items-center gap-1">
              <Bed className="h-3.5 w-3.5" />Sức chứa {phong.sucChua}
            </span>
          </div>

          <div className="flex items-end justify-between gap-2 border-t pt-3">
            <div>
              <p className="text-xs text-muted-foreground">Còn trống</p>
              <p
                className={cn(
                  'text-lg font-semibold tabular-nums',
                  phong.mucDoLapDay === 'CON_NHIEU' && 'text-success',
                  phong.mucDoLapDay === 'SAP_DAY' && 'text-warning',
                  phong.mucDoLapDay === 'DAY' && 'text-destructive',
                )}
              >
                {phong.soChoKhaDung}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  / {phong.soGiuongThietKe} giường
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Đơn giá tháng</p>
              <p className="font-medium tabular-nums">{dinhDangTien(phong.donGiaThang)}</p>
            </div>
          </div>

          {khoa ? (
            <p className="text-xs text-destructive">{phong.lyDoKhongChon}</p>
          ) : (
            <p className="flex items-center gap-1 text-xs text-primary">
              <DoorOpen className="h-3.5 w-3.5" /> Bấm để xem sơ đồ giường
            </p>
          )}
        </CardContent>
      </Card>
    </motion.button>
  );
}
