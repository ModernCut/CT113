import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileX2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { HopDongCoThongTin } from '@/services';

/** UC-23 G4: thanh lý sớm bắt buộc có lý do — trùng ngưỡng với hop-dong.validator.ts. */
const DO_DAI_TOI_THIEU = 10;

const schema = z.object({
  lyDo: z.string()
    .trim()
    .min(DO_DAI_TOI_THIEU, `Lý do thanh lý phải có ít nhất ${DO_DAI_TOI_THIEU} ký tự (UC-23 G4)`)
    .max(1000, 'Lý do tối đa 1000 ký tự'),
});
type FormData = z.infer<typeof schema>;

interface DialogThanhLyProps {
  hopDong: HopDongCoThongTin | null;
  onDong: () => void;
  dangLuu?: boolean;
  onXacNhan: (lyDo: string) => void;
}

/**
 * Hộp thoại thanh lý hợp đồng.
 *
 * Không dùng ConfirmDialog vì thao tác này cần ô nhập lý do bắt buộc — lý do được
 * nối vào GhiChu của hợp đồng và ghi nhật ký kiểm toán (UC-23 G4, BR-09).
 */
export function DialogThanhLy({
  hopDong, onDong, dangLuu = false, onXacNhan,
}: DialogThanhLyProps) {
  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { lyDo: '' },
  });

  const lyDo = useWatch({ control, name: 'lyDo' }) ?? '';

  useEffect(() => {
    if (hopDong) reset({ lyDo: '' });
  }, [hopDong, reset]);

  if (!hopDong) return null;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileX2 className="h-5 w-5 text-destructive" /> Thanh lý hợp đồng
          </DialogTitle>
          <DialogDescription>
            Hợp đồng <strong>{hopDong.maHopDong}</strong> của {hopDong.hoTenSinhVien} sẽ chấm
            dứt hiệu lực. Đây là thao tác một chiều — hợp đồng đã thanh lý không thể kích hoạt lại.
          </DialogDescription>
        </DialogHeader>

        <form
          id="form-thanh-ly"
          onSubmit={handleSubmit((d) => onXacNhan(d.lyDo))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="lyDoThanhLy">Lý do thanh lý</Label>
              <span
                className={cn(
                  'text-xs',
                  lyDo.trim().length < DO_DAI_TOI_THIEU ? 'text-muted-foreground' : 'text-success',
                )}
              >
                {lyDo.trim().length}/{DO_DAI_TOI_THIEU} ký tự tối thiểu
              </span>
            </div>
            <Textarea
              id="lyDoThanhLy"
              rows={4}
              placeholder="VD: Sinh viên thôi học giữa kỳ, hai bên thống nhất chấm dứt hợp đồng sớm…"
              {...register('lyDo')}
            />
            {errors.lyDo && <p className="text-xs text-destructive">{errors.lyDo.message}</p>}
          </div>

          <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            Lý do được nối vào ghi chú của hợp đồng và ghi vào nhật ký kiểm toán (BR-09).
            Sau khi thanh lý, sinh viên có thể ký hợp đồng mới.
          </p>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onDong} disabled={dangLuu}>Hủy</Button>
          <Button type="submit" form="form-thanh-ly" variant="destructive" dangTai={dangLuu}>
            <FileX2 /> Thanh lý hợp đồng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
