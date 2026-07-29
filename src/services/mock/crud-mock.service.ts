/**
 * CÀI ĐẶT MOCK CHUNG CHO CRUD.
 *
 * Một lớp generic phục vụ mọi bảng, thay vì viết lại logic tìm kiếm / lọc /
 * sắp xếp / phân trang cho từng thực thể. Các thực thể có nghiệp vụ đặc thù
 * (đơn đăng ký, giường...) sẽ kế thừa lớp này và ghi đè phương thức cần thiết.
 */

import { delay, deepClone, khopTimKiem } from '@/lib/utils';
import { db, luuDb, type TenBang } from '@/mock/db';
import type { ICrudService } from '@/services/contracts';
import { LoiNghiepVu, type KetQuaPhanTrang, type ThamSoTruyVan } from '@/types';

/** Độ trễ giả lập mạng — giúp nhìn thấy skeleton/loading như hệ thống thật. */
const DO_TRE_MS = 220;

export interface CauHinhMockService<T> {
  /** Tên bảng trong mock DB. */
  bang: TenBang;
  /** Tên trường khóa chính của thực thể. */
  khoaChinh: keyof T & string;
  /** Các trường được quét khi tìm kiếm toàn văn. */
  truongTimKiem: Array<keyof T & string>;
  /**
   * BR-08: kiểm tra ràng buộc trước khi xóa.
   * Trả về chuỗi mô tả nếu KHÔNG được xóa, trả về null nếu cho phép xóa.
   */
  kiemTraTruocKhiXoa?: (ma: string) => string | null;
}

export class CrudMockService<T extends object> implements ICrudService<T> {
  constructor(protected readonly cauHinh: CauHinhMockService<T>) {}

  /** Truy cập bảng gốc trong mock DB (chưa clone). */
  protected bangGoc(): T[] {
    return db()[this.cauHinh.bang] as unknown as T[];
  }

  /**
   * Đọc một trường theo tên động.
   * Cần ép kiểu vì T là interface (không có index signature) — đây là ranh giới
   * duy nhất trong hệ thống phải dùng ép kiểu, và nó được cô lập ở đúng một chỗ.
   */
  private truong(row: T, ten: string): unknown {
    return (row as unknown as Record<string, unknown>)[ten];
  }

  async danhSach(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<T>> {
    await delay(DO_TRE_MS);
    const { timKiem, boLoc, sapXepTheo, chieuSapXep = 'asc', trang = 1, soDong = 10 } = thamSo;

    let ketQua = [...this.bangGoc()];

    // 1) Tìm kiếm toàn văn, không phân biệt hoa/thường và dấu tiếng Việt
    if (timKiem?.trim()) {
      ketQua = ketQua.filter((row) =>
        this.cauHinh.truongTimKiem.some((f) => khopTimKiem(this.truong(row, f), timKiem)),
      );
    }

    // 2) Lọc theo từng trường. Giá trị mảng = "thuộc một trong các giá trị".
    if (boLoc) {
      for (const [truong, giaTri] of Object.entries(boLoc)) {
        if (giaTri === undefined || giaTri === '' || giaTri === 'ALL') continue;
        if (Array.isArray(giaTri)) {
          if (giaTri.length === 0) continue;
          ketQua = ketQua.filter((row) => giaTri.includes(this.truong(row, truong) as string | number));
        } else {
          ketQua = ketQua.filter((row) => this.truong(row, truong) === giaTri);
        }
      }
    }

    // 3) Sắp xếp — hỗ trợ chuỗi (theo locale tiếng Việt), số và ngày
    if (sapXepTheo) {
      const huong = chieuSapXep === 'desc' ? -1 : 1;
      ketQua.sort((a, b) => {
        const va = this.truong(a, sapXepTheo);
        const vb = this.truong(b, sapXepTheo);
        if (va == null && vb == null) return 0;
        if (va == null) return 1;   // giá trị rỗng luôn xuống cuối
        if (vb == null) return -1;
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * huong;
        return String(va).localeCompare(String(vb), 'vi') * huong;
      });
    }

    const tongSo = ketQua.length;

    // 4) Phân trang. soDong = 0 nghĩa là lấy toàn bộ.
    if (soDong > 0) {
      const batDau = (trang - 1) * soDong;
      ketQua = ketQua.slice(batDau, batDau + soDong);
    }

    return {
      duLieu: deepClone(ketQua),
      tongSo,
      trang,
      soDong,
      tongSoTrang: soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1,
    };
  }

  async chiTiet(ma: string): Promise<T | null> {
    await delay(DO_TRE_MS);
    const row = this.bangGoc().find((r) => this.truong(r, this.cauHinh.khoaChinh) === ma);
    return row ? deepClone(row) : null;
  }

  async tatCa(): Promise<T[]> {
    await delay(DO_TRE_MS / 2);
    return deepClone(this.bangGoc());
  }

  async taoMoi(duLieu: Omit<T, 'ngayTao' | 'ngayCapNhat'>): Promise<T> {
    await delay(DO_TRE_MS);
    const khoa = (duLieu as Record<string, unknown>)[this.cauHinh.khoaChinh] as string;

    if (this.bangGoc().some((r) => this.truong(r, this.cauHinh.khoaChinh) === khoa)) {
      throw new LoiNghiepVu('TRUNG_KHOA', `Mã "${khoa}" đã tồn tại trong hệ thống.`);
    }

    const bayGio = new Date().toISOString();
    const banGhi = { ...duLieu, ngayTao: bayGio, ngayCapNhat: bayGio } as unknown as T;
    this.bangGoc().push(banGhi);
    luuDb();
    return deepClone(banGhi);
  }

  async capNhat(ma: string, duLieu: Partial<Omit<T, 'ngayTao' | 'ngayCapNhat'>>): Promise<T> {
    await delay(DO_TRE_MS);
    const bang = this.bangGoc();
    const idx = bang.findIndex((r) => this.truong(r, this.cauHinh.khoaChinh) === ma);

    if (idx === -1) {
      throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy bản ghi có mã "${ma}".`);
    }

    // Khóa chính không cho sửa (BR-08: mã khóa không cho sửa khi đã phát sinh dữ liệu)
    const { [this.cauHinh.khoaChinh]: _boQua, ...phanConLai } = duLieu as Record<string, unknown>;
    void _boQua;

    bang[idx] = { ...bang[idx], ...phanConLai, ngayCapNhat: new Date().toISOString() };
    luuDb();
    return deepClone(bang[idx]);
  }

  async xoa(ma: string): Promise<void> {
    await delay(DO_TRE_MS);

    // BR-08: chặn xóa vật lý khi đã phát sinh dữ liệu liên quan
    const canTro = this.cauHinh.kiemTraTruocKhiXoa?.(ma);
    if (canTro) {
      throw new LoiNghiepVu('V-08-1', canTro);
    }

    const bang = this.bangGoc();
    const idx = bang.findIndex((r) => this.truong(r, this.cauHinh.khoaChinh) === ma);
    if (idx === -1) {
      throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy bản ghi có mã "${ma}".`);
    }
    bang.splice(idx, 1);
    luuDb();
  }
}
