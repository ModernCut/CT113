import { motion } from 'framer-motion';
import { CheckCircle2, FileUp, MessageSquareWarning, ScrollText, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '@/components/shared/empty-state';
import { HANH_DONG_KIEM_TOAN_META } from '@/config/enums';
import type { HanhDongKiemToan } from '@/config/enums';
import { dinhDangNgayGio, khoangCachThoiGian } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { NhatKyKiemToan } from '@/types';

interface TimelineXuLyProps {
  lichSu: NhatKyKiemToan[];
}

const ICON_HANH_DONG: Partial<Record<HanhDongKiemToan, LucideIcon>> = {
  DUYET: CheckCircle2,
  TU_CHOI: XCircle,
  YEU_CAU_BO_SUNG: MessageSquareWarning,
  NOP_BO_SUNG: FileUp,
};

const MAU_HANH_DONG: Partial<Record<HanhDongKiemToan, string>> = {
  DUYET: 'border-success/50 bg-success/10 text-success',
  TU_CHOI: 'border-destructive/50 bg-destructive/10 text-destructive',
  YEU_CAU_BO_SUNG: 'border-warning/50 bg-warning/10 text-warning',
  NOP_BO_SUNG: 'border-info/50 bg-info/10 text-info',
};

/**
 * TIMELINE LỊCH SỬ XỬ LÝ (BR-09).
 *
 * Chỉ hiển thị — dữ liệu do nhat-ky.service.ts cung cấp và đã sắp xếp sẵn theo
 * thời gian tăng dần. Component không tự sắp lại để thứ tự trên màn hình luôn
 * là thứ tự đã được kiểm thử ở tầng dịch vụ.
 */
export function TimelineXuLy({ lichSu }: TimelineXuLyProps) {
  if (lichSu.length === 0) {
    return (
      <EmptyState
        icon={ScrollText}
        tieuDe="Chưa có lịch sử xử lý"
        moTa="Mọi thao tác duyệt, từ chối hoặc yêu cầu bổ sung sẽ được ghi lại tại đây."
      />
    );
  }

  return (
    <ol className="relative space-y-4 pl-6">
      {/* Đường nối dọc chạy suốt timeline */}
      <span className="absolute left-[11px] top-2 bottom-2 w-px bg-border" aria-hidden />

      {lichSu.map((l, i) => {
        const Icon = ICON_HANH_DONG[l.hanhDong] ?? ScrollText;
        const meta = HANH_DONG_KIEM_TOAN_META[l.hanhDong];
        return (
          <motion.li
            key={l.maLog}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18, delay: Math.min(i * 0.04, 0.3) }}
            className="relative"
          >
            <span
              className={cn(
                'absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-background',
                MAU_HANH_DONG[l.hanhDong] ?? 'border-border text-muted-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>

            <div className="rounded-lg border bg-card p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-medium">{meta?.label ?? l.hanhDong}</span>
                <span className="text-xs text-muted-foreground" title={dinhDangNgayGio(l.thoiDiem)}>
                  {khoangCachThoiGian(l.thoiDiem)}
                </span>
              </div>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {l.tenNguoiDung}
                <span className="ml-1 tabular-nums">({l.maNguoiDung})</span>
                {' · '}{dinhDangNgayGio(l.thoiDiem)}
              </p>

              {l.giaTriTruoc && l.giaTriSau && (
                <p className="mt-1.5 text-xs">
                  <span className="text-muted-foreground">Trạng thái: </span>
                  <span className="tabular-nums">{l.giaTriTruoc}</span>
                  <span className="mx-1 text-muted-foreground">→</span>
                  <span className="font-medium tabular-nums">{l.giaTriSau}</span>
                </p>
              )}

              {l.lyDo && (
                <p className="mt-1.5 whitespace-pre-line rounded-md bg-muted px-2.5 py-1.5 text-xs">
                  {l.lyDo}
                </p>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
