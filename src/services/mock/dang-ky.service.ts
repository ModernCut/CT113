/**
 * SERVICE ĐĂNG KÝ KTX (registrationService) — P3 Bước 2.
 *
 * Đây là lớp ĐIỀU PHỐI của luồng đăng ký: nó sở hữu vòng đời HỒ SƠ và gọi
 * giu-cho.service.ts để tác động lên GIƯỜNG. Toàn bộ quy tắc nghiệp vụ nằm ở
 * đây, UI chỉ gọi phương thức và hiển thị kết quả.
 *
 * Quy tắc được thực thi:
 *   BR-00  Điều kiện tạo đơn: đang học · không bị "Buộc rời KTX" · chưa có đơn
 *          còn hiệu lực trong cùng đợt · phải có đợt đang nhận đơn
 *   BR-01  Phòng chọn được khi SoChoKhaDung > 0 VÀ đúng giới tính phục vụ.
 *          Số chỗ luôn tính lại tại thời điểm ghi, không tin số trên màn hình
 *   BR-02  Giữ chỗ 10 phút, mỗi sinh viên tối đa 1 giường
 *   BR-03  Đóng băng đơn giá tại thời điểm tạo đơn, làm tròn lệ phí
 *   BR-04  Điểm ưu tiên = 3 thành phần, chỉ tính qua tinhDiemUuTien()
 *   BR-05  Chuyển trạng thái đơn một chiều, luôn qua laChuyenTrangThaiHopLe()
 *
 * DỌN PHIÊN HẾT HẠN: không có server chạy nền nên bộ quét được gọi ở đầu mọi
 * thao tác đọc/ghi (lazy expiry). Nhờ vậy giường quá hạn của bất kỳ ai cũng
 * quay lại quỹ ngay lần đầu có người nhìn tới nó.
 */

import { CAU_HINH, sinhMaDon, tinhDiemUuTien, tinhTongLePhi } from '@/config/constants';
import {
  MUC_DO_KY_LUAT_CHAN_DANG_KY, TRANG_THAI_HOC_VU_DUOC_DANG_KY,
  dotDangNhanDon, laChuyenTrangThaiHopLe, tinhMucDoLapDay,
} from '@/config/enums';
import type { MucDoLapDay, TrangThaiDon } from '@/config/enums';
import { delay, deepClone, khopTimKiem } from '@/lib/utils';
import { db, luuDb } from '@/mock/db';
import { LoiNghiepVu } from '@/types';
import type {
  DonDangKy, DotDangKy, Giuong, KetQuaPhanTrang, LoaiPhong, PhongCoThongKe,
  SinhVien, ThamSoTruyVan,
} from '@/types';
import { giuChoService } from './giu-cho.service';
import { nhatKyService } from './nhat-ky.service';
import { tinhQuyCho } from './phong.service';

const DO_TRE_MS = 220;

/** Đơn còn hiệu lực trong một đợt — chặn sinh viên nộp đơn thứ hai (BR-00 điều kiện 3). */
const TRANG_THAI_DON_CON_HIEU_LUC: TrangThaiDon[] = [
  'NHAP', 'CHO_THANH_TOAN', 'CHO_DUYET', 'YEU_CAU_BO_SUNG', 'DA_DUYET', 'DA_CAP_GIUONG',
];

/**
 * Trạng thái sinh viên còn được tự hủy hồ sơ.
 *
 * Bám đúng BR-05: mọi trạng thái mà bảng chuyển tiếp cho phép đi tới "Đã hủy".
 * Bao gồm cả "Yêu cầu bổ sung" — sinh viên bị trả hồ sơ về mà không muốn theo
 * tiếp thì phải rút được ngay, không bắt họ nộp bổ sung rồi mới cho hủy.
 *
 * Từ "Đã duyệt" trở đi phải qua Ban quản lý vì đã phát sinh nghĩa vụ hoàn tiền (BR-07).
 */
const TRANG_THAI_DON_HUY_DUOC: TrangThaiDon[] = [
  'NHAP', 'CHO_THANH_TOAN', 'CHO_DUYET', 'YEU_CAU_BO_SUNG',
];

/* ═══════════════════════ Kiểu dữ liệu trả về cho UI ═══════════════════════ */

export interface DieuKienDangKy {
  /** Mã truy vết về bảng validation trong tài liệu đặc tả. */
  ma: string;
  nhan: string;
  dat: boolean;
  chiTiet?: string;
}

export interface KetQuaKiemTraDieuKien {
  duDieuKien: boolean;
  dieuKien: DieuKienDangKy[];
  /** Đợt sinh viên có thể nộp đơn ngay bây giờ, null nếu không có. */
  dot: DotDangKy | null;
}

export interface LoaiPhongKhaDung extends LoaiPhong {
  donGiaThang: number;
  soPhongPhuHop: number;
  soChoKhaDung: number;
}

export interface PhongChonDuoc extends PhongCoThongKe {
  tenLoaiPhong: string;
  tenDayNha: string;
  donGiaThang: number;
  mucDoLapDay: MucDoLapDay;
  chonDuoc: boolean;
  lyDoKhongChon?: string;
}

export interface GiuongChonDuoc extends Giuong {
  chonDuoc: boolean;
  /** Giường chính sinh viên đang đăng nhập đang giữ. */
  laCuaToi: boolean;
  lyDoKhongChon?: string;
}

/** Phiên giữ chỗ đang chạy — nguồn dữ liệu cho đồng hồ đếm ngược. */
export interface PhienGiuCho {
  maDon: string;
  maGiuong: string;
  maPhong: string;
  tenPhong: string;
  tenLoaiPhong: string;
  maDot: string;
  tenDot: string;
  hanGiuCho: string;
  msConLai: number;
  donGiaThang: number;
  soThang: number;
  tongLePhi: number;
}

export interface DonCuaToi extends DonDangKy {
  tenDot: string;
  maPhong?: string;
  tenPhong?: string;
  tenLoaiPhong?: string;
  /** Chỉ có giá trị khi đơn đang ở phiên giữ chỗ có đếm ngược. */
  hanGiuCho?: string;
  msConLai: number;
  /** Sinh viên còn được phép tự hủy đơn này không. */
  huyDuoc: boolean;
}

/* ═══════════════════════ Service ═══════════════════════ */

export class DangKyMockService {
  /* ─────────────── Tiện ích nội bộ ─────────────── */

  private timSinhVien(maSinhVien: string): SinhVien {
    const sv = db().sinhVien.find((s) => s.maSo === maSinhVien);
    if (!sv) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy sinh viên ${maSinhVien}.`);
    return sv;
  }

  private timDon(maDon: string): DonDangKy {
    const d = db().donDangKy.find((x) => x.maDon === maDon);
    if (!d) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy hồ sơ ${maDon}.`);
    return d;
  }

  /** BR-03: đơn giá của loại phòng đang hiệu lực tại một thời điểm. */
  private donGiaHienHanh(maLoaiPhong: string, thoiDiem: number = Date.now()): number {
    const g = db().giaPhong.find(
      (x) => x.maLoaiPhong === maLoaiPhong
        && new Date(x.ngayHieuLuc).getTime() <= thoiDiem
        && (!x.ngayHetHieuLuc || thoiDiem <= new Date(x.ngayHetHieuLuc).getTime()),
    );
    return g?.donGiaThang ?? 0;
  }

  /** Đợt đang nhận đơn tại thời điểm hiện tại (BR-00). */
  private dotDangMo(): DotDangKy | null {
    return db().dotDangKy.find((d) => dotDangNhanDon(d)) ?? null;
  }

  /** BR-05: mọi thay đổi trạng thái đơn đều đi qua đây. */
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

  /**
   * BỘ QUÉT PHIÊN HẾT HẠN (BR-02).
   * Trả giường về quỹ và xóa hồ sơ tạm đi kèm. Trả về số phiên đã dọn.
   */
  private quetHetHan(): number {
    const hetHan = giuChoService.dsHetHan();
    if (hetHan.length === 0) return 0;

    for (const g of hetHan) {
      const maDon = g.maDonGiuCho;
      giuChoService.giaiPhong(g.maGiuong);
      // Hồ sơ mới chỉ là bản nháp chưa nộp -> xóa hẳn, không để lại rác
      if (maDon) {
        const bang = db().donDangKy;
        const i = bang.findIndex((d) => d.maDon === maDon && d.trangThai === 'NHAP');
        if (i !== -1) bang.splice(i, 1);
      }
    }
    luuDb();
    return hetHan.length;
  }

  /** Dựng hồ sơ mới theo đúng công thức BR-03 và BR-04. */
  private dungDon(sv: SinhVien, dot: DotDangKy, maGiuong: string): DonDangKy {
    const hocKy = db().hocKy.find((h) => h.maSo === dot.maHocKy);
    if (!hocKy) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy học kỳ ${dot.maHocKy}.`);

    const maPhong = maGiuong.slice(0, maGiuong.lastIndexOf('-G'));
    const phong = db().phong.find((p) => p.maSo === maPhong);
    if (!phong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${maPhong}.`);

    const nhom = sv.maNhomUuTien
      ? db().nhomUuTien.find((n) => n.maSo === sv.maNhomUuTien)
      : undefined;

    // BR-04: ba thành phần điểm. Điểm khoảng cách địa lý do Ban quản lý hậu kiểm
    // nhập ở khâu xét duyệt (P3 bước 3) nên tại thời điểm nộp đơn để 0.
    const diem = {
      diemDoiTuongChinhSach: nhom?.diem ?? 0,
      diemKhoangCachDiaLy: 0,
      diemRenLuyen: Math.round(sv.diemRenLuyen / 10),
    };

    // BR-03: đóng băng giá tại thời điểm tạo đơn
    const donGia = this.donGiaHienHanh(phong.maLoaiPhong);
    const mienGiam = nhom
      ? (nhom.tyLeMienGiam > 0
          ? Math.round(donGia * hocKy.soThang * nhom.tyLeMienGiam)
          : nhom.soTienMienGiamCoDinh)
      : 0;
    const taiChinh = {
      donGiaPhongThangSnapshot: donGia,
      soThangCuaHocKy: hocKy.soThang,
      tienTheChanTaiSan: CAU_HINH.TIEN_THE_CHAN_TAI_SAN,
      mienGiam,
    };

    const nam = new Date().getFullYear();
    const tienTo = `DON-${nam}-`;
    const sttCuoi = db().donDangKy
      .filter((d) => d.maDon.startsWith(tienTo))
      .reduce((max, d) => Math.max(max, Number(d.maDon.slice(tienTo.length)) || 0), 0);

    const bayGio = new Date().toISOString();
    return {
      maDon: sinhMaDon(nam, sttCuoi + 1),
      maSinhVien: sv.maSo,
      maDot: dot.maDot,
      maGiuong,
      trangThai: 'NHAP',
      thoiDiemVaoTrangThai: bayGio,
      thoiGianNop: undefined,
      ...diem,
      diemUuTien: tinhDiemUuTien(diem),
      laDiemTamTinh: true,
      ...taiChinh,
      tongLePhi: tinhTongLePhi(taiChinh),
      ngayTao: bayGio,
      ngayCapNhat: bayGio,
    };
  }

  private nhanDot(maDot: string): string {
    return db().dotDangKy.find((d) => d.maDot === maDot)?.tenDot ?? maDot;
  }

  /* ─────────────── BR-00: điều kiện đăng ký ─────────────── */

  /**
   * BR-00 — NGUỒN SỰ THẬT DUY NHẤT về điều kiện đăng ký.
   *
   * Trả về TỪNG điều kiện kèm kết quả thay vì một cờ true/false, để màn hình
   * nói được chính xác sinh viên đang vướng ở đâu — đúng yêu cầu "hiển thị
   * đúng điều kiện bị vi phạm". Thao tác ghi gọi lại chính hàm này nên không
   * bao giờ có chuyện màn hình cho qua mà service lại chặn vì lệch luật.
   */
  private tinhDieuKien(maSinhVien: string): KetQuaKiemTraDieuKien {
    const sv = this.timSinhVien(maSinhVien);
    const dot = this.dotDangMo();
    const bayGio = Date.now();

    const kyLuatChan = db().kyLuat.find(
      (k) => k.maSinhVien === maSinhVien
        && MUC_DO_KY_LUAT_CHAN_DANG_KY.includes(k.mucDo)
        && new Date(k.ngayHieuLuc).getTime() <= bayGio
        && bayGio <= new Date(k.ngayHetHieuLuc).getTime(),
    );

    const donTrungDot = dot
      ? db().donDangKy.find(
          (d) => d.maSinhVien === maSinhVien && d.maDot === dot.maDot
            && TRANG_THAI_DON_CON_HIEU_LUC.includes(d.trangThai),
        )
      : undefined;

    const dangHoc = TRANG_THAI_HOC_VU_DUOC_DANG_KY.includes(sv.trangThaiHocVu);

    const dieuKien: DieuKienDangKy[] = [
      {
        ma: 'V-00-4',
        nhan: 'Có đợt đăng ký đang nhận đơn',
        dat: Boolean(dot),
        chiTiet: dot
          ? dot.tenDot
          : 'Hiện chưa tới thời gian nhận đơn của bất kỳ đợt nào. Vui lòng theo dõi thông báo.',
      },
      {
        ma: 'V-00-1',
        nhan: 'Trạng thái học vụ là “Đang học”',
        dat: dangHoc,
        chiTiet: dangHoc ? undefined : `Trạng thái hiện tại: ${sv.trangThaiHocVu}.`,
      },
      {
        ma: 'V-00-2',
        nhan: 'Không có kỷ luật “Buộc rời KTX” còn hiệu lực',
        dat: !kyLuatChan,
        chiTiet: kyLuatChan
          ? `Kỷ luật ${kyLuatChan.maSo} còn hiệu lực đến ${kyLuatChan.ngayHetHieuLuc}.`
          : undefined,
      },
      {
        ma: 'V-00-3',
        nhan: 'Chưa có hồ sơ nào còn hiệu lực trong đợt này',
        dat: !donTrungDot,
        chiTiet: donTrungDot
          ? `Hồ sơ ${donTrungDot.maDon} đang ở trạng thái ${donTrungDot.trangThai}.`
          : undefined,
      },
    ];

    return { duDieuKien: dieuKien.every((d) => d.dat), dieuKien, dot };
  }

  async kiemTraDieuKien(maSinhVien: string): Promise<KetQuaKiemTraDieuKien> {
    await delay(DO_TRE_MS / 2);
    this.quetHetHan();
    return this.tinhDieuKien(maSinhVien);
  }

  /** Ném lỗi nghiệp vụ đầu tiên gặp phải — dùng trước mọi thao tác ghi. */
  private batBuocDuDieuKien(kq: KetQuaKiemTraDieuKien): void {
    const hong = kq.dieuKien.find((d) => !d.dat);
    if (hong) {
      throw new LoiNghiepVu(hong.ma, `${hong.nhan}: không đạt. ${hong.chiTiet ?? ''}`.trim());
    }
  }

  /* ─────────────── Chọn loại phòng / phòng / giường ─────────────── */

  /** Loại phòng phù hợp giới tính sinh viên, kèm quỹ chỗ tổng hợp và đơn giá. */
  async loaiPhongKhaDung(maSinhVien: string): Promise<LoaiPhongKhaDung[]> {
    await delay(DO_TRE_MS / 2);
    this.quetHetHan();
    const sv = this.timSinhVien(maSinhVien);

    return db().loaiPhong
      .filter((lp) => lp.phanLoaiNamNu === sv.gioiTinh)
      .map((lp) => {
        const phongCuaLoai = db().phong.filter(
          (p) => p.maLoaiPhong === lp.maSo && p.tinhTrang === 'DANG_KHAI_THAC',
        );
        return {
          ...deepClone(lp),
          donGiaThang: this.donGiaHienHanh(lp.maSo),
          soPhongPhuHop: phongCuaLoai.length,
          soChoKhaDung: phongCuaLoai.reduce((s, p) => s + tinhQuyCho(p.maSo).soChoKhaDung, 0),
        };
      });
  }

  /**
   * BR-01: danh sách phòng sinh viên được phép nhìn thấy.
   * Phòng sai giới tính hoặc không khai thác bị ẩn hoàn toàn; phòng đã đầy vẫn
   * hiện nhưng không chọn được, để sinh viên thấy được bức tranh quỹ chỗ.
   */
  async phongKhaDung(
    maSinhVien: string,
    maLoaiPhong: string | undefined,
    thamSo: ThamSoTruyVan = {},
  ): Promise<KetQuaPhanTrang<PhongChonDuoc>> {
    await delay(DO_TRE_MS);
    this.quetHetHan();
    const sv = this.timSinhVien(maSinhVien);

    const tenLoai = new Map(db().loaiPhong.map((l) => [l.maSo, l.tenLoai]));
    const tenDay = new Map(db().dayNha.map((d) => [d.maSo, d.ten]));

    let ds: PhongChonDuoc[] = db().phong
      .filter((p) => p.gioiTinhPhucVu === sv.gioiTinh && p.tinhTrang === 'DANG_KHAI_THAC')
      .filter((p) => !maLoaiPhong || maLoaiPhong === 'ALL' || p.maLoaiPhong === maLoaiPhong)
      .map((p) => {
        const quyCho = tinhQuyCho(p.maSo);
        const mucDoLapDay = tinhMucDoLapDay(quyCho.soChoKhaDung, quyCho.soGiuongThietKe);
        return {
          ...deepClone(p),
          ...quyCho,
          tenLoaiPhong: tenLoai.get(p.maLoaiPhong) ?? p.maLoaiPhong,
          tenDayNha: tenDay.get(p.maDayNha) ?? p.maDayNha,
          donGiaThang: this.donGiaHienHanh(p.maLoaiPhong),
          mucDoLapDay,
          chonDuoc: quyCho.soChoKhaDung > 0,
          lyDoKhongChon: quyCho.soChoKhaDung > 0 ? undefined : 'Phòng đã kín chỗ',
        };
      });

    if (thamSo.timKiem?.trim()) {
      const tu = thamSo.timKiem;
      ds = ds.filter((p) =>
        khopTimKiem(p.maSo, tu) || khopTimKiem(p.ten, tu) || khopTimKiem(p.tenDayNha, tu));
    }
    if (thamSo.boLoc?.maDayNha && thamSo.boLoc.maDayNha !== 'ALL') {
      ds = ds.filter((p) => p.maDayNha === thamSo.boLoc!.maDayNha);
    }
    if (thamSo.boLoc?.mucDoLapDay && thamSo.boLoc.mucDoLapDay !== 'ALL') {
      ds = ds.filter((p) => p.mucDoLapDay === thamSo.boLoc!.mucDoLapDay);
    }

    // Mặc định đẩy phòng còn nhiều chỗ lên trước — thứ tự có ích nhất cho sinh viên
    ds.sort((a, b) => b.soChoKhaDung - a.soChoKhaDung || a.maSo.localeCompare(b.maSo, 'vi'));

    const tongSo = ds.length;
    const soDong = thamSo.soDong ?? 12;
    const trang = thamSo.trang ?? 1;
    if (soDong > 0) ds = ds.slice((trang - 1) * soDong, (trang - 1) * soDong + soDong);

    return {
      duLieu: ds,
      tongSo,
      trang,
      soDong,
      tongSoTrang: soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1,
    };
  }

  /**
   * Sơ đồ giường của một phòng, kèm phán quyết "chọn được hay không" cho
   * đúng sinh viên đang đăng nhập. UI không phải tự suy luận trạng thái.
   */
  async soDoGiuong(maPhong: string, maSinhVien: string): Promise<GiuongChonDuoc[]> {
    await delay(DO_TRE_MS / 2);
    this.quetHetHan();

    const donCuaToi = new Set(
      db().donDangKy.filter((d) => d.maSinhVien === maSinhVien).map((d) => d.maDon),
    );

    return db().giuong
      .filter((g) => g.maPhong === maPhong)
      .sort((a, b) => a.stt - b.stt)
      .map((g) => {
        const laCuaToi = Boolean(g.maDonGiuCho && donCuaToi.has(g.maDonGiuCho));
        const lyDo =
          g.trangThai === 'TRONG' ? undefined
            : laCuaToi ? 'Bạn đang giữ giường này'
              : g.trangThai === 'DA_CAP' ? 'Giường đã có sinh viên ở'
                : g.trangThai === 'NGUNG_KHAI_THAC' ? 'Giường đang ngừng khai thác'
                  : 'Sinh viên khác đang giữ chỗ';
        return {
          ...deepClone(g),
          chonDuoc: g.trangThai === 'TRONG',
          laCuaToi,
          lyDoKhongChon: lyDo,
        };
      });
  }

  /* ─────────────── BR-02: giữ chỗ ─────────────── */

  /**
   * Chọn giường → tạo hồ sơ tạm (Nháp) và giữ chỗ trong 10 phút.
   *
   * Mọi điều kiện được kiểm tra LẠI tại đây chứ không tin dữ liệu màn hình
   * gửi lên — BR-01 nói rõ số chỗ phải tính lại đúng thời điểm ghi.
   */
  async batDauGiuCho(maSinhVien: string, maGiuong: string): Promise<PhienGiuCho> {
    await delay(DO_TRE_MS);
    this.quetHetHan();

    const sv = this.timSinhVien(maSinhVien);

    /*
     * BR-02 phải được kiểm tra TRƯỚC BR-00.
     *
     * Hai luật này chồng lên nhau: phiên giữ chỗ tạo ra một đơn "Nháp", mà đơn
     * Nháp lại nằm trong danh sách "còn hiệu lực" của BR-00 điều kiện 3. Nếu
     * chạy BR-00 trước, sinh viên đang giữ giường sẽ nhận thông báo mơ hồ kiểu
     * "bạn đã có hồ sơ còn hiệu lực" thay vì câu trả lời đúng việc họ cần làm:
     * hủy hoặc hoàn tất phiên giữ chỗ hiện tại.
     */
    const dangGiu = giuChoService.giuongDangGiuBoiSinhVien(maSinhVien);
    if (dangGiu) {
      throw new LoiNghiepVu(
        'V-02-2',
        `Bạn đang giữ giường ${dangGiu.maGiuong}. Hãy hoàn tất hoặc hủy phiên giữ chỗ đó trước khi chọn giường khác.`,
        { maGiuong: dangGiu.maGiuong },
      );
    }

    const kq = this.tinhDieuKien(maSinhVien);
    this.batBuocDuDieuKien(kq);
    const dot = kq.dot!;

    const giuong = db().giuong.find((g) => g.maGiuong === maGiuong);
    if (!giuong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy giường ${maGiuong}.`);

    const phong = db().phong.find((p) => p.maSo === giuong.maPhong);
    if (!phong) throw new LoiNghiepVu('KHONG_TIM_THAY', `Không tìm thấy phòng ${giuong.maPhong}.`);

    // BR-01: đối chiếu giới tính và tình trạng khai thác
    if (phong.gioiTinhPhucVu !== sv.gioiTinh) {
      throw new LoiNghiepVu(
        'V-01-1',
        `Phòng ${phong.maSo} phục vụ sinh viên ${phong.gioiTinhPhucVu === 'NAM' ? 'nam' : 'nữ'}, không phù hợp với hồ sơ của bạn.`,
      );
    }
    if (phong.tinhTrang !== 'DANG_KHAI_THAC') {
      throw new LoiNghiepVu('V-01-2', `Phòng ${phong.maSo} hiện không nhận sinh viên mới.`);
    }

    /*
     * KHÔNG kiểm tra riêng "SoChoKhaDung > 0" ở đây.
     *
     * BR-01 đòi phòng phải còn chỗ, nhưng SoChoKhaDung theo định nghĩa chính là
     * SỐ GIƯỜNG ĐANG TRỐNG của phòng. Yêu cầu giường cụ thể phải "Trống" (do
     * giuChoService.giu kiểm) là điều kiện MẠNH HƠN và luôn kéo theo điều kiện
     * kia. Thêm một lần kiểm tra cấp phòng chỉ khiến sinh viên bấm nhầm giường
     * đã có người lại nhận thông báo "phòng hết chỗ" — sai chỗ cần sửa.
     */

    // Tạo hồ sơ trước để có mã đơn gắn vào giường, sau đó mới giữ giường.
    // giu() sẽ ném nếu giường không còn trống -> hồ sơ chưa kịp đưa vào DB.
    const don = this.dungDon(sv, dot, maGiuong);
    giuChoService.giu(maGiuong, don.maDon);
    db().donDangKy.push(don);
    luuDb();

    return this.dungPhien(don)!;
  }

  private dungPhien(don: DonDangKy): PhienGiuCho | null {
    if (!don.maGiuong) return null;
    const giuong = db().giuong.find((g) => g.maGiuong === don.maGiuong);
    if (!giuong?.hanGiuCho) return null;

    const phong = db().phong.find((p) => p.maSo === giuong.maPhong);
    const loai = phong ? db().loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;

    return {
      maDon: don.maDon,
      maGiuong: giuong.maGiuong,
      maPhong: giuong.maPhong,
      tenPhong: phong?.ten ?? giuong.maPhong,
      tenLoaiPhong: loai?.tenLoai ?? '',
      maDot: don.maDot,
      tenDot: this.nhanDot(don.maDot),
      hanGiuCho: giuong.hanGiuCho,
      msConLai: giuChoService.msConLai(giuong),
      donGiaThang: don.donGiaPhongThangSnapshot,
      soThang: don.soThangCuaHocKy,
      tongLePhi: don.tongLePhi,
    };
  }

  /** Phiên giữ chỗ đang chạy của sinh viên, null nếu không có. */
  async giuChoHienTai(maSinhVien: string): Promise<PhienGiuCho | null> {
    await delay(DO_TRE_MS / 2);
    this.quetHetHan();

    const don = db().donDangKy.find(
      (d) => d.maSinhVien === maSinhVien && d.trangThai === 'NHAP' && Boolean(d.maGiuong),
    );
    return don ? this.dungPhien(don) : null;
  }

  /* ─────────────── Xác nhận và hủy ─────────────── */

  /**
   * Xác nhận đăng ký trước khi hết giờ.
   *
   * BR-05 quy định chuỗi Nháp → Chờ thanh toán → Chờ duyệt. Bước thanh toán
   * thuộc phase P4, ở đây được đi qua ngay lập tức nhưng VẪN chạy qua bộ kiểm
   * tra chuyển trạng thái, để khi P4 chèn cổng thanh toán thật vào giữa thì
   * không phải sửa máy trạng thái.
   *
   * Giường chuyển "Tạm giữ" → "Tạm giữ – chờ duyệt": hết đếm ngược, nhưng chỗ
   * vẫn được giữ cho tới khi có quyết định duyệt ở bước 3.
   */
  async xacNhan(maDon: string): Promise<DonDangKy> {
    await delay(DO_TRE_MS);
    this.quetHetHan();

    const don = db().donDangKy.find((d) => d.maDon === maDon);
    if (!don) {
      throw new LoiNghiepVu(
        'V-02-3',
        'Thời gian giữ chỗ đã hết nên hồ sơ tạm đã bị hủy. Vui lòng chọn lại giường.',
      );
    }
    if (!don.maGiuong) {
      throw new LoiNghiepVu('KHONG_CO_GIUONG', 'Hồ sơ chưa chọn giường.');
    }

    giuChoService.chot(don.maGiuong);

    this.chuyenTrangThai(don, 'CHO_THANH_TOAN');
    this.chuyenTrangThai(don, 'CHO_DUYET');
    // BR-04: mốc tie-break khi hai đơn bằng điểm ưu tiên
    don.thoiGianNop = new Date().toISOString();
    don.laDiemTamTinh = true;
    luuDb();

    return deepClone(don);
  }

  /**
   * NỘP BỔ SUNG: đưa hồ sơ từ "Yêu cầu bổ sung" trở lại hàng đợi duyệt.
   *
   * Không có bước này thì hồ sơ bị Ban quản lý trả về sẽ kẹt vĩnh viễn: BR-05
   * chỉ cho "Yêu cầu bổ sung" đi tiếp sang "Chờ duyệt" hoặc "Đã hủy", nên nhân
   * viên KHÔNG duyệt thẳng được — phải chờ chính sinh viên nộp lại.
   *
   * Giường không bị đụng tới: nó vẫn ở "Tạm giữ – chờ duyệt" suốt thời gian chờ
   * bổ sung, đúng quyết định đã chốt là không thả chỗ của sinh viên ra.
   */
  async nopBoSung(maDon: string): Promise<DonDangKy> {
    await delay(DO_TRE_MS);
    const don = this.timDon(maDon);

    if (don.trangThai !== 'YEU_CAU_BO_SUNG') {
      throw new LoiNghiepVu(
        'TRANG_THAI_KHONG_HOP_LE',
        `Chỉ nộp bổ sung được cho hồ sơ đang ở trạng thái "Yêu cầu bổ sung". `
        + `Hồ sơ ${maDon} đang ở "${don.trangThai}".`,
      );
    }

    const truoc = don.trangThai;
    this.chuyenTrangThai(don, 'CHO_DUYET');
    // Hồ sơ quay lại hàng đợi thì mốc tie-break BR-04 tính lại từ lần nộp này
    don.thoiGianNop = don.thoiDiemVaoTrangThai;
    don.noiDungCanBoSung = undefined;
    don.hanBoSung = undefined;

    const sv = db().sinhVien.find((s) => s.maSo === don.maSinhVien);
    nhatKyService.ghi({
      maNguoiDung: don.maSinhVien,
      tenNguoiDung: sv?.hoTen ?? don.maSinhVien,
      hanhDong: 'NOP_BO_SUNG',
      loaiDoiTuong: 'DonDangKy',
      maDoiTuong: don.maDon,
      giaTriTruoc: truoc,
      giaTriSau: don.trangThai,
    });

    luuDb();
    return deepClone(don);
  }

  /**
   * Hủy: hồ sơ Nháp bị xóa hẳn, hồ sơ đã nộp chuyển "Đã hủy" để giữ vết.
   * Cả hai trường hợp đều trả giường về quỹ khả dụng (BR-02).
   */
  async huy(maDon: string): Promise<void> {
    await delay(DO_TRE_MS);
    const don = this.timDon(maDon);

    if (!TRANG_THAI_DON_HUY_DUOC.includes(don.trangThai)) {
      throw new LoiNghiepVu(
        'KHONG_HUY_DUOC',
        `Hồ sơ đang ở trạng thái "${don.trangThai}" nên không thể tự hủy. Vui lòng liên hệ Ban quản lý.`,
      );
    }

    if (don.maGiuong) giuChoService.giaiPhong(don.maGiuong);

    if (don.trangThai === 'NHAP') {
      const bang = db().donDangKy;
      const i = bang.findIndex((d) => d.maDon === maDon);
      if (i !== -1) bang.splice(i, 1);
    } else {
      this.chuyenTrangThai(don, 'DA_HUY');
      don.maGiuong = undefined;
    }
    luuDb();
  }

  /* ─────────────── Hồ sơ của sinh viên ─────────────── */

  async donCuaToi(maSinhVien: string): Promise<DonCuaToi[]> {
    await delay(DO_TRE_MS / 2);
    this.quetHetHan();

    return db().donDangKy
      .filter((d) => d.maSinhVien === maSinhVien)
      .sort((a, b) => b.thoiDiemVaoTrangThai.localeCompare(a.thoiDiemVaoTrangThai))
      .map((d) => {
        const giuong = d.maGiuong
          ? db().giuong.find((g) => g.maGiuong === d.maGiuong)
          : undefined;
        const phong = giuong ? db().phong.find((p) => p.maSo === giuong.maPhong) : undefined;
        const loai = phong ? db().loaiPhong.find((l) => l.maSo === phong.maLoaiPhong) : undefined;

        return {
          ...deepClone(d),
          tenDot: this.nhanDot(d.maDot),
          maPhong: phong?.maSo,
          tenPhong: phong?.ten,
          tenLoaiPhong: loai?.tenLoai,
          hanGiuCho: giuong?.hanGiuCho,
          msConLai: giuong ? giuChoService.msConLai(giuong) : 0,
          huyDuoc: TRANG_THAI_DON_HUY_DUOC.includes(d.trangThai),
        };
      });
  }
}
