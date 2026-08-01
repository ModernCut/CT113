/**
 * SERVICE NHẬN PHÒNG VÀ TRẢ PHÒNG (checkInService + checkOutService) — P3 Bước 4.
 *
 * Hai thao tác được gộp vào một file vì chúng là hai đầu của cùng một vòng đời,
 * thao tác trên cùng bản ghi XEP_PHONG và dùng chung toàn bộ hàm tra cứu. Tách
 * đôi sẽ tạo ra hai file mà file này phải import file kia để dùng lại helper —
 * đúng kiểu chia nhỏ làm code khó theo dõi hơn chứ không dễ hơn.
 *
 * Quy tắc được thực thi:
 *   BR-01  Trả phòng làm giường về "Trống", quỹ chỗ của phòng tăng lại
 *   BR-02  Giường "Đã cấp" chỉ về "Trống" khi kết thúc lưu trú
 *   BR-09  Mọi thao tác ghi nhật ký kiểm toán
 */

import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import type { LyDoKetThucXepPhong } from '@/config/enums';
import { LoiNghiepVu } from '@/types';
import type { XepPhong } from '@/types';
import { nhatKyService } from './nhat-ky.service';
import { kiemTraCheckIn, kiemTraCheckOut, kiemTraHuyChoChuaNhan, timXepPhong } from './luu-tru.validator';

const DO_TRE_MS = 220;

export interface ThamSoCheckIn {
  maXepPhong: string;
  /** Mã NGƯỜI DÙNG thực hiện (không phải mã nhân viên). */
  maNguoiThucHien: string;
  ghiChu?: string;
}

export interface ThamSoCheckOut extends ThamSoCheckIn {
  lyDo: LyDoKetThucXepPhong;
}

export interface KetQuaHangLoatLuuTru {
  thanhCong: string[];
  thatBai: { maXepPhong: string; ma: string; lyDo: string }[];
}

export class NhanTraPhongMockService {
  private nguoiDung(ma: string) {
    const nd = db().nguoiDung.find((u) => u.maSo === ma);
    if (!nd) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy người dùng ${ma}.`);
    return nd;
  }

  /* ─────────────── Check-in ─────────────── */

  /**
   * Sinh viên tới nhận phòng: "Chờ nhận phòng" → "Đang ở".
   *
   * Giường KHÔNG đổi trạng thái — nó đã là "Đã cấp" từ lúc duyệt đơn. Check-in
   * chỉ xác nhận sinh viên đã thực sự có mặt, nên quỹ chỗ của phòng không đổi.
   */
  async checkIn(t: ThamSoCheckIn): Promise<XepPhong> {
    await delay(DO_TRE_MS);
    const xp = timXepPhong(t.maXepPhong);
    const nd = this.nguoiDung(t.maNguoiThucHien);

    const loi = kiemTraCheckIn(xp);
    if (loi) throw loi;

    const bayGio = new Date().toISOString();
    xp.trangThai = 'DANG_O';
    xp.thoiDiemNhanPhong = bayGio;
    xp.maNguoiNhanPhong = t.maNguoiThucHien;
    xp.ghiChuNhanPhong = t.ghiChu?.trim() || undefined;
    xp.ngayCapNhat = bayGio;

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'CHECK_IN',
      loaiDoiTuong: 'XepPhong',
      maDoiTuong: xp.maXepPhong,
      giaTriTruoc: 'CHO_NHAN_PHONG',
      giaTriSau: 'DANG_O',
      lyDo: xp.ghiChuNhanPhong,
    });

    luuDb();
    return deepClone(xp);
  }

  /* ─────────────── Check-out ─────────────── */

  /**
   * Kết thúc lưu trú: "Đang ở" → "Đã trả phòng", giường về "Trống".
   *
   * Đây là điểm duy nhất trong hệ thống đưa một giường từ "Đã cấp" trở lại quỹ
   * khả dụng — BR-02 quy định chuyển tiếp đó chỉ xảy ra khi trả phòng hoặc kết
   * thúc học kỳ.
   */
  async checkOut(t: ThamSoCheckOut): Promise<XepPhong> {
    await delay(DO_TRE_MS);
    const xp = timXepPhong(t.maXepPhong);
    const nd = this.nguoiDung(t.maNguoiThucHien);

    const loi = kiemTraCheckOut(xp);
    if (loi) throw loi;

    const bayGio = new Date().toISOString();
    const truoc = xp.trangThai;

    xp.trangThai = 'DA_TRA_PHONG';
    xp.ngayRa = bayGio;
    xp.lyDoKetThuc = t.lyDo;
    xp.thoiDiemTraPhong = bayGio;
    xp.maNguoiTraPhong = t.maNguoiThucHien;
    xp.ghiChuTraPhong = t.ghiChu?.trim() || undefined;
    xp.ngayCapNhat = bayGio;

    this.traGiuongVeQuy(xp.maGiuong, bayGio);

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'CHECK_OUT',
      loaiDoiTuong: 'XepPhong',
      maDoiTuong: xp.maXepPhong,
      giaTriTruoc: truoc,
      giaTriSau: xp.trangThai,
      lyDo: [t.lyDo, xp.ghiChuTraPhong].filter(Boolean).join(' — '),
    });

    luuDb();
    return deepClone(xp);
  }

  /**
   * Sinh viên được cấp chỗ nhưng không tới nhận: thu hồi giường.
   *
   * Tách khỏi checkOut vì về nghiệp vụ đây không phải "trả phòng" — không ai
   * từng ở đó. Ghi `lyDoKetThuc = TU_NGUYEN_TRA` và để lại ghi chú để phân biệt
   * khi tra cứu lịch sử.
   */
  async huyChoChuaNhan(t: ThamSoCheckIn): Promise<XepPhong> {
    await delay(DO_TRE_MS);
    const xp = timXepPhong(t.maXepPhong);
    const nd = this.nguoiDung(t.maNguoiThucHien);

    const loi = kiemTraHuyChoChuaNhan(xp);
    if (loi) throw loi;

    const bayGio = new Date().toISOString();
    xp.trangThai = 'DA_TRA_PHONG';
    xp.ngayRa = bayGio;
    xp.lyDoKetThuc = 'TU_NGUYEN_TRA';
    xp.thoiDiemTraPhong = bayGio;
    xp.maNguoiTraPhong = t.maNguoiThucHien;
    xp.ghiChuTraPhong = t.ghiChu?.trim() || 'Sinh viên không tới nhận phòng';
    xp.ngayCapNhat = bayGio;

    this.traGiuongVeQuy(xp.maGiuong, bayGio);

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'CHECK_OUT',
      loaiDoiTuong: 'XepPhong',
      maDoiTuong: xp.maXepPhong,
      giaTriTruoc: 'CHO_NHAN_PHONG',
      giaTriSau: xp.trangThai,
      lyDo: xp.ghiChuTraPhong,
    });

    luuDb();
    return deepClone(xp);
  }

  /** Check-out nhiều bản ghi, không dừng ở lỗi đầu tiên (giống thao tác hàng loạt Bước 3). */
  async checkOutHangLoat(
    dsMaXepPhong: string[],
    maNguoiThucHien: string,
    lyDo: LyDoKetThucXepPhong,
    ghiChu?: string,
  ): Promise<KetQuaHangLoatLuuTru> {
    const kq: KetQuaHangLoatLuuTru = { thanhCong: [], thatBai: [] };

    for (const maXepPhong of dsMaXepPhong) {
      try {
        await this.checkOut({ maXepPhong, maNguoiThucHien, lyDo, ghiChu });
        kq.thanhCong.push(maXepPhong);
      } catch (e) {
        kq.thatBai.push({
          maXepPhong,
          ma: e instanceof LoiNghiepVu ? e.ma : 'LOI_KHONG_XAC_DINH',
          lyDo: e instanceof Error ? e.message : String(e),
        });
      }
    }
    return kq;
  }

  /**
   * BR-02: đưa giường trở lại quỹ khả dụng.
   * Dùng chung cho trả phòng và hủy chỗ chưa nhận nên logic chỉ có một bản.
   */
  private traGiuongVeQuy(maGiuong: string, thoiDiem: string): void {
    const g = db().giuong.find((x) => x.maGiuong === maGiuong);
    if (!g) return;
    g.trangThai = 'TRONG';
    g.maDonGiuCho = undefined;
    g.hanGiuCho = undefined;
    g.ngayCapNhat = thoiDiem;
  }
}

export const nhanTraPhongService = new NhanTraPhongMockService();
