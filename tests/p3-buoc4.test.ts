/**
 * Kiểm chứng P3 Bước 4: quản lý lưu trú — nhận phòng, trả phòng, chuyển phòng.
 *
 * Gia hạn lưu trú KHÔNG nằm trong bước này: CDM v2 §3.12 đặt NgayBatDau/NgayKetThuc
 * ở HOPDONG, nên gia hạn được hoãn sang Bước 5 cùng hợp đồng (quyết định đã chốt).
 */
import {
  luuTruService, nhanTraPhongService, chuyenPhongService, nhatKyService,
  xetDuyetService, tinhQuyCho,
} from '../src/services';
import { kiemTraCheckIn, kiemTraCheckOut, kiemTraChuyenPhong } from '../src/services';
import { laChuyenTrangThaiXepPhongHopLe } from '../src/config/enums';
import { db } from '../src/mock/db';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

export async function chay() {
const maNhanVien = db().nguoiDung.find((u) => u.tenDangNhap === 'nhanvien')!.maSo;

tieuDe('1. Dữ liệu nền và máy trạng thái lưu trú');
const tk = await luuTruService.thongKe();
check(`Tổng bản ghi lưu trú: ${tk.tongSo}`, tk.tongSo > 0);
check(`Có ${tk.choNhanPhong} bản ghi "Chờ nhận phòng" để demo check-in`, tk.choNhanPhong > 0);
check(`Có ${tk.dangO} bản ghi "Đang ở"`, tk.dangO > 0);
check('Chờ nhận phòng + Đang ở = số bản ghi còn hiệu lực',
  tk.choNhanPhong + tk.dangO === tk.conHieuLuc);
check('Bản ghi "Đang ở" đều có mốc nhận phòng, "Chờ nhận phòng" thì không',
  db().xepPhong.filter((x) => x.trangThai === 'DANG_O').every((x) => Boolean(x.thoiDiemNhanPhong))
  && db().xepPhong.filter((x) => x.trangThai === 'CHO_NHAN_PHONG')
    .every((x) => !x.thoiDiemNhanPhong));

check('Máy trạng thái một chiều, không quay ngược',
  laChuyenTrangThaiXepPhongHopLe('CHO_NHAN_PHONG', 'DANG_O')
  && laChuyenTrangThaiXepPhongHopLe('DANG_O', 'DA_TRA_PHONG')
  && laChuyenTrangThaiXepPhongHopLe('DANG_O', 'DA_CHUYEN_PHONG')
  && !laChuyenTrangThaiXepPhongHopLe('DANG_O', 'CHO_NHAN_PHONG')
  && !laChuyenTrangThaiXepPhongHopLe('DA_TRA_PHONG', 'DANG_O')
  && !laChuyenTrangThaiXepPhongHopLe('CHO_NHAN_PHONG', 'DA_CHUYEN_PHONG'));

tieuDe('2. Danh sách lưu trú');
const ds = await luuTruService.danhSach({ soDong: 0 });
check(`Danh sách trả ${ds.tongSo} bản ghi`, ds.tongSo === tk.tongSo);
check('Mặc định đẩy việc cần làm lên đầu: chờ nhận phòng trước',
  ds.duLieu[0].trangThai === 'CHO_NHAN_PHONG');
check('Mỗi dòng có đủ thông tin tra cứu cho màn hình',
  ds.duLieu.every((r) => r.hoTenSinhVien !== '—' && r.maPhong.length > 0
    && r.tenLoaiPhong.length > 0 && r.ngayKetThucDuKien.length > 0));
check('Ngày kết thúc dự kiến suy đúng từ học kỳ',
  ds.duLieu.every((r) => {
    const hk = db().hocKy.find((h) => h.maSo === r.maHocKy);
    return !hk || r.ngayKetThucDuKien === hk.ngayKetThuc;
  }));

const locCho = await luuTruService.danhSach({ boLoc: { trangThai: 'CHO_NHAN_PHONG' }, soDong: 0 });
check(`Lọc theo trạng thái: ${locCho.tongSo} chờ nhận phòng`,
  locCho.tongSo === tk.choNhanPhong
  && locCho.duLieu.every((r) => r.trangThai === 'CHO_NHAN_PHONG'));

const timKiem = await luuTruService.danhSach({ timKiem: ds.duLieu[0].maSinhVien, soDong: 0 });
check('Tìm kiếm theo MSSV hoạt động', timKiem.tongSo > 0);

const trang1 = await luuTruService.danhSach({ trang: 1, soDong: 10 });
check('Phân trang trả đúng 10 dòng', trang1.duLieu.length === 10 && trang1.tongSo === tk.tongSo);

const sapXep = await luuTruService.danhSach({ sapXepTheo: 'maSinhVien', chieuSapXep: 'asc', soDong: 0 });
check('Sắp xếp theo MSSV tăng dần',
  sapXep.duLieu.every((r, i, a) => i === 0 || a[i - 1].maSinhVien.localeCompare(r.maSinhVien, 'vi') <= 0));

tieuDe('3. Check-in thành công');
const choNhan = locCho.duLieu[0];
const maPhongCheckIn = choNhan.maPhong;
const soDangOTruoc = tinhQuyCho(maPhongCheckIn).soSinhVienDangO;
const quyChoTruoc = tinhQuyCho(maPhongCheckIn).soChoKhaDung;

check('Trước khi check-in, bản ghi được đánh dấu check-in được',
  choNhan.checkInDuoc && !choNhan.checkOutDuoc && !choNhan.chuyenPhongDuoc);

const daNhan = await nhanTraPhongService.checkIn({
  maXepPhong: choNhan.maXepPhong, maNguoiThucHien: maNhanVien, ghiChu: 'Đã bàn giao chìa khóa và thẻ từ.',
});
check('Chuyển sang "Đang ở"', daNhan.trangThai === 'DANG_O');
check('Ghi nhận thời điểm, người thực hiện và ghi chú',
  Boolean(daNhan.thoiDiemNhanPhong) && daNhan.maNguoiNhanPhong === maNhanVien
  && daNhan.ghiChuNhanPhong === 'Đã bàn giao chìa khóa và thẻ từ.');
check('Giường KHÔNG đổi trạng thái — vẫn "Đã cấp" từ lúc duyệt',
  db().giuong.find((g) => g.maGiuong === choNhan.maGiuong)!.trangThai === 'DA_CAP');
check('Quỹ chỗ của phòng không đổi',
  tinhQuyCho(maPhongCheckIn).soChoKhaDung === quyChoTruoc);
check('Số sinh viên đang ở của phòng tăng đúng 1 (TD-02 đã xử lý)',
  tinhQuyCho(maPhongCheckIn).soSinhVienDangO === soDangOTruoc + 1);

tieuDe('4. Không check-in được khi sai điều kiện');
await phaiNem('Chặn check-in hai lần', 'DA_CHECK_IN',
  () => nhanTraPhongService.checkIn({ maXepPhong: choNhan.maXepPhong, maNguoiThucHien: maNhanVien }));

const dangO = (await luuTruService.danhSach({ boLoc: { trangThai: 'DANG_O' }, soDong: 0 })).duLieu[0];
await phaiNem('Chặn check-in bản ghi đang ở', 'DA_CHECK_IN',
  () => nhanTraPhongService.checkIn({ maXepPhong: dangO.maXepPhong, maNguoiThucHien: maNhanVien }));

// Hồ sơ chưa được duyệt thì không thể có bản ghi lưu trú; dựng tình huống dữ liệu hỏng
const xpThu = db().xepPhong.find((x) => x.trangThai === 'CHO_NHAN_PHONG')!;
const donCua = db().donDangKy.find((d) => d.maDon === xpThu.maDon)!;
const trangThaiGoc = donCua.trangThai;
donCua.trangThai = 'CHO_DUYET';
check('Chặn check-in khi hồ sơ chưa được duyệt',
  kiemTraCheckIn(xpThu)?.ma === 'HO_SO_CHUA_DUYET');
await phaiNem('Service cũng chặn check-in khi hồ sơ chưa duyệt', 'HO_SO_CHUA_DUYET',
  () => nhanTraPhongService.checkIn({ maXepPhong: xpThu.maXepPhong, maNguoiThucHien: maNhanVien }));
donCua.trangThai = trangThaiGoc;

tieuDe('5. Chuyển phòng thành công');
const nguon = (await luuTruService.danhSach({ boLoc: { trangThai: 'DANG_O' }, soDong: 0 }))
  .duLieu.find((r) => r.chuyenPhongDuoc)!;
const giuongCu = nguon.maGiuong;
const phongCu = nguon.maPhong;

const ungVien = await luuTruService.giuongChuyenDuoc(nguon.maXepPhong);
check(`Có ${ungVien.length} giường ứng viên`, ungVien.length > 0);
check('BR-01: mọi giường ứng viên đều ở phòng đúng giới tính và đang khai thác',
  ungVien.every((g) => {
    const p = db().phong.find((x) => x.maSo === g.maPhongHienThi)!;
    const sv = db().sinhVien.find((s) => s.maSo === nguon.maSinhVien)!;
    return p.gioiTinhPhucVu === sv.gioiTinh && p.tinhTrang === 'DANG_KHAI_THAC';
  }));
check('Giường hiện tại không nằm trong danh sách ứng viên',
  ungVien.every((g) => g.maGiuong !== giuongCu));
check('Chỉ giường "Trống" mới chọn được',
  ungVien.every((g) => g.chonDuoc === (g.trangThai === 'TRONG')));

const dsPhongMoi = await luuTruService.phongChuyenDuoc(nguon.maXepPhong);
check('Danh sách phòng chuyển được đều còn chỗ trống',
  dsPhongMoi.length > 0 && dsPhongMoi.every((p) => p.soChoTrong > 0));

const giuongMoi = ungVien.find((g) => g.chonDuoc && g.maPhongHienThi !== phongCu)!;
const phongMoi = giuongMoi.maPhongHienThi;
const quyChoPhongCuTruoc = tinhQuyCho(phongCu).soChoKhaDung;
const quyChoPhongMoiTruoc = tinhQuyCho(phongMoi).soChoKhaDung;
const soBanGhiTruoc = db().xepPhong.length;

const kq = await chuyenPhongService.chuyenPhong({
  maXepPhong: nguon.maXepPhong, maGiuongMoi: giuongMoi.maGiuong,
  maNguoiThucHien: maNhanVien, lyDo: 'Sinh viên đề nghị chuyển sang phòng gần lớp học hơn.',
});

check('Bản ghi cũ đóng lại ở "Đã chuyển phòng"',
  kq.cu.trangThai === 'DA_CHUYEN_PHONG' && kq.cu.lyDoKetThuc === 'CHUYEN_PHONG'
  && Boolean(kq.cu.ngayRa));
check('Sinh bản ghi MỚI thay vì sửa đè — lịch sử được giữ',
  db().xepPhong.length === soBanGhiTruoc + 1
  && kq.moi.maXepPhong !== kq.cu.maXepPhong);
check('Bản ghi mới ở "Đang ở" tại giường mới',
  kq.moi.trangThai === 'DANG_O' && kq.moi.maGiuong === giuongMoi.maGiuong
  && Boolean(kq.moi.thoiDiemNhanPhong));
check('Giường cũ trở về "Trống"',
  db().giuong.find((g) => g.maGiuong === giuongCu)!.trangThai === 'TRONG');
check('Giường mới chuyển sang "Đã cấp"',
  db().giuong.find((g) => g.maGiuong === giuongMoi.maGiuong)!.trangThai === 'DA_CAP');
check('BR-01: quỹ chỗ phòng cũ tăng 1, phòng mới giảm 1',
  tinhQuyCho(phongCu).soChoKhaDung === quyChoPhongCuTruoc + 1
  && tinhQuyCho(phongMoi).soChoKhaDung === quyChoPhongMoiTruoc - 1);
check('Bản ghi cũ KHÔNG còn hiệu lực, bản ghi mới thì có',
  db().xepPhong.find((x) => x.maXepPhong === kq.cu.maXepPhong)!.trangThai === 'DA_CHUYEN_PHONG'
  && db().xepPhong.find((x) => x.maXepPhong === kq.moi.maXepPhong)!.trangThai === 'DANG_O');

tieuDe('6. Không chuyển phòng được khi vi phạm điều kiện');
const dangOKhac = (await luuTruService.danhSach({ boLoc: { trangThai: 'DANG_O' }, soDong: 0 }))
  .duLieu.find((r) => r.maXepPhong !== kq.moi.maXepPhong && r.chuyenPhongDuoc)!;

// Phải chọn giường ĐÃ CẤP ở phòng CÙNG giới tính, nếu không BR-01 sẽ chặn trước
// và ta không kiểm được đúng luật "giường đã có người"
const svDangOKhac = db().sinhVien.find((s) => s.maSo === dangOKhac.maSinhVien)!;
const giuongDaCap = db().giuong.find((g) => {
  if (g.trangThai !== 'DA_CAP' || g.maGiuong === dangOKhac.maGiuong) return false;
  const p = db().phong.find((x) => x.maSo === g.maPhong);
  return p?.tinhTrang === 'DANG_KHAI_THAC' && p.gioiTinhPhucVu === svDangOKhac.gioiTinh;
})!;
await phaiNem('Chặn chuyển sang giường đã có người', 'GIUONG_DA_BI_CHIEM',
  () => chuyenPhongService.chuyenPhong({
    maXepPhong: dangOKhac.maXepPhong, maGiuongMoi: giuongDaCap.maGiuong,
    maNguoiThucHien: maNhanVien, lyDo: 'Thử chuyển sang giường đã có người ở.',
  }));

const svKhacGioi = db().sinhVien.find((s) => s.maSo === dangOKhac.maSinhVien)!;
const phongKhacGioi = db().phong.find(
  (p) => p.gioiTinhPhucVu !== svKhacGioi.gioiTinh && p.tinhTrang === 'DANG_KHAI_THAC'
    && db().giuong.some((g) => g.maPhong === p.maSo && g.trangThai === 'TRONG'),
)!;
const giuongKhacGioi = db().giuong.find(
  (g) => g.maPhong === phongKhacGioi.maSo && g.trangThai === 'TRONG',
)!;
await phaiNem('BR-01: chặn chuyển sang phòng sai giới tính', 'V-01-1',
  () => chuyenPhongService.chuyenPhong({
    maXepPhong: dangOKhac.maXepPhong, maGiuongMoi: giuongKhacGioi.maGiuong,
    maNguoiThucHien: maNhanVien, lyDo: 'Thử chuyển sang phòng khác giới tính.',
  }));

await phaiNem('Chặn chuyển sang chính giường đang ở', 'GIUONG_TRUNG',
  () => chuyenPhongService.chuyenPhong({
    maXepPhong: dangOKhac.maXepPhong, maGiuongMoi: dangOKhac.maGiuong,
    maNguoiThucHien: maNhanVien, lyDo: 'Thử chuyển sang chính giường hiện tại.',
  }));

await phaiNem('Chặn chuyển phòng khi thiếu lý do', 'THIEU_LY_DO',
  () => chuyenPhongService.chuyenPhong({
    maXepPhong: dangOKhac.maXepPhong, maGiuongMoi: giuongMoi.maGiuong,
    maNguoiThucHien: maNhanVien, lyDo: '   ',
  }));

const daChuyen = db().xepPhong.find((x) => x.maXepPhong === kq.cu.maXepPhong)!;
check('Chặn chuyển phòng bản ghi đã kết thúc',
  kiemTraChuyenPhong(daChuyen, giuongMoi.maGiuong)?.ma === 'CHUYEN_TRANG_THAI_KHONG_HOP_LE');

check('Các lần bị chặn KHÔNG làm thay đổi dữ liệu',
  db().xepPhong.find((x) => x.maXepPhong === dangOKhac.maXepPhong)!.trangThai === 'DANG_O'
  && db().giuong.find((g) => g.maGiuong === dangOKhac.maGiuong)!.trangThai === 'DA_CAP');

tieuDe('7. Check-out thành công');
// Chừa sinh viên vừa chuyển phòng lại để mục 12 còn kiểm tra được chỗ ở hiện tại
const raPhong = (await luuTruService.danhSach({ boLoc: { trangThai: 'DANG_O' }, soDong: 0 }))
  .duLieu.find((r) => r.checkOutDuoc && r.maSinhVien !== nguon.maSinhVien)!;
const phongRa = raPhong.maPhong;
const quyChoRaTruoc = tinhQuyCho(phongRa).soChoKhaDung;
const dangORaTruoc = tinhQuyCho(phongRa).soSinhVienDangO;

const daRa = await nhanTraPhongService.checkOut({
  maXepPhong: raPhong.maXepPhong, maNguoiThucHien: maNhanVien,
  lyDo: 'HET_HOC_KY', ghiChu: 'Đã kiểm tra phòng, không có hư hỏng.',
});
check('Chuyển sang "Đã trả phòng"', daRa.trangThai === 'DA_TRA_PHONG');
check('Ghi nhận ngày ra, lý do, người thực hiện và ghi chú',
  Boolean(daRa.ngayRa) && daRa.lyDoKetThuc === 'HET_HOC_KY'
  && daRa.maNguoiTraPhong === maNhanVien && Boolean(daRa.ghiChuTraPhong));
check('BR-02: giường trở về "Trống"',
  db().giuong.find((g) => g.maGiuong === raPhong.maGiuong)!.trangThai === 'TRONG');
check('BR-01: quỹ chỗ của phòng tăng đúng 1',
  tinhQuyCho(phongRa).soChoKhaDung === quyChoRaTruoc + 1);
check('Số sinh viên đang ở giảm đúng 1',
  tinhQuyCho(phongRa).soSinhVienDangO === dangORaTruoc - 1);

tieuDe('8. Không check-out được khi sai điều kiện');
await phaiNem('Chặn check-out hai lần', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => nhanTraPhongService.checkOut({
    maXepPhong: raPhong.maXepPhong, maNguoiThucHien: maNhanVien, lyDo: 'TU_NGUYEN_TRA',
  }));

const chuaNhan = (await luuTruService.danhSach({ boLoc: { trangThai: 'CHO_NHAN_PHONG' }, soDong: 0 })).duLieu[0];
await phaiNem('Chặn check-out khi chưa check-in', 'CHUA_CHECK_IN',
  () => nhanTraPhongService.checkOut({
    maXepPhong: chuaNhan.maXepPhong, maNguoiThucHien: maNhanVien, lyDo: 'TU_NGUYEN_TRA',
  }));
check('Bộ kiểm tra nói đúng lý do cho màn hình',
  kiemTraCheckOut(db().xepPhong.find((x) => x.maXepPhong === chuaNhan.maXepPhong)!)?.ma
    === 'CHUA_CHECK_IN');

tieuDe('9. Hủy chỗ sinh viên không tới nhận');
const quyChoHuyTruoc = tinhQuyCho(chuaNhan.maPhong).soChoKhaDung;
const daHuy = await nhanTraPhongService.huyChoChuaNhan({
  maXepPhong: chuaNhan.maXepPhong, maNguoiThucHien: maNhanVien,
});
check('Chuyển sang "Đã trả phòng" kèm ghi chú phân biệt',
  daHuy.trangThai === 'DA_TRA_PHONG'
  && daHuy.ghiChuTraPhong === 'Sinh viên không tới nhận phòng');
check('Không có mốc nhận phòng vì chưa ai từng ở', !daHuy.thoiDiemNhanPhong);
check('BR-01: giường trở về quỹ, phòng tăng 1 chỗ',
  db().giuong.find((g) => g.maGiuong === chuaNhan.maGiuong)!.trangThai === 'TRONG'
  && tinhQuyCho(chuaNhan.maPhong).soChoKhaDung === quyChoHuyTruoc + 1);

tieuDe('10. Check-out hàng loạt');
const loat = (await luuTruService.danhSach({ boLoc: { trangThai: 'DANG_O' }, soDong: 0 }))
  .duLieu.filter((r) => r.checkOutDuoc && r.maSinhVien !== nguon.maSinhVien).slice(0, 4);
check('Chuẩn bị được 4 bản ghi', loat.length === 4);

const kqLoat = await nhanTraPhongService.checkOutHangLoat(
  [...loat.map((r) => r.maXepPhong), 'XP-KHONG-TON-TAI'],
  maNhanVien, 'HET_HOC_KY', 'Kết thúc học kỳ, trả phòng tập thể.',
);
check(`Hàng loạt: ${kqLoat.thanhCong.length} thành công`, kqLoat.thanhCong.length === 4);
check('Bản ghi không tồn tại được gom vào thất bại, không làm hỏng cả lượt',
  kqLoat.thatBai.length === 1 && kqLoat.thatBai[0].ma === 'KHONG_TIM_THAY');
check('Cả 4 giường đều trở về "Trống"',
  loat.every((r) => db().giuong.find((g) => g.maGiuong === r.maGiuong)!.trangThai === 'TRONG'));

tieuDe('11. Timeline lưu trú (BR-09)');
const timeline = await luuTruService.timeline(kq.moi.maXepPhong);
check(`Timeline hồ sơ ${kq.moi.maDon} có ${timeline.length} mốc`, timeline.length >= 2);
check('Timeline chỉ gộp mốc CỦA CÙNG HỒ SƠ, không kéo lần lưu trú khác vào',
  timeline.every((l) => l.loaiDoiTuong === 'DonDangKy'
    ? l.maDoiTuong === kq.moi.maDon
    : [kq.cu.maXepPhong, kq.moi.maXepPhong].includes(l.maDoiTuong)));
check('Sắp theo thời gian tăng dần',
  timeline.every((l, i, a) => i === 0 || a[i - 1].thoiDiem <= l.thoiDiem));
check('Gộp cả mốc của ĐƠN và mốc của XẾP PHÒNG',
  timeline.some((l) => l.loaiDoiTuong === 'DonDangKy')
  && timeline.some((l) => l.loaiDoiTuong === 'XepPhong'));
check('Có mốc chuyển phòng ghi rõ giường cũ → giường mới',
  timeline.some((l) => l.hanhDong === 'CHUYEN_PHONG' && (l.lyDo ?? '').includes(giuongCu)));
check('Mỗi mốc ghi đủ người thực hiện và thời điểm',
  timeline.every((l) => Boolean(l.maNguoiDung) && Boolean(l.tenNguoiDung) && Boolean(l.thoiDiem)));

const tlCheckIn = await nhatKyService.theoDoiTuong('XepPhong', choNhan.maXepPhong);
check('Timeline bản ghi vừa check-in có mốc CHECK_IN kèm ghi chú',
  tlCheckIn.some((l) => l.hanhDong === 'CHECK_IN' && l.maNguoiDung === maNhanVien
    && (l.lyDo ?? '').includes('chìa khóa')));

const chiTiet = await luuTruService.chiTiet(kq.moi.maXepPhong);
check('Chi tiết trả đủ thông tin sinh viên, học vụ, phòng và lịch sử',
  chiTiet !== null && chiTiet.sinhVien.maSo === nguon.maSinhVien
  && chiTiet.hocVu.tenLop.length > 0 && chiTiet.phong !== null
  && chiTiet.lichSu.length > 0);
check('Chi tiết liệt kê được các lần xếp phòng trước đó',
  (chiTiet?.lichSuXepPhong.length ?? 0) >= 1
  && chiTiet!.lichSuXepPhong.some((x) => x.maXepPhong === kq.cu.maXepPhong));

tieuDe('12. Bất biến dữ liệu sau toàn bộ thao tác');
const giuongSau = db().giuong;
const xpSau = db().xepPhong;

check('Tổng số giường không đổi', giuongSau.length === 1354);
/*
 * KHÔNG assert "mỗi sinh viên tối đa một bản ghi còn hiệu lực" trên toàn bộ dữ
 * liệu: bộ sinh dữ liệu mẫu có 938 giường đã cấp nhưng chỉ 240 sinh viên, nên
 * mỗi sinh viên gánh tới 7 chỗ ở — vi phạm BR-02 ngay từ seed (ghi nhận TD-05).
 * Thay vào đó kiểm rằng THAO TÁC của bước 4 không làm tình hình xấu thêm: sinh
 * viên vừa chuyển phòng phải còn đúng một bản ghi cho mỗi giường đang giữ.
 */
check('Không giường nào bị hai bản ghi còn hiệu lực cùng chiếm', (() => {
  const conHieuLuc = xpSau.filter(
    (x) => x.trangThai === 'DANG_O' || x.trangThai === 'CHO_NHAN_PHONG',
  );
  return new Set(conHieuLuc.map((x) => x.maGiuong)).size === conHieuLuc.length;
})());
check('Mỗi giường "Đã cấp" ứng với đúng một bản ghi lưu trú còn hiệu lực', (() => {
  const conHieuLuc = xpSau.filter(
    (x) => x.trangThai === 'DANG_O' || x.trangThai === 'CHO_NHAN_PHONG',
  );
  const daCap = giuongSau.filter((g) => g.trangThai === 'DA_CAP');
  return daCap.length === conHieuLuc.length
    && conHieuLuc.every((x) => daCap.some((g) => g.maGiuong === x.maGiuong));
})());
check('Bản ghi đã kết thúc đều có ngày ra và lý do kết thúc',
  xpSau.filter((x) => x.trangThai === 'DA_TRA_PHONG' || x.trangThai === 'DA_CHUYEN_PHONG')
    .every((x) => Boolean(x.ngayRa) && Boolean(x.lyDoKetThuc)));
check('Không bản ghi đã kết thúc nào còn giữ giường đang "Đã cấp" của mình', (() => {
  const daKetThuc = xpSau.filter((x) => x.trangThai === 'DA_TRA_PHONG');
  return daKetThuc.every((x) => {
    // Giường có thể đã được cấp lại cho người khác, nhưng KHÔNG được trỏ về bản ghi này
    const conHieuLuc = xpSau.find(
      (y) => y.maGiuong === x.maGiuong
        && (y.trangThai === 'DANG_O' || y.trangThai === 'CHO_NHAN_PHONG'),
    );
    return !conHieuLuc || conHieuLuc.maXepPhong !== x.maXepPhong;
  });
})());
const traCuu = await xetDuyetService.xepPhongCuaSinhVien(nguon.maSinhVien);
const hienTai = await luuTruService.luuTruHienTai(nguon.maSinhVien);
check('Hai đường tra cứu chỗ ở hiện tại cho cùng một bản ghi',
  Boolean(traCuu) && traCuu?.maXepPhong === hienTai?.maXepPhong);
check('Bản ghi tra cứu được luôn còn hiệu lực',
  traCuu !== null
  && (traCuu.trangThai === 'DANG_O' || traCuu.trangThai === 'CHO_NHAN_PHONG'));

const mb = JSON.stringify(db()).length / 1024 / 1024;
console.log(`     Kích thước DB: ${mb.toFixed(2)} MB · ${xpSau.length} bản ghi lưu trú · ${db().nhatKyKiemToan.length} log`);
check('DB vẫn dưới ngưỡng an toàn localStorage', mb < 4.5);

  return ketThuc('P3 BƯỚC 4 — QUẢN LÝ LƯU TRÚ');
}
