import { useEffect } from 'react';
import { Controller, useForm, type DefaultValues, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { TruongForm } from './crud.types';

interface CrudFormDialogProps<TForm extends FieldValues> {
  moKhi: boolean;
  onDoiTrangThai: (mo: boolean) => void;
  tieuDe: string;
  moTa?: string;
  truong: TruongForm[];
  schema: ZodType<TForm>;
  giaTriMacDinh: DefaultValues<TForm>;
  /** Có giá trị = chế độ chỉnh sửa. */
  giaTriBanDau?: TForm | null;
  dangLuu?: boolean;
  onLuu: (duLieu: TForm) => void | Promise<void>;
}

/**
 * FORM CRUD DÙNG CHUNG.
 *
 * Sinh toàn bộ form từ mảng mô tả trường + schema Zod.
 * Nhờ vậy mọi màn hình danh mục có cùng bố cục, cùng cách hiển thị lỗi,
 * cùng hành vi khóa trường khi chỉnh sửa.
 */
export function CrudFormDialog<TForm extends FieldValues>({
  moKhi, onDoiTrangThai, tieuDe, moTa, truong, schema,
  giaTriMacDinh, giaTriBanDau, dangLuu = false, onLuu,
}: CrudFormDialogProps<TForm>) {
  const laSua = Boolean(giaTriBanDau);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<TForm>({
    resolver: zodResolver(schema),
    defaultValues: giaTriMacDinh,
  });

  useEffect(() => {
    if (moKhi) reset((giaTriBanDau ?? giaTriMacDinh) as DefaultValues<TForm>);
    // giaTriMacDinh là hằng số theo màn hình nên không cần đưa vào deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moKhi, giaTriBanDau, reset]);

  const truongHienThi = truong.filter((t) => laSua || !t.anKhiTao);

  return (
    <Dialog open={moKhi} onOpenChange={onDoiTrangThai}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tieuDe}</DialogTitle>
          {moTa && <DialogDescription>{moTa}</DialogDescription>}
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => onLuu(d))} className="grid gap-4 sm:grid-cols-2">
          {truongHienThi.map((t) => {
            const loi = (errors as Record<string, { message?: string } | undefined>)[t.khoa]?.message;
            const biKhoa = laSua && t.khoaKhiSua;

            return (
              <div
                key={t.khoa}
                className={cn('space-y-1.5', (t.rongToanBo || t.loai === 'textarea') && 'sm:col-span-2')}
              >
                {t.loai !== 'checkbox' && <Label htmlFor={t.khoa}>{t.nhan}</Label>}

                {t.loai === 'select' ? (
                  <Controller
                    name={t.khoa as Path<TForm>}
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={(field.value as string) ?? ''}
                        onValueChange={field.onChange}
                        disabled={biKhoa}
                      >
                        <SelectTrigger id={t.khoa}>
                          <SelectValue placeholder={t.placeholder ?? `Chọn ${t.nhan.toLowerCase()}`} />
                        </SelectTrigger>
                        <SelectContent>
                          {(t.tuyChon ?? []).map((o) => (
                            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                ) : t.loai === 'checkbox' ? (
                  <Controller
                    name={t.khoa as Path<TForm>}
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center gap-2 pt-5">
                        <Checkbox
                          id={t.khoa}
                          checked={Boolean(field.value)}
                          onCheckedChange={field.onChange}
                          disabled={biKhoa}
                        />
                        <Label htmlFor={t.khoa} className="cursor-pointer font-normal">{t.nhan}</Label>
                      </div>
                    )}
                  />
                ) : t.loai === 'textarea' ? (
                  <Textarea id={t.khoa} {...register(t.khoa as Path<TForm>)} placeholder={t.placeholder} disabled={biKhoa} />
                ) : (
                  <Input
                    id={t.khoa}
                    type={t.loai}
                    {...register(t.khoa as Path<TForm>)}
                    placeholder={t.placeholder}
                    disabled={biKhoa}
                    min={t.min}
                    max={t.max}
                    step={t.buocNhay}
                  />
                )}

                {loi ? (
                  <p className="text-xs text-destructive">{loi}</p>
                ) : t.ghiChu ? (
                  <p className="text-xs text-muted-foreground">{t.ghiChu}</p>
                ) : null}
              </div>
            );
          })}

          <DialogFooter className="sm:col-span-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onDoiTrangThai(false)} disabled={dangLuu}>
              Hủy
            </Button>
            <Button type="submit" dangTai={dangLuu}>
              {laSua ? 'Lưu thay đổi' : 'Thêm mới'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
