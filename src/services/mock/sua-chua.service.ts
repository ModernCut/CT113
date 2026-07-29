/**
 * SERVICE YÊU CẦU SỬA CHỮA.
 *
 * Nghiệp vụ:
 *   1. Máy trạng thái một chiều: Mới tạo → Đã tiếp nhận → Đang xử lý → Hoàn thành / Từ chối
 *   2. Chuyển trạng thái ngoài luồng bị chặn (tinh thần BR-05)
 *   3. Hoàn thành bắt buộc có chi phí; Từ chối bắt buộc có lý do
 *   4. Đồng bộ tình trạng thiết bị: có sự cố → Đang sửa; hoàn thành → Tốt
 */

import { laChuyenTrangThaiYcscHopLe, TRANG_THAI_YCSC_KET_THUC } from '@/config/enums';
import type { TrangThaiYeuCauSuaChua } from '@/config/enums';
import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { YeuCauSuaChua } from '@/types';
import { CrudMockService } from './crud-mock.service';

export interface ThamSoChuyenTrangThai {
  maYeuCau: string;
  trangThaiMoi: TrangThaiYeuCauSuaChua;
  maNhanVienXuLy?: string;
  chiPhi?: number;
  ghiChu?: string;
}

export class YeuCauSuaChuaMockService extends CrudMockService<YeuCauSuaChua> {
  constructor() {
    super({
      bang: 'yeuCauSuaChua',
      khoaChinh: 'maSo',
      truongTimKiem: ['maSo', 'maPhong', 'moTaSuCo', 'maSinhVienBao'],
      kiemTraTruocKhiXoa: (ma) => {
        const yc = db().yeuCauSuaChua.find((y) => y.maSo === ma);
        if (!yc) return null;
        return yc.trangThai !== 'MOI_TAO'
          ? 'Chỉ được xóa yêu cầu đang ở trạng thái "Mới tạo". Yêu cầu đã vào quy trình xử lý phải giữ lại để truy vết.'
          : null;
      },
    });
  }

  /** Sinh mã tự động và ràng buộc dữ liệu đầu vào. */
  override async taoMoi(duLieu: Omit<YeuCauSuaChua, 'ngayTao' | 'ngayCapNhat'>): Promise<YeuCauSuaChua> {
    const phong = db().phong.find((p) => p.maSo === duLieu.maPhong);
    if (!phong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${duLieu.maPhong}.`);

    if (duLieu.maThietBi) {
      const tb = db().thietBi.find((t) => t.maSo === duLieu.maThietBi);
      if (!tb) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy thiết bị ${duLieu.maThietBi}.`);
      if (tb.maPhong !== duLieu.maPhong) {
        throw new LoiNghiepVu('TB_KHAC_PHONG',
          `Thiết bị ${tb.maSo} không thuộc phòng ${duLieu.maPhong}.`);
      }
    }

    const soTiepTheo = db().yeuCauSuaChua.length + 1;
    const yc = await super.taoMoi({
      ...duLieu,
      maSo: `YC${String(soTiepTheo).padStart(4, '0')}`,
      trangThai: 'MOI_TAO',
      ngayYeuCau: new Date().toISOString(),
      maNhanVienXuLy: undefined,
      ngayHoanThanh: undefined,
      chiPhi: undefined,
    });

    // Thiết bị được báo hỏng → cập nhật tình trạng để đồng bộ với màn hình Tài sản
    if (yc.maThietBi) this.datTinhTrangThietBi(yc.maThietBi, 'DANG_HONG');
    return yc;
  }

  /**
   * Chuyển trạng thái theo máy trạng thái. Đây là nơi tập trung toàn bộ quy tắc
   * nghiệp vụ của module — UI chỉ gọi hàm này, không tự sửa trường trangThai.
   */
  async chuyenTrangThai(t: ThamSoChuyenTrangThai): Promise<YeuCauSuaChua> {
    await delay(220);
    const yc = db().yeuCauSuaChua.find((y) => y.maSo === t.maYeuCau);
    if (!yc) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy yêu cầu ${t.maYeuCau}.`);

    if (!laChuyenTrangThaiYcscHopLe(yc.trangThai, t.trangThaiMoi)) {
      throw new LoiNghiepVu(
        'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
        `Không thể chuyển từ "${yc.trangThai}" sang "${t.trangThaiMoi}".`,
        { tu: yc.trangThai, den: t.trangThaiMoi },
      );
    }

    if (t.trangThaiMoi === 'DA_TIEP_NHAN' && !t.maNhanVienXuLy) {
      throw new LoiNghiepVu('THIEU_NGUOI_XU_LY', 'Phải phân công nhân viên xử lý khi tiếp nhận yêu cầu.');
    }
    if (t.trangThaiMoi === 'HOAN_THANH' && (t.chiPhi === undefined || t.chiPhi < 0)) {
      throw new LoiNghiepVu('THIEU_CHI_PHI', 'Phải nhập chi phí sửa chữa khi hoàn thành (nhập 0 nếu không phát sinh).');
    }
    if (t.trangThaiMoi === 'TU_CHOI' && (!t.ghiChu || t.ghiChu.trim().length < 10)) {
      throw new LoiNghiepVu('THIEU_LY_DO', 'Lý do từ chối phải có ít nhất 10 ký tự.');
    }

    yc.trangThai = t.trangThaiMoi;
    if (t.maNhanVienXuLy) yc.maNhanVienXuLy = t.maNhanVienXuLy;
    if (t.ghiChu) yc.moTaSuCo = `${yc.moTaSuCo}\n\n[${t.trangThaiMoi}] ${t.ghiChu}`;

    if (t.trangThaiMoi === 'HOAN_THANH') {
      yc.chiPhi = t.chiPhi;
      yc.ngayHoanThanh = new Date().toISOString();
      if (yc.maThietBi) this.datTinhTrangThietBi(yc.maThietBi, 'TOT');
    } else if (t.trangThaiMoi === 'DANG_XU_LY' && yc.maThietBi) {
      this.datTinhTrangThietBi(yc.maThietBi, 'DANG_SUA');
    } else if (t.trangThaiMoi === 'TU_CHOI' && yc.maThietBi) {
      this.datTinhTrangThietBi(yc.maThietBi, 'TOT');
    }

    yc.ngayCapNhat = new Date().toISOString();
    luuDb();
    return deepClone(yc);
  }

  /** Yêu cầu do một sinh viên gửi. */
  async cuaSinhVien(maSinhVien: string): Promise<YeuCauSuaChua[]> {
    await delay(150);
    return deepClone(
      db().yeuCauSuaChua
        .filter((y) => y.maSinhVienBao === maSinhVien)
        .sort((a, b) => b.ngayYeuCau.localeCompare(a.ngayYeuCau)),
    );
  }

  async thongKe() {
    await delay(120);
    const ds = db().yeuCauSuaChua;
    const dem = (tt: TrangThaiYeuCauSuaChua) => ds.filter((y) => y.trangThai === tt).length;
    const daXong = ds.filter((y) => y.trangThai === 'HOAN_THANH');
    return {
      tongSo: ds.length,
      dangMo: ds.filter((y) => !TRANG_THAI_YCSC_KET_THUC.includes(y.trangThai)).length,
      moiTao: dem('MOI_TAO'),
      dangXuLy: dem('DANG_XU_LY'),
      hoanThanh: dem('HOAN_THANH'),
      khanCap: ds.filter((y) => y.mucDo === 'KHAN_CAP' && !TRANG_THAI_YCSC_KET_THUC.includes(y.trangThai)).length,
      tongChiPhi: daXong.reduce((s, y) => s + (y.chiPhi ?? 0), 0),
    };
  }

  private datTinhTrangThietBi(maThietBi: string, tinhTrang: 'TOT' | 'DANG_HONG' | 'DANG_SUA'): void {
    const tb = db().thietBi.find((t) => t.maSo === maThietBi);
    // Thiết bị đã thanh lý thì giữ nguyên, không đưa ngược về trạng thái đang dùng
    if (!tb || tb.tinhTrang === 'DA_THANH_LY') return;
    tb.tinhTrang = tinhTrang;
    tb.ngayCapNhat = new Date().toISOString();
  }
}
