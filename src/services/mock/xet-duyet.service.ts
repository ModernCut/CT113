/**
 * SERVICE XÉT DUYỆT HỒ SƠ (approvalService) — P3 Bước 3.
 *
 * Sở hữu ba quyết định của Ban quản lý đối với một hồ sơ: DUYỆT, TỪ CHỐI,
 * YÊU CẦU BỔ SUNG. Luật kiểm tra nằm ở xet-duyet.validator.ts, ghi vết nằm ở
 * nhat-ky.service.ts; file này chỉ điều phối và thực hiện thay đổi dữ liệu.
 *
 * Quy tắc được thực thi:
 *   BR-04  Hàng đợi duyệt sắp theo điểm ưu tiên giảm dần, đồng điểm thì đơn
 *          nộp sớm hơn đứng trước
 *   BR-05  Chuyển trạng thái một chiều, luôn qua laChuyenTrangThaiHopLe()
 *   BR-06  Chỉ Nhân viên QLKTX / Quản trị viên được xử lý; không tự xử lý hồ sơ
 *          của chính mình; từ chối cần lý do ≥ 20 ký tự; yêu cầu bổ sung cần
 *          nội dung và hạn chót
 *   BR-09  Mọi quyết định đều ghi nhật ký kiểm toán
 *
 * ĐIỀU GÌ XẢY RA KHI DUYỆT — chuỗi CHO_DUYET → DA_DUYET → DA_CAP_GIUONG được
 * chạy trọn trong một thao tác. BR-05 tách hai bước vì trên giấy tờ "duyệt" và
 * "cấp giường" là hai quyết định; nhưng hồ sơ đã gắn sẵn giường từ lúc sinh viên
 * giữ chỗ (bước 2), nên cấp giường không cần thêm quyết định nào của con người.
 * Vẫn đi qua đủ hai bước để khi nào tách xếp phòng thủ công thì không phải sửa
 * máy trạng thái.
 */

import { CAU_HINH } from '@/config/constants';
import {
  TRANG_THAI_XEP_PHONG_CON_HIEU_LUC, laChuyenTrangThaiHopLe, tinhTrangThaiHoSo,
} from '@/config/enums';
import type { TrangThaiDon, TrangThaiHoSoHienThi } from '@/config/enums';
import { delay, deepClone, khopTimKiem } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type {
  DonDangKy, KetQuaPhanTrang, NhatKyKiemToan, ThamSoTruyVan, XepPhong,
} from '@/types';
import { giuChoService } from './giu-cho.service';
import { nhatKyService } from './nhat-ky.service';
import {
  kiemTraDuyet, kiemTraThamQuyen, kiemTraTuChoi, kiemTraYeuCauBoSung, timDon,
} from './xet-duyet.validator';

const DO_TRE_MS = 220;

/* ═══════════════════════ Kiểu dữ liệu trả về cho UI ═══════════════════════ */

/** Một dòng trong hàng đợi xét duyệt. */
export interface HoSoXetDuyet extends DonDangKy {
  hoTenSinhVien: string;
  gioiTinh: string;
  tenLop: string;
  tenDot: string;
  maPhong?: string;
  tenPhong?: string;
  tenLoaiPhong?: string;
  tenNhomUuTien?: string;
  trangThaiHienThi: TrangThaiHoSoHienThi;
  /** Số ngày hồ sơ đã nằm chờ ở trạng thái hiện tại. */
  soNgayCho: number;
  /** Kết quả kiểm tra trước — để màn hình khóa nút và nói rõ lý do. */
  duyetDuoc: boolean;
  lyDoKhongDuyet?: string;
}

/** Hồ sơ đầy đủ cho màn hình chi tiết, gộp mọi cụm thông tin cần xem. */
export interface HoSoChiTiet extends HoSoXetDuyet {
  sinhVien: {
    maSo: string; hoTen: string; cccd: string; ngaySinh: string;
    soDienThoai: string; email?: string; diaChi: string;
    gioiTinh: string; trangThaiHocVu: string; diemRenLuyen: number;
  };
  hocVu: { tenLop: string; tenNganh: string; tenKhoaHoc: string; tenDonViDaoTao: string };
  phong?: {
    maSo: string; ten: string; tenLoaiPhong: string; tenDayNha: string;
    tenKhuKtx: string; tang: number; sucChua: number; gioiTinhPhucVu: string;
  };
  giuong?: { maGiuong: string; stt: number; trangThai: string; hanGiuCho?: string };
  uuTien?: { maSo: string; ten: string; diem: number; tyLeMienGiam: number };
  lichSu: NhatKyKiemToan[];
}

export interface ThamSoXuLy {
  maDon: string;
  /** Mã NGƯỜI DÙNG đang thao tác (không phải mã nhân viên). */
  maNguoiXuLy: string;
  ghiChu?: string;
}

export interface KetQuaHangLoat {
  thanhCong: string[];
  thatBai: { maDon: string; ma: string; lyDo: string }[];
}

/* ═══════════════════════ Service ═══════════════════════ */

export class XetDuyetMockService {
  /* ─────────────── Tiện ích nội bộ ─────────────── */

  private nguoiDung(maNguoiXuLy: string) {
    const nd = db().nguoiDung.find((u) => u.maSo === maNguoiXuLy);
    if (!nd) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy người dùng ${maNguoiXuLy}.`);
    return nd;
  }

  /** BR-05: mọi thay đổi trạng thái hồ sơ đều đi qua đây. */
  private chuyenTrangThai(don: DonDangKy, den: TrangThaiDon): void {
    if (!laChuyenTrangThaiHopLe(don.trangThai, den)) {
      throw new LoiNghiepVu(
        'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
        `BR-05 không cho phép chuyển hồ sơ từ "${don.trangThai}" sang "${den}".`,
        { tu: don.trangThai, den },
      );
    }
    don.trangThai = den;
    don.thoiDiemVaoTrangThai = new Date().toISOString();
    don.ngayCapNhat = don.thoiDiemVaoTrangThai;
  }

  /** Gắn dữ liệu tra cứu và kết quả kiểm tra trước vào một hồ sơ. */
  private gan(don: DonDangKy): HoSoXetDuyet {
    const d = db();
    const sv = d.sinhVien.find((s) => s.maSo === don.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const dot = d.dotDangKy.find((x) => x.maDot === don.maDot);
    const giuong = don.maGiuong ? d.giuong.find((g) => g.maGiuong === don.maGiuong) : undefined;
    const phong = giuong ? d.phong.find((p) => p.maSo === giuong.maPhong) : undefined;
    const loai = phong ? d.loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;
    const nhom = sv?.maNhomUuTien
      ? d.nhomUuTien.find((n) => n.maSo === sv.maNhomUuTien)
      : undefined;

    const loiDuyet = kiemTraDuyet(don);

    return {
      ...deepClone(don),
      hoTenSinhVien: sv?.hoTen ?? '—',
      gioiTinh: sv?.gioiTinh ?? '',
      tenLop: lop?.ten ?? sv?.maLop ?? '',
      tenDot: dot?.tenDot ?? don.maDot,
      maPhong: phong?.maSo,
      tenPhong: phong?.ten,
      tenLoaiPhong: loai?.tenLoai,
      tenNhomUuTien: nhom?.ten,
      trangThaiHienThi: tinhTrangThaiHoSo(don, CAU_HINH.HAN_TU_HUY_DON_NGAY),
      soNgayCho: Math.floor(
        (Date.now() - new Date(don.thoiDiemVaoTrangThai).getTime()) / 86_400_000,
      ),
      duyetDuoc: loiDuyet === null,
      lyDoKhongDuyet: loiDuyet?.message,
    };
  }

  /* ─────────────── Đọc ─────────────── */

  /**
   * Hàng đợi xét duyệt.
   *
   * BR-04: mặc định sắp theo điểm ưu tiên GIẢM DẦN, đồng điểm thì hồ sơ nộp
   * sớm hơn đứng trước. Đây là thứ tự nghiệp vụ bắt buộc chứ không phải tiện
   * ích giao diện, nên nó nằm ở service — người dùng đổi cột sắp xếp thì mới
   * ghi đè.
   */
  async danhSach(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<HoSoXetDuyet>> {
    await delay(DO_TRE_MS);
    const { timKiem, boLoc, sapXepTheo, chieuSapXep = 'asc', trang = 1, soDong = 10 } = thamSo;

    let ds = db().donDangKy
      // Hồ sơ "Nháp" là phiên giữ chỗ dở dang của sinh viên, chưa nộp -> không vào hàng đợi
      .filter((d) => d.trangThai !== 'NHAP')
      .map((d) => this.gan(d));

    if (timKiem?.trim()) {
      ds = ds.filter((h) =>
        khopTimKiem(h.maDon, timKiem) || khopTimKiem(h.maSinhVien, timKiem)
        || khopTimKiem(h.hoTenSinhVien, timKiem) || khopTimKiem(h.maGiuong, timKiem)
        || khopTimKiem(h.maPhong, timKiem));
    }

    if (boLoc) {
      for (const [truong, giaTri] of Object.entries(boLoc)) {
        if (giaTri === undefined || giaTri === '' || giaTri === 'ALL') continue;
        ds = ds.filter((h) => (h as unknown as Record<string, unknown>)[truong] === giaTri);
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
      ds.sort((a, b) =>
        b.diemUuTien - a.diemUuTien
        || (a.thoiGianNop ?? '').localeCompare(b.thoiGianNop ?? ''));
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

  async chiTiet(maDon: string): Promise<HoSoChiTiet | null> {
    await delay(DO_TRE_MS / 2);
    const d = db();
    const don = d.donDangKy.find((x) => x.maDon === maDon);
    if (!don) return null;

    const co = this.gan(don);
    const sv = d.sinhVien.find((s) => s.maSo === don.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const nganh = lop ? d.nganh.find((n) => n.maSo === lop.maNganh) : undefined;
    const khoa = lop ? d.khoaHoc.find((k) => k.maSo === lop.maKhoaHoc) : undefined;
    const dvdt = nganh ? d.donViDaoTao.find((x) => x.maSo === nganh.maDonViDaoTao) : undefined;
    const giuong = don.maGiuong ? d.giuong.find((g) => g.maGiuong === don.maGiuong) : undefined;
    const phong = giuong ? d.phong.find((p) => p.maSo === giuong.maPhong) : undefined;
    const loai = phong ? d.loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;
    const day = phong ? d.dayNha.find((x) => x.maSo === phong.maDayNha) : undefined;
    const khu = day ? d.khuKtx.find((x) => x.maSo === day.maKhuKtx) : undefined;
    const nhom = sv?.maNhomUuTien
      ? d.nhomUuTien.find((n) => n.maSo === sv.maNhomUuTien)
      : undefined;

    return {
      ...co,
      sinhVien: {
        maSo: sv?.maSo ?? don.maSinhVien,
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
      phong: phong && {
        maSo: phong.maSo,
        ten: phong.ten,
        tenLoaiPhong: loai?.tenLoai ?? '',
        tenDayNha: day?.ten ?? '',
        tenKhuKtx: khu?.ten ?? '',
        tang: phong.tang,
        sucChua: phong.sucChua,
        gioiTinhPhucVu: phong.gioiTinhPhucVu,
      },
      giuong: giuong && {
        maGiuong: giuong.maGiuong,
        stt: giuong.stt,
        trangThai: giuong.trangThai,
        hanGiuCho: giuong.hanGiuCho,
      },
      uuTien: nhom && {
        maSo: nhom.maSo, ten: nhom.ten, diem: nhom.diem, tyLeMienGiam: nhom.tyLeMienGiam,
      },
      lichSu: await nhatKyService.theoDoiTuong('DonDangKy', maDon),
    };
  }

  async thongKe() {
    await delay(120);
    const ds = db().donDangKy.filter((d) => d.trangThai !== 'NHAP');
    const hienThi = (d: DonDangKy) => tinhTrangThaiHoSo(d, CAU_HINH.HAN_TU_HUY_DON_NGAY);
    const dem = (tt: TrangThaiHoSoHienThi) => ds.filter((d) => hienThi(d) === tt).length;

    return {
      tongSo: ds.length,
      choDuyet: dem('CHO_DUYET'),
      yeuCauBoSung: dem('YEU_CAU_BO_SUNG'),
      hetHan: dem('HET_HAN'),
      daDuyet: ds.filter((d) => d.trangThai === 'DA_DUYET' || d.trangThai === 'DA_CAP_GIUONG').length,
      tuChoi: ds.filter((d) => d.trangThai === 'BI_TU_CHOI').length,
    };
  }

  /* ─────────────── Ghi: ba quyết định ─────────────── */

  /**
   * DUYỆT: hồ sơ được chấp nhận và sinh viên chính thức có chỗ.
   *
   * Bốn thay đổi phải xảy ra CÙNG NHAU, nếu không dữ liệu sẽ mâu thuẫn:
   *   hồ sơ → Đã cấp giường · giường → Đã cấp · sinh bản ghi Xếp phòng · ghi nhật ký
   * Toàn bộ kiểm tra chạy TRƯỚC khi chạm vào dữ liệu, nên không có đường nào
   * dừng lại giữa chừng để lại trạng thái dở dang.
   */
  async duyet(t: ThamSoXuLy): Promise<DonDangKy> {
    await delay(DO_TRE_MS);
    const don = timDon(t.maDon);
    const nd = this.nguoiDung(t.maNguoiXuLy);

    const loiQuyen = kiemTraThamQuyen(don, t.maNguoiXuLy);
    if (loiQuyen) throw loiQuyen;
    const loi = kiemTraDuyet(don);
    if (loi) throw loi;

    const trangThaiTruoc = don.trangThai;
    const bayGio = new Date().toISOString();

    // BR-05: đi trọn chuỗi, không nhảy cóc
    this.chuyenTrangThai(don, 'DA_DUYET');
    this.chuyenTrangThai(don, 'DA_CAP_GIUONG');
    don.maNguoiXuLy = t.maNguoiXuLy;
    don.thoiDiemXuLy = bayGio;
    // BR-04: điểm đã được hậu kiểm khi duyệt, không còn là tạm tính
    don.laDiemTamTinh = false;

    // Giường chuyển sang "Đã cấp" — cố định, không còn hạn giữ
    const giuong = db().giuong.find((g) => g.maGiuong === don.maGiuong)!;
    giuong.trangThai = 'DA_CAP';
    giuong.hanGiuCho = undefined;
    giuong.ngayCapNhat = bayGio;

    const bangXp = db().xepPhong;
    const xp: XepPhong = {
      maXepPhong: `XP-${new Date().getFullYear()}-${String(bangXp.length + 1).padStart(5, '0')}`,
      maSinhVien: don.maSinhVien,
      maGiuong: giuong.maGiuong,
      maHocKy: db().dotDangKy.find((x) => x.maDot === don.maDot)?.maHocKy ?? '',
      maDon: don.maDon,
      ngayVao: bayGio,
      /*
       * Duyệt xong sinh viên MỚI CÓ CHỖ, chưa phải đã ở.
       * Việc nhận phòng thực tế do nhan-tra-phong.service.ts xử lý (P3 Bước 4).
       */
      trangThai: 'CHO_NHAN_PHONG',
      ngayTao: bayGio,
      ngayCapNhat: bayGio,
    };
    bangXp.push(xp);

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'DUYET',
      loaiDoiTuong: 'DonDangKy',
      maDoiTuong: don.maDon,
      giaTriTruoc: trangThaiTruoc,
      giaTriSau: don.trangThai,
      lyDo: t.ghiChu,
    });

    luuDb();
    return deepClone(don);
  }

  /** TỪ CHỐI: hồ sơ bị loại, giường lập tức trở về quỹ chung (BR-02). */
  async tuChoi(t: ThamSoXuLy & { lyDo: string }): Promise<DonDangKy> {
    await delay(DO_TRE_MS);
    const don = timDon(t.maDon);
    const nd = this.nguoiDung(t.maNguoiXuLy);

    const loiQuyen = kiemTraThamQuyen(don, t.maNguoiXuLy);
    if (loiQuyen) throw loiQuyen;
    const loi = kiemTraTuChoi(don, t.lyDo);
    if (loi) throw loi;

    const trangThaiTruoc = don.trangThai;
    const maGiuongCu = don.maGiuong;

    this.chuyenTrangThai(don, 'BI_TU_CHOI');
    don.maNguoiXuLy = t.maNguoiXuLy;
    don.thoiDiemXuLy = new Date().toISOString();
    don.lyDoTuChoi = t.lyDo.trim();
    // Đơn bị từ chối không giữ giường nữa — bất biến đã neo từ dữ liệu mẫu
    don.maGiuong = undefined;

    if (maGiuongCu) giuChoService.giaiPhong(maGiuongCu);

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'TU_CHOI',
      loaiDoiTuong: 'DonDangKy',
      maDoiTuong: don.maDon,
      giaTriTruoc: trangThaiTruoc,
      giaTriSau: don.trangThai,
      lyDo: don.lyDoTuChoi,
    });

    luuDb();
    return deepClone(don);
  }

  /**
   * YÊU CẦU BỔ SUNG: trả hồ sơ về cho sinh viên nhưng VẪN GIỮ GIƯỜNG.
   *
   * Quyết định này đã chốt từ trước và dữ liệu mẫu neo theo nó. Lý do: sinh viên
   * bị thiếu giấy tờ không nên mất luôn chỗ đã chọn — nếu thả giường ra, người
   * khác lấy mất thì việc bổ sung trở nên vô nghĩa.
   *
   * Không cần đụng tới giường: hồ sơ ở "Chờ duyệt" luôn có giường ở trạng thái
   * "Tạm giữ – chờ duyệt", tức đã hết đếm ngược và nằm ngoài tầm bộ quét thu hồi.
   */
  async yeuCauBoSung(
    t: ThamSoXuLy & { noiDung: string; hanBoSung: string },
  ): Promise<DonDangKy> {
    await delay(DO_TRE_MS);
    const don = timDon(t.maDon);
    const nd = this.nguoiDung(t.maNguoiXuLy);

    const loiQuyen = kiemTraThamQuyen(don, t.maNguoiXuLy);
    if (loiQuyen) throw loiQuyen;
    const loi = kiemTraYeuCauBoSung(don, t.noiDung, t.hanBoSung);
    if (loi) throw loi;

    const trangThaiTruoc = don.trangThai;

    this.chuyenTrangThai(don, 'YEU_CAU_BO_SUNG');
    don.maNguoiXuLy = t.maNguoiXuLy;
    don.thoiDiemXuLy = new Date().toISOString();
    don.noiDungCanBoSung = t.noiDung.trim();
    don.hanBoSung = t.hanBoSung;

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'YEU_CAU_BO_SUNG',
      loaiDoiTuong: 'DonDangKy',
      maDoiTuong: don.maDon,
      giaTriTruoc: trangThaiTruoc,
      giaTriSau: don.trangThai,
      lyDo: don.noiDungCanBoSung,
    });

    luuDb();
    return deepClone(don);
  }

  /* ─────────────── Thao tác hàng loạt ─────────────── */

  /**
   * Xử lý nhiều hồ sơ trong một lượt.
   *
   * KHÔNG dừng ở hồ sơ lỗi đầu tiên: mỗi hồ sơ được xử lý độc lập và lỗi được
   * gom lại báo cáo. Với hàng đợi vài chục hồ sơ, dừng giữa chừng sẽ để lại một
   * phần đã duyệt, một phần chưa, mà người dùng không biết ranh giới ở đâu.
   */
  private async chayHangLoat(
    dsMaDon: string[],
    xuLy: (maDon: string) => Promise<unknown>,
  ): Promise<KetQuaHangLoat> {
    const kq: KetQuaHangLoat = { thanhCong: [], thatBai: [] };

    for (const maDon of dsMaDon) {
      try {
        await xuLy(maDon);
        kq.thanhCong.push(maDon);
      } catch (e) {
        kq.thatBai.push({
          maDon,
          ma: e instanceof LoiNghiepVu ? e.ma : 'LOI_KHONG_XAC_DINH',
          lyDo: e instanceof Error ? e.message : String(e),
        });
      }
    }
    return kq;
  }

  async duyetHangLoat(dsMaDon: string[], maNguoiXuLy: string, ghiChu?: string) {
    return this.chayHangLoat(dsMaDon, (maDon) => this.duyet({ maDon, maNguoiXuLy, ghiChu }));
  }

  async tuChoiHangLoat(dsMaDon: string[], maNguoiXuLy: string, lyDo: string) {
    return this.chayHangLoat(dsMaDon, (maDon) => this.tuChoi({ maDon, maNguoiXuLy, lyDo }));
  }

  /* ─────────────── Xếp phòng ─────────────── */

  /**
   * Bản ghi xếp phòng đang hiệu lực của một sinh viên.
   * Gồm cả "Chờ nhận phòng": giường đã được giữ cho họ dù chưa tới nhận.
   */
  async xepPhongCuaSinhVien(maSinhVien: string): Promise<XepPhong | null> {
    await delay(120);
    // Lấy bản ghi MỚI NHẤT: sau một lần chuyển phòng, sinh viên có nhiều bản ghi
    // và chỉ bản mới nhất mới phản ánh chỗ ở hiện tại
    const ds = db().xepPhong
      .filter((x) => x.maSinhVien === maSinhVien
        && TRANG_THAI_XEP_PHONG_CON_HIEU_LUC.includes(x.trangThai))
      .sort((a, b) => b.ngayVao.localeCompare(a.ngayVao));
    return ds[0] ? deepClone(ds[0]) : null;
  }
}

export const xetDuyetService = new XetDuyetMockService();
