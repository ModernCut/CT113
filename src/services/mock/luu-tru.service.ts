/**
 * SERVICE QUẢN LÝ LƯU TRÚ (residenceService) — P3 Bước 4.
 *
 * Lớp ĐỌC của module lưu trú: danh sách, chi tiết, timeline, và danh sách giường
 * khả dụng khi chuyển phòng. Ba thao tác GHI nằm ở hai file riêng:
 *   nhan-tra-phong.service.ts — check-in, check-out, hủy chỗ chưa nhận
 *   chuyen-phong.service.ts   — chuyển phòng
 *
 * NGÀY KẾT THÚC LƯU TRÚ suy từ HOCKY.ngayKetThuc chứ không lưu trên XEP_PHONG.
 * CDM v2 §3.12 đặt NgayBatDau/NgayKetThuc ở HOPDONG và ghi rõ hợp đồng mới là
 * nơi thay đổi khi "ký mới / gia hạn / thanh lý". Thêm một cột hạn nữa ở đây sẽ
 * tạo nguồn sự thật thứ hai — đúng thứ §3.12 cảnh báo gây lệch dữ liệu. Vì vậy
 * gia hạn được hoãn sang Bước 5 cùng hợp đồng (quyết định đã chốt).
 */

import { TRANG_THAI_XEP_PHONG_CON_HIEU_LUC } from '@/config/enums';
import type { TrangThaiXepPhong } from '@/config/enums';
import { delay, deepClone, khopTimKiem } from '@/lib/utils';
import { db } from '@/mock/db';
import type {
  Giuong, KetQuaPhanTrang, NhatKyKiemToan, ThamSoTruyVan, XepPhong,
} from '@/types';
import {
  kiemTraCheckIn, kiemTraCheckOut, kiemTraChuyenPhong, kiemTraGiuongNhanDuoc,
} from './luu-tru.validator';

const DO_TRE_MS = 220;

/* ═══════════════════════ Kiểu dữ liệu trả về cho UI ═══════════════════════ */

export interface LuuTruCoThongTin extends XepPhong {
  hoTenSinhVien: string;
  gioiTinh: string;
  tenLop: string;
  maPhong: string;
  tenPhong: string;
  tenLoaiPhong: string;
  tenDayNha: string;
  tenKhuKtx: string;
  sttGiuong: number;
  tenHocKy: string;
  /** Suy từ học kỳ — xem ghi chú đầu file về lý do không lưu trường riêng. */
  ngayKetThucDuKien: string;
  /** Số ngày đã ở thực tế, tính từ lúc nhận phòng. 0 khi chưa check-in. */
  soNgayDaO: number;
  checkInDuoc: boolean;
  checkOutDuoc: boolean;
  chuyenPhongDuoc: boolean;
  lyDoKhongThaoTac?: string;
}

export interface LuuTruChiTiet extends LuuTruCoThongTin {
  sinhVien: {
    maSo: string; hoTen: string; cccd: string; ngaySinh: string;
    soDienThoai: string; email?: string; diaChi: string;
    gioiTinh: string; trangThaiHocVu: string; diemRenLuyen: number;
  };
  hocVu: { tenLop: string; tenNganh: string; tenKhoaHoc: string; tenDonViDaoTao: string };
  phong: {
    maSo: string; ten: string; tenLoaiPhong: string; tenDayNha: string;
    tenKhuKtx: string; tang: number; sucChua: number; gioiTinhPhucVu: string;
  } | null;
  /** Timeline gộp cả mốc duyệt đơn lẫn toàn bộ mốc lưu trú của sinh viên. */
  lichSu: NhatKyKiemToan[];
  /** Các lần xếp phòng trước đó của cùng sinh viên, mới nhất trước. */
  lichSuXepPhong: LuuTruCoThongTin[];
}

/** Một giường ứng viên khi chuyển phòng. */
export interface GiuongChuyenDuoc extends Giuong {
  maPhongHienThi: string;
  tenPhong: string;
  tenLoaiPhong: string;
  tenDayNha: string;
  tang: number;
  chonDuoc: boolean;
  lyDoKhongChon?: string;
}

/* ═══════════════════════ Service ═══════════════════════ */

export class LuuTruMockService {
  /** Gắn dữ liệu tra cứu và kết quả kiểm tra trước vào một bản ghi lưu trú. */
  private gan(xp: XepPhong): LuuTruCoThongTin {
    const d = db();
    const sv = d.sinhVien.find((s) => s.maSo === xp.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const giuong = d.giuong.find((g) => g.maGiuong === xp.maGiuong);
    const phong = giuong ? d.phong.find((p) => p.maSo === giuong.maPhong) : undefined;
    const loai = phong ? d.loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;
    const day = phong ? d.dayNha.find((x) => x.maSo === phong.maDayNha) : undefined;
    const khu = day ? d.khuKtx.find((x) => x.maSo === day.maKhuKtx) : undefined;
    const hocKy = d.hocKy.find((h) => h.maSo === xp.maHocKy);

    const loiCheckIn = kiemTraCheckIn(xp);
    const loiCheckOut = kiemTraCheckOut(xp);
    // Truyền chính giường hiện tại để hàm chỉ chấm điểm phần TRẠNG THÁI LƯU TRÚ;
    // giường đích thật sự được kiểm lại khi người dùng chọn ở hộp thoại
    const chuyenDuoc = xp.trangThai === 'DANG_O';

    const mocNhan = xp.thoiDiemNhanPhong ? new Date(xp.thoiDiemNhanPhong).getTime() : 0;
    const mocRa = xp.ngayRa ? new Date(xp.ngayRa).getTime() : Date.now();

    return {
      ...deepClone(xp),
      hoTenSinhVien: sv?.hoTen ?? '—',
      gioiTinh: sv?.gioiTinh ?? '',
      tenLop: lop?.ten ?? sv?.maLop ?? '',
      maPhong: phong?.maSo ?? '',
      tenPhong: phong?.ten ?? '',
      tenLoaiPhong: loai?.tenLoai ?? '',
      tenDayNha: day?.ten ?? '',
      tenKhuKtx: khu?.ten ?? '',
      sttGiuong: giuong?.stt ?? 0,
      tenHocKy: hocKy ? `${hocKy.ten} · ${hocKy.maNamHoc}` : xp.maHocKy,
      ngayKetThucDuKien: hocKy?.ngayKetThuc ?? '',
      soNgayDaO: mocNhan ? Math.max(0, Math.floor((mocRa - mocNhan) / 86_400_000)) : 0,
      checkInDuoc: loiCheckIn === null,
      checkOutDuoc: loiCheckOut === null,
      chuyenPhongDuoc: chuyenDuoc,
      lyDoKhongThaoTac: loiCheckIn && loiCheckOut ? loiCheckOut.message : undefined,
    };
  }

  /* ─────────────── Đọc ─────────────── */

  async danhSach(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<LuuTruCoThongTin>> {
    await delay(DO_TRE_MS);
    const { timKiem, boLoc, sapXepTheo, chieuSapXep = 'asc', trang = 1, soDong = 20 } = thamSo;

    let ds = db().xepPhong.map((x) => this.gan(x));

    if (timKiem?.trim()) {
      ds = ds.filter((r) =>
        khopTimKiem(r.maSinhVien, timKiem) || khopTimKiem(r.hoTenSinhVien, timKiem)
        || khopTimKiem(r.maPhong, timKiem) || khopTimKiem(r.maGiuong, timKiem)
        || khopTimKiem(r.maXepPhong, timKiem));
    }

    if (boLoc) {
      for (const [truong, giaTri] of Object.entries(boLoc)) {
        if (giaTri === undefined || giaTri === '' || giaTri === 'ALL') continue;
        ds = ds.filter((r) => (r as unknown as Record<string, unknown>)[truong] === giaTri);
      }
    }

    if (sapXepTheo) {
      const huong = chieuSapXep === 'desc' ? -1 : 1;
      ds.sort((a, b) => {
        const va = (a as unknown as Record<string, unknown>)[sapXepTheo];
        const vb = (b as unknown as Record<string, unknown>)[sapXepTheo];
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * huong;
        return String(va).localeCompare(String(vb), 'vi') * huong;
      });
    } else {
      /*
       * Mặc định đẩy việc CẦN LÀM lên đầu: chờ nhận phòng trước, rồi đang ở,
       * cuối cùng mới tới bản ghi đã kết thúc. Danh sách này là công cụ vận
       * hành hằng ngày, không phải sổ lưu trữ.
       */
      const uuTien: Record<TrangThaiXepPhong, number> = {
        CHO_NHAN_PHONG: 0, DANG_O: 1, DA_CHUYEN_PHONG: 2, DA_TRA_PHONG: 3,
      };
      ds.sort((a, b) =>
        uuTien[a.trangThai] - uuTien[b.trangThai]
        || b.ngayVao.localeCompare(a.ngayVao));
    }

    const tongSo = ds.length;
    if (soDong > 0) ds = ds.slice((trang - 1) * soDong, (trang - 1) * soDong + soDong);

    return {
      duLieu: ds,
      tongSo,
      trang,
      soDong,
      tongSoTrang: soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1,
    };
  }

  async chiTiet(maXepPhong: string): Promise<LuuTruChiTiet | null> {
    await delay(DO_TRE_MS / 2);
    const d = db();
    const xp = d.xepPhong.find((x) => x.maXepPhong === maXepPhong);
    if (!xp) return null;

    const co = this.gan(xp);
    const sv = d.sinhVien.find((s) => s.maSo === xp.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const nganh = lop ? d.nganh.find((n) => n.maSo === lop.maNganh) : undefined;
    const khoa = lop ? d.khoaHoc.find((k) => k.maSo === lop.maKhoaHoc) : undefined;
    const dvdt = nganh ? d.donViDaoTao.find((x) => x.maSo === nganh.maDonViDaoTao) : undefined;
    const giuong = d.giuong.find((g) => g.maGiuong === xp.maGiuong);
    const phong = giuong ? d.phong.find((p) => p.maSo === giuong.maPhong) : undefined;
    const loai = phong ? d.loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;
    const day = phong ? d.dayNha.find((x) => x.maSo === phong.maDayNha) : undefined;
    const khu = day ? d.khuKtx.find((x) => x.maSo === day.maKhuKtx) : undefined;

    return {
      ...co,
      sinhVien: {
        maSo: sv?.maSo ?? xp.maSinhVien,
        hoTen: sv?.hoTen ?? '—',
        cccd: sv?.cccd ?? '',
        ngaySinh: sv?.ngaySinh ?? '',
        soDienThoai: sv?.soDienThoai ?? '',
        email: sv?.email,
        diaChi: sv?.diaChi ?? '',
        gioiTinh: sv?.gioiTinh ?? '',
        trangThaiHocVu: sv?.trangThaiHocVu ?? '',
        diemRenLuyen: sv?.diemRenLuyen ?? 0,
      },
      hocVu: {
        tenLop: lop?.ten ?? '',
        tenNganh: nganh?.ten ?? '',
        tenKhoaHoc: khoa?.ten ?? '',
        tenDonViDaoTao: dvdt?.ten ?? '',
      },
      phong: phong
        ? {
            maSo: phong.maSo,
            ten: phong.ten,
            tenLoaiPhong: loai?.tenLoai ?? '',
            tenDayNha: day?.ten ?? '',
            tenKhuKtx: khu?.ten ?? '',
            tang: phong.tang,
            sucChua: phong.sucChua,
            gioiTinhPhucVu: phong.gioiTinhPhucVu,
          }
        : null,
      lichSu: await this.timeline(maXepPhong),
      // Các lần xếp phòng khác CỦA CÙNG HỒ SƠ — tức chuỗi chuyển phòng trước đó
      lichSuXepPhong: d.xepPhong
        .filter((x) => x.maDon === xp.maDon && x.maSinhVien === xp.maSinhVien
          && x.maXepPhong !== maXepPhong)
        .sort((a, b) => b.ngayVao.localeCompare(a.ngayVao))
        .map((x) => this.gan(x)),
    };
  }

  /**
   * TIMELINE LƯU TRÚ — gộp mốc của ĐƠN và mốc của các bản ghi xếp phòng SINH RA
   * TỪ CHÍNH ĐƠN ĐÓ.
   *
   * Nhật ký được ghi theo từng đối tượng, nên đọc một đối tượng thì câu chuyện
   * bị đứt: mốc "được duyệt" nằm ở đơn, còn "nhận phòng / chuyển phòng / trả
   * phòng" nằm rải trên các bản ghi xếp phòng. Hàm này ráp lại theo trục thời gian.
   *
   * Gộp theo ĐƠN chứ không theo SINH VIÊN: chuyển phòng giữ nguyên mã đơn, nên
   * một đơn tương ứng đúng một chuỗi lưu trú liên tục. Gộp theo sinh viên sẽ kéo
   * cả những lần lưu trú của học kỳ khác vào cùng một timeline.
   */
  async timeline(maXepPhong: string): Promise<NhatKyKiemToan[]> {
    await delay(120);
    const d = db();

    const goc = d.xepPhong.find((x) => x.maXepPhong === maXepPhong);
    if (!goc) return [];

    // Mọi bản ghi cùng chuỗi: cùng đơn, cùng sinh viên
    const cungChuoi = new Set(
      d.xepPhong
        .filter((x) => x.maDon === goc.maDon && x.maSinhVien === goc.maSinhVien)
        .map((x) => x.maXepPhong),
    );

    return deepClone(
      d.nhatKyKiemToan
        .filter((l) =>
          (l.loaiDoiTuong === 'XepPhong' && cungChuoi.has(l.maDoiTuong))
          || (l.loaiDoiTuong === 'DonDangKy' && l.maDoiTuong === goc.maDon))
        .sort((a, b) => a.thoiDiem.localeCompare(b.thoiDiem)),
    );
  }

  /**
   * Giường ứng viên khi chuyển phòng.
   *
   * BR-01: chỉ trả phòng ĐANG KHAI THÁC và ĐÚNG giới tính phục vụ. Giường không
   * trống vẫn hiện kèm lý do — sinh viên/nhân viên cần thấy bức tranh cả phòng
   * chứ không chỉ những ô bấm được.
   */
  async giuongChuyenDuoc(maXepPhong: string, maPhongMoi?: string): Promise<GiuongChuyenDuoc[]> {
    await delay(DO_TRE_MS / 2);
    const d = db();
    const xp = d.xepPhong.find((x) => x.maXepPhong === maXepPhong);
    if (!xp) return [];

    const sv = d.sinhVien.find((s) => s.maSo === xp.maSinhVien);
    if (!sv) return [];

    const phongHopLe = d.phong.filter(
      (p) => p.tinhTrang === 'DANG_KHAI_THAC'
        && p.gioiTinhPhucVu === sv.gioiTinh
        && (!maPhongMoi || p.maSo === maPhongMoi),
    );
    const maPhongHopLe = new Set(phongHopLe.map((p) => p.maSo));

    return d.giuong
      .filter((g) => maPhongHopLe.has(g.maPhong) && g.maGiuong !== xp.maGiuong)
      .sort((a, b) => a.maPhong.localeCompare(b.maPhong, 'vi') || a.stt - b.stt)
      .map((g) => {
        const p = phongHopLe.find((x) => x.maSo === g.maPhong)!;
        const loai = d.loaiPhong.find((l) => l.maSo === p.maLoaiPhong);
        const day = d.dayNha.find((x) => x.maSo === p.maDayNha);
        const loi = kiemTraGiuongNhanDuoc(g);
        return {
          ...deepClone(g),
          maPhongHienThi: p.maSo,
          tenPhong: p.ten,
          tenLoaiPhong: loai?.tenLoai ?? '',
          tenDayNha: day?.ten ?? '',
          tang: p.tang,
          chonDuoc: loi === null,
          lyDoKhongChon: loi?.message,
        };
      });
  }

  /** Phòng còn chỗ mà sinh viên này chuyển sang được — nguồn cho ô chọn phòng. */
  async phongChuyenDuoc(maXepPhong: string) {
    await delay(DO_TRE_MS / 2);
    const ds = await this.giuongChuyenDuoc(maXepPhong);
    const theoPhong = new Map<string, { maPhong: string; tenPhong: string; tenLoaiPhong: string; tenDayNha: string; tang: number; soChoTrong: number }>();

    for (const g of ds) {
      const cu = theoPhong.get(g.maPhongHienThi) ?? {
        maPhong: g.maPhongHienThi,
        tenPhong: g.tenPhong,
        tenLoaiPhong: g.tenLoaiPhong,
        tenDayNha: g.tenDayNha,
        tang: g.tang,
        soChoTrong: 0,
      };
      if (g.chonDuoc) cu.soChoTrong++;
      theoPhong.set(g.maPhongHienThi, cu);
    }

    return [...theoPhong.values()]
      .filter((p) => p.soChoTrong > 0)
      .sort((a, b) => b.soChoTrong - a.soChoTrong || a.maPhong.localeCompare(b.maPhong, 'vi'));
  }

  async thongKe() {
    await delay(120);
    const ds = db().xepPhong;
    const dem = (tt: TrangThaiXepPhong) => ds.filter((x) => x.trangThai === tt).length;
    return {
      tongSo: ds.length,
      choNhanPhong: dem('CHO_NHAN_PHONG'),
      dangO: dem('DANG_O'),
      daTraPhong: dem('DA_TRA_PHONG'),
      daChuyenPhong: dem('DA_CHUYEN_PHONG'),
      conHieuLuc: ds.filter((x) => TRANG_THAI_XEP_PHONG_CON_HIEU_LUC.includes(x.trangThai)).length,
    };
  }

  /** Bản ghi lưu trú đang hiệu lực của một sinh viên — dùng cho màn hình sinh viên. */
  async luuTruHienTai(maSinhVien: string): Promise<LuuTruCoThongTin | null> {
    await delay(120);
    // Bản ghi MỚI NHẤT — sau chuyển phòng sinh viên có nhiều bản ghi, chỉ bản
    // mới nhất phản ánh chỗ ở hiện tại
    const ds = db().xepPhong
      .filter((x) => x.maSinhVien === maSinhVien
        && TRANG_THAI_XEP_PHONG_CON_HIEU_LUC.includes(x.trangThai))
      .sort((a, b) => b.ngayVao.localeCompare(a.ngayVao));
    return ds[0] ? this.gan(ds[0]) : null;
  }
}

export const luuTruService = new LuuTruMockService();

/** Tái xuất để test và UI dùng đúng bộ luật mà service dùng khi ghi. */
export { kiemTraChuyenPhong };
