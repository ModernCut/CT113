import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bed, DoorOpen, FileSignature, Info } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { HopDongCoThongTin, UngVienKyHopDong } from '@/services';

/*
 * Schema bám sát UC-23 G2 và trùng khớp với hop-dong.validator.ts.
 * Form chặn sớm để người dùng biết ngay khi nhập; service vẫn chặn lại lần nữa
 * vì form chỉ là lớp tiện lợi, không phải hàng rào nghiệp vụ.
 */
const schema = z.object({
  maSinhVien: z.string().min(1, 'Vui lòng chọn sinh viên'),
  ngayKy: z.string().min(1, 'Vui lòng chọn ngày ký'),
  ngayBatDau: z.string().min(1, 'Vui lòng chọn ngày bắt đầu'),
  ngayKetThuc: z.string().min(1, 'Vui lòng chọn ngày kết thúc'),
  ghiChu: z.string().max(1000, 'Ghi chú tối đa 1000 ký tự').optional(),
})
  .refine((d) => new Date(d.ngayKy) <= new Date(d.ngayBatDau), {
    message: 'Ngày ký không được sau ngày bắt đầu hiệu lực (UC-23 G2)',
    path: ['ngayKy'],
  })
  .refine((d) => new Date(d.ngayKetThuc) >= new Date(d.ngayBatDau), {
    message: 'Ngày kết thúc phải từ ngày bắt đầu trở đi',
    path: ['ngayKetThuc'],
  });

type FormData = z.infer<typeof schema>;

interface DialogHopDongProps {
  moKhi: boolean;
  onDong: () => void;
  /** Có giá trị nghĩa là đang SỬA bản dự thảo; null là tạo mới. */
  dangSua: HopDongCoThongTin | null;
  ungVien: UngVienKyHopDong[];
  dangLuu?: boolean;
  onLuu: (d: FormData) => void;
}

const homNay = () => new Date().toISOString().slice(0, 10);

/**
 * Hộp thoại tạo / sửa hợp đồng.
 *
 * Gộp hai chế độ vì cùng bộ trường; khác biệt duy nhất là khi SỬA thì không cho
 * đổi sinh viên — đổi sinh viên tức là một hợp đồng khác, và `maPhong` /
 * `maGiuongBanDau` / `maDon` đã được đóng băng theo sinh viên đó (ADR-001).
 *
 * Ba trường suy ra từ bản ghi lưu trú KHÔNG hiển thị dưới dạng ô nhập mà chỉ hiện
 * để đọc: người dùng không được sửa tay, nếu không chúng sẽ lệch khỏi thực tế lúc ký.
 */
export function DialogHopDong({
  moKhi, onDong, dangSua, ungVien, dangLuu = false, onLuu,
}: DialogHopDongProps) {
  const laSua = dangSua !== null;

  const { register, handleSubmit, reset, control, formState: { errors } } =
    useForm<FormData>({
      resolver: zodResolver(schema),
      defaultValues: {
        maSinhVien: '', ngayKy: homNay(), ngayBatDau: homNay(), ngayKetThuc: '', ghiChu: '',
      },
    });

  // useWatch thay cho watch(): watch() trả hàm mới mỗi lần render nên React
  // Compiler bỏ qua memo hóa cả component
  const maSinhVienDaChon = useWatch({ control, name: 'maSinhVien' });
  const uv = ungVien.find((u) => u.maSinhVien === maSinhVienDaChon);

  // Nạp lại form mỗi lần mở: sửa thì đổ dữ liệu cũ, tạo mới thì trả về mặc định
  useEffect(() => {
    if (!moKhi) return;
    reset(dangSua
      ? {
          maSinhVien: dangSua.maSinhVien,
          ngayKy: dangSua.ngayKy.slice(0, 10),
          ngayBatDau: dangSua.ngayBatDau.slice(0, 10),
          ngayKetThuc: dangSua.ngayKetThuc.slice(0, 10),
          ghiChu: dangSua.ghiChu ?? '',
        }
      : { maSinhVien: '', ngayKy: homNay(), ngayBatDau: homNay(), ngayKetThuc: '', ghiChu: '' });
  }, [moKhi, dangSua, reset]);

  return (
    <Dialog open={moKhi} onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-primary" />
            {laSua ? `Sửa hợp đồng ${dangSua.maHopDong}` : 'Tạo hợp đồng lưu trú'}
          </DialogTitle>
          <DialogDescription>
            {laSua
              ? 'Chỉ sửa được bản dự thảo. Phòng và giường lúc ký không thay đổi (ADR-001).'
              : 'Chỉ hiện sinh viên đã được cấp giường và chưa có hợp đồng còn hiệu lực (UC-23).'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="form-hop-dong"
          onSubmit={handleSubmit(onLuu)}
          className="space-y-4 max-h-[60vh] overflow-y-auto pr-1"
        >
          <div className="space-y-1.5">
            <Label>Sinh viên</Label>
            {laSua ? (
              <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                <span className="font-medium">{dangSua.hoTenSinhVien}</span>
                <span className="ml-2 text-muted-foreground tabular-nums">
                  {dangSua.maSinhVien}
                </span>
              </div>
            ) : (
              <Controller
                name="maSinhVien"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={
                        ungVien.length > 0
                          ? 'Chọn sinh viên đủ điều kiện ký'
                          : 'Không còn sinh viên nào đủ điều kiện'
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {ungVien.map((u) => (
                        <SelectItem key={u.maSinhVien} value={u.maSinhVien}>
                          {u.hoTen} — {u.maSinhVien} · {u.maPhong}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
            {errors.maSinhVien && (
              <p className="text-xs text-destructive">{errors.maSinhVien.message}</p>
            )}
          </div>

          {/* Ba trường suy ra từ bản ghi lưu trú — chỉ đọc, không cho sửa tay */}
          {(uv || laSua) && (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5" />
                Hệ thống tự lấy từ bản ghi xếp phòng hiện tại — không sửa tay được
              </p>
              <div className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <span className="text-muted-foreground">Phòng lúc ký</span>
                  <span className="font-medium tabular-nums">
                    {laSua ? dangSua.maPhong : uv?.maPhong}
                  </span>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <span className="text-muted-foreground">Giường ban đầu</span>
                  <span className="font-medium tabular-nums">
                    {laSua ? dangSua.maGiuongBanDau ?? '—' : uv?.maGiuong}
                  </span>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <span className="text-muted-foreground">Loại phòng</span>
                  <span className="font-medium">
                    {laSua ? dangSua.tenLoaiPhongLucKy : uv?.tenLoaiPhong}
                  </span>
                </div>
                <div className="flex justify-between gap-3 border-b pb-1.5">
                  <span className="text-muted-foreground">Đơn nguồn</span>
                  <span className="font-medium tabular-nums">
                    {laSua ? dangSua.maDon ?? '—' : uv?.maDon}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ngayKy">Ngày ký</Label>
              <Input id="ngayKy" type="date" {...register('ngayKy')} />
              {errors.ngayKy && <p className="text-xs text-destructive">{errors.ngayKy.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ngayBatDau">Bắt đầu hiệu lực</Label>
              <Input id="ngayBatDau" type="date" {...register('ngayBatDau')} />
              {errors.ngayBatDau && (
                <p className="text-xs text-destructive">{errors.ngayBatDau.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ngayKetThuc">Kết thúc</Label>
              <Input id="ngayKetThuc" type="date" {...register('ngayKetThuc')} />
              {errors.ngayKetThuc && (
                <p className="text-xs text-destructive">{errors.ngayKetThuc.message}</p>
              )}
            </div>
          </div>

          {uv && !laSua && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <DoorOpen className="h-3.5 w-3.5" />
                Gợi ý theo học kỳ: {uv.ngayBatDauGoiY} → {uv.ngayKetThucGoiY}
              </span>
              <span className="flex items-center gap-1">
                <Bed className="h-3.5 w-3.5" />{uv.tenPhong}
              </span>
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ghiChu">Ghi chú (tùy chọn)</Label>
            <Textarea
              id="ghiChu"
              rows={3}
              placeholder="VD: Hợp đồng học kỳ 1 năm học 2026-2027, sinh viên diện ưu tiên…"
              {...register('ghiChu')}
            />
            {errors.ghiChu && <p className="text-xs text-destructive">{errors.ghiChu.message}</p>}
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onDong} disabled={dangLuu}>Hủy</Button>
          <Button
            type="submit"
            form="form-hop-dong"
            dangTai={dangLuu}
            disabled={!laSua && ungVien.length === 0}
          >
            <FileSignature /> {laSua ? 'Lưu thay đổi' : 'Tạo bản dự thảo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
