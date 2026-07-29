import { z } from 'zod';
import { REGEX_SDT } from '@/config/constants';

/** Mã danh mục: chữ HOA, số, gạch ngang. Dùng chung cho mọi bảng danh mục. */
export const maDanhMuc = (nhan = 'Mã') =>
  z.string()
    .min(2, `${nhan} phải có ít nhất 2 ký tự`)
    .max(20, `${nhan} tối đa 20 ký tự`)
    .regex(/^[A-Z0-9-]+$/, `${nhan} chỉ gồm chữ IN HOA, số và dấu gạch ngang`);

export const tenDanhMuc = (nhan = 'Tên', max = 100) =>
  z.string().min(2, `${nhan} phải có ít nhất 2 ký tự`).max(max, `${nhan} tối đa ${max} ký tự`);

export const soDienThoai = z.string().regex(REGEX_SDT, 'Số điện thoại không hợp lệ (VD: 0912345678)');

export const emailTuyChon = z.string().email('Email không hợp lệ').optional().or(z.literal(''));

export const ngay = (nhan: string) => z.string().min(1, `Vui lòng chọn ${nhan.toLowerCase()}`);

/** Kiểm tra ngày kết thúc phải sau ngày bắt đầu — dùng với .refine() ở cấp object. */
export const ngayKetThucSauNgayBatDau = <T extends { ngayBatDau: string; ngayKetThuc: string }>(d: T) =>
  new Date(d.ngayKetThuc) > new Date(d.ngayBatDau);
