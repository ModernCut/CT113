/**
 * SERVICE TÀI SẢN — Thiết bị & Phân bổ.
 *
 * Nghiệp vụ riêng so với danh mục thường:
 *   1. Thiết bị có thể nằm trong KHO (maPhong bỏ trống) hoặc đã lắp tại phòng
 *   2. Phân bổ / thu hồi / điều chuyển hàng loạt
 *   3. Thiết bị đã thanh lý không được phân bổ
 *   4. Không xóa thiết bị đang gắn với yêu cầu sửa chữa chưa kết thúc (tinh thần BR-08)
 */

import { TRANG_THAI_YCSC_KET_THUC } from '@/config/enums';
import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { ThietBi } from '@/types';
import { CrudMockService } from './crud-mock.service';

/** Giá trị bộ lọc đặc biệt cho ô "Vị trí": thiết bị chưa phân bổ. */
export const VI_TRI_KHO = '__KHO__';

export class ThietBiMockService extends CrudMockService<ThietBi> {
  constructor() {
    super({
      bang: 'thietBi',
      khoaChinh: 'maSo',
      truongTimKiem: ['maSo', 'maPhong', 'ghiChu'],
      kiemTraTruocKhiXoa: (ma) => {
        const ycDangMo = db().yeuCauSuaChua.filter(
          (y) => y.maThietBi === ma && !TRANG_THAI_YCSC_KET_THUC.includes(y.trangThai),
        ).length;
        if (ycDangMo > 0) {
          return `Không thể xóa thiết bị này vì đang có ${ycDangMo} yêu cầu sửa chữa chưa xử lý xong.`;
        }
        const tb = db().thietBi.find((t) => t.maSo === ma);
        if (tb?.maPhong) {
          return 'Không thể xóa thiết bị đang lắp đặt tại phòng. Hãy thu hồi về kho trước.';
        }
        return null;
      },
    });
  }

  /**
   * Lọc theo vị trí. Ghi đè vì "đang trong kho" là điều kiện `maPhong === undefined`,
   * không biểu diễn được bằng bộ lọc so sánh bằng thông thường.
   */
  override async danhSach(thamSo: Parameters<CrudMockService<ThietBi>['danhSach']>[0] = {}) {
    const viTri = thamSo.boLoc?.viTri;
    const conLai = { ...thamSo.boLoc };
    delete conLai.viTri;

    const kq = await super.danhSach({ ...thamSo, boLoc: conLai, soDong: 0, trang: 1 });
    let duLieu = kq.duLieu;

    if (viTri === VI_TRI_KHO) duLieu = duLieu.filter((t) => !t.maPhong);
    else if (viTri && viTri !== 'ALL') duLieu = duLieu.filter((t) => t.maPhong === viTri);

    const tongSo = duLieu.length;
    const soDong = thamSo.soDong ?? 10;
    const trang = thamSo.trang ?? 1;
    if (soDong > 0) duLieu = duLieu.slice((trang - 1) * soDong, (trang - 1) * soDong + soDong);

    return {
      duLieu, tongSo, trang, soDong,
      tongSoTrang: soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1,
    };
  }

  /** Thiết bị đang trong kho và còn dùng được — nguồn để phân bổ. */
  async trongKho(): Promise<ThietBi[]> {
    await delay(120);
    return deepClone(db().thietBi.filter((t) => !t.maPhong && t.tinhTrang !== 'DA_THANH_LY'));
  }

  async theoPhong(maPhong: string): Promise<ThietBi[]> {
    await delay(120);
    return deepClone(db().thietBi.filter((t) => t.maPhong === maPhong));
  }

  /** Cấp phát nhiều thiết bị từ kho vào một phòng. */
  async phanBo(maThietBiList: string[], maPhong: string): Promise<number> {
    await delay(220);
    const phong = db().phong.find((p) => p.maSo === maPhong);
    if (!phong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${maPhong}.`);
    if (phong.tinhTrang === 'NGUNG_KHAI_THAC') {
      throw new LoiNghiepVu('PHONG_NGUNG_KHAI_THAC',
        `Phòng ${maPhong} đang ngừng khai thác, không thể phân bổ thiết bị.`);
    }

    const bang = db().thietBi;
    let dem = 0;
    for (const ma of maThietBiList) {
      const tb = bang.find((t) => t.maSo === ma);
      if (!tb) continue;
      if (tb.tinhTrang === 'DA_THANH_LY') {
        throw new LoiNghiepVu('TB_DA_THANH_LY',
          `Thiết bị ${ma} đã thanh lý, không thể phân bổ.`);
      }
      if (tb.maPhong) {
        throw new LoiNghiepVu('TB_DA_PHAN_BO',
          `Thiết bị ${ma} đang lắp tại phòng ${tb.maPhong}. Hãy dùng chức năng Điều chuyển.`);
      }
      tb.maPhong = maPhong;
      tb.ghiChu = undefined;
      tb.ngayCapNhat = new Date().toISOString();
      dem++;
    }
    luuDb();
    return dem;
  }

  /** Thu hồi thiết bị từ phòng về kho. */
  async thuHoi(maThietBiList: string[], lyDo?: string): Promise<number> {
    await delay(220);
    const bang = db().thietBi;
    let dem = 0;
    for (const ma of maThietBiList) {
      const tb = bang.find((t) => t.maSo === ma);
      if (!tb?.maPhong) continue;

      const ycDangMo = db().yeuCauSuaChua.filter(
        (y) => y.maThietBi === ma && !TRANG_THAI_YCSC_KET_THUC.includes(y.trangThai),
      ).length;
      if (ycDangMo > 0) {
        throw new LoiNghiepVu('TB_DANG_SUA',
          `Thiết bị ${ma} đang có ${ycDangMo} yêu cầu sửa chữa chưa xử lý xong, chưa thể thu hồi.`);
      }

      tb.maPhong = undefined;
      tb.ghiChu = lyDo ?? 'Thu hồi về kho';
      tb.ngayCapNhat = new Date().toISOString();
      dem++;
    }
    luuDb();
    return dem;
  }

  /** Điều chuyển thiết bị sang phòng khác. */
  async dieuChuyen(maThietBiList: string[], maPhongMoi: string): Promise<number> {
    await delay(220);
    const phong = db().phong.find((p) => p.maSo === maPhongMoi);
    if (!phong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${maPhongMoi}.`);
    if (phong.tinhTrang === 'NGUNG_KHAI_THAC') {
      throw new LoiNghiepVu('PHONG_NGUNG_KHAI_THAC',
        `Phòng ${maPhongMoi} đang ngừng khai thác, không thể nhận thiết bị.`);
    }

    const bang = db().thietBi;
    let dem = 0;
    for (const ma of maThietBiList) {
      const tb = bang.find((t) => t.maSo === ma);
      if (!tb) continue;
      if (tb.maPhong === maPhongMoi) continue;
      if (tb.tinhTrang === 'DA_THANH_LY') {
        throw new LoiNghiepVu('TB_DA_THANH_LY', `Thiết bị ${ma} đã thanh lý, không thể điều chuyển.`);
      }
      tb.maPhong = maPhongMoi;
      tb.ngayCapNhat = new Date().toISOString();
      dem++;
    }
    luuDb();
    return dem;
  }

  /** Thống kê phục vụ màn hình Phân bổ tài sản. */
  async thongKe() {
    await delay(120);
    const tb = db().thietBi;
    return {
      tongSo: tb.length,
      trongKho: tb.filter((t) => !t.maPhong && t.tinhTrang !== 'DA_THANH_LY').length,
      daPhanBo: tb.filter((t) => t.maPhong).length,
      hongHocSua: tb.filter((t) => t.tinhTrang === 'DANG_HONG' || t.tinhTrang === 'DANG_SUA').length,
      daThanhLy: tb.filter((t) => t.tinhTrang === 'DA_THANH_LY').length,
      tongGiaTri: tb.reduce((s, t) => {
        const loai = db().loaiThietBi.find((l) => l.maSo === t.maLoaiThietBi);
        return s + (t.tinhTrang === 'DA_THANH_LY' ? 0 : (loai?.giaTri ?? 0));
      }, 0),
    };
  }
}
