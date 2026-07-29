/** Kiểm chứng P3 Bước 1: đợt đăng ký (BR-00), bảng giá, tính nhất quán đơn ↔ giường. */
import {
  dotDangKyService, giaPhongService, giuongService, phongService, sinhVienService, hocKyService,
} from '../src/services';
import { tinhTrangThaiDot, dotDangNhanDon } from '../src/config/enums';
import { tinhDiemUuTien, tinhTongLePhi } from '../src/config/constants';
import { db } from '../src/mock/db';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

export async function chay() {
tieuDe('1. Bảng giá phòng (BR-03)');
const gia = await giaPhongService.tatCa();
const loaiPhong = db().loaiPhong;
check(`Bản ghi giá: ${gia.length}`, gia.length === loaiPhong.length * 2);
check('Mỗi loại phòng có đúng 1 giá đang hiệu lực',
  loaiPhong.every(lp => gia.filter(g => g.maLoaiPhong === lp.maSo && !g.ngayHetHieuLuc).length === 1));
check('Khoảng hiệu lực KHÔNG chồng lấn (BR-03)',
  loaiPhong.every(lp => {
    const cua = gia.filter(g => g.maLoaiPhong === lp.maSo)
      .sort((a,b) => a.ngayHieuLuc.localeCompare(b.ngayHieuLuc));
    return cua.every((g,i) => i === 0 || new Date(cua[i-1].ngayHetHieuLuc!) < new Date(g.ngayHieuLuc));
  }));
check('Phòng ít người có đơn giá cao hơn phòng nhiều người', (() => {
  const g4 = gia.find(g => g.maLoaiPhong === 'LP-N4' && !g.ngayHetHieuLuc)!.donGiaThang;
  const g8 = gia.find(g => g.maLoaiPhong === 'LP-N8' && !g.ngayHetHieuLuc)!.donGiaThang;
  return g4 > g8;
})());

tieuDe('2. Đợt đăng ký');
const ds = await dotDangKyService.tatCa();
check(`Số đợt: ${ds.length}`, ds.length === 4);
check('Mọi đợt trỏ tới học kỳ tồn tại',
  ds.every(async () => true) && ds.every(d => db().hocKy.some(h => h.maSo === d.maHocKy)));
check('Mọi đợt có ngày đóng sau ngày mở',
  ds.every(d => new Date(d.ngayDongDon) > new Date(d.ngayMoDon)));
check('BR-00: tối đa 1 đợt DANG_MO trên mỗi học kỳ', (() => {
  const dem: Record<string, number> = {};
  for (const d of ds) if (d.trangThai === 'DANG_MO') dem[d.maHocKy] = (dem[d.maHocKy] ?? 0) + 1;
  return Object.values(dem).every(n => n <= 1);
})());

tieuDe('3. Trạng thái hiển thị suy ra từ thời gian');
const mau = { trangThai: 'DANG_MO' as const, ngayMoDon: '2026-07-01T00:00:00Z', ngayDongDon: '2026-07-31T23:59:59Z' };
check('DANG_MO + trước ngày mở → SAP_MO',
  tinhTrangThaiDot(mau, new Date('2026-06-15')) === 'SAP_MO');
check('DANG_MO + trong khoảng → DANG_NHAN_DON',
  tinhTrangThaiDot(mau, new Date('2026-07-15')) === 'DANG_NHAN_DON');
check('DANG_MO + quá ngày đóng → HET_HAN',
  tinhTrangThaiDot(mau, new Date('2026-08-15')) === 'HET_HAN');
check('NHAP luôn là NHAP dù đang trong khoảng thời gian',
  tinhTrangThaiDot({ ...mau, trangThai: 'NHAP' }, new Date('2026-07-15')) === 'NHAP');
check('DA_DONG luôn là DA_DONG',
  tinhTrangThaiDot({ ...mau, trangThai: 'DA_DONG' }, new Date('2026-07-15')) === 'DA_DONG');
check('Chỉ DANG_NHAN_DON mới cho nộp đơn',
  dotDangNhanDon(mau, new Date('2026-07-15')) === true &&
  dotDangNhanDon(mau, new Date('2026-06-15')) === false &&
  dotDangNhanDon(mau, new Date('2026-08-15')) === false);

const dotMo = await dotDangKyService.dotDangNhanDon();
check(`Có đúng 1 đợt đang nhận đơn: ${dotMo?.maDot}`, dotMo !== null && dotMo.maDot === 'DOT-HK1-2026');
check('Đợt đang mở hiển thị số ngày còn lại > 0', (dotMo?.soNgayConLai ?? 0) > 0);

tieuDe('4. Ràng buộc BR-00 khi ghi');
await phaiNem('Chặn tạo đợt DANG_MO thứ 2 trong cùng học kỳ', 'V-00-5',
  () => dotDangKyService.taoMoi({
    maDot: 'DOT-TEST-TRUNG', maHocKy: 'HK1-2026', tenDot: 'Đợt trùng',
    ngayMoDon: new Date().toISOString(), ngayDongDon: new Date(Date.now() + 864e5).toISOString(),
    trangThai: 'DANG_MO',
  }));
await phaiNem('Chặn ngày đóng trước ngày mở', 'THOI_GIAN_KHONG_HOP_LE',
  () => dotDangKyService.taoMoi({
    maDot: 'DOT-TEST-NGAY', maHocKy: 'HK2-2025', tenDot: 'Sai ngày',
    ngayMoDon: '2026-09-01T00:00:00Z', ngayDongDon: '2026-08-01T00:00:00Z', trangThai: 'NHAP',
  }));
await phaiNem('Chặn công bố đợt sẽ trùng với đợt đang mở', 'V-00-5',
  () => dotDangKyService.congBo('DOT-HK1-2026-BS'));
await phaiNem('Chặn xóa đợt đã có đơn', 'V-08-1', () => dotDangKyService.xoa('DOT-HK1-2026'));
await phaiNem('Chặn đóng đợt còn đơn chưa xử lý', 'CON_DON_CHUA_XU_LY',
  () => dotDangKyService.dongDot('DOT-HK1-2026'));
await phaiNem('Chặn sửa thời gian của đợt đã đóng', 'DOT_DA_DONG',
  () => dotDangKyService.capNhat('DOT-HK1-2025', { ngayDongDon: '2027-01-01T00:00:00Z' }));

tieuDe('5. Vòng đời đợt: tạo → công bố → đóng');
const moi = await dotDangKyService.taoMoi({
  maDot: 'DOT-TEST-OK', maHocKy: 'HK2-2025', tenDot: 'Đợt kiểm thử',
  ngayMoDon: new Date(Date.now() - 864e5).toISOString(),
  ngayDongDon: new Date(Date.now() + 5 * 864e5).toISOString(),
  trangThai: 'NHAP',
});
check('Tạo đợt NHAP thành công', moi.trangThai === 'NHAP');
check('Đợt NHAP không nhận đơn', !dotDangNhanDon(moi));
const daCongBo = await dotDangKyService.congBo('DOT-TEST-OK');
check('Công bố → DANG_MO', daCongBo.trangThai === 'DANG_MO');
check('Sau công bố, đợt bắt đầu nhận đơn', dotDangNhanDon(daCongBo));
await phaiNem('Không công bố lại đợt đã mở', 'TRANG_THAI_KHONG_HOP_LE',
  () => dotDangKyService.congBo('DOT-TEST-OK'));
const daDong = await dotDangKyService.dongDot('DOT-TEST-OK');
check('Đóng đợt không có đơn → thành công', daDong.trangThai === 'DA_DONG');
await dotDangKyService.xoa('DOT-TEST-OK');
check('Xóa được đợt chưa có đơn', (await dotDangKyService.chiTiet('DOT-TEST-OK')) === null);

tieuDe('6. Tính nhất quán ĐƠN ↔ GIƯỜNG (quan trọng nhất)');
const don = db().donDangKy;
const giuong = await giuongService.tatCa();
const gDaCap = giuong.filter(g => g.trangThai === 'DA_CAP');
const gTamGiu = giuong.filter(g => g.trangThai === 'TAM_GIU_CHO_DUYET');
const donCapGiuong = don.filter(d => d.trangThai === 'DA_CAP_GIUONG');
const donGiuCho = don.filter(d => d.trangThai === 'CHO_DUYET' || d.trangThai === 'YEU_CAU_BO_SUNG');

check(`Giường DA_CAP (${gDaCap.length}) ↔ đơn DA_CAP_GIUONG (${donCapGiuong.length})`,
  gDaCap.length === donCapGiuong.length);
check(`Giường TAM_GIU_CHO_DUYET (${gTamGiu.length}) ↔ đơn giữ chỗ (${donGiuCho.length})`,
  gTamGiu.length === donGiuCho.length);
check('Mọi đơn giữ giường đều trỏ tới giường tồn tại',
  [...donCapGiuong, ...donGiuCho].every(d => d.maGiuong && giuong.some(g => g.maGiuong === d.maGiuong)));
check('Không có giường nào bị 2 đơn cùng giữ', (() => {
  const ds = [...donCapGiuong, ...donGiuCho].map(d => d.maGiuong!);
  return new Set(ds).size === ds.length;
})());
check('Đơn BI_TU_CHOI và DA_HUY đều KHÔNG giữ giường (BR-02)',
  don.filter(d => d.trangThai === 'BI_TU_CHOI' || d.trangThai === 'DA_HUY').every(d => !d.maGiuong));
check('Đơn YEU_CAU_BO_SUNG VẪN giữ giường (đã chốt)',
  don.filter(d => d.trangThai === 'YEU_CAU_BO_SUNG').every(d => Boolean(d.maGiuong)));
check('Giường TAM_GIU_CHO_DUYET có maDonGiuCho trỏ đúng đơn',
  gTamGiu.every(g => {
    const d = don.find(x => x.maDon === g.maDonGiuCho);
    return Boolean(d) && d!.maGiuong === g.maGiuong;
  }));
check('Mọi đơn trỏ tới sinh viên và đợt tồn tại',
  don.every(d => db().sinhVien.some(s => s.maSo === d.maSinhVien) && db().dotDangKy.some(x => x.maDot === d.maDot)));

tieuDe('7. Công thức BR-03 và BR-04 trên dữ liệu đơn');
check('diemUuTien = tổng đúng 3 thành phần (BR-04)',
  don.every(d => d.diemUuTien === tinhDiemUuTien(d)));
check('tongLePhi khớp công thức BR-03 và làm tròn lên bội số 1.000',
  don.every(d => d.tongLePhi === tinhTongLePhi(d) && d.tongLePhi % 1000 === 0));
check('Đơn giá snapshot khớp bảng giá đang hiệu lực của loại phòng',
  donCapGiuong.slice(0, 50).every(d => {
    const maPhong = d.maGiuong!.slice(0, d.maGiuong!.lastIndexOf('-G'));
    const p = db().phong.find(x => x.maSo === maPhong)!;
    const g = gia.find(x => x.maLoaiPhong === p.maLoaiPhong && !x.ngayHetHieuLuc)!;
    return d.donGiaPhongThangSnapshot === g.donGiaThang;
  }));
check('soThangCuaHocKy khớp học kỳ của đợt', (() => {
  const hk = db().hocKy.find(h => h.maSo === 'HK1-2026')!;
  return don.every(d => d.soThangCuaHocKy === hk.soThang);
})());
check('Đơn chờ duyệt đều ở trạng thái điểm "Tạm tính" (BR-04)',
  donGiuCho.every(d => d.laDiemTamTinh));
check('Đơn bị từ chối đều có lý do >= 20 ký tự (BR-06)',
  don.filter(d => d.trangThai === 'BI_TU_CHOI').every(d => (d.lyDoTuChoi?.length ?? 0) >= 20));
check('Đơn yêu cầu bổ sung đều có nội dung và hạn chót (BR-06)',
  don.filter(d => d.trangThai === 'YEU_CAU_BO_SUNG')
    .every(d => Boolean(d.noiDungCanBoSung) && Boolean(d.hanBoSung)));
check('Đơn NHAP chưa có thời gian nộp',
  don.filter(d => d.trangThai === 'NHAP').every(d => !d.thoiGianNop));

tieuDe('8. Thống kê và hồi quy');
const tk = await dotDangKyService.thongKe();
check('Thống kê đợt nhất quán', tk.tongSo === ds.length && tk.dangNhanDon === 1);
const cothongke = await dotDangKyService.danhSachCoThongKe({ soDong: 0 });
check('danhSachCoThongKe trả đủ đợt kèm số đơn',
  cothongke.tongSo === ds.length &&
  cothongke.duLieu.find(d => d.maDot === 'DOT-HK1-2026')!.soDon > 0);
const locMo = await dotDangKyService.danhSachCoThongKe({ boLoc: { trangThaiHienThi: 'DANG_NHAN_DON' }, soDong: 0 });
check(`Lọc theo trạng thái hiển thị: ${locMo.tongSo} đợt`, locMo.tongSo === 1);
check('Phòng và sinh viên không bị ảnh hưởng',
  (await phongService.tatCa()).length === 224 && (await sinhVienService.tatCa()).length === 240);
check('Học kỳ vẫn đủ 5', (await hocKyService.tatCa()).length === 5);

tieuDe('9. Dung lượng lưu trữ');
const kichThuoc = JSON.stringify(db()).length;
const mb = kichThuoc / 1024 / 1024;
console.log(`     Kích thước DB: ${mb.toFixed(2)} MB · ${don.length} đơn · ${giuong.length} giường · ${db().thietBi.length} thiết bị`);
check(`DB dưới ngưỡng an toàn localStorage (5 MB)`, mb < 4.5);

  return ketThuc('P3 BƯỚC 1 — ĐỢT ĐĂNG KÝ');
}
