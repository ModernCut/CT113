/**
 * SERVICE CHUYÊN BIỆT CHO PHÒNG.
 *
 * Khác với các danh mục thường, Phòng có 3 nghiệp vụ riêng:
 *   1. Sinh mã tự động theo BR-08: [MaDayNha]-[Tang][SoPhong]
 *   2. Tạo phòng -> tự sinh đủ số giường theo sức chứa (BR-08: MaGiuong = [MaPhong]-G[STT])
 *   3. Thay đổi sức chứa phải tuân BR-08: SucChuaMoi >= SoSinhVienDangOThucTe,
 *      và chỉ được tác động lên giường đang TRỐNG
 */

import { sinhMaGiuong, sinhMaPhong } from '@/config/constants';
import { TRANG_THAI_GIUONG_CHIEM_CHO } from '@/config/enums';
import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu, type KetQuaPhanTrang, type ThamSoTruyVan } from '@/types';
import type { Giuong, Phong, PhongCoThongKe, ThongKeQuyCho } from '@/types';
import { CrudMockService } from './crud-mock.service';

/**
 * BR-01: tính quỹ chỗ của một phòng.
 *
 * QUAN TRỌNG — BR-01 quy định: "Giá trị SoChoKhaDung phải được tính lại tại đúng
 * thời điểm ghi dữ liệu, không dùng lại kết quả đã hiển thị trên màn hình danh sách".
 * Vì vậy hàm này luôn đọc trực tiếp từ nguồn, không có bất kỳ lớp cache nào.
 */
export function tinhQuyCho(maPhong: string): ThongKeQuyCho {
  const giuong = db().giuong.filter((g) => g.maPhong === maPhong);
  const dem = (tt: Giuong['trangThai']) => giuong.filter((g) => g.trangThai === tt).length;

  const soGiuongThietKe = giuong.length;
  const soGiuongDaCap = dem('DA_CAP');
  const soGiuongDangTamGiu = dem('TAM_GIU') + dem('TAM_GIU_CHO_DUYET');
  const soGiuongNgungKhaiThac = dem('NGUNG_KHAI_THAC');

  return {
    soGiuongThietKe,
    soGiuongDaCap,
    soGiuongDangTamGiu,
    soGiuongNgungKhaiThac,
    soChoKhaDung: soGiuongThietKe - soGiuongDaCap - soGiuongDangTamGiu - soGiuongNgungKhaiThac,
    /*
     * Đọc từ XEP_PHONG chứ không suy từ số giường đã cấp (giải quyết TD-02).
     *
     * Tới P3 Bước 4 hai con số này mới thực sự khác nhau: một giường "Đã cấp"
     * có thể đang ở trạng thái "Chờ nhận phòng" — chỗ đã giữ nhưng chưa có ai
     * thực sự ở. Đếm cả hai như nhau sẽ báo phòng đông hơn thực tế.
     */
    soSinhVienDangO: db().xepPhong.filter(
      (x) => x.trangThai === 'DANG_O' && giuong.some((g) => g.maGiuong === x.maGiuong),
    ).length,
  };
}

export class PhongMockService extends CrudMockService<Phong> {
  constructor() {
    super({
      bang: 'phong',
      khoaChinh: 'maSo',
      truongTimKiem: ['maSo', 'ten'],
      kiemTraTruocKhiXoa: (ma) => {
        // BR-08: cấm xóa vật lý phòng đã phát sinh dữ liệu liên quan
        const dangDung = db().giuong.filter(
          (g) => g.maPhong === ma && TRANG_THAI_GIUONG_CHIEM_CHO.includes(g.trangThai),
        ).length;
        return dangDung > 0
          ? `Không thể xóa phòng này vì có ${dangDung} giường đang được sử dụng, tạm giữ hoặc ngừng khai thác. `
            + 'Chỉ được xóa khi toàn bộ giường đều ở trạng thái "Trống".'
          : null;
      },
    });
  }

  /** Danh sách phòng kèm số liệu quỹ chỗ — dùng cho màn hình quản lý phòng. */
  async danhSachCoThongKe(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<PhongCoThongKe>> {
    const kq = await this.danhSach(thamSo);
    return { ...kq, duLieu: kq.duLieu.map((p) => ({ ...p, ...tinhQuyCho(p.maSo) })) };
  }

  async chiTietCoThongKe(ma: string): Promise<PhongCoThongKe | null> {
    const p = await this.chiTiet(ma);
    return p ? { ...p, ...tinhQuyCho(p.maSo) } : null;
  }

  /** Tạo phòng: sinh mã theo BR-08 và tự động tạo đủ số giường. */
  override async taoMoi(duLieu: Omit<Phong, 'ngayTao' | 'ngayCapNhat'>): Promise<Phong> {
    const maSo = sinhMaPhong(duLieu.maDayNha, duLieu.tang, duLieu.soPhong);

    const dayNha = db().dayNha.find((d) => d.maSo === duLieu.maDayNha);
    if (!dayNha) throw new LoiNghiepVu('KHONG_TIM_THAY', 'Dãy nhà không tồn tại.');
    if (duLieu.tang < 1 || duLieu.tang > dayNha.soTang) {
      throw new LoiNghiepVu(
        'TANG_KHONG_HOP_LE',
        `Dãy ${dayNha.ten} chỉ có ${dayNha.soTang} tầng, không thể tạo phòng ở tầng ${duLieu.tang}.`,
      );
    }

    const phong = await super.taoMoi({ ...duLieu, maSo });
    this.dongBoGiuong(maSo, duLieu.sucChua);
    luuDb();
    return phong;
  }

  /**
   * Cập nhật phòng. Nếu sức chứa thay đổi, áp dụng BR-08:
   *   - SucChuaMoi >= SoSinhVienDangOThucTe
   *   - Thao tác giảm sức chứa chỉ tác động lên giường đang Trống
   */
  override async capNhat(
    ma: string,
    duLieu: Partial<Omit<Phong, 'ngayTao' | 'ngayCapNhat'>>,
  ): Promise<Phong> {
    if (duLieu.sucChua !== undefined) {
      const quyCho = tinhQuyCho(ma);
      const soGiuongKhongTheBo = quyCho.soGiuongThietKe - this.soGiuongTrong(ma);

      if (duLieu.sucChua < quyCho.soSinhVienDangO) {
        throw new LoiNghiepVu(
          'V-08-3',
          `Không thể giảm sức chứa xuống ${duLieu.sucChua} vì đang có ${quyCho.soSinhVienDangO} sinh viên ở thực tế.`,
          { sucChuaToiThieu: quyCho.soSinhVienDangO },
        );
      }
      if (duLieu.sucChua < soGiuongKhongTheBo) {
        throw new LoiNghiepVu(
          'V-08-3',
          `Không thể giảm sức chứa xuống ${duLieu.sucChua}: có ${soGiuongKhongTheBo} giường đang được cấp, `
          + 'tạm giữ hoặc ngừng khai thác nên không thể gỡ bỏ.',
          { sucChuaToiThieu: soGiuongKhongTheBo },
        );
      }
    }

    const phong = await super.capNhat(ma, duLieu);
    if (duLieu.sucChua !== undefined) {
      this.dongBoGiuong(ma, duLieu.sucChua);
      luuDb();
    }
    return phong;
  }

  /** Xóa phòng thì xóa luôn giường thuộc phòng (đã qua kiểm tra BR-08 ở lớp cha). */
  override async xoa(ma: string): Promise<void> {
    await super.xoa(ma);
    const giuong = db().giuong;
    for (let i = giuong.length - 1; i >= 0; i--) {
      if (giuong[i].maPhong === ma) giuong.splice(i, 1);
    }
    luuDb();
  }

  private soGiuongTrong(maPhong: string): number {
    return db().giuong.filter((g) => g.maPhong === maPhong && g.trangThai === 'TRONG').length;
  }

  /**
   * Đồng bộ số giường của phòng cho khớp sức chứa.
   * Thêm giường mới ở cuối; khi giảm thì chỉ gỡ giường TRỐNG, ưu tiên STT lớn nhất.
   */
  private dongBoGiuong(maPhong: string, sucChua: number): void {
    const bang = db().giuong;
    const cua = bang.filter((g) => g.maPhong === maPhong).sort((a, b) => a.stt - b.stt);
    const bayGio = new Date().toISOString();

    if (cua.length < sucChua) {
      for (let stt = cua.length + 1; stt <= sucChua; stt++) {
        bang.push({
          maGiuong: sinhMaGiuong(maPhong, stt),
          maPhong, stt, trangThai: 'TRONG',
          ngayTao: bayGio, ngayCapNhat: bayGio,
        });
      }
    } else if (cua.length > sucChua) {
      const canBo = cua.length - sucChua;
      const boDuoc = cua.filter((g) => g.trangThai === 'TRONG')
        .sort((a, b) => b.stt - a.stt).slice(0, canBo)
        .map((g) => g.maGiuong);
      for (let i = bang.length - 1; i >= 0; i--) {
        if (boDuoc.includes(bang[i].maGiuong)) bang.splice(i, 1);
      }
    }
  }
}

export class GiuongMockService extends CrudMockService<Giuong> {
  constructor() {
    super({
      bang: 'giuong',
      khoaChinh: 'maGiuong',
      truongTimKiem: ['maGiuong', 'maPhong', 'ghiChu'],
      kiemTraTruocKhiXoa: (ma) => {
        const g = db().giuong.find((x) => x.maGiuong === ma);
        if (!g) return null;
        return g.trangThai !== 'TRONG'
          ? 'Chỉ được xóa giường đang ở trạng thái "Trống". Giường này hiện không trống.'
          : null;
      },
    });
  }

  /** Lấy toàn bộ giường của một phòng, sắp theo số thứ tự. */
  async theoPhong(maPhong: string): Promise<Giuong[]> {
    await delay(120);
    return deepClone(db().giuong.filter((g) => g.maPhong === maPhong).sort((a, b) => a.stt - b.stt));
  }

  /**
   * Chuyển giường sang "Ngừng khai thác" hoặc đưa trở lại "Trống".
   * BR-08: chỉ giường TRỐNG mới được ngừng khai thác — không được cắt chỗ của sinh viên đang ở.
   */
  async doiNgungKhaiThac(maGiuong: string, ngung: boolean, ghiChu?: string): Promise<Giuong> {
    const g = db().giuong.find((x) => x.maGiuong === maGiuong);
    if (!g) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy giường ${maGiuong}.`);

    if (ngung && g.trangThai !== 'TRONG') {
      throw new LoiNghiepVu(
        'V-08-2',
        'Chỉ được ngừng khai thác giường đang ở trạng thái "Trống". '
        + 'Giường này đang được cấp hoặc tạm giữ.',
      );
    }
    if (!ngung && g.trangThai !== 'NGUNG_KHAI_THAC') {
      throw new LoiNghiepVu('TRANG_THAI_KHONG_HOP_LE', 'Giường này không ở trạng thái ngừng khai thác.');
    }

    return this.capNhat(maGiuong, {
      trangThai: ngung ? 'NGUNG_KHAI_THAC' : 'TRONG',
      ghiChu: ngung ? (ghiChu ?? 'Ngừng khai thác') : undefined,
    });
  }
}
