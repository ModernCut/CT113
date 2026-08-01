import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquareWarning, XCircle } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CAU_HINH } from '@/config/constants';
import { cn } from '@/lib/utils';

export type CheDoXuLy = 'TU_CHOI' | 'YEU_CAU_BO_SUNG';

/** Ngày mặc định cho hạn bổ sung: hôm nay + 7 ngày, định dạng cho input[type=date]. */
function hanMacDinh(): string {
  return new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
}

/*
 * Schema bám sát BR-06 và trùng khớp với xet-duyet.validator.ts.
 * Form chặn sớm để người dùng biết ngay khi gõ; service vẫn chặn lại lần nữa vì
 * form chỉ là lớp tiện lợi, không phải hàng rào nghiệp vụ.
 */
const schemaTuChoi = z.object({
  lyDo: z.string()
    .trim()
    .min(CAU_HINH.DO_DAI_TOI_THIEU_LY_DO_TU_CHOI,
      `Lý do từ chối phải có ít nhất ${CAU_HINH.DO_DAI_TOI_THIEU_LY_DO_TU_CHOI} ký tự (BR-06)`)
    .max(1000, 'Lý do tối đa 1000 ký tự'),
  hanBoSung: z.string().optional(),
});

const schemaBoSung = z.object({
  lyDo: z.string()
    .trim()
    .min(10, 'Nội dung cần bổ sung phải có ít nhất 10 ký tự (BR-06)')
    .max(1000, 'Nội dung tối đa 1000 ký tự'),
  hanBoSung: z.string()
    .min(1, 'Vui lòng chọn hạn chót nộp bổ sung')
    .refine((v) => new Date(`${v}T23:59:59`).getTime() > Date.now(),
      'Hạn nộp bổ sung phải nằm trong tương lai'),
});

type FormData = z.infer<typeof schemaBoSung>;

interface DialogXuLyProps {
  /** null = đóng hộp thoại. */
  cheDo: CheDoXuLy | null;
  onDong: () => void;
  /** Số hồ sơ bị tác động; lớn hơn 1 nghĩa là thao tác hàng loạt. */
  soHoSo: number;
  /** Mã hồ sơ khi xử lý đơn lẻ — hiện trong tiêu đề cho người dùng chắc tay. */
  maDon?: string;
  dangLuu?: boolean;
  onXacNhan: (d: { lyDo: string; hanBoSung: string }) => void;
}

const NOI_DUNG: Record<CheDoXuLy, {
  tieuDe: string; moTa: string; nhanO: string; placeholder: string; nhanNut: string;
}> = {
  TU_CHOI: {
    tieuDe: 'Từ chối hồ sơ',
    moTa: 'Giường đang giữ sẽ được trả về quỹ chung ngay lập tức và sinh viên khác có thể chọn.',
    nhanO: 'Lý do từ chối',
    placeholder: 'VD: Minh chứng diện ưu tiên đã hết hiệu lực, đề nghị nộp lại bản còn hạn…',
    nhanNut: 'Từ chối hồ sơ',
  },
  YEU_CAU_BO_SUNG: {
    tieuDe: 'Yêu cầu bổ sung hồ sơ',
    moTa: 'Giường VẪN được giữ cho sinh viên trong thời gian chờ bổ sung, không trả về quỹ chung.',
    nhanO: 'Nội dung cần bổ sung',
    placeholder: 'VD: Bổ sung bản scan rõ nét giấy xác nhận hộ nghèo còn hiệu lực năm 2026…',
    nhanNut: 'Gửi yêu cầu',
  },
};

export function DialogXuLy({
  cheDo, onDong, soHoSo, maDon, dangLuu = false, onXacNhan,
}: DialogXuLyProps) {
  const laTuChoi = cheDo === 'TU_CHOI';

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(laTuChoi ? schemaTuChoi : schemaBoSung),
    defaultValues: { lyDo: '', hanBoSung: hanMacDinh() },
  });

  /*
   * Dùng useWatch thay cho watch() của useForm: watch() trả về một hàm mới ở
   * mỗi lần render nên React Compiler phải bỏ qua toàn bộ component. useWatch
   * đăng ký đúng một trường và memo hoá được.
   */
  const lyDo = useWatch({ control, name: 'lyDo' }) ?? '';

  // Mỗi lần mở lại phải là tờ giấy trắng — không để lý do của hồ sơ trước sót lại
  useEffect(() => {
    if (cheDo) reset({ lyDo: '', hanBoSung: hanMacDinh() });
  }, [cheDo, reset]);

  if (!cheDo) return null;

  const noiDung = NOI_DUNG[cheDo];
  const toiThieu = laTuChoi ? CAU_HINH.DO_DAI_TOI_THIEU_LY_DO_TU_CHOI : 10;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {laTuChoi
              ? <XCircle className="h-5 w-5 text-destructive" />
              : <MessageSquareWarning className="h-5 w-5 text-warning" />}
            {noiDung.tieuDe}
            {soHoSo > 1 && <span className="text-base font-normal">— {soHoSo} hồ sơ</span>}
          </DialogTitle>
          <DialogDescription>
            {soHoSo > 1
              ? `Nội dung dưới đây sẽ được áp dụng cho cả ${soHoSo} hồ sơ đã chọn. ${noiDung.moTa}`
              : `${maDon ? `Hồ sơ ${maDon}. ` : ''}${noiDung.moTa}`}
          </DialogDescription>
        </DialogHeader>

        <form
          id="form-xu-ly"
          onSubmit={handleSubmit((d) => onXacNhan({ lyDo: d.lyDo, hanBoSung: d.hanBoSung }))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="lyDo">{noiDung.nhanO}</Label>
              <span
                className={cn(
                  'text-xs',
                  lyDo.trim().length < toiThieu ? 'text-muted-foreground' : 'text-success',
                )}
              >
                {lyDo.trim().length}/{toiThieu} ký tự tối thiểu
              </span>
            </div>
            <Textarea id="lyDo" rows={5} placeholder={noiDung.placeholder} {...register('lyDo')} />
            {errors.lyDo && <p className="text-xs text-destructive">{errors.lyDo.message}</p>}
          </div>

          {!laTuChoi && (
            <div className="space-y-1.5">
              <Label htmlFor="hanBoSung">Hạn chót nộp bổ sung</Label>
              <Input id="hanBoSung" type="date" {...register('hanBoSung')} />
              {errors.hanBoSung && (
                <p className="text-xs text-destructive">{errors.hanBoSung.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Quá hạn này mà sinh viên chưa nộp lại, hồ sơ sẽ hiển thị cảnh báo “Hết hạn xử lý”.
              </p>
            </div>
          )}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onDong} disabled={dangLuu}>Hủy</Button>
          <Button
            type="submit"
            form="form-xu-ly"
            variant={laTuChoi ? 'destructive' : 'default'}
            dangTai={dangLuu}
          >
            {noiDung.nhanNut}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
