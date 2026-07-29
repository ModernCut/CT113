import { motion } from 'framer-motion';
import { AlertTriangle, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useDemNguoc } from '@/hooks/use-dem-nguoc';
import { cn } from '@/lib/utils';

interface DongHoGiuChoProps {
  /** Mốc hết hạn tuyệt đối dạng ISO. */
  hanGiuCho: string | null | undefined;
  /** Nhận vào mốc hạn đã hết để màn hình khử trùng lặp khi có nhiều đồng hồ cùng mốc. */
  onHetGio?: (hanChotDaHet: string) => void;
  /** Bản rút gọn chỉ có badge + số — dùng trong bảng, thẻ nhỏ. */
  gonGang?: boolean;
  className?: string;
}

/**
 * ĐỒNG HỒ ĐẾM NGƯỢC GIỮ CHỖ (BR-02).
 *
 * Toàn bộ logic thời gian nằm ở useDemNguoc; component này chỉ lo phần nhìn,
 * nhờ vậy đặt được ở nhiều nơi (trang chọn giường, hồ sơ đăng ký) mà không
 * nhân bản bộ đếm hay logic cảnh báo.
 */
export function DongHoGiuCho({ hanGiuCho, onHetGio, gonGang = false, className }: DongHoGiuChoProps) {
  const { chuoi, sapHetGio, daHetGio } = useDemNguoc(hanGiuCho, onHetGio);

  if (!hanGiuCho || daHetGio) return null;

  if (gonGang) {
    return (
      <Badge variant={sapHetGio ? 'destructive' : 'warning'} className={cn('gap-1', className)}>
        <Timer className="h-3 w-3" />
        <span className="tabular-nums">{chuoi}</span>
      </Badge>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border-2 px-4 py-3 transition-colors',
        sapHetGio
          ? 'border-destructive/50 bg-destructive/10'
          : 'border-warning/50 bg-warning/10',
        className,
      )}
    >
      <motion.span
        // Nhịp đập chỉ bật khi sắp hết giờ — chuyển động liên tục suốt 10 phút
        // sẽ thành nhiễu thị giác thay vì tín hiệu cảnh báo
        animate={sapHetGio ? { scale: [1, 1.12, 1] } : { scale: 1 }}
        transition={sapHetGio ? { duration: 1, repeat: Infinity } : { duration: 0.2 }}
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          sapHetGio ? 'bg-destructive/15 text-destructive' : 'bg-warning/15 text-warning',
        )}
      >
        {sapHetGio ? <AlertTriangle className="h-4 w-4" /> : <Timer className="h-4 w-4" />}
      </motion.span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant={sapHetGio ? 'destructive' : 'warning'}>Đang giữ chỗ</Badge>
          <span
            className={cn(
              'text-xl font-semibold tabular-nums',
              sapHetGio ? 'text-destructive' : 'text-warning',
            )}
          >
            {chuoi}
          </span>
        </div>

        {/* Không dùng exit animation: xem ghi chú ở tao-don.page.tsx — tab chạy nền
            làm rAF dừng, exit không hoàn tất và dòng cảnh báo sẽ không bao giờ hiện. */}
        <motion.p
          key={sapHetGio ? 'gap' : 'binh-thuong'}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-0.5 text-xs text-muted-foreground"
        >
          {sapHetGio
            ? 'Sắp hết thời gian giữ chỗ. Hãy xác nhận ngay để không mất giường.'
            : 'Giường đang được giữ riêng cho bạn. Hết thời gian sẽ tự trả về quỹ chung.'}
        </motion.p>
      </div>
    </div>
  );
}
