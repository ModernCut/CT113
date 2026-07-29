import { z } from 'zod';
import { REGEX_CCCD, REGEX_MSSV, REGEX_SDT } from '@/config/constants';
import { GioiTinh, TrangThaiHocVu } from '@/config/enums';

/**
 * Schema kiểm tra dữ liệu sinh viên.
 * Nguồn: 03_TuDienDuLieu_va_Enum.md — Phần B1 và Phần C1.
 */
export const sinhVienSchema = z.object({
  maSo: z.string()
    .min(1, 'Vui lòng nhập mã số sinh viên')
    .regex(REGEX_MSSV, 'MSSV phải bắt đầu bằng chữ B và theo sau 8 chữ số (VD: B12345678)'),
  hoTen: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100, 'Họ tên tối đa 100 ký tự'),
  cccd: z.string().regex(REGEX_CCCD, 'Số CCCD phải gồm đúng 12 chữ số'),
  soDienThoai: z.string().regex(REGEX_SDT, 'Số điện thoại không hợp lệ (VD: 0912345678)'),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  ngaySinh: z.string().min(1, 'Vui lòng chọn ngày sinh').refine((v) => {
    const tuoi = (Date.now() - new Date(v).getTime()) / (365.25 * 24 * 3600 * 1000);
    return tuoi >= 16;
  }, 'Sinh viên phải từ 16 tuổi trở lên'),
  gioiTinh: z.nativeEnum(GioiTinh, { required_error: 'Vui lòng chọn giới tính' }),
  diaChi: z.string().min(1, 'Vui lòng nhập địa chỉ').max(255),
  maLop: z.string().min(1, 'Vui lòng chọn lớp'),
  trangThaiHocVu: z.nativeEnum(TrangThaiHocVu),
  maNhomUuTien: z.string().optional(),
  diemRenLuyen: z.coerce.number().min(0, 'Điểm rèn luyện từ 0 đến 100').max(100, 'Điểm rèn luyện từ 0 đến 100'),
});

export type SinhVienFormData = z.infer<typeof sinhVienSchema>;
