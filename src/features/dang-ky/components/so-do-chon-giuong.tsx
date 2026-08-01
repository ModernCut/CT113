import { motion } from 'framer-motion';
import { Bed, Check, Lock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { TrangThaiGiuong } from '@/config/enums';

/**
 * Hình dạng tối thiểu để vẽ một ô giường.
 *
 * Khai báo theo cấu trúc thay vì buộc vào một kiểu cụ thể để sơ đồ dùng được
 * cho cả luồng SINH VIÊN CHỌN GIƯỜNG (P3 Bước 2, kiểu GiuongChonDuoc) lẫn
 * luồng NHÂN VIÊN CHUYỂN PHÒNG (P3 Bước 4, kiểu GiuongChuyenDuoc) — hai kiểu
 * khác nhau nhưng cần đúng một cách hiển thị.
 */
export interface ONhoGiuong {
  maGiuong: string;
  stt: number;
  trangThai: TrangThaiGiuong;
  chonDuoc: boolean;
  /** Giường của chính người đang xem — chỉ luồng đăng ký dùng tới. */
  laCuaToi?: boolean;
  lyDoKhongChon?: string;
}

interface SoDoChonGiuongProps<T extends ONhoGiuong> {
  giuong: T[];
  maGiuongDangChon?: string;
  dangTai?: boolean;
  sucChua: number;
  onChon: (giuong: T) => void;
}

/**
 * Bảng màu dành riêng cho MÀN HÌNH SINH VIÊN CHỌN GIƯỜNG.
 *
 * Khác bảng màu ở trang quản trị (luu-tru/phong-detail) là có chủ đích: ở đây
 * sinh viên chỉ cần trả lời một câu hỏi "tôi chọn được không", nên gộp mọi
 * trạng thái không chọn được về đỏ/xám thay vì phân biệt sắc thái nghiệp vụ.
 *   Xanh — Trống, chọn được
 *   Cam  — Đang có người giữ chỗ
 *   Đỏ   — Đã có sinh viên ở
 *   Xám  — Ngừng khai thác
 */
const MAU_O_GIUONG: Record<TrangThaiGiuong, string> = {
  TRONG: 'border-success/50 bg-success/10 text-success hover:bg-success/20',
  TAM_GIU: 'border-warning/60 bg-warning/15 text-warning',
  TAM_GIU_CHO_DUYET: 'border-warning/60 bg-warning/15 text-warning',
  DA_CAP: 'border-destructive/40 bg-destructive/10 text-destructive',
  NGUNG_KHAI_THAC: 'border-border bg-muted text-muted-foreground',
};

const CHU_GIAI: { mau: string; nhan: string }[] = [
  { mau: MAU_O_GIUONG.TRONG, nhan: 'Trống — chọn được' },
  { mau: MAU_O_GIUONG.TAM_GIU, nhan: 'Đang giữ chỗ' },
  { mau: MAU_O_GIUONG.DA_CAP, nhan: 'Đã có người' },
  { mau: MAU_O_GIUONG.NGUNG_KHAI_THAC, nhan: 'Ngừng khai thác' },
];

export function SoDoChonGiuong<T extends ONhoGiuong>({
  giuong, maGiuongDangChon, dangTai = false, sucChua, onChon,
}: SoDoChonGiuongProps<T>) {
  if (dangTai) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: sucChua }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sơ đồ xếp theo lưới, mỗi ô là một giường — đọc được như bản đồ phòng thật */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {giuong.map((g) => {
          const dangChon = g.maGiuong === maGiuongDangChon;
          return (
            <motion.button
              key={g.maGiuong}
              type="button"
              disabled={!g.chonDuoc}
              onClick={() => onChon(g)}
              whileHover={g.chonDuoc ? { y: -2 } : undefined}
              whileTap={g.chonDuoc ? { scale: 0.97 } : undefined}
              title={g.lyDoKhongChon}
              aria-label={`Giường ${g.maGiuong}${g.chonDuoc ? ', chọn được' : `, ${g.lyDoKhongChon}`}`}
              aria-pressed={dangChon}
              className={cn(
                'flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 p-3',
                'transition-colors focus-visible:outline-none focus-visible:ring-2',
                'focus-visible:ring-ring focus-visible:ring-offset-2',
                MAU_O_GIUONG[g.trangThai],
                g.chonDuoc ? 'cursor-pointer' : 'cursor-not-allowed opacity-75',
                dangChon && 'ring-2 ring-primary ring-offset-2',
                g.laCuaToi && 'border-primary bg-primary/10 text-primary',
              )}
            >
              <span className="relative">
                <Bed className="h-6 w-6" />
                {dangChon && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground"
                  >
                    <Check className="h-3 w-3" />
                  </motion.span>
                )}
                {!g.chonDuoc && !g.laCuaToi && (
                  <Lock className="absolute -right-2 -top-1 h-3 w-3" />
                )}
              </span>

              <span className="text-sm font-semibold tabular-nums">
                G{String(g.stt).padStart(2, '0')}
              </span>
              <span className="text-[10px] leading-tight text-center">
                {g.laCuaToi ? 'Bạn đang giữ' : g.chonDuoc ? 'Còn trống' : g.lyDoKhongChon}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
        <span className="text-xs text-muted-foreground">Chú giải:</span>
        {CHU_GIAI.map((c) => (
          <span key={c.nhan} className="flex items-center gap-1.5">
            <span className={cn('h-3 w-3 rounded border-2', c.mau)} />
            <span className="text-xs text-muted-foreground">{c.nhan}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
