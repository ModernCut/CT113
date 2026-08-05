/**
 * SINH DỮ LIỆU MẪU — mô phỏng một ký túc xá thật.
 *
 * Nguyên tắc: dữ liệu phải ĐỦ ĐA DẠNG để bộ lọc, sắp xếp và biểu đồ có ý nghĩa khi demo.
 * Dùng bộ sinh số giả ngẫu nhiên CÓ HẠT GIỐNG (seeded) để mỗi lần chạy ra kết quả giống nhau,
 * tránh tình trạng "máy em chạy khác máy thầy".
 */

import { CAU_HINH, sinhMaGiuong, sinhMaPhong } from '@/config/constants';
import { tinhDiemUuTien, tinhTongLePhi } from '@/config/constants';
import type {
  DayNha, DonDangKy, DonViDaoTao, DotDangKy, GiaPhong, Giuong, HocKy, HopDong,
  KhoaHoc, KhuKtx, KyLuat, Lop, LoaiPhong, LoaiThietBi, NamHoc, Nganh, NguoiDung,
  NhanVienQuanLy, NhatKyKiemToan, NhomUuTien, Phong, SinhVien, ThietBi,
  XepPhong, YeuCauSuaChua,
} from '@/types';

/* ── Bộ sinh ngẫu nhiên có hạt giống (mulberry32) ── */
let _seed = 20260727;
function rnd(): number {
  _seed |= 0; _seed = (_seed + 0x6d2b79f5) | 0;
  let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const chance = (p: number) => rnd() < p;

const NOW = new Date('2026-07-27T08:00:00+07:00');
const iso = (d: Date) => d.toISOString();
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const stamp = () => ({ ngayTao: iso(NOW), ngayCapNhat: iso(NOW) });

/* ── Từ điển tên tiếng Việt ── */
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
const DEM_NAM = ['Văn', 'Hữu', 'Đức', 'Minh', 'Quang', 'Thanh', 'Tuấn', 'Bá', 'Công', 'Xuân'];
const DEM_NU = ['Thị', 'Thanh', 'Ngọc', 'Thu', 'Kim', 'Hồng', 'Mỹ', 'Bích', 'Diệu', 'Lan'];
const TEN_NAM = ['An', 'Bình', 'Cường', 'Dũng', 'Đạt', 'Hải', 'Hùng', 'Khoa', 'Long', 'Nam', 'Phong', 'Quân', 'Sơn', 'Thắng', 'Trung', 'Tú', 'Vinh', 'Bảo', 'Kiên', 'Nhật'];
const TEN_NU = ['Anh', 'Chi', 'Dung', 'Giang', 'Hà', 'Hoa', 'Hương', 'Lan', 'Linh', 'Mai', 'Ngân', 'Nhung', 'Oanh', 'Phương', 'Quyên', 'Thảo', 'Trang', 'Vy', 'Yến', 'Nhi'];
const TINH = ['An Giang', 'Bà Rịa - Vũng Tàu', 'Bến Tre', 'Bình Dương', 'Bình Phước', 'Cà Mau', 'Cần Thơ', 'Đắk Lắk', 'Đồng Nai', 'Đồng Tháp', 'Hậu Giang', 'Kiên Giang', 'Lâm Đồng', 'Long An', 'Sóc Trăng', 'Tây Ninh', 'Tiền Giang', 'Trà Vinh', 'Vĩnh Long'];

function hoTen(gioiTinh: 'NAM' | 'NU'): string {
  const dem = gioiTinh === 'NAM' ? pick(DEM_NAM) : pick(DEM_NU);
  const ten = gioiTinh === 'NAM' ? pick(TEN_NAM) : pick(TEN_NU);
  return `${pick(HO)} ${dem} ${ten}`;
}

export interface DuLieuMau {
  donViDaoTao: DonViDaoTao[];
  nganh: Nganh[];
  khoaHoc: KhoaHoc[];
  lop: Lop[];
  namHoc: NamHoc[];
  hocKy: HocKy[];
  nhomUuTien: NhomUuTien[];
  sinhVien: SinhVien[];
  khuKtx: KhuKtx[];
  dayNha: DayNha[];
  loaiPhong: LoaiPhong[];
  phong: Phong[];
  giuong: Giuong[];
  nhanVienQuanLy: NhanVienQuanLy[];
  nguoiDung: NguoiDung[];
  kyLuat: KyLuat[];
  loaiThietBi: LoaiThietBi[];
  thietBi: ThietBi[];
  yeuCauSuaChua: YeuCauSuaChua[];
  giaPhong: GiaPhong[];
  dotDangKy: DotDangKy[];
  donDangKy: DonDangKy[];
  xepPhong: XepPhong[];
  /** BR-09: bản ghi CHỈ ĐỌC — không có thao tác sửa/xóa ở bất kỳ tầng nào. */
  nhatKyKiemToan: NhatKyKiemToan[];
  /**
   * P4.1 — CỐ Ý ĐỂ RỖNG.
   *
   * Không sinh hợp đồng mẫu vì dữ liệu hiện có 155 sinh viên mang tới 7 bản ghi
   * lưu trú còn hiệu lực (TD-05). Sinh 1 hợp đồng cho mỗi bản ghi sẽ vi phạm ràng
   * buộc "mỗi sinh viên tối đa một hợp đồng đang hiệu lực" (CDM v2 §3.12) ngay
   * trong dữ liệu; sinh 1 hợp đồng mỗi sinh viên lại tạo quan hệ giả với các bản
   * ghi lưu trú còn lại.
   *
   * Người dùng tạo hợp đồng đầu tiên qua chức năng "Tạo hợp đồng". Bộ dữ liệu
   * trình diễn riêng sẽ được dựng sau khi TD-05 được xử lý.
   */
  hopDong: HopDong[];
}

export function sinhDuLieuMau(): DuLieuMau {
  _seed = 20260727; // reset để kết quả luôn tái lập được

  /* ── Học vụ ── */
  const donViDaoTao: DonViDaoTao[] = [
    { maSo: 'CNTT', ten: 'Khoa Công nghệ Thông tin', ...stamp() },
    { maSo: 'KTXD', ten: 'Khoa Kỹ thuật Xây dựng', ...stamp() },
    { maSo: 'KTQT', ten: 'Khoa Kinh tế - Quản trị', ...stamp() },
    { maSo: 'NNAV', ten: 'Khoa Ngoại ngữ', ...stamp() },
  ];

  const nganh: Nganh[] = [
    { maSo: 'KTPM', ten: 'Kỹ thuật Phần mềm', maDonViDaoTao: 'CNTT', ...stamp() },
    { maSo: 'HTTT', ten: 'Hệ thống Thông tin', maDonViDaoTao: 'CNTT', ...stamp() },
    { maSo: 'KHMT', ten: 'Khoa học Máy tính', maDonViDaoTao: 'CNTT', ...stamp() },
    { maSo: 'XDDD', ten: 'Xây dựng Dân dụng', maDonViDaoTao: 'KTXD', ...stamp() },
    { maSo: 'QTKD', ten: 'Quản trị Kinh doanh', maDonViDaoTao: 'KTQT', ...stamp() },
    { maSo: 'NNA', ten: 'Ngôn ngữ Anh', maDonViDaoTao: 'NNAV', ...stamp() },
  ];

  const khoaHoc: KhoaHoc[] = [22, 23, 24, 25].map((k) => ({
    maSo: `K${k}`, ten: `Khóa ${k}`, namNhapHoc: 2000 + k, namTotNghiepDuKien: 2004 + k, ...stamp(),
  }));

  const lop: Lop[] = [];
  for (const n of nganh) {
    for (const k of khoaHoc) {
      const soLop = n.maSo === 'KTPM' ? 3 : 2;
      for (let i = 1; i <= soLop; i++) {
        lop.push({
          maSo: `${n.maSo}${k.maSo.slice(1)}${i}`,
          ten: `${n.ten} ${k.maSo} - Lớp ${i}`,
          maNganh: n.maSo, maKhoaHoc: k.maSo, ...stamp(),
        });
      }
    }
  }

  const namHoc: NamHoc[] = [
    { maSo: 'NH-2024', ten: '2024-2025', namBatDau: 2024, namKetThuc: 2025, ngayBatDau: '2024-09-01', ngayKetThuc: '2025-08-31', laHienTai: false, ...stamp() },
    { maSo: 'NH-2025', ten: '2025-2026', namBatDau: 2025, namKetThuc: 2026, ngayBatDau: '2025-09-01', ngayKetThuc: '2026-08-31', laHienTai: true, ...stamp() },
    { maSo: 'NH-2026', ten: '2026-2027', namBatDau: 2026, namKetThuc: 2027, ngayBatDau: '2026-09-01', ngayKetThuc: '2027-08-31', laHienTai: false, ...stamp() },
  ];

  const hocKy: HocKy[] = [
    { maSo: 'HK1-2024', ten: 'Học kỳ 1', maNamHoc: 'NH-2024', ngayBatDau: '2024-09-01', ngayKetThuc: '2025-01-15', soThang: 5, ...stamp() },
    { maSo: 'HK2-2024', ten: 'Học kỳ 2', maNamHoc: 'NH-2024', ngayBatDau: '2025-02-01', ngayKetThuc: '2025-06-15', soThang: 5, ...stamp() },
    { maSo: 'HK1-2025', ten: 'Học kỳ 1', maNamHoc: 'NH-2025', ngayBatDau: '2025-09-01', ngayKetThuc: '2026-01-15', soThang: 5, ...stamp() },
    { maSo: 'HK2-2025', ten: 'Học kỳ 2', maNamHoc: 'NH-2025', ngayBatDau: '2026-02-01', ngayKetThuc: '2026-06-15', soThang: 5, ...stamp() },
    { maSo: 'HK1-2026', ten: 'Học kỳ 1', maNamHoc: 'NH-2026', ngayBatDau: '2026-09-01', ngayKetThuc: '2027-01-15', soThang: 5, ...stamp() },
  ];

  const nhomUuTien: NhomUuTien[] = [
    { maSo: 'UT01', ten: 'Con liệt sĩ', diem: 20, tyLeMienGiam: 1.0, soTienMienGiamCoDinh: 0, yeuCauMinhChung: true, ...stamp() },
    { maSo: 'UT02', ten: 'Con thương binh', diem: 15, tyLeMienGiam: 0.5, soTienMienGiamCoDinh: 0, yeuCauMinhChung: true, ...stamp() },
    { maSo: 'UT03', ten: 'Hộ nghèo', diem: 12, tyLeMienGiam: 0.3, soTienMienGiamCoDinh: 0, yeuCauMinhChung: true, ...stamp() },
    { maSo: 'UT04', ten: 'Hộ cận nghèo', diem: 8, tyLeMienGiam: 0.15, soTienMienGiamCoDinh: 0, yeuCauMinhChung: true, ...stamp() },
    { maSo: 'UT05', ten: 'Dân tộc thiểu số', diem: 10, tyLeMienGiam: 0.2, soTienMienGiamCoDinh: 0, yeuCauMinhChung: true, ...stamp() },
    { maSo: 'UT06', ten: 'Vùng đặc biệt khó khăn', diem: 6, tyLeMienGiam: 0, soTienMienGiamCoDinh: 200_000, yeuCauMinhChung: true, ...stamp() },
  ];

  /* ── Sinh viên ── */
  const sinhVien: SinhVien[] = [];
  const SO_SINH_VIEN = 240;
  for (let i = 0; i < SO_SINH_VIEN; i++) {
    const gioiTinh = chance(0.52) ? 'NAM' : 'NU';
    const l = pick(lop);
    const khoa = khoaHoc.find((k) => k.maSo === l.maKhoaHoc)!;
    const namSinh = khoa.namNhapHoc - 18;
    // Phân phối trạng thái học vụ: đa số đang học, rải rác các trạng thái khác để bộ lọc có ý nghĩa
    const r = rnd();
    const trangThaiHocVu = r < 0.88 ? 'DANG_HOC' : r < 0.93 ? 'BAO_LUU' : r < 0.96 ? 'DINH_CHI' : r < 0.98 ? 'THOI_HOC' : 'DA_TOT_NGHIEP';
    sinhVien.push({
      // MSSV = B + 8 chữ số: 2 số cuối năm nhập học + 6 số thứ tự (^B\d{8}$)
      maSo: `B${String(khoa.namNhapHoc).slice(2)}${String(1_000_000 + i).slice(1)}`,
      hoTen: hoTen(gioiTinh),
      cccd: String(int(1, 9)) + String(int(0, 99999999999)).padStart(11, '0'),
      soDienThoai: `0${pick(['3', '5', '7', '8', '9'])}${String(int(0, 99999999)).padStart(8, '0')}`,
      email: undefined,
      ngaySinh: `${namSinh}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
      gioiTinh,
      diaChi: `Số ${int(1, 300)}, ${pick(TINH)}`,
      maLop: l.maSo,
      trangThaiHocVu,
      maNhomUuTien: chance(0.22) ? pick(nhomUuTien).maSo : undefined,
      diemRenLuyen: int(55, 98),
      ...stamp(),
    });
  }
  // Gán email theo MSSV sau khi đã có mã
  for (const sv of sinhVien) sv.email = `${sv.maSo.toLowerCase()}@student.edu.vn`;

  /* ── Nhân sự ── */
  const nhanVienQuanLy: NhanVienQuanLy[] = Array.from({ length: 8 }, (_, i) => {
    const gt = chance(0.5) ? 'NAM' : 'NU';
    return {
      maSo: `NV${String(i + 1).padStart(3, '0')}`,
      hoTen: hoTen(gt),
      chucVu: i === 0 ? 'Trưởng ban Quản lý KTX' : i === 1 ? 'Phó ban Quản lý KTX' : 'Nhân viên Quản lý KTX',
      soDienThoai: `0${pick(['3', '9'])}${String(int(0, 99999999)).padStart(8, '0')}`,
      email: `nv${String(i + 1).padStart(3, '0')}@ktx.edu.vn`,
      ...stamp(),
    };
  });

  /* ── Hạ tầng lưu trú ── */
  const khuKtx: KhuKtx[] = [
    { maSo: 'KHU-A', ten: 'Khu A - Khu nam', diaChi: 'Số 1 Đường Đại học, Phường 1', ...stamp() },
    { maSo: 'KHU-B', ten: 'Khu B - Khu nữ', diaChi: 'Số 3 Đường Đại học, Phường 1', ...stamp() },
  ];

  const dayNha: DayNha[] = [
    { maSo: 'A1', ten: 'Dãy A1', soTang: 5, maKhuKtx: 'KHU-A', maNhanVienPhuTrach: 'NV003', ...stamp() },
    { maSo: 'A2', ten: 'Dãy A2', soTang: 5, maKhuKtx: 'KHU-A', maNhanVienPhuTrach: 'NV004', ...stamp() },
    { maSo: 'A3', ten: 'Dãy A3', soTang: 4, maKhuKtx: 'KHU-A', maNhanVienPhuTrach: 'NV005', ...stamp() },
    { maSo: 'B1', ten: 'Dãy B1', soTang: 5, maKhuKtx: 'KHU-B', maNhanVienPhuTrach: 'NV006', ...stamp() },
    { maSo: 'B2', ten: 'Dãy B2', soTang: 5, maKhuKtx: 'KHU-B', maNhanVienPhuTrach: 'NV007', ...stamp() },
    { maSo: 'B3', ten: 'Dãy B3', soTang: 4, maKhuKtx: 'KHU-B', maNhanVienPhuTrach: 'NV008', ...stamp() },
  ];

  const loaiPhong: LoaiPhong[] = [
    { maSo: 'LP-N4', tenLoai: 'Phòng nam 4 người', phanLoaiNamNu: 'NAM', sucChua: 4, ...stamp() },
    { maSo: 'LP-N6', tenLoai: 'Phòng nam 6 người', phanLoaiNamNu: 'NAM', sucChua: 6, ...stamp() },
    { maSo: 'LP-N8', tenLoai: 'Phòng nam 8 người', phanLoaiNamNu: 'NAM', sucChua: 8, ...stamp() },
    { maSo: 'LP-U4', tenLoai: 'Phòng nữ 4 người', phanLoaiNamNu: 'NU', sucChua: 4, ...stamp() },
    { maSo: 'LP-U6', tenLoai: 'Phòng nữ 6 người', phanLoaiNamNu: 'NU', sucChua: 6, ...stamp() },
    { maSo: 'LP-U8', tenLoai: 'Phòng nữ 8 người', phanLoaiNamNu: 'NU', sucChua: 8, ...stamp() },
  ];

  /* ── Bảng giá phòng theo THÁNG (BR-03), có khoảng hiệu lực không chồng lấn ── */
  const giaPhong: GiaPhong[] = [];
  {
    // Đơn giá tỷ lệ nghịch với số người ở: phòng càng ít người, giá mỗi chỗ càng cao
    const donGiaTheoSucChua: Record<number, number> = { 4: 450_000, 6: 350_000, 8: 280_000 };
    let stt = 0;
    for (const lp of loaiPhong) {
      const giaCoBan = donGiaTheoSucChua[lp.sucChua] ?? 350_000;
      // Mốc 1: giá cũ, đã hết hiệu lực từ 31/08/2025
      giaPhong.push({
        maGiaPhong: `GP${String(++stt).padStart(3, '0')}`,
        maLoaiPhong: lp.maSo,
        donGiaThang: Math.round(giaCoBan * 0.9 / 10_000) * 10_000,
        ngayHieuLuc: '2024-09-01',
        ngayHetHieuLuc: '2025-08-31',
        ...stamp(),
      });
      // Mốc 2: giá hiện hành, chưa có ngày hết hiệu lực
      giaPhong.push({
        maGiaPhong: `GP${String(++stt).padStart(3, '0')}`,
        maLoaiPhong: lp.maSo,
        donGiaThang: giaCoBan,
        ngayHieuLuc: '2025-09-01',
        ngayHetHieuLuc: undefined,
        ...stamp(),
      });
    }
  }

  const phong: Phong[] = [];
  const giuong: Giuong[] = [];

  for (const d of dayNha) {
    const laNam = d.maKhuKtx === 'KHU-A';
    const loaiTheoKhu = loaiPhong.filter((lp) => lp.phanLoaiNamNu === (laNam ? 'NAM' : 'NU'));
    for (let tang = 1; tang <= d.soTang; tang++) {
      const soPhongMoiTang = 8;
      for (let p = 1; p <= soPhongMoiTang; p++) {
        const soPhongStr = String(p).padStart(2, '0');
        const maPhong = sinhMaPhong(d.maSo, tang, soPhongStr);
        const lp = pick(loaiTheoKhu);
        // ~4% phòng ngừng khai thác / đang sửa để bộ lọc trạng thái có dữ liệu
        const r = rnd();
        const tinhTrang = r < 0.03 ? 'DANG_SUA_CHUA' : r < 0.05 ? 'NGUNG_KHAI_THAC' : 'DANG_KHAI_THAC';
        phong.push({
          maSo: maPhong,
          ten: `Phòng ${tang}${soPhongStr}`,
          maDayNha: d.maSo,
          maLoaiPhong: lp.maSo,
          tang,
          soPhong: soPhongStr,
          sucChua: lp.sucChua,
          gioiTinhPhucVu: laNam ? 'NAM' : 'NU',
          tinhTrang,
          ...stamp(),
        });

        for (let s = 1; s <= lp.sucChua; s++) {
          // Tỷ lệ lấp đầy 60-95% để dashboard và báo cáo có ý nghĩa
          let trangThai: Giuong['trangThai'];
          if (tinhTrang === 'NGUNG_KHAI_THAC') trangThai = 'NGUNG_KHAI_THAC';
          else if (tinhTrang === 'DANG_SUA_CHUA') trangThai = chance(0.5) ? 'NGUNG_KHAI_THAC' : 'TRONG';
          else {
            const r2 = rnd();
            trangThai = r2 < 0.72 ? 'DA_CAP' : r2 < 0.76 ? 'TAM_GIU_CHO_DUYET' : r2 < 0.78 ? 'NGUNG_KHAI_THAC' : 'TRONG';
          }
          giuong.push({
            maGiuong: sinhMaGiuong(maPhong, s),
            maPhong, stt: s, trangThai,
            ghiChu: trangThai === 'NGUNG_KHAI_THAC' ? 'Hư hỏng khung giường, chờ thay thế' : undefined,
            ...stamp(),
          });
        }
      }
    }
  }

  /* ── Kỷ luật (BR-00 điều kiện 4) ── */
  const kyLuat: KyLuat[] = [];
  {
    const ungVien = sinhVien.filter((s) => s.trangThaiHocVu === 'DANG_HOC').slice(0, 40);
    const lyDoTheoMuc = {
      KHIEN_TRACH: ['Về phòng sau giờ quy định', 'Không tham gia tổng vệ sinh', 'Gây ồn sau 23h'],
      CANH_CAO: ['Nấu ăn trong phòng gây nguy cơ cháy nổ', 'Tự ý đổi phòng không báo Ban quản lý', 'Chứa chấp người ngoài qua đêm'],
      BUOC_ROI_KTX: ['Đánh nhau gây thương tích trong khu nội trú', 'Tàng trữ chất cấm', 'Tái phạm nhiều lần sau khi bị cảnh cáo'],
    } as const;

    for (let i = 0; i < 14; i++) {
      const sv = ungVien[i * 2];
      if (!sv) continue;
      const r = rnd();
      const mucDo = r < 0.5 ? 'KHIEN_TRACH' : r < 0.82 ? 'CANH_CAO' : 'BUOC_ROI_KTX';
      // Một phần kỷ luật đã hết hiệu lực, một phần còn hiệu lực — để bộ lọc và BR-00 có dữ liệu thật
      const conHieuLuc = rnd() < 0.55;
      const batDau = addDays(NOW, conHieuLuc ? -int(10, 120) : -int(400, 700));
      kyLuat.push({
        maSo: `KL${String(i + 1).padStart(3, '0')}`,
        maSinhVien: sv.maSo,
        mucDo,
        lyDo: pick(lyDoTheoMuc[mucDo]),
        ngayHieuLuc: iso(batDau).slice(0, 10),
        ngayHetHieuLuc: iso(addDays(batDau, mucDo === 'BUOC_ROI_KTX' ? 365 : 180)).slice(0, 10),
        maNguoiLap: 'ND003',
        ...stamp(),
      });
    }
  }

  /* ── Danh mục loại thiết bị ── */
  const loaiThietBi: LoaiThietBi[] = [
    { maSo: 'LTB-GIUONG', ten: 'Giường tầng', giaTri: 2_800_000, donViTinh: 'Bộ', ...stamp() },
    { maSo: 'LTB-TU', ten: 'Tủ quần áo', giaTri: 1_600_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-BAN', ten: 'Bàn học', giaTri: 950_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-GHE', ten: 'Ghế ngồi', giaTri: 320_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-QUAT', ten: 'Quạt trần', giaTri: 1_200_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-DEN', ten: 'Đèn huỳnh quang', giaTri: 180_000, donViTinh: 'Bộ', ...stamp() },
    { maSo: 'LTB-NONGLANH', ten: 'Máy nước nóng', giaTri: 3_400_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-PCCC', ten: 'Bình chữa cháy', giaTri: 450_000, donViTinh: 'Bình', ...stamp() },
    { maSo: 'LTB-OCAM', ten: 'Ổ cắm điện âm tường', giaTri: 120_000, donViTinh: 'Cái', ...stamp() },
    { maSo: 'LTB-REM', ten: 'Rèm cửa', giaTri: 380_000, donViTinh: 'Bộ', ...stamp() },
  ];

  /* ── Thiết bị: phân bổ cho phòng + một phần để trong kho ── */
  const thietBi: ThietBi[] = [];
  {
    let stt = 0;
    const tiepTheo = () => `TB${String(++stt).padStart(5, '0')}`;
    const phongKhaiThac = phong.filter((p) => p.tinhTrang !== 'NGUNG_KHAI_THAC');

    for (const p of phongKhaiThac) {
      // Mỗi phòng luôn có: quạt trần, đèn, bình chữa cháy; cộng thêm vài món ngẫu nhiên
      const danhSach: string[] = ['LTB-QUAT', 'LTB-DEN', 'LTB-PCCC'];
      if (chance(0.85)) danhSach.push('LTB-BAN');
      if (chance(0.8)) danhSach.push('LTB-TU');
      if (chance(0.45)) danhSach.push('LTB-NONGLANH');
      if (chance(0.6)) danhSach.push('LTB-REM');

      for (const maLoai of danhSach) {
        const r = rnd();
        const tinhTrang = r < 0.88 ? 'TOT' : r < 0.95 ? 'DANG_HONG' : 'DANG_SUA';
        thietBi.push({
          maSo: tiepTheo(),
          maLoaiThietBi: maLoai,
          maPhong: p.maSo,
          ngayTrangBi: iso(addDays(NOW, -int(60, 1400))).slice(0, 10),
          tinhTrang,
          ghiChu: tinhTrang === 'DANG_HONG' ? 'Sinh viên báo hỏng, chờ tiếp nhận' : undefined,
          ...stamp(),
        });
      }
    }

    // Kho: thiết bị chưa phân bổ (maPhong bỏ trống)
    for (const maLoai of ['LTB-QUAT', 'LTB-BAN', 'LTB-GHE', 'LTB-TU', 'LTB-DEN', 'LTB-OCAM', 'LTB-PCCC']) {
      for (let i = 0; i < int(4, 10); i++) {
        thietBi.push({
          maSo: tiepTheo(),
          maLoaiThietBi: maLoai,
          maPhong: undefined,
          ngayTrangBi: iso(addDays(NOW, -int(5, 200))).slice(0, 10),
          tinhTrang: chance(0.92) ? 'TOT' : 'DA_THANH_LY',
          ghiChu: 'Nhập kho, chưa phân bổ',
          ...stamp(),
        });
      }
    }
  }

  /* ── Yêu cầu sửa chữa ── */
  const yeuCauSuaChua: YeuCauSuaChua[] = [];
  {
    const svDangO = sinhVien.filter((s) => s.trangThaiHocVu === 'DANG_HOC');
    const suCoThietBi = [
      'Quạt trần kêu to và rung mạnh khi bật số cao',
      'Đèn nhấp nháy liên tục, có lúc tắt hẳn',
      'Máy nước nóng không lên nhiệt',
      'Cửa tủ bị lệch bản lề, không đóng khít',
      'Chân bàn học bị gãy ốc, lung lay',
      'Bình chữa cháy hết hạn kiểm định',
    ];
    const suCoPhong = [
      'Trần nhà bị thấm nước, ố vàng một mảng lớn',
      'Ống thoát nước nhà vệ sinh bị tắc',
      'Vòi nước lavabo rò rỉ liên tục',
      'Ổ khóa cửa chính bị kẹt, khó mở',
      'Tường bong tróc sơn, ẩm mốc',
      'Bóng đèn hành lang trước phòng bị cháy',
    ];
    const nvXuLy = nhanVienQuanLy.slice(2).map((n) => n.maSo);

    for (let i = 0; i < 86; i++) {
      const sv = pick(svDangO);
      const p = pick(phong.filter((x) => x.tinhTrang !== 'NGUNG_KHAI_THAC'));
      const coThietBi = chance(0.55);
      const tbCuaPhong = thietBi.filter((t) => t.maPhong === p.maSo && t.tinhTrang !== 'DA_THANH_LY');
      const tb = coThietBi && tbCuaPhong.length > 0 ? pick(tbCuaPhong) : undefined;

      const r = rnd();
      const trangThai = r < 0.14 ? 'MOI_TAO' : r < 0.26 ? 'DA_TIEP_NHAN'
        : r < 0.42 ? 'DANG_XU_LY' : r < 0.93 ? 'HOAN_THANH' : 'TU_CHOI';
      const ngayYeuCau = addDays(NOW, -int(1, 180));
      const daXong = trangThai === 'HOAN_THANH';
      const daPhanCong = trangThai !== 'MOI_TAO';

      const rm = rnd();
      yeuCauSuaChua.push({
        maSo: `YC${String(i + 1).padStart(4, '0')}`,
        maSinhVienBao: sv.maSo,
        maPhong: p.maSo,
        maThietBi: tb?.maSo,
        maNhanVienXuLy: daPhanCong ? pick(nvXuLy) : undefined,
        ngayYeuCau: iso(ngayYeuCau),
        moTaSuCo: tb ? pick(suCoThietBi) : pick(suCoPhong),
        mucDo: rm < 0.4 ? 'THAP' : rm < 0.75 ? 'TRUNG_BINH' : rm < 0.94 ? 'CAO' : 'KHAN_CAP',
        trangThai,
        ngayHoanThanh: daXong ? iso(addDays(ngayYeuCau, int(1, 14))) : undefined,
        chiPhi: daXong ? int(5, 160) * 10_000 : undefined,
        ...stamp(),
      });
    }
  }

  /* ── Đợt đăng ký (BR-00: tối đa 1 đợt "Đang mở" trên mỗi học kỳ) ── */
  const dotDangKy: DotDangKy[] = [
    {
      maDot: 'DOT-HK1-2025', maHocKy: 'HK1-2025', tenDot: 'Đợt 1 — Học kỳ 1 năm học 2025-2026',
      ngayMoDon: '2025-08-01T00:00:00+07:00', ngayDongDon: '2025-08-20T23:59:59+07:00',
      trangThai: 'DA_DONG', moTa: 'Đợt đăng ký chính thức đầu năm học.', ...stamp(),
    },
    {
      maDot: 'DOT-HK2-2025', maHocKy: 'HK2-2025', tenDot: 'Đợt 1 — Học kỳ 2 năm học 2025-2026',
      ngayMoDon: '2026-01-05T00:00:00+07:00', ngayDongDon: '2026-01-25T23:59:59+07:00',
      trangThai: 'DA_DONG', moTa: 'Đợt đăng ký học kỳ 2.', ...stamp(),
    },
    {
      // NOW = 27/07/2026 nên đợt này đang trong khoảng nhận đơn
      maDot: 'DOT-HK1-2026', maHocKy: 'HK1-2026', tenDot: 'Đợt 1 — Học kỳ 1 năm học 2026-2027',
      ngayMoDon: iso(addDays(NOW, -12)), ngayDongDon: iso(addDays(NOW, 19)),
      trangThai: 'DANG_MO',
      moTa: 'Đợt đăng ký chính thức. Sinh viên nộp minh chứng diện ưu tiên kèm theo đơn.',
      ...stamp(),
    },
    {
      maDot: 'DOT-HK1-2026-BS', maHocKy: 'HK1-2026', tenDot: 'Đợt bổ sung — Học kỳ 1 năm học 2026-2027',
      ngayMoDon: iso(addDays(NOW, 30)), ngayDongDon: iso(addDays(NOW, 45)),
      trangThai: 'NHAP', moTa: 'Dự kiến mở sau khi kết thúc đợt 1, dành cho chỉ tiêu còn lại.',
      ...stamp(),
    },
  ];

  /* ══════════════════════════════════════════════════════════════════════
   *  ĐƠN ĐĂNG KÝ — SUY RA TỪ TRẠNG THÁI GIƯỜNG, KHÔNG SINH NGẪU NHIÊN
   *
   *  Nguyên tắc bất biến của dữ liệu:
   *    giường DA_CAP            ↔ đúng 1 đơn DA_CAP_GIUONG trỏ tới giường đó
   *    giường TAM_GIU_CHO_DUYET ↔ đúng 1 đơn CHO_DUYET hoặc YEU_CAU_BO_SUNG
   *  Sinh ngẫu nhiên hai bên độc lập sẽ tạo ra dữ liệu mâu thuẫn ngay từ đầu.
   * ══════════════════════════════════════════════════════════════════════ */
  const donDangKy: DonDangKy[] = [];
  {
    const DOT = dotDangKy[2];               // đợt đang nhận đơn
    const hocKyCuaDot = hocKy.find((h) => h.maSo === DOT.maHocKy)!;
    const svKhaDung = sinhVien.filter((s) => s.trangThaiHocVu === 'DANG_HOC');

    /*
     * BỐN SINH VIÊN ĐẦU DANH SÁCH ĐƯỢC DÀNH RIÊNG, KHÔNG NHẬN ĐƠN Ở MỤC (1)–(4):
     *
     *   [0]     tài khoản demo "sinhvien" (xem mục TÀI KHOẢN ĐĂNG NHẬP bên dưới —
     *           svDemo lấy đúng phần tử này). Phải để hồ sơ trống thì người chấm
     *           mới chạy được luồng đăng ký từ đầu; nếu tài khoản này đã có đơn
     *           còn hiệu lực thì BR-00 chặn ngay ở bước 1.
     *   [1..3]  chủ của các phiên giữ chỗ mẫu dựng ở mục (5).
     *
     * Không đụng tới tổng số đơn hay số giường của các mục dưới, chỉ đổi chủ sở hữu.
     *
     * Danh sách bốn hồ sơ này được ghi rõ trong README (mục "Hồ sơ sinh viên dành riêng
     * cho demo") và được bộ kiểm thử p3-buoc2 khẳng định lại — sửa ở đây thì phải cập
     * nhật cả hai nơi, nếu không `npm run test` sẽ báo đỏ.
     */
    const SO_SV_DANH_RIENG = 4;
    const svGiuChoMau = svKhaDung.slice(1, SO_SV_DANH_RIENG);
    const svTaoDon = svKhaDung.slice(SO_SV_DANH_RIENG);

    /*
     * HAI NHÓM SINH VIÊN TÁCH RIÊNG CHO ĐƠN CHỜ DUYỆT VÀ ĐƠN ĐÃ CẤP GIƯỜNG.
     *
     * BR-00 điều kiện 3 và luật xét duyệt đều cấm một sinh viên có hai hồ sơ
     * còn hiệu lực trong cùng một đợt. Nếu phát đơn theo vòng tròn trên toàn bộ
     * danh sách thì mọi sinh viên đang có hồ sơ chờ duyệt cũng đã có sẵn hồ sơ
     * "Đã cấp giường" — nhân viên sẽ KHÔNG duyệt được hồ sơ nào, cả hàng đợi bị
     * khóa cứng ngay từ dữ liệu mẫu.
     *
     * Số giường "Tạm giữ – chờ duyệt" quyết định cần bao nhiêu sinh viên cho
     * nhóm chờ duyệt, nên đếm trực tiếp thay vì ghim một con số tay.
     */
    const soDonChoDuyet = giuong.filter((g) => g.trangThai === 'TAM_GIU_CHO_DUYET').length;
    const svChoDuyet = svTaoDon.slice(0, soDonChoDuyet);
    const svDaCapGiuong = svTaoDon.slice(soDonChoDuyet);

    let iSv = 0;
    let stt = 0;

    const layGiaThang = (maPhong: string): number => {
      const p = phong.find((x) => x.maSo === maPhong)!;
      const gia = giaPhong.find((g) => g.maLoaiPhong === p.maLoaiPhong && !g.ngayHetHieuLuc);
      return gia?.donGiaThang ?? 350_000;
    };

    /** Dựng một đơn hoàn chỉnh: điểm ưu tiên + snapshot tài chính theo BR-03, BR-04. */
    const taoDon = (
      sv: SinhVien,
      maGiuong: string | undefined,
      trangThai: DonDangKy['trangThai'],
      soNgayTruoc: number,
    ): DonDangKy => {
      const nhom = sv.maNhomUuTien ? nhomUuTien.find((n) => n.maSo === sv.maNhomUuTien) : undefined;
      const diemChinhSach = nhom?.diem ?? 0;
      const diemDiaLy = chance(0.35) ? int(2, 10) : 0;   // BR-04: nhập tay ở phiên bản này
      const diemRL = Math.round(sv.diemRenLuyen / 10);

      const maPhong = maGiuong ? maGiuong.slice(0, maGiuong.lastIndexOf('-G')) : undefined;
      const donGia = maPhong ? layGiaThang(maPhong) : 350_000;
      const theChan = CAU_HINH.TIEN_THE_CHAN_TAI_SAN;
      const mienGiam = nhom
        ? (nhom.tyLeMienGiam > 0
            ? Math.round(donGia * hocKyCuaDot.soThang * nhom.tyLeMienGiam)
            : nhom.soTienMienGiamCoDinh)
        : 0;

      const thoiDiem = addDays(NOW, -soNgayTruoc);
      const diem = {
        diemDoiTuongChinhSach: diemChinhSach,
        diemKhoangCachDiaLy: diemDiaLy,
        diemRenLuyen: diemRL,
      };
      const taiChinh = {
        donGiaPhongThangSnapshot: donGia,
        soThangCuaHocKy: hocKyCuaDot.soThang,
        tienTheChanTaiSan: theChan,
        mienGiam,
      };
      return {
        maDon: `DON-2026-${String(++stt).padStart(5, '0')}`,
        maSinhVien: sv.maSo,
        maDot: DOT.maDot,
        maGiuong,
        trangThai,
        thoiDiemVaoTrangThai: iso(addDays(thoiDiem, int(0, 2))),
        thoiGianNop: iso(thoiDiem),
        ...diem,
        diemUuTien: tinhDiemUuTien(diem),
        laDiemTamTinh: trangThai === 'CHO_DUYET' || trangThai === 'YEU_CAU_BO_SUNG',
        ...taiChinh,
        tongLePhi: tinhTongLePhi(taiChinh),
        maNguoiXuLy: trangThai === 'DA_CAP_GIUONG' || trangThai === 'BI_TU_CHOI' ? 'ND002' : undefined,
        thoiDiemXuLy: trangThai === 'DA_CAP_GIUONG' || trangThai === 'BI_TU_CHOI'
          ? iso(addDays(thoiDiem, int(1, 4))) : undefined,
        lyDoTuChoi: trangThai === 'BI_TU_CHOI'
          ? 'Hồ sơ minh chứng diện ưu tiên không hợp lệ, ảnh chụp mờ không đọc được thông tin xác nhận của địa phương.'
          : undefined,
        noiDungCanBoSung: trangThai === 'YEU_CAU_BO_SUNG'
          ? 'Vui lòng bổ sung bản scan rõ nét giấy xác nhận hộ nghèo còn hiệu lực trong năm 2026.'
          : undefined,
        hanBoSung: trangThai === 'YEU_CAU_BO_SUNG' ? iso(addDays(NOW, int(3, 10))) : undefined,
        ...stamp(),
      };
    };

    // 1) Giường DA_CAP → đơn đã duyệt và đã cấp giường
    for (const g of giuong.filter((x) => x.trangThai === 'DA_CAP')) {
      const sv = svDaCapGiuong[iSv++ % svDaCapGiuong.length];
      donDangKy.push(taoDon(sv, g.maGiuong, 'DA_CAP_GIUONG', int(14, 40)));
    }

    /*
     * 2) Giường TAM_GIU_CHO_DUYET → đơn chờ duyệt hoặc yêu cầu bổ sung (đều GIỮ giường)
     *
     * Mỗi sinh viên nhóm này nhận ĐÚNG MỘT đơn — không dùng phép chia dư — để
     * hàng đợi xét duyệt ở bước 3 thực sự duyệt được (xem ghi chú ở phần khai
     * báo svChoDuyet).
     */
    giuong.filter((x) => x.trangThai === 'TAM_GIU_CHO_DUYET').forEach((g, i) => {
      const sv = svChoDuyet[i];
      const trangThai = chance(0.78) ? 'CHO_DUYET' : 'YEU_CAU_BO_SUNG';
      const don = taoDon(sv, g.maGiuong, trangThai, int(1, 11));
      donDangKy.push(don);
      g.maDonGiuCho = don.maDon;   // liên kết ngược giường → đơn
    });

    // 3) Đơn không giữ giường: bị từ chối / đã hủy (giường đã trả về quỹ)
    for (let i = 0; i < 24; i++) {
      const sv = svDaCapGiuong[iSv++ % svDaCapGiuong.length];
      donDangKy.push(taoDon(sv, undefined, chance(0.55) ? 'BI_TU_CHOI' : 'DA_HUY', int(5, 30)));
    }

    // 4) Vài đơn nháp — sinh viên mở form nhưng chưa nộp
    for (let i = 0; i < 5; i++) {
      const sv = svDaCapGiuong[iSv++ % svDaCapGiuong.length];
      const don = taoDon(sv, undefined, 'NHAP', 0);
      don.thoiGianNop = undefined;
      donDangKy.push(don);
    }

    /* ── 5) P3 BƯỚC 2: phiên GIỮ CHỖ đang chạy của sinh viên khác ──
     *
     * Mục đích: màn hình chọn giường luôn có sẵn dữ liệu minh họa quy tắc
     * "không được chọn giường người khác đang giữ" (BR-02) ngay khi mở app,
     * không phải chờ dựng bằng tay.
     *
     * Hạn giữ tính từ THỜI ĐIỂM THẬT lúc sinh dữ liệu chứ không dùng hằng NOW,
     * vì giữ chỗ là ràng buộc thời gian thực — mốc quá khứ sẽ bị bộ quét dọn
     * ngay lần đọc đầu tiên. Để 45 phút cho phiên sống trọn buổi demo; hết hạn
     * thì hệ thống tự trả giường về quỹ, đúng như BR-02 mô tả.
     *
     * CHỈ chuyển giường TRỐNG sang TẠM GIỮ nên không đụng tới số giường
     * "Đã cấp" / "Tạm giữ – chờ duyệt" mà các bộ kiểm thử trước đang neo vào.
     */
    const HAN_GIU_CHO_MAU_PHUT = 45;
    const phongDaDung = new Set<string>();

    for (const sv of svGiuChoMau) {
      // BR-01: chỉ giữ được giường trong phòng phục vụ đúng giới tính của mình
      const g = giuong.find((x) => {
        if (x.trangThai !== 'TRONG' || phongDaDung.has(x.maPhong)) return false;
        const p = phong.find((y) => y.maSo === x.maPhong);
        return p?.tinhTrang === 'DANG_KHAI_THAC' && p.gioiTinhPhucVu === sv.gioiTinh;
      });
      if (!g) continue;

      const don = taoDon(sv, g.maGiuong, 'NHAP', 0);
      don.thoiGianNop = undefined;
      donDangKy.push(don);

      g.trangThai = 'TAM_GIU';
      g.maDonGiuCho = don.maDon;
      g.hanGiuCho = iso(new Date(Date.now() + HAN_GIU_CHO_MAU_PHUT * 60_000));
      // Rải sang phòng khác nhau để sơ đồ nào cũng còn giường trống mà chọn
      phongDaDung.add(g.maPhong);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════
   *  TÀI KHOẢN ĐĂNG NHẬP (MOCK)
   *
   *  ►►► ĐỔI TÊN HIỂN THỊ TẠI ĐÂY ◄◄◄
   *
   *  Tên này xuất hiện ở góc trên bên phải màn hình (cạnh avatar) và được
   *  đồng bộ luôn sang danh mục Nhân viên / Sinh viên tương ứng, nên không
   *  bao giờ bị lệch giữa hai nơi.
   *
   *  LƯU Ý: sau khi sửa, phải bấm avatar góc phải → "Khôi phục dữ liệu mẫu"
   *  rồi tải lại trang. Dữ liệu cũ đang nằm trong localStorage của trình duyệt.
   * ═══════════════════════════════════════════════════════════════════ */
  const TEN_HIEN_THI = {
    sinhVien: 'Đỗ Nguyễn Đức Mạnh',
    nhanVien: 'Huỳnh Thiên Bảo',
    quanTriVien: 'Trần Hoàng Khang',
  };

  // Áp tên cố định lên đúng bản ghi gốc để mọi màn hình đều hiển thị nhất quán
  const svDemo = sinhVien.find((s) => s.trangThaiHocVu === 'DANG_HOC')!;
  svDemo.hoTen = TEN_HIEN_THI.sinhVien;
  // Giới tính phải khớp với tên hiển thị, nếu không bộ lọc phòng nam/nữ (BR-01) sẽ trông vô lý khi demo
  svDemo.gioiTinh = 'NAM';
  nhanVienQuanLy[0].hoTen = TEN_HIEN_THI.quanTriVien;  // NV001 — Trưởng ban, tài khoản "admin"
  nhanVienQuanLy[2].hoTen = TEN_HIEN_THI.nhanVien;     // NV003 — Nhân viên, tài khoản "nhanvien"

  const nguoiDung: NguoiDung[] = [
    {
      maSo: 'ND001', tenDangNhap: 'sinhvien', matKhau: '123456',
      hoTen: svDemo.hoTen, vaiTro: 'SINH_VIEN', maSinhVien: svDemo.maSo,
      trangThai: 'HOAT_DONG', ...stamp(),
    },
    {
      maSo: 'ND002', tenDangNhap: 'nhanvien', matKhau: '123456',
      hoTen: nhanVienQuanLy[2].hoTen, vaiTro: 'NHAN_VIEN_QLKTX', maNhanVien: 'NV003',
      trangThai: 'HOAT_DONG', ...stamp(),
    },
    {
      maSo: 'ND003', tenDangNhap: 'admin', matKhau: '123456',
      hoTen: nhanVienQuanLy[0].hoTen, vaiTro: 'QUAN_TRI_VIEN', maNhanVien: 'NV001',
      trangThai: 'HOAT_DONG', ...stamp(),
    },
  ];

  /* ══════════════════════════════════════════════════════════════════════
   *  P3 BƯỚC 3 — XẾP PHÒNG VÀ NHẬT KÝ KIỂM TOÁN
   *
   *  Hai bảng này SUY RA từ dữ liệu đơn đã có, không sinh ngẫu nhiên:
   *    đơn DA_CAP_GIUONG  → 1 bản ghi XepPhong "Đang ở" + 1 log DUYET
   *    đơn BI_TU_CHOI     → 1 log TU_CHOI kèm đúng lý do đã lưu trên đơn
   *    đơn YEU_CAU_BO_SUNG→ 1 log YEU_CAU_BO_SUNG kèm đúng nội dung đã lưu
   *
   *  Sinh độc lập sẽ tạo ra lịch sử mâu thuẫn với trạng thái hiện tại của đơn —
   *  đúng cái bẫy đã tránh khi dựng quan hệ đơn ↔ giường ở bước 1.
   * ══════════════════════════════════════════════════════════════════════ */
  const xepPhong: XepPhong[] = [];
  const nhatKyKiemToan: NhatKyKiemToan[] = [];
  {
    // Người xử lý mặc định của dữ liệu mẫu: tài khoản nhân viên QLKTX
    const NGUOI_XU_LY = nguoiDung[1];
    const hocKyCuaDot = new Map(dotDangKy.map((d) => [d.maDot, d.maHocKy]));
    let sttXp = 0;
    let sttLog = 0;

    const ghiLog = (
      don: DonDangKy,
      hanhDong: NhatKyKiemToan['hanhDong'],
      thoiDiem: string,
      lyDo?: string,
      giaTriTruoc?: string,
    ): void => {
      nhatKyKiemToan.push({
        maLog: `LOG-${String(++sttLog).padStart(6, '0')}`,
        thoiDiem,
        maNguoiDung: NGUOI_XU_LY.maSo,
        tenNguoiDung: NGUOI_XU_LY.hoTen,
        hanhDong,
        loaiDoiTuong: 'DonDangKy',
        maDoiTuong: don.maDon,
        giaTriTruoc,
        giaTriSau: don.trangThai,
        lyDo,
      });
    };

    /*
     * P3 Bước 4 — cứ 1 trong 12 bản ghi để ở "Chờ nhận phòng".
     *
     * Đại đa số sinh viên trong dữ liệu mẫu là người đã ở từ trước nên phải là
     * "Đang ở" kèm mốc nhận phòng. Nhưng nếu KHÔNG có bản ghi nào chờ nhận thì
     * màn hình check-in mở ra trống trơn, không demo được. Con số 1/12 đủ để
     * mỗi trang danh sách đều có vài dòng thao tác được.
     */
    const CU_MOI_N_BAN_GHI_CHUA_NHAN_PHONG = 12;

    for (const don of donDangKy) {
      if (don.trangThai === 'DA_CAP_GIUONG' && don.maGiuong) {
        const thoiDiem = don.thoiDiemXuLy ?? don.thoiDiemVaoTrangThai;
        const chuaNhanPhong = (sttXp + 1) % CU_MOI_N_BAN_GHI_CHUA_NHAN_PHONG === 0;

        xepPhong.push({
          maXepPhong: `XP-2026-${String(++sttXp).padStart(5, '0')}`,
          maSinhVien: don.maSinhVien,
          maGiuong: don.maGiuong,
          maHocKy: hocKyCuaDot.get(don.maDot) ?? '',
          maDon: don.maDon,
          ngayVao: thoiDiem,
          trangThai: chuaNhanPhong ? 'CHO_NHAN_PHONG' : 'DANG_O',
          // Sinh viên đã ở thì nhận phòng ngay ngày được duyệt
          thoiDiemNhanPhong: chuaNhanPhong ? undefined : thoiDiem,
          maNguoiNhanPhong: chuaNhanPhong ? undefined : NGUOI_XU_LY.maSo,
          ...stamp(),
        });
        ghiLog(don, 'DUYET', thoiDiem, undefined, 'CHO_DUYET');
        if (!chuaNhanPhong) ghiLog(don, 'CHECK_IN', thoiDiem);
      } else if (don.trangThai === 'BI_TU_CHOI') {
        ghiLog(don, 'TU_CHOI', don.thoiDiemXuLy ?? don.thoiDiemVaoTrangThai, don.lyDoTuChoi, 'CHO_DUYET');
      } else if (don.trangThai === 'YEU_CAU_BO_SUNG') {
        ghiLog(don, 'YEU_CAU_BO_SUNG', don.thoiDiemVaoTrangThai, don.noiDungCanBoSung, 'CHO_DUYET');
      }
    }
  }

  return {
    donViDaoTao, nganh, khoaHoc, lop, namHoc, hocKy, nhomUuTien, sinhVien,
    khuKtx, dayNha, loaiPhong, phong, giuong, nhanVienQuanLy, nguoiDung,
    kyLuat, loaiThietBi, thietBi, yeuCauSuaChua,
    giaPhong, dotDangKy, donDangKy,
    xepPhong, nhatKyKiemToan,
    // Cố ý rỗng — xem ghi chú tại khai báo DuLieuMau.hopDong
    hopDong: [],
  };
}
