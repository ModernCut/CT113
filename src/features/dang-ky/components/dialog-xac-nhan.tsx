import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { dinhDangTien } from '@/lib/format';
import type { PhienGiuCho } from '@/services';
import { DongHoGiuCho } from './dong-ho-giu-cho';

interface DialogXacNhanProps {
  moKhi: boolean;
  onDoiTrangThai: (mo: boolean) => void;
  phien: PhienGiuCho | null;
  tenSinhVien: string;
  maSinhVien: string;
  dangLuu?: boolean;
  onXacNhan: () => void;
  /** Hết giờ ngay khi hộp thoại đang mở — trang cha đóng hộp thoại và dọn dẹp. */
  onHetGio?: (hanChotDaHet: string) => void;
}

function Dong({ nhan, children }: { nhan: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2 last:border-0">
      <span className="shrink-0 text-muted-foreground">{nhan}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

/**
 * Hộp thoại chốt đăng ký.
 *
 * Đồng hồ vẫn chạy bên trong hộp thoại: sinh viên phải thấy mình còn bao nhiêu
 * thời gian để quyết định, và nếu hết giờ ngay lúc đang phân vân thì hệ thống
 * phải phản ứng chứ không để bấm "Xác nhận" trên một phiên đã chết.
 */
export function DialogXacNhan({
  moKhi, onDoiTrangThai, phien, tenSinhVien, maSinhVien,
  dangLuu = false, onXacNhan, onHetGio,
}: DialogXacNhanProps) {
  if (!phien) return null;

  const tienPhong = phien.donGiaThang * phien.soThang;

  return (
    <Dialog open={moKhi} onOpenChange={onDoiTrangThai}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xác nhận đăng ký?</DialogTitle>
          <DialogDescription>
            Kiểm tra lại thông tin bên dưới. Sau khi xác nhận, hồ sơ chuyển sang
            “Chờ duyệt” và giường tiếp tục được giữ cho bạn tới khi có kết quả xét duyệt.
          </DialogDescription>
        </DialogHeader>

        <DongHoGiuCho hanGiuCho={phien.hanGiuCho} onHetGio={onHetGio} />

        <div className="text-sm">
          <Dong nhan="Sinh viên">
            {tenSinhVien}
            <span className="ml-2 font-normal text-muted-foreground tabular-nums">{maSinhVien}</span>
          </Dong>
          <Dong nhan="Đợt đăng ký">{phien.tenDot}</Dong>
          <Dong nhan="Loại phòng">{phien.tenLoaiPhong}</Dong>
          <Dong nhan="Phòng">
            <span className="tabular-nums">{phien.maPhong}</span>
            <span className="ml-2 font-normal text-muted-foreground">{phien.tenPhong}</span>
          </Dong>
          <Dong nhan="Giường">
            <span className="tabular-nums">{phien.maGiuong}</span>
          </Dong>
          <Dong nhan="Đơn giá phòng">
            {dinhDangTien(phien.donGiaThang)}<span className="font-normal text-muted-foreground"> / tháng</span>
          </Dong>
          <Dong nhan={`Tiền phòng ${phien.soThang} tháng`}>{dinhDangTien(tienPhong)}</Dong>
          <Dong nhan="Tổng lệ phí tạm tính">
            <span className="text-base text-primary">{dinhDangTien(phien.tongLePhi)}</span>
          </Dong>
        </div>

        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          Tổng lệ phí đã gồm tiền thế chân tài sản và trừ miễn giảm theo nhóm ưu tiên,
          làm tròn lên bội số 1.000đ (BR-03). Đơn giá được đóng băng tại thời điểm nộp
          đơn nên thay đổi bảng giá về sau không ảnh hưởng tới hồ sơ này.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={() => onDoiTrangThai(false)} disabled={dangLuu}>
            Hủy
          </Button>
          <Button onClick={onXacNhan} dangTai={dangLuu}>
            <CheckCircle2 /> Xác nhận đăng ký
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
