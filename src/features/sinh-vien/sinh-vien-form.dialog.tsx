import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GIOI_TINH_META, TRANG_THAI_HOC_VU_META, toOptions } from '@/config/enums';
import { lopService, nhomUuTienService, sinhVienService } from '@/services';
import { LoiNghiepVu, type SinhVien } from '@/types';
import { sinhVienSchema, type SinhVienFormData } from './sinh-vien.schema';

interface Props {
  moKhi: boolean;
  onDoiTrangThai: (mo: boolean) => void;
  /** Bỏ trống = tạo mới; có giá trị = chỉnh sửa. */
  sinhVien?: SinhVien | null;
}

const MAC_DINH: SinhVienFormData = {
  maSo: '', hoTen: '', cccd: '', soDienThoai: '', email: '', ngaySinh: '',
  gioiTinh: 'NAM', diaChi: '', maLop: '', trangThaiHocVu: 'DANG_HOC',
  maNhomUuTien: undefined, diemRenLuyen: 70,
};

export function SinhVienFormDialog({ moKhi, onDoiTrangThai, sinhVien }: Props) {
  const laSua = Boolean(sinhVien);
  const queryClient = useQueryClient();

  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });
  const { data: dsNhomUuTien = [] } = useQuery({ queryKey: ['nhomUuTien', 'all'], queryFn: () => nhomUuTienService.tatCa() });

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<SinhVienFormData>({
    resolver: zodResolver(sinhVienSchema),
    defaultValues: MAC_DINH,
  });

  useEffect(() => {
    if (moKhi) reset(sinhVien ? { ...sinhVien, email: sinhVien.email ?? '' } : MAC_DINH);
  }, [moKhi, sinhVien, reset]);

  const mutation = useMutation({
    mutationFn: async (duLieu: SinhVienFormData) => {
      const payload = { ...duLieu, email: duLieu.email || undefined, maNhomUuTien: duLieu.maNhomUuTien || undefined };
      return laSua
        ? sinhVienService.capNhat(sinhVien!.maSo, payload)
        : sinhVienService.taoMoi(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sinhVien'] });
      toast.success(laSua ? 'Đã cập nhật sinh viên' : 'Đã thêm sinh viên mới');
      onDoiTrangThai(false);
    },
    onError: (e) => {
      toast.error(e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra, vui lòng thử lại');
    },
  });

  return (
    <Dialog open={moKhi} onOpenChange={onDoiTrangThai}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{laSua ? 'Chỉnh sửa sinh viên' : 'Thêm sinh viên mới'}</DialogTitle>
          <DialogDescription>
            {laSua ? 'Mã số sinh viên không thể thay đổi sau khi tạo.' : 'Điền đầy đủ thông tin bắt buộc.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="grid gap-4 sm:grid-cols-2">
          <Field label="Mã số sinh viên" loi={errors.maSo?.message}>
            <Input {...register('maSo')} disabled={laSua} placeholder="B12345678" />
          </Field>

          <Field label="Họ và tên" loi={errors.hoTen?.message}>
            <Input {...register('hoTen')} placeholder="Nguyễn Văn An" />
          </Field>

          <Field label="Số CCCD" loi={errors.cccd?.message}>
            <Input {...register('cccd')} placeholder="012345678901" maxLength={12} />
          </Field>

          <Field label="Số điện thoại" loi={errors.soDienThoai?.message}>
            <Input {...register('soDienThoai')} placeholder="0912345678" maxLength={10} />
          </Field>

          <Field label="Email" loi={errors.email?.message}>
            <Input {...register('email')} type="email" placeholder="b12345678@student.edu.vn" />
          </Field>

          <Field label="Ngày sinh" loi={errors.ngaySinh?.message}>
            <Input {...register('ngaySinh')} type="date" />
          </Field>

          <Field label="Giới tính" loi={errors.gioiTinh?.message} ghiChu="Dùng để lọc phòng phù hợp (BR-01)">
            <Controller name="gioiTinh" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue placeholder="Chọn giới tính" /></SelectTrigger>
                <SelectContent>
                  {toOptions(GIOI_TINH_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </Field>

          <Field label="Lớp" loi={errors.maLop?.message}>
            <Controller name="maLop" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue placeholder="Chọn lớp" /></SelectTrigger>
                <SelectContent>
                  {dsLop.map((l) => <SelectItem key={l.maSo} value={l.maSo}>{l.ten}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </Field>

          <Field label="Trạng thái học vụ" loi={errors.trangThaiHocVu?.message} ghiChu="Chỉ 'Đang học' được đăng ký (BR-00)">
            <Controller name="trangThaiHocVu" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {toOptions(TRANG_THAI_HOC_VU_META).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </Field>

          <Field label="Nhóm ưu tiên" loi={errors.maNhomUuTien?.message} ghiChu="Ảnh hưởng điểm ưu tiên & miễn giảm (BR-03, BR-04)">
            <Controller name="maNhomUuTien" control={control} render={({ field }) => (
              <Select value={field.value ?? 'NONE'} onValueChange={(v) => field.onChange(v === 'NONE' ? undefined : v)}>
                <SelectTrigger><SelectValue placeholder="Không thuộc nhóm nào" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Không thuộc nhóm nào</SelectItem>
                  {dsNhomUuTien.map((n) => <SelectItem key={n.maSo} value={n.maSo}>{n.ten} (+{n.diem}đ)</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </Field>

          <Field label="Điểm rèn luyện" loi={errors.diemRenLuyen?.message}>
            <Input {...register('diemRenLuyen')} type="number" min={0} max={100} />
          </Field>

          <Field label="Địa chỉ thường trú" loi={errors.diaChi?.message} className="sm:col-span-2">
            <Input {...register('diaChi')} placeholder="Số nhà, đường, phường/xã, tỉnh/thành" />
          </Field>

          <DialogFooter className="sm:col-span-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onDoiTrangThai(false)}>Hủy</Button>
            <Button type="submit" dangTai={mutation.isPending}>
              {laSua ? 'Lưu thay đổi' : 'Thêm sinh viên'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Ô nhập liệu kèm nhãn, ghi chú và thông báo lỗi — dùng lại trong toàn bộ form. */
function Field({ label, loi, ghiChu, className, children }: {
  label: string; loi?: string; ghiChu?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ''}`}>
      <Label>{label}</Label>
      {children}
      {loi ? <p className="text-xs text-destructive">{loi}</p>
        : ghiChu ? <p className="text-xs text-muted-foreground">{ghiChu}</p> : null}
    </div>
  );
}
