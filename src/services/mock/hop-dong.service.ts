/**
 * SERVICE HỢP ĐỒNG LƯU TRÚ (contractService) — P4.1, thực thi UC-23.
 *
 * ⚠️ QUY TẮC KIẾN TRÚC BẮT BUỘC (ADR-001):
 *   `HopDong.maPhong` là ẢNH CHỤP phòng tại thời điểm ký, KHÔNG BAO GIỜ đổi.
 *   Phòng hiện tại là trường TÍNH TOÁN, đọc từ bản ghi XepPhong còn hiệu lực.
 *   Service này TUYỆT ĐỐI không cập nhật `maPhong` khi sinh viên chuyển phòng —
 *   làm vậy là tạo nguồn sự thật thứ hai, đúng thứ ADR-001 cấm.
 *
 * Quy tắc được thực thi:
 *   UC-23 G1  Mỗi sinh viên tối đa một hợp đồng còn hiệu lực
 *   UC-23 G2  NgayKy ≤ NgayBatDau ≤ NgayKetThuc
 *   UC-23 G3  Chỉ xóa được bản dự thảo; đã kích hoạt thì phải thanh lý
 *   UC-23 G4  Thanh lý bắt buộc có lý do, ghi vào GhiChu và nhật ký
 *   BR-09     Mọi thay đổi trạng thái ghi nhật ký kiểm toán
 *
 * "Sắp hết hạn" và "Đã hết hạn" KHÔNG được lưu — chúng do tinhTrangThaiHopDong()
 * suy ra khi đọc. Kiểu TrangThaiHopDong chỉ có ba giá trị nên TypeScript chặn
 * ngay lúc biên dịch nếu có người cố lưu chúng.
 */

import { CAU_HINH } from '@/config/constants';
import { laChuyenTrangThaiHopDongHopLe, tinhTrangThaiHopDong } from '@/config/enums';
import type { TrangThaiHopDong, TrangThaiHopDongHienThi } from '@/config/enums';
import { delay, deepClone, khopTimKiem } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type { HopDong, KetQuaPhanTrang, NhatKyKiemToan, ThamSoTruyVan } from '@/types';
import { nhatKyService } from './nhat-ky.service';
import {
  kiemTraDuDieuKienKyHopDong, kiemTraKichHoat, kiemTraMocThoiGian, kiemTraSua,
  kiemTraThanhLy, kiemTraTrungHopDong, kiemTraXoa, timHopDong,
} from './hop-dong.validator';

const DO_TRE_MS = 220;

/* ═══════════════════════ Kiểu dữ liệu trả về cho UI ═══════════════════════ */

export interface HopDongCoThongTin extends HopDong {
  hoTenSinhVien: string;
  maSinhVienHienThi: string;
  tenLop: string;
  /** Tên phòng LÚC KÝ — đi kèm maPhong để nhãn trên UI không mập mờ. */
  tenPhongLucKy: string;
  tenLoaiPhongLucKy: string;

  /**
   * PHÒNG HIỆN TẠI — trường TÍNH TOÁN (ADR-001).
   * Đọc từ XepPhong còn hiệu lực, null nếu sinh viên không còn lưu trú.
   */
  phongHienTai: string | null;
  giuongHienTai: string | null;
  /** true khi sinh viên đã chuyển khỏi phòng ghi trên hợp đồng. */
  daChuyenPhong: boolean;

  trangThaiHienThi: TrangThaiHopDongHienThi;
  soNgayConLai: number;
  kichHoatDuoc: boolean;
  suaDuoc: boolean;
  xoaDuoc: boolean;
  thanhLyDuoc: boolean;
}

export interface HopDongChiTiet extends HopDongCoThongTin {
  sinhVien: {
    maSo: string; hoTen: string; cccd: string; ngaySinh: string;
    soDienThoai: string; email?: string; gioiTinh: string; trangThaiHocVu: string;
  };
  hocVu: { tenLop: string; tenNganh: string; tenKhoaHoc: string };
  /** Các bản ghi lưu trú thuộc hợp đồng này, cũ trước mới sau. */
  lichSuLuuTru: {
    maXepPhong: string; maGiuong: string; maPhong: string;
    ngayVao: string; ngayRa?: string; trangThai: string;
  }[];
  lichSu: NhatKyKiemToan[];
}

/** Sinh viên đủ điều kiện ký hợp đồng — nguồn cho ô gợi ý ở màn hình tạo. */
export interface UngVienKyHopDong {
  maSinhVien: string;
  hoTen: string;
  tenLop: string;
  maXepPhong: string;
  maGiuong: string;
  maPhong: string;
  tenPhong: string;
  tenLoaiPhong: string;
  maDon: string;
  maHocKy: string;
  /** Gợi ý mặc định theo học kỳ — UC-23 bước 2. */
  ngayBatDauGoiY: string;
  ngayKetThucGoiY: string;
}

export interface ThamSoTaoHopDong {
  maSinhVien: string;
  ngayKy: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  ghiChu?: string;
  /** Mã NGƯỜI DÙNG thực hiện. */
  maNguoiThucHien: string;
}

/* ═══════════════════════ Service ═══════════════════════ */

export class HopDongMockService {
  private nguoiDung(ma: string) {
    const nd = db().nguoiDung.find((u) => u.maSo === ma);
    if (!nd) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy người dùng ${ma}.`);
    return nd;
  }

  /** BR-05 tinh thần: mọi thay đổi trạng thái đều đi qua đây. */
  private chuyenTrangThai(hd: HopDong, den: TrangThaiHopDong): void {
    if (!laChuyenTrangThaiHopDongHopLe(hd.trangThai, den)) {
      throw new LoiNghiepVu(
        'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
        `Không thể chuyển hợp đồng từ "${hd.trangThai}" sang "${den}".`,
        { tu: hd.trangThai, den },
      );
    }
    hd.trangThai = den;
    hd.ngayCapNhat = new Date().toISOString();
  }

  /**
   * ADR-001 — tra phòng hiện tại của sinh viên.
   *
   * Lấy bản ghi lưu trú MỚI NHẤT còn hiệu lực. Phải sắp xếp chứ không dùng find()
   * vì dữ liệu mẫu có sinh viên mang nhiều bản ghi cùng lúc (TD-05); sau một lần
   * chuyển phòng thì chỉ bản mới nhất phản ánh chỗ ở thật.
   */
  private luuTruHienTaiCuaSinhVien(maSinhVien: string) {
    return db().xepPhong
      .filter((x) => x.maSinhVien === maSinhVien
        && (x.trangThai === 'DANG_O' || x.trangThai === 'CHO_NHAN_PHONG'))
      .sort((a, b) => b.ngayVao.localeCompare(a.ngayVao))[0];
  }

  private gan(hd: HopDong): HopDongCoThongTin {
    const d = db();
    const sv = d.sinhVien.find((s) => s.maSo === hd.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const phongLucKy = d.phong.find((p) => p.maSo === hd.maPhong);
    const loaiLucKy = phongLucKy
      ? d.loaiPhong.find((l) => l.maSo === phongLucKy.maLoaiPhong)
      : undefined;

    const luuTru = this.luuTruHienTaiCuaSinhVien(hd.maSinhVien);
    const giuongHienTai = luuTru
      ? d.giuong.find((g) => g.maGiuong === luuTru.maGiuong)
      : undefined;
    const phongHienTai = giuongHienTai?.maPhong ?? null;

    const trangThaiHienThi = tinhTrangThaiHopDong(hd, CAU_HINH.NGUONG_SAP_HET_HAN_NGAY);
    const soNgayConLai = Math.ceil(
      (new Date(hd.ngayKetThuc).getTime() - Date.now()) / 86_400_000,
    );

    return {
      ...deepClone(hd),
      hoTenSinhVien: sv?.hoTen ?? '—',
      maSinhVienHienThi: hd.maSinhVien,
      tenLop: lop?.ten ?? sv?.maLop ?? '',
      tenPhongLucKy: phongLucKy?.ten ?? '',
      tenLoaiPhongLucKy: loaiLucKy?.tenLoai ?? '',

      phongHienTai,
      giuongHienTai: luuTru?.maGiuong ?? null,
      // So sánh với ảnh chụp lúc ký — đây là chỗ giá trị của ADR-001 lộ ra
      daChuyenPhong: Boolean(phongHienTai) && phongHienTai !== hd.maPhong,

      trangThaiHienThi,
      soNgayConLai,
      kichHoatDuoc: kiemTraKichHoat(hd) === null,
      suaDuoc: kiemTraSua(hd) === null,
      xoaDuoc: kiemTraXoa(hd) === null,
      thanhLyDuoc: laChuyenTrangThaiHopDongHopLe(hd.trangThai, 'DA_THANH_LY'),
    };
  }

  /* ─────────────── Đọc ─────────────── */

  async danhSach(thamSo: ThamSoTruyVan = {}): Promise<KetQuaPhanTrang<HopDongCoThongTin>> {
    await delay(DO_TRE_MS);
    const { timKiem, boLoc, sapXepTheo, chieuSapXep = 'asc', trang = 1, soDong = 20 } = thamSo;

    let ds = db().hopDong.map((h) => this.gan(h));

    if (timKiem?.trim()) {
      ds = ds.filter((h) =>
        khopTimKiem(h.maHopDong, timKiem) || khopTimKiem(h.maSinhVien, timKiem)
        || khopTimKiem(h.hoTenSinhVien, timKiem) || khopTimKiem(h.maPhong, timKiem));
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
      /*
       * Mặc định đẩy việc CẦN LÀM lên đầu: dự thảo chờ kích hoạt trước, rồi tới
       * hợp đồng sắp hết hạn. Danh sách này là công cụ vận hành, không phải sổ lưu.
       */
      const uuTien: Record<TrangThaiHopDongHienThi, number> = {
        DU_THAO: 0, SAP_HET_HAN: 1, DA_HET_HAN: 2, DANG_HIEU_LUC: 3, DA_THANH_LY: 4,
      };
      ds.sort((a, b) =>
        uuTien[a.trangThaiHienThi] - uuTien[b.trangThaiHienThi]
        || a.soNgayConLai - b.soNgayConLai);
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

  async chiTiet(maHopDong: string): Promise<HopDongChiTiet | null> {
    await delay(DO_TRE_MS / 2);
    const d = db();
    const hd = d.hopDong.find((x) => x.maHopDong === maHopDong);
    if (!hd) return null;

    const co = this.gan(hd);
    const sv = d.sinhVien.find((s) => s.maSo === hd.maSinhVien);
    const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
    const nganh = lop ? d.nganh.find((n) => n.maSo === lop.maNganh) : undefined;
    const khoa = lop ? d.khoaHoc.find((k) => k.maSo === lop.maKhoaHoc) : undefined;

    return {
      ...co,
      sinhVien: {
        maSo: sv?.maSo ?? hd.maSinhVien,
        hoTen: sv?.hoTen ?? '—',
        cccd: sv?.cccd ?? '',
        ngaySinh: sv?.ngaySinh ?? '',
        soDienThoai: sv?.soDienThoai ?? '',
        email: sv?.email,
        gioiTinh: sv?.gioiTinh ?? '',
        trangThaiHocVu: sv?.trangThaiHocVu ?? '',
      },
      hocVu: {
        tenLop: lop?.ten ?? '',
        tenNganh: nganh?.ten ?? '',
        tenKhoaHoc: khoa?.ten ?? '',
      },
      // Một hợp đồng bao NHIỀU bản ghi lưu trú (CDM v2 §3.12)
      lichSuLuuTru: d.xepPhong
        .filter((x) => x.maHopDong === maHopDong)
        .sort((a, b) => a.ngayVao.localeCompare(b.ngayVao))
        .map((x) => ({
          maXepPhong: x.maXepPhong,
          maGiuong: x.maGiuong,
          maPhong: d.giuong.find((g) => g.maGiuong === x.maGiuong)?.maPhong ?? '',
          ngayVao: x.ngayVao,
          ngayRa: x.ngayRa,
          trangThai: x.trangThai,
        })),
      lichSu: await nhatKyService.theoDoiTuong('HopDong', maHopDong),
    };
  }

  /**
   * UC-23 bước 1 — sinh viên đã được cấp giường nhưng chưa có hợp đồng còn hiệu lực.
   *
   * Trả kèm sẵn `maPhong`, `maGiuongBanDau`, `maDon` và mốc thời gian gợi ý theo
   * học kỳ, để màn hình tạo chỉ việc điền vào form (UC-23 bước 2).
   */
  async ungVienKyHopDong(): Promise<UngVienKyHopDong[]> {
    await delay(DO_TRE_MS);
    const d = db();

    const daCoHopDong = new Set(
      d.hopDong
        .filter((h) => h.trangThai === 'DU_THAO' || h.trangThai === 'DANG_HIEU_LUC')
        .map((h) => h.maSinhVien),
    );

    // Mỗi sinh viên chỉ lấy MỘT bản ghi lưu trú mới nhất (TD-05)
    const theoSinhVien = new Map<string, (typeof d.xepPhong)[number]>();
    for (const x of d.xepPhong) {
      if (x.trangThai !== 'DANG_O' && x.trangThai !== 'CHO_NHAN_PHONG') continue;
      if (daCoHopDong.has(x.maSinhVien)) continue;
      const cu = theoSinhVien.get(x.maSinhVien);
      if (!cu || x.ngayVao > cu.ngayVao) theoSinhVien.set(x.maSinhVien, x);
    }

    return [...theoSinhVien.values()]
      .map((x) => {
        const sv = d.sinhVien.find((s) => s.maSo === x.maSinhVien);
        const lop = sv ? d.lop.find((l) => l.maSo === sv.maLop) : undefined;
        const giuong = d.giuong.find((g) => g.maGiuong === x.maGiuong);
        const phong = giuong ? d.phong.find((p) => p.maSo === giuong.maPhong) : undefined;
        const loai = phong ? d.loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;
        const hocKy = d.hocKy.find((h) => h.maSo === x.maHocKy);

        return {
          maSinhVien: x.maSinhVien,
          hoTen: sv?.hoTen ?? '—',
          tenLop: lop?.ten ?? '',
          maXepPhong: x.maXepPhong,
          maGiuong: x.maGiuong,
          maPhong: phong?.maSo ?? '',
          tenPhong: phong?.ten ?? '',
          tenLoaiPhong: loai?.tenLoai ?? '',
          maDon: x.maDon,
          maHocKy: x.maHocKy,
          ngayBatDauGoiY: hocKy?.ngayBatDau ?? x.ngayVao.slice(0, 10),
          ngayKetThucGoiY: hocKy?.ngayKetThuc ?? '',
        };
      })
      .sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi'));
  }

  async thongKe() {
    await delay(120);
    const ds = db().hopDong;
    const hienThi = (h: HopDong) => tinhTrangThaiHopDong(h, CAU_HINH.NGUONG_SAP_HET_HAN_NGAY);
    const dem = (tt: TrangThaiHopDongHienThi) => ds.filter((h) => hienThi(h) === tt).length;

    return {
      tongSo: ds.length,
      duThao: dem('DU_THAO'),
      dangHieuLuc: dem('DANG_HIEU_LUC'),
      sapHetHan: dem('SAP_HET_HAN'),
      daHetHan: dem('DA_HET_HAN'),
      daThanhLy: dem('DA_THANH_LY'),
    };
  }

  /** Hợp đồng của một sinh viên, mới trước cũ sau — cho màn hình "Hợp đồng của tôi". */
  async cuaSinhVien(maSinhVien: string): Promise<HopDongCoThongTin[]> {
    await delay(DO_TRE_MS / 2);
    return db().hopDong
      .filter((h) => h.maSinhVien === maSinhVien)
      .sort((a, b) => b.ngayBatDau.localeCompare(a.ngayBatDau))
      .map((h) => this.gan(h));
  }

  /**
   * Chi tiết hợp đồng dành cho SINH VIÊN — có kiểm tra quyền sở hữu.
   *
   * Trả null khi hợp đồng không thuộc về sinh viên đang hỏi, thay vì để màn hình
   * tự lọc sau khi đã nhận dữ liệu. Quyền đọc là quy tắc nghiệp vụ nên phải nằm
   * ở tầng dịch vụ; nếu để UI lọc thì chỉ cần một màn hình quên là lộ dữ liệu.
   *
   * `lichSu` giữ nguyên toàn bộ mốc của chính hợp đồng này: cả ba hành động
   * (tạo · kích hoạt · thanh lý) đều là sự kiện trên hợp đồng của chính sinh viên
   * nên họ có quyền biết ai xử lý và lúc nào — đó là tinh thần minh bạch của BR-09.
   */
  async chiTietChoSinhVien(
    maHopDong: string,
    maSinhVien: string,
  ): Promise<HopDongChiTiet | null> {
    const hd = db().hopDong.find((x) => x.maHopDong === maHopDong);
    if (!hd || hd.maSinhVien !== maSinhVien) {
      await delay(DO_TRE_MS / 2);
      return null;
    }
    return this.chiTiet(maHopDong);
  }

  /* ─────────────── Ghi ─────────────── */

  /**
   * UC-23 bước 3 — tạo hợp đồng ở trạng thái Dự thảo.
   *
   * `maPhong`, `maGiuongBanDau`, `maDon` được lấy TỰ ĐỘNG từ bản ghi lưu trú hiện
   * tại, không nhận từ tham số. Người dùng không nhập tay được ba trường này nên
   * chúng không thể lệch khỏi thực tế tại thời điểm ký.
   */
  async taoMoi(t: ThamSoTaoHopDong): Promise<HopDong> {
    await delay(DO_TRE_MS);
    const nd = this.nguoiDung(t.maNguoiThucHien);

    const loiDieuKien = kiemTraDuDieuKienKyHopDong(t.maSinhVien);
    if (loiDieuKien) throw loiDieuKien;
    const loiTrung = kiemTraTrungHopDong(t.maSinhVien);
    if (loiTrung) throw loiTrung;
    const loiThoiGian = kiemTraMocThoiGian(t);
    if (loiThoiGian) throw loiThoiGian;

    const luuTru = this.luuTruHienTaiCuaSinhVien(t.maSinhVien)!;
    const giuong = db().giuong.find((g) => g.maGiuong === luuTru.maGiuong);

    const nam = new Date().getFullYear();
    const tienTo = `HD-${nam}-`;
    const sttCuoi = db().hopDong
      .filter((h) => h.maHopDong.startsWith(tienTo))
      .reduce((max, h) => Math.max(max, Number(h.maHopDong.slice(tienTo.length)) || 0), 0);

    const bayGio = new Date().toISOString();
    const hd: HopDong = {
      maHopDong: `${tienTo}${String(sttCuoi + 1).padStart(5, '0')}`,
      maSinhVien: t.maSinhVien,
      // ADR-001: ảnh chụp lúc ký, không bao giờ cập nhật lại
      maPhong: giuong?.maPhong ?? '',
      ngayBatDau: t.ngayBatDau,
      ngayKetThuc: t.ngayKetThuc,
      ngayKy: t.ngayKy,
      trangThai: 'DU_THAO',
      ghiChu: t.ghiChu?.trim() || undefined,
      maDon: luuTru.maDon,
      maGiuongBanDau: luuTru.maGiuong,
      ngayTao: bayGio,
      ngayCapNhat: bayGio,
    };
    db().hopDong.push(hd);

    // Nối bản ghi lưu trú vào hợp đồng — chiều đúng để tra phòng hiện tại (ADR-001)
    luuTru.maHopDong = hd.maHopDong;
    luuTru.ngayCapNhat = bayGio;

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'TAO_HOP_DONG',
      loaiDoiTuong: 'HopDong',
      maDoiTuong: hd.maHopDong,
      giaTriSau: hd.trangThai,
      lyDo: hd.ghiChu,
    });

    luuDb();
    return deepClone(hd);
  }

  /** Sửa bản dự thảo. Không cho đụng `maPhong`/`maGiuongBanDau`/`maDon` (ADR-001). */
  async capNhat(
    maHopDong: string,
    duLieu: { ngayKy?: string; ngayBatDau?: string; ngayKetThuc?: string; ghiChu?: string },
  ): Promise<HopDong> {
    await delay(DO_TRE_MS);
    const hd = timHopDong(maHopDong);

    const loiSua = kiemTraSua(hd);
    if (loiSua) throw loiSua;

    const sauKhiSua = {
      ngayKy: duLieu.ngayKy ?? hd.ngayKy,
      ngayBatDau: duLieu.ngayBatDau ?? hd.ngayBatDau,
      ngayKetThuc: duLieu.ngayKetThuc ?? hd.ngayKetThuc,
    };
    const loiThoiGian = kiemTraMocThoiGian(sauKhiSua);
    if (loiThoiGian) throw loiThoiGian;

    Object.assign(hd, sauKhiSua);
    if (duLieu.ghiChu !== undefined) hd.ghiChu = duLieu.ghiChu.trim() || undefined;
    hd.ngayCapNhat = new Date().toISOString();

    luuDb();
    return deepClone(hd);
  }

  /** UC-23 bước 4 — Dự thảo → Đang hiệu lực. */
  async kichHoat(maHopDong: string, maNguoiThucHien: string): Promise<HopDong> {
    await delay(DO_TRE_MS);
    const hd = timHopDong(maHopDong);
    const nd = this.nguoiDung(maNguoiThucHien);

    const loi = kiemTraKichHoat(hd);
    if (loi) throw loi;

    const truoc = hd.trangThai;
    this.chuyenTrangThai(hd, 'DANG_HIEU_LUC');

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'KICH_HOAT_HOP_DONG',
      loaiDoiTuong: 'HopDong',
      maDoiTuong: hd.maHopDong,
      giaTriTruoc: truoc,
      giaTriSau: hd.trangThai,
    });

    luuDb();
    return deepClone(hd);
  }

  /** UC-23 G4 — thanh lý sớm, lý do ghi vào GhiChu và nhật ký. */
  async thanhLy(maHopDong: string, maNguoiThucHien: string, lyDo: string): Promise<HopDong> {
    await delay(DO_TRE_MS);
    const hd = timHopDong(maHopDong);
    const nd = this.nguoiDung(maNguoiThucHien);

    const loi = kiemTraThanhLy(hd, lyDo);
    if (loi) throw loi;

    const truoc = hd.trangThai;
    this.chuyenTrangThai(hd, 'DA_THANH_LY');
    const ghi = `[Thanh lý ${new Date().toLocaleDateString('vi-VN')}] ${lyDo.trim()}`;
    hd.ghiChu = hd.ghiChu ? `${hd.ghiChu}\n${ghi}` : ghi;

    nhatKyService.ghi({
      maNguoiDung: nd.maSo,
      tenNguoiDung: nd.hoTen,
      hanhDong: 'THANH_LY_HOP_DONG',
      loaiDoiTuong: 'HopDong',
      maDoiTuong: hd.maHopDong,
      giaTriTruoc: truoc,
      giaTriSau: hd.trangThai,
      lyDo: lyDo.trim(),
    });

    luuDb();
    return deepClone(hd);
  }

  /** UC-23 G3 — chỉ xóa được bản dự thảo. */
  async xoa(maHopDong: string): Promise<void> {
    await delay(DO_TRE_MS);
    const hd = timHopDong(maHopDong);

    const loi = kiemTraXoa(hd);
    if (loi) throw loi;

    // Gỡ liên kết trên các bản ghi lưu trú trước khi xóa, tránh để lại tham chiếu treo
    for (const x of db().xepPhong) {
      if (x.maHopDong === maHopDong) x.maHopDong = undefined;
    }

    const bang = db().hopDong;
    const i = bang.findIndex((h) => h.maHopDong === maHopDong);
    if (i !== -1) bang.splice(i, 1);

    luuDb();
  }
}

export const hopDongService = new HopDongMockService();
