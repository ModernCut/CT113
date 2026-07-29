import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Bỏ dấu tiếng Việt để phục vụ tìm kiếm không phân biệt dấu. */
export function boDau(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** So khớp chuỗi tìm kiếm: không phân biệt hoa/thường và dấu. */
export function khopTimKiem(nguon: unknown, tuKhoa: string): boolean {
  if (!tuKhoa) return true;
  return boDau(String(nguon ?? '')).includes(boDau(tuKhoa));
}

/** Trì hoãn giả lập độ trễ mạng cho tầng mock. */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Sao chép sâu — dùng để mock DB trả về bản sao, tránh mutate ngoài ý muốn. */
export function deepClone<T>(value: T): T {
  return structuredClone(value);
}
