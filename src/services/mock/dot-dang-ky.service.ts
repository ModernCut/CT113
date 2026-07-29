/**
 * SERVICE ĐỢT ĐĂNG KÝ — thực thi BR-00.
 *
 * Ràng buộc nghiệp vụ:
 *   1. Tối đa MỘT đợt ở trạng thái "Đang mở" trên mỗi học kỳ
 *   2. NgayMoDon < NgayDongDon
 *   3. Không xóa đợt đã phát sinh đơn đăng ký
 *   4. Không sửa khoảng thời gian của đợt đã đóng
 */

import { dotDangNhanDon, tinhTrangThaiDot } from '@/config/enums';
import type { TrangThaiDotHienThi } from '@/config/enums';
import { delay, deepClone } from '@/lib/utils';
import { db } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { DotDangKy, KetQuaPhanTrang, ThamSoTruyVan } from '@/types';
import { CrudMockService } from './crud-mock.service';

/** Đợt kèm số liệu tổng hợp — dùng cho màn hình quản lý. */
export interface DotDangKyCoThongKe extends DotDangKy {
  trangThaiHienThi: TrangThaiDotHienThi;
  dangNhanDon: boolean;
  soDon: number;
  soDonChoDuyet: number;
  soDonDaDuyet: number;
  soDonTuChoi: number;
  soNgayConLai: number;
}

export class DotDangKyMockService extends CrudMockService<DotDangKy> {
  constructor() {
    super({
      bang: 'dotDangKy',
      khoaChinh: 'maDot',
      truongTimKiem: ['maDot', 'tenDot', 'moTa'],
      kiemTraTruocKhiXoa: (ma) => {
        const n = db().donDangKy.filter((d) => d.maDot === ma).length;
        return n > 0
          ? `Không thể xóa đợt này vì đã phát sinh ${n} đơn đăng ký. Bạn có thể đóng đợt thay vì xóa.`
          : null;
      },
    });
  }

  /** BR-00: kiểm tra ràng buộc trước khi ghi. */
  private kiemTraRangBuoc(dot: Pick<DotDangKy, 'maDot' | 'maHocKy' | 'ngayMoDon' | 'ngayDongDon' | 'trangThai'>): void {
    if (new Date(dot.ngayMoDon).getTime() >= new Date(dot.ngayDongDon).getTime()) {
      throw new LoiNghiepVu('THOI_GIAN_KHONG_HOP_LE', 'Ngày đóng đơn phải sau ngày mở đơn.');
    }
    if (!db().hocKy.some((h) => h.maSo === dot.maHocKy)) {
      throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy học kỳ ${dot.maHocKy}.`);
    }
    if (dot.trangThai === 'DANG_MO') {
      const trung = db().dotDangKy.find(
        (d) => d.maHocKy === dot.maHocKy && d.trangThai === 'DANG_MO' && d.maDot !== dot.maDot,
      );
      if (trung) {
        throw new LoiNghiepVu(
          'V-00-5',
          `Học kỳ này đã có đợt "${trung.tenDot}" đang mở. `
          + 'BR-00 quy định mỗi học kỳ chỉ được có tối đa một đợt đang mở tại một thời điểm.',
          { maDotTrung: trung.maDot },
        );
      }
    }
  }

  override async taoMoi(duLieu: Omit<DotDangKy, 'ngayTao' | 'ngayCapNhat'>): Promise<DotDangKy> {
    this.kiemTraRangBuoc(duLieu);
    return super.taoMoi(duLieu);
  }

  override async capNhat(
    ma: string,
    duLieu: Partial<Omit<DotDangKy, 'ngayTao' | 'ngayCapNhat'>>,
  ): Promise<DotDangKy> {
    const hienTai = db().dotDangKy.find((d) => d.maDot === ma);
    if (!hienTai) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy đợt ${ma}.`);

    const sauKhiSua = { ...hienTai, ...duLieu };
    this.kiemTraRangBuoc(sauKhiSua);

    // Đợt đã đóng là dữ liệu lịch sử: không cho sửa khoảng thời gian nhận đơn
    if (hienTai.trangThai === 'DA_DONG') {
      const doiThoiGian =
        (duLieu.ngayMoDon && duLieu.ngayMoDon !== hienTai.ngayMoDon) ||
        (duLieu.ngayDongDon && duLieu.ngayDongDon !== hienTai.ngayDongDon);
      if (doiThoiGian) {
        throw new LoiNghiepVu(
          'DOT_DA_DONG',
          'Không thể thay đổi thời gian của đợt đã đóng vì sẽ làm sai lệch dữ liệu lịch sử.',
        );
      }
    }
    return super.capNhat(ma, duLieu);
  }

  /** Công bố đợt: Nháp → Đang mở. */
  async congBo(maDot: string): Promise<DotDangKy> {
    const dot = db().dotDangKy.find((d) => d.maDot === maDot);
    if (!dot) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy đợt ${maDot}.`);
    if (dot.trangThai !== 'NHAP') {
      throw new LoiNghiepVu('TRANG_THAI_KHONG_HOP_LE', 'Chỉ công bố được đợt đang ở trạng thái "Nháp".');
    }
    return this.capNhat(maDot, { trangThai: 'DANG_MO' });
  }

  /** Đóng đợt: Đang mở → Đã đóng. Không cho đóng khi còn đơn chưa xử lý. */
  async dongDot(maDot: string, boQuaCanhBao = false): Promise<DotDangKy> {
    const dot = db().dotDangKy.find((d) => d.maDot === maDot);
    if (!dot) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy đợt ${maDot}.`);
    if (dot.trangThai !== 'DANG_MO') {
      throw new LoiNghiepVu('TRANG_THAI_KHONG_HOP_LE', 'Chỉ đóng được đợt đang ở trạng thái "Đang mở".');
    }

    const chuaXuLy = db().donDangKy.filter(
      (d) => d.maDot === maDot && (d.trangThai === 'CHO_DUYET' || d.trangThai === 'YEU_CAU_BO_SUNG'),
    ).length;
    if (chuaXuLy > 0 && !boQuaCanhBao) {
      throw new LoiNghiepVu(
        'CON_DON_CHUA_XU_LY',
        `Đợt này còn ${chuaXuLy} đơn chưa xử lý xong. `
        + 'Hãy xử lý hết hoặc xác nhận đóng đợt kèm chấp nhận các đơn còn treo.',
        { soDonChuaXuLy: chuaXuLy },
      );
    }
    return this.capNhat(maDot, { trangThai: 'DA_DONG' });
  }

  /** Bổ sung số liệu tổng hợp cho từng đợt. */
  private gan(dot: DotDangKy): DotDangKyCoThongKe {
    const don = db().donDangKy.filter((d) => d.maDot === dot.maDot);
    const dem = (...tt: string[]) => don.filter((d) => tt.includes(d.trangThai)).length;
    const conLai = Math.ceil(
      (new Date(dot.ngayDongDon).getTime() - Date.now()) / 86_400_000,
    );
    return {
      ...dot,
      trangThaiHienThi: tinhTrangThaiDot(dot),
      dangNhanDon: dotDangNhanDon(dot),
      soDon: don.filter((d) => d.trangThai !== 'NHAP').length,
      soDonChoDuyet: dem('CHO_DUYET', 'YEU_CAU_BO_SUNG'),
      soDonDaDuyet: dem('DA_DUYET', 'DA_CAP_GIUONG'),
      soDonTuChoi: dem('BI_TU_CHOI', 'DA_HUY'),
      soNgayConLai: conLai,
    };
  }

  async danhSachCoThongKe(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<DotDangKyCoThongKe>> {
    // Lọc theo trạng thái HIỂN THỊ phải làm sau khi tính, không dùng bộ lọc chung được
    const locHienThi = thamSo.boLoc?.trangThaiHienThi;
    const conLai = { ...thamSo.boLoc };
    delete conLai.trangThaiHienThi;

    const kq = await this.danhSach({ ...thamSo, boLoc: conLai, soDong: 0, trang: 1 });
    let duLieu = kq.duLieu.map((d) => this.gan(d));

    if (locHienThi && locHienThi !== 'ALL') {
      duLieu = duLieu.filter((d) => d.trangThaiHienThi === locHienThi);
    }

    const tongSo = duLieu.length;
    const soDong = thamSo.soDong ?? 10;
    const trang = thamSo.trang ?? 1;
    if (soDong > 0) duLieu = duLieu.slice((trang - 1) * soDong, (trang - 1) * soDong + soDong);

    return {
      duLieu, tongSo, trang, soDong,
      tongSoTrang: soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1,
    };
  }

  async chiTietCoThongKe(ma: string): Promise<DotDangKyCoThongKe | null> {
    const d = await this.chiTiet(ma);
    return d ? this.gan(d) : null;
  }

  /**
   * BR-00: đợt sinh viên có thể nộp đơn ngay bây giờ.
   * Trả về null nếu không có đợt nào đang nhận đơn.
   */
  async dotDangNhanDon(): Promise<DotDangKyCoThongKe | null> {
    await delay(120);
    const d = db().dotDangKy.find((x) => dotDangNhanDon(x));
    return d ? this.gan(deepClone(d)) : null;
  }

  async thongKe() {
    await delay(120);
    const ds = db().dotDangKy;
    const dangMo = ds.filter((d) => dotDangNhanDon(d));
    const donTrongDotMo = db().donDangKy.filter((d) => dangMo.some((x) => x.maDot === d.maDot));
    return {
      tongSo: ds.length,
      dangNhanDon: dangMo.length,
      sapMo: ds.filter((d) => tinhTrangThaiDot(d) === 'SAP_MO').length,
      daDong: ds.filter((d) => d.trangThai === 'DA_DONG').length,
      donChoDuyetTrongDotMo: donTrongDotMo.filter(
        (d) => d.trangThai === 'CHO_DUYET' || d.trangThai === 'YEU_CAU_BO_SUNG',
      ).length,
    };
  }
}
