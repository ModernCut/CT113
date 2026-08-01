/**
 * SERVICE CHUYỂN PHÒNG (transferRoomService) — P3 Bước 4.
 *
 * Chuyển phòng KHÔNG sửa bản ghi cũ mà ĐÓNG nó lại và MỞ một bản ghi mới:
 *
 *   XepPhong cũ → "Đã chuyển phòng" (ngayRa = hôm nay, lyDoKetThuc = CHUYEN_PHONG)
 *   XepPhong mới → "Đang ở" tại giường mới
 *
 * Lý do: CDM v2 §3.12 nói rõ một HOPDONG bao NHIỀU XEP_PHONG, và XEP_PHONG là
 * "tầng vật lý — SV đang thực nằm ở giường nào, TỪ NGÀY NÀO". Sửa đè giường
 * trên bản ghi cũ sẽ xóa mất lịch sử: không còn trả lời được câu "tháng trước
 * sinh viên này ở đâu", vốn là thứ cần khi đối soát hóa đơn phòng ở P4.
 */

import { delay, deepClone } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { XepPhong } from '@/types';
import { nhatKyService } from './nhat-ky.service';
import { kiemTraChuyenPhong, timXepPhong } from './luu-tru.validator';

const DO_TRE_MS = 220;

export interface ThamSoChuyenPhong {
  maXepPhong: string;
  maGiuongMoi: string;
  /** Mã NGƯỜI DÙNG thực hiện. */
  maNguoiThucHien: string;
  lyDo: string;
}

export interface KetQuaChuyenPhong {
  /** Bản ghi cũ đã đóng lại. */
  cu: XepPhong;
  /** Bản ghi mới đang hiệu lực. */
  moi: XepPhong;
}

export class ChuyenPhongMockService {
  private nguoiDung(ma: string) {
    const nd = db().nguoiDung.find((u) => u.maSo === ma);
    if (!nd) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy người dùng ${ma}.`);
    return nd;
  }

  async chuyenPhong(t: ThamSoChuyenPhong): Promise<KetQuaChuyenPhong> {
    await delay(DO_TRE_MS);
    const xpCu = timXepPhong(t.maXepPhong);
    const nd = this.nguoiDung(t.maNguoiThucHien);

    if (!t.lyDo?.trim()) {
      throw new LoiNghiepVu('THIEU_LY_DO', 'Phải nhập lý do chuyển phòng để lưu vết.');
    }

    // Toàn bộ kiểm tra chạy TRƯỚC khi chạm dữ liệu — không có đường nào dừng
    // giữa chừng để lại sinh viên nằm ở hai giường cùng lúc
    const loi = kiemTraChuyenPhong(xpCu, t.maGiuongMoi);
    if (loi) throw loi;

    const bayGio = new Date().toISOString();
    const maGiuongCu = xpCu.maGiuong;

    /* 1) Đóng bản ghi cũ */
    xpCu.trangThai = 'DA_CHUYEN_PHONG';
    xpCu.ngayRa = bayGio;
    xpCu.lyDoKetThuc = 'CHUYEN_PHONG';
    xpCu.ngayCapNhat = bayGio;

    /* 2) Giường cũ trở lại quỹ khả dụng (BR-02) */
    const gCu = db().giuong.find((g) => g.maGiuong === maGiuongCu);
    if (gCu) {
      gCu.trangThai = 'TRONG';
      gCu.maDonGiuCho = undefined;
      gCu.hanGiuCho = undefined;
      gCu.ngayCapNhat = bayGio;
    }

    /* 3) Giường mới chuyển sang "Đã cấp" */
    const gMoi = db().giuong.find((g) => g.maGiuong === t.maGiuongMoi)!;
    gMoi.trangThai = 'DA_CAP';
    gMoi.maDonGiuCho = xpCu.maDon;
    gMoi.hanGiuCho = undefined;
    gMoi.ngayCapNhat = bayGio;

    /* 4) Mở bản ghi mới — sinh viên đã ở sẵn nên vào thẳng "Đang ở" */
    const bang = db().xepPhong;
    const xpMoi: XepPhong = {
      maXepPhong: `XP-${new Date().getFullYear()}-${String(bang.length + 1).padStart(5, '0')}`,
      maSinhVien: xpCu.maSinhVien,
      maGiuong: t.maGiuongMoi,
      maHocKy: xpCu.maHocKy,
      maDon: xpCu.maDon,
      maHopDong: xpCu.maHopDong,
      ngayVao: bayGio,
      trangThai: 'DANG_O',
      thoiDiemNhanPhong: bayGio,
      maNguoiNhanPhong: t.maNguoiThucHien,
      ghiChuNhanPhong: `Chuyển từ giường ${maGiuongCu}`,
      ngayTao: bayGio,
      ngayCapNhat: bayGio,
    };
    bang.push(xpMoi);

    /* 5) Ghi vết trên CẢ HAI bản ghi — tra cứu từ phía nào cũng thấy đủ câu chuyện */
    const lyDo = `${maGiuongCu} → ${t.maGiuongMoi}. ${t.lyDo.trim()}`;
    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'CHUYEN_PHONG',
      loaiDoiTuong: 'XepPhong',
      maDoiTuong: xpCu.maXepPhong,
      giaTriTruoc: 'DANG_O',
      giaTriSau: 'DA_CHUYEN_PHONG',
      lyDo,
    });
    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'CHUYEN_PHONG',
      loaiDoiTuong: 'XepPhong',
      maDoiTuong: xpMoi.maXepPhong,
      giaTriTruoc: maGiuongCu,
      giaTriSau: t.maGiuongMoi,
      lyDo,
    });

    luuDb();
    return { cu: deepClone(xpCu), moi: deepClone(xpMoi) };
  }
}

export const chuyenPhongService = new ChuyenPhongMockService();
