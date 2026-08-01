import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { DoorClosed, DoorOpen, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { LY_DO_KET_THUC_META, LyDoKetThucXepPhong, toOptions } from '@/config/enums';

export type CheDoNhanTra = 'CHECK_IN' | 'CHECK_OUT' | 'HUY_CHO';

const schema = z.object({
  lyDo: z.nativeEnum(LyDoKetThucXepPhong).optional(),
  ghiChu: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});
type FormData = z.infer<typeof schema>;

interface DialogNhanTraPhongProps {
  /** null = đóng hộp thoại. */
  cheDo: CheDoNhanTra | null;
  onDong: () => void;
  /** Số bản ghi bị tác động; lớn hơn 1 nghĩa là thao tác hàng loạt. */
  soBanGhi: number;
  /** Thông tin hiển thị khi thao tác trên một bản ghi. */
  moTaMuc?: string;
  dangLuu?: boolean;
  onXacNhan: (d: { lyDo: LyDoKetThucXepPhong; ghiChu?: string }) => void;
}

const NOI_DUNG: Record<CheDoNhanTra, {
  tieuDe: string; moTa: string; nhanNut: string; icon: typeof DoorOpen; canLyDo: boolean;
  placeholder: string;
}> = {
  CHECK_IN: {
    tieuDe: 'Xác nhận nhận phòng',
    moTa: 'Sinh viên chuyển sang trạng thái “Đang ở”. Giường giữ nguyên “Đã cấp” — '
      + 'chỗ đã được cấp từ lúc duyệt đơn nên quỹ chỗ của phòng không đổi.',
    nhanNut: 'Xác nhận nhận phòng',
    icon: DoorOpen,
    canLyDo: false,
    placeholder: 'VD: Đã bàn giao chìa khóa, thẻ từ và kiểm kê thiết bị trong phòng…',
  },
  CHECK_OUT: {
    tieuDe: 'Xác nhận trả phòng',
    moTa: 'Kết thúc lưu trú. Giường lập tức trở về “Trống” và phòng được cộng lại một chỗ.',
    nhanNut: 'Xác nhận trả phòng',
    icon: DoorClosed,
    canLyDo: true,
    placeholder: 'VD: Đã kiểm tra phòng, không có hư hỏng, đã thu lại chìa khóa…',
  },
  HUY_CHO: {
    tieuDe: 'Thu hồi chỗ chưa nhận',
    moTa: 'Dùng khi sinh viên được cấp chỗ nhưng không tới nhận phòng. '
      + 'Giường trở về quỹ chung để sinh viên khác đăng ký.',
    nhanNut: 'Thu hồi chỗ',
    icon: Trash2,
    canLyDo: false,
    placeholder: 'VD: Đã liên hệ ba lần qua điện thoại, sinh viên không phản hồi…',
  },
};

/**
 * Hộp thoại nhận phòng / trả phòng / thu hồi chỗ.
 *
 * Gộp ba chế độ vào một component vì chúng có cùng bộ khung: mô tả hệ quả,
 * ô ghi chú, nút xác nhận. Chỉ trả phòng cần thêm ô chọn lý do kết thúc. Tách
 * ba file sẽ nhân ba đoạn JSX gần như giống hệt nhau.
 */
export function DialogNhanTraPhong({
  cheDo, onDong, soBanGhi, moTaMuc, dangLuu = false, onXacNhan,
}: DialogNhanTraPhongProps) {
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { lyDo: 'HET_HOC_KY', ghiChu: '' },
  });

  // Mỗi lần mở lại phải là tờ giấy trắng, không để ghi chú của bản ghi trước sót lại
  useEffect(() => {
    if (cheDo) reset({ lyDo: 'HET_HOC_KY', ghiChu: '' });
  }, [cheDo, reset]);

  if (!cheDo) return null;

  const nd = NOI_DUNG[cheDo];
  const Icon = nd.icon;
  const nguyHiem = cheDo !== 'CHECK_IN';

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className={nguyHiem ? 'h-5 w-5 text-warning' : 'h-5 w-5 text-success'} />
            {nd.tieuDe}
            {soBanGhi > 1 && <span className="text-base font-normal">— {soBanGhi} sinh viên</span>}
          </DialogTitle>
          <DialogDescription>
            {soBanGhi > 1
              ? `Áp dụng cho cả ${soBanGhi} bản ghi đã chọn. ${nd.moTa}`
              : `${moTaMuc ? `${moTaMuc}. ` : ''}${nd.moTa}`}
          </DialogDescription>
        </DialogHeader>

        <form
          id="form-nhan-tra"
          onSubmit={handleSubmit((d) =>
            onXacNhan({ lyDo: d.lyDo ?? 'TU_NGUYEN_TRA', ghiChu: d.ghiChu }))}
          className="space-y-4"
        >
          {nd.canLyDo && (
            <div className="space-y-1.5">
              <Label>Lý do kết thúc lưu trú</Label>
              <Controller
                name="lyDo"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue placeholder="Chọn lý do" /></SelectTrigger>
                    <SelectContent>
                      {toOptions(LY_DO_KET_THUC_META)
                        // "Chuyển phòng" do luồng chuyển phòng tự đặt, không chọn tay ở đây
                        .filter((o) => o.value !== 'CHUYEN_PHONG')
                        .map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ghiChu">Ghi chú {nd.canLyDo ? '' : '(tùy chọn)'}</Label>
            <Textarea id="ghiChu" rows={4} placeholder={nd.placeholder} {...register('ghiChu')} />
            {errors.ghiChu && <p className="text-xs text-destructive">{errors.ghiChu.message}</p>}
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onDong} disabled={dangLuu}>Hủy</Button>
          <Button
            type="submit"
            form="form-nhan-tra"
            variant={cheDo === 'HUY_CHO' ? 'destructive' : 'default'}
            dangTai={dangLuu}
          >
            <Icon /> {nd.nhanNut}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
