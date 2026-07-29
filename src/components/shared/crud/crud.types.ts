import type { ReactNode } from 'react';

export type LoaiTruong = 'text' | 'number' | 'date' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox';

export interface TuyChon {
  value: string;
  label: string;
}

/**
 * Mô tả một trường trong form CRUD.
 *
 * Cách tiếp cận khai báo (declarative) này giúp 10+ màn hình danh mục chỉ cần
 * cấu hình thay vì viết lại JSX form — giảm mạnh khối lượng code và đảm bảo
 * mọi form trong hệ thống hành xử giống hệt nhau.
 */
export interface TruongForm {
  khoa: string;
  nhan: string;
  loai: LoaiTruong;
  placeholder?: string;
  /** Ghi chú hiển thị dưới ô nhập khi không có lỗi — dùng để giải thích quy tắc nghiệp vụ. */
  ghiChu?: string;
  /** Không cho sửa ở chế độ chỉnh sửa (BR-08: mã khóa không cho sửa). */
  khoaKhiSua?: boolean;
  /** Chiếm trọn chiều rộng thay vì nửa cột. */
  rongToanBo?: boolean;
  /** Danh sách lựa chọn cho loại 'select'. */
  tuyChon?: TuyChon[];
  min?: number;
  max?: number;
  buocNhay?: number;
  /** Ẩn hoàn toàn trường này ở chế độ tạo mới (VD: mã sinh tự động). */
  anKhiTao?: boolean;
}

export interface HanhDongThem<T> {
  nhan: string;
  icon?: ReactNode;
  onChon: (row: T) => void;
  /** Trả về chuỗi lý do nếu hành động bị vô hiệu hóa. */
  voHieuHoa?: (row: T) => string | null;
  nguyHiem?: boolean;
}
