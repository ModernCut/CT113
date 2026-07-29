/** Kiểu dùng chung cho tầng service — độc lập với mock hay HTTP. */

export interface ThamSoTruyVan {
  /** Từ khóa tìm kiếm toàn văn (không phân biệt dấu). */
  timKiem?: string;
  /** Bộ lọc dạng key-value. Giá trị mảng nghĩa là "thuộc một trong các giá trị". */
  boLoc?: Record<string, string | number | boolean | Array<string | number> | undefined>;
  /** Tên trường sắp xếp. */
  sapXepTheo?: string;
  /** Chiều sắp xếp. */
  chieuSapXep?: 'asc' | 'desc';
  /** Trang hiện tại, bắt đầu từ 1. */
  trang?: number;
  /** Số dòng mỗi trang. Truyền 0 để lấy toàn bộ. */
  soDong?: number;
}

export interface KetQuaPhanTrang<T> {
  duLieu: T[];
  tongSo: number;
  trang: number;
  soDong: number;
  tongSoTrang: number;
}

/** Lỗi nghiệp vụ có mã — ánh xạ tới bảng validation trong tài liệu (V-00-1, V-08-2...). */
export class LoiNghiepVu extends Error {
  constructor(
    public readonly ma: string,
    message: string,
    public readonly chiTiet?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'LoiNghiepVu';
  }
}

/** Bản ghi có dấu vết thời gian — mọi thực thể đều kế thừa. */
export interface DauVetThoiGian {
  ngayTao: string;
  ngayCapNhat: string;
}
