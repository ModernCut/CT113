import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';

/** Định dạng tiền VNĐ: 1500000 -> "1.500.000 ₫" */
export function dinhDangTien(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
}

/** Định dạng số có phân cách hàng nghìn. */
export function dinhDangSo(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('vi-VN').format(value);
}

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = typeof value === 'string' ? parseISO(value) : value;
  return isValid(d) ? d : null;
}

/** dd/MM/yyyy */
export function dinhDangNgay(value: string | Date | null | undefined): string {
  const d = toDate(value);
  return d ? format(d, 'dd/MM/yyyy', { locale: vi }) : '—';
}

/** dd/MM/yyyy HH:mm */
export function dinhDangNgayGio(value: string | Date | null | undefined): string {
  const d = toDate(value);
  return d ? format(d, 'dd/MM/yyyy HH:mm', { locale: vi }) : '—';
}

/** "3 ngày trước" */
export function khoangCachThoiGian(value: string | Date | null | undefined): string {
  const d = toDate(value);
  return d ? formatDistanceToNow(d, { addSuffix: true, locale: vi }) : '—';
}

/** mm:ss — dùng cho đồng hồ đếm ngược giữ chỗ (BR-02). */
export function dinhDangDemNguoc(msConLai: number): string {
  if (msConLai <= 0) return '00:00';
  const tongGiay = Math.floor(msConLai / 1000);
  const phut = Math.floor(tongGiay / 60);
  const giay = tongGiay % 60;
  return `${String(phut).padStart(2, '0')}:${String(giay).padStart(2, '0')}`;
}

/** Làm tròn LÊN theo bội số — BR-03 yêu cầu làm tròn lệ phí lên bội số 1.000đ. */
export function lamTronLen(value: number, boiSo: number): number {
  if (boiSo <= 0) return value;
  return Math.ceil(value / boiSo) * boiSo;
}
