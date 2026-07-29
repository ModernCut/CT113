/**
 * Kiểm chứng P3 Bước 2: đăng ký KTX và giữ chỗ 10 phút.
 *
 * Chạy thẳng trên tầng service nên khi thay mock bằng API thật vẫn dùng lại được.
 */
import { dangKyService, giuChoService, giuongService, tinhQuyCho } from '../src/services';
import { THOI_GIAN_GIU_CHO_MS } from '../src/config/constants';
import { tinhDiemUuTien, tinhTongLePhi } from '../src/config/constants';
import { tinhMucDoLapDay } from '../src/config/enums';
import { db } from '../src/mock/db';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

export async function chay() {
/** Sinh viên gắn với tài khoản demo "sinhvien". */
const maSv = db().nguoiDung.find((u) => u.tenDangNhap === 'sinhvien')!.maSinhVien!;
const sv = db().sinhVien.find((s) => s.maSo === maSv)!;

tieuDe('1. Dữ liệu nền cho luồng đăng ký');
check(`Tài khoản demo trỏ tới sinh viên ${maSv}`, Boolean(sv));
check('Sinh viên demo đang học', sv.trangThaiHocVu === 'DANG_HOC');
check('Sinh viên demo CHƯA có hồ sơ nào (để chạy được luồng từ đầu)',
  db().donDangKy.every((d) => d.maSinhVien !== maSv));

/*
 * Các mã dưới đây được LIỆT KÊ TRONG README (mục "Hồ sơ sinh viên dành riêng cho demo").
 * Khẳng định lại ở đây để nếu ai sửa bộ sinh dữ liệu làm lệch danh sách thì test báo đỏ,
 * thay vì để tài liệu âm thầm nói sai với người chấm.
 */
check('Mã sinh viên demo khớp README', maSv === 'B22000000');

const giuMau = db().giuong.filter((g) => g.trangThai === 'TAM_GIU');
check(`Seed có ${giuMau.length} phiên giữ chỗ của sinh viên khác`, giuMau.length === 3);
check('Ba hồ sơ giữ chỗ đúng như README', (() => {
  const mong = [
    { maSv: 'B22000002', maGiuong: 'A1-101-G02' },
    { maSv: 'B23000004', maGiuong: 'A1-102-G05' },
    { maSv: 'B24000003', maGiuong: 'B1-101-G04' },
  ];
  return mong.every((m) => {
    const g = giuMau.find((x) => x.maGiuong === m.maGiuong);
    if (!g) return false;
    return db().donDangKy.find((d) => d.maDon === g.maDonGiuCho)?.maSinhVien === m.maSv;
  });
})());
check('Bốn hồ sơ dành riêng đều KHÔNG nhận đơn từ vòng phát chung', (() => {
  const danhRieng = ['B22000000', 'B22000002', 'B23000004', 'B24000003'];
  return danhRieng.every((ma) => {
    const don = db().donDangKy.filter((d) => d.maSinhVien === ma);
    // Tài khoản demo: 0 đơn. Ba hồ sơ giữ chỗ: đúng 1 đơn Nháp của chính phiên giữ chỗ.
    return ma === 'B22000000'
      ? don.length === 0
      : don.length === 1 && don[0].trangThai === 'NHAP';
  });
})());
check('Mỗi phiên giữ chỗ mẫu đều còn hạn và trỏ tới một đơn Nháp',
  giuMau.every((g) => {
    const con = new Date(g.hanGiuCho!).getTime() > Date.now();
    const don = db().donDangKy.find((d) => d.maDon === g.maDonGiuCho);
    return con && don?.trangThai === 'NHAP' && don.maGiuong === g.maGiuong;
  }));
check('Các phiên giữ chỗ mẫu nằm ở các phòng khác nhau',
  new Set(giuMau.map((g) => g.maPhong)).size === giuMau.length);

tieuDe('2. BR-00 — điều kiện đăng ký');
const dk = await dangKyService.kiemTraDieuKien(maSv);
check('Sinh viên demo đủ điều kiện đăng ký', dk.duDieuKien);
check('Có đợt đang nhận đơn kèm theo kết quả', dk.dot?.maDot === 'DOT-HK1-2026');
check('Trả về đủ 4 điều kiện có mã truy vết', dk.dieuKien.length === 4
  && dk.dieuKien.every((d) => /^V-00-\d$/.test(d.ma)));

const svBaoLuu = db().sinhVien.find((s) => s.trangThaiHocVu === 'BAO_LUU')!;
const dkBaoLuu = await dangKyService.kiemTraDieuKien(svBaoLuu.maSo);
check('Sinh viên bảo lưu KHÔNG đủ điều kiện (BR-00 điều kiện 1)',
  !dkBaoLuu.duDieuKien && dkBaoLuu.dieuKien.find((d) => d.ma === 'V-00-1')?.dat === false);

const klChan = db().kyLuat.find((k) => k.mucDo === 'BUOC_ROI_KTX'
  && new Date(k.ngayHieuLuc) <= new Date() && new Date() <= new Date(k.ngayHetHieuLuc))!;
const dkKyLuat = await dangKyService.kiemTraDieuKien(klChan.maSinhVien);
check('Sinh viên bị "Buộc rời KTX" KHÔNG đủ điều kiện (BR-00 điều kiện 4)',
  dkKyLuat.dieuKien.find((d) => d.ma === 'V-00-2')?.dat === false);

tieuDe('3. BR-01 — lọc loại phòng và phòng theo giới tính');
const dsLoai = await dangKyService.loaiPhongKhaDung(maSv);
check(`Chỉ hiện loại phòng phục vụ giới tính ${sv.gioiTinh}`,
  dsLoai.length > 0 && dsLoai.every((l) => l.phanLoaiNamNu === sv.gioiTinh));
check('Loại phòng có đơn giá đang hiệu lực (BR-03)', dsLoai.every((l) => l.donGiaThang > 0));

const dsPhong = await dangKyService.phongKhaDung(maSv, undefined, { soDong: 0 });
check(`Phòng khả dụng: ${dsPhong.tongSo}`, dsPhong.tongSo > 0);
check('Mọi phòng đều đúng giới tính phục vụ',
  dsPhong.duLieu.every((p) => p.gioiTinhPhucVu === sv.gioiTinh));
check('Không lọt phòng ngừng khai thác hay đang sửa chữa',
  dsPhong.duLieu.every((p) => p.tinhTrang === 'DANG_KHAI_THAC'));
check('mucDoLapDay khớp công thức từ quỹ chỗ',
  dsPhong.duLieu.every((p) => p.mucDoLapDay === tinhMucDoLapDay(p.soChoKhaDung, p.soGiuongThietKe)));
check('Phòng hết chỗ bị đánh dấu không chọn được',
  dsPhong.duLieu.every((p) => p.chonDuoc === (p.soChoKhaDung > 0)));

const locDay = await dangKyService.phongKhaDung(maSv, undefined,
  { boLoc: { mucDoLapDay: 'CON_NHIEU' }, soDong: 0 });
check('Bộ lọc theo mức lấp đầy hoạt động',
  locDay.tongSo > 0 && locDay.duLieu.every((p) => p.mucDoLapDay === 'CON_NHIEU'));

tieuDe('4. Sơ đồ giường');
const phongMuc = dsPhong.duLieu.find((p) => p.soChoKhaDung > 0)!;
const soDo = await dangKyService.soDoGiuong(phongMuc.maSo, maSv);
check(`Sơ đồ phòng ${phongMuc.maSo} có ${soDo.length} giường, sắp theo STT`,
  soDo.length === phongMuc.soGiuongThietKe && soDo.every((g, i) => i === 0 || soDo[i - 1].stt < g.stt));
check('Chỉ giường Trống mới chọn được',
  soDo.every((g) => g.chonDuoc === (g.trangThai === 'TRONG')));
check('Giường không chọn được đều có lý do hiển thị cho sinh viên',
  soDo.filter((g) => !g.chonDuoc).every((g) => Boolean(g.lyDoKhongChon)));

tieuDe('5. Các trường hợp bị chặn khi chọn giường');
// Chạy TRƯỚC khi sinh viên giữ chỗ: lúc này BR-00 đã đạt nên lỗi trả về phản
// ánh đúng trạng thái giường, không bị luật khác chặn trước.
await phaiNem('Chặn chọn giường đã có người ở', 'V-02-1',
  () => dangKyService.batDauGiuCho(maSv,
    db().giuong.find((g) => g.trangThai === 'DA_CAP')!.maGiuong));

await phaiNem('Chặn chọn giường người khác đang giữ', 'V-02-1',
  () => dangKyService.batDauGiuCho(maSv, giuMau[0].maGiuong));

await phaiNem('Chặn chọn giường đang ngừng khai thác', 'V-02-1',
  () => dangKyService.batDauGiuCho(maSv,
    db().giuong.find((g) => g.trangThai === 'NGUNG_KHAI_THAC')!.maGiuong));

const phongKhacGioi = db().phong.find((p) => p.gioiTinhPhucVu !== sv.gioiTinh
  && p.tinhTrang === 'DANG_KHAI_THAC'
  && db().giuong.some((g) => g.maPhong === p.maSo && g.trangThai === 'TRONG'))!;
await phaiNem('BR-01: chặn chọn phòng khác giới tính phục vụ', 'V-01-1',
  () => dangKyService.batDauGiuCho(maSv,
    db().giuong.find((g) => g.maPhong === phongKhacGioi.maSo && g.trangThai === 'TRONG')!.maGiuong));

check('Các lần bị chặn KHÔNG để lại hồ sơ rác',
  db().donDangKy.every((d) => d.maSinhVien !== maSv));

tieuDe('6. BR-02 — bắt đầu giữ chỗ');
const giuongTrong = soDo.find((g) => g.chonDuoc)!;
const quyChoTruoc = tinhQuyCho(phongMuc.maSo).soChoKhaDung;

const phien = await dangKyService.batDauGiuCho(maSv, giuongTrong.maGiuong);
check(`Giữ được giường ${phien.maGiuong}`, phien.maGiuong === giuongTrong.maGiuong);
check('Sinh ra hồ sơ mới đúng định dạng mã', /^DON-\d{4}-\d{5}$/.test(phien.maDon));

const gDaGiu = db().giuong.find((g) => g.maGiuong === phien.maGiuong)!;
check('Giường chuyển sang "Tạm giữ"', gDaGiu.trangThai === 'TAM_GIU');
check('Giường trỏ ngược về đơn đang giữ', gDaGiu.maDonGiuCho === phien.maDon);
check('Hạn giữ chỗ đúng bằng tham số cấu hình',
  Math.abs(new Date(gDaGiu.hanGiuCho!).getTime() - Date.now() - THOI_GIAN_GIU_CHO_MS) < 5_000);
check('Đếm ngược còn lại > 0 và không vượt quá thời hạn',
  phien.msConLai > 0 && phien.msConLai <= THOI_GIAN_GIU_CHO_MS);

const donTam = db().donDangKy.find((d) => d.maDon === phien.maDon)!;
check('Hồ sơ tạm ở trạng thái "Nháp"', donTam.trangThai === 'NHAP');
check('Hồ sơ tạm chưa có thời gian nộp', !donTam.thoiGianNop);
check('BR-01: quỹ chỗ của phòng giảm đúng 1',
  tinhQuyCho(phongMuc.maSo).soChoKhaDung === quyChoTruoc - 1);

tieuDe('7. BR-03 / BR-04 trên hồ sơ vừa tạo');
check('diemUuTien = tổng đúng 3 thành phần', donTam.diemUuTien === tinhDiemUuTien(donTam));
check('tongLePhi khớp công thức và làm tròn lên bội số 1.000',
  donTam.tongLePhi === tinhTongLePhi(donTam) && donTam.tongLePhi % 1000 === 0);
check('Đơn giá đóng băng khớp bảng giá đang hiệu lực của loại phòng', (() => {
  const gia = db().giaPhong.find((g) => g.maLoaiPhong === phongMuc.maLoaiPhong && !g.ngayHetHieuLuc)!;
  return donTam.donGiaPhongThangSnapshot === gia.donGiaThang;
})());
check('Điểm đang ở trạng thái "Tạm tính" (BR-04)', donTam.laDiemTamTinh);

tieuDe('8. BR-02 — mỗi sinh viên chỉ giữ một giường');
await phaiNem('Chặn giữ giường thứ hai cùng lúc', 'V-02-2',
  () => dangKyService.batDauGiuCho(maSv,
    soDo.find((g) => g.chonDuoc && g.maGiuong !== phien.maGiuong)!.maGiuong));
check('Giường đầu tiên không bị ảnh hưởng bởi lần thử thứ hai',
  db().giuong.find((g) => g.maGiuong === phien.maGiuong)!.trangThai === 'TAM_GIU');

tieuDe('9. Xác nhận đăng ký');
const daXacNhan = await dangKyService.xacNhan(phien.maDon);
check('Hồ sơ chuyển sang "Chờ duyệt"', daXacNhan.trangThai === 'CHO_DUYET');
check('BR-04: ghi nhận thời gian nộp để phá thế đồng điểm', Boolean(daXacNhan.thoiGianNop));

const gSauXacNhan = db().giuong.find((g) => g.maGiuong === phien.maGiuong)!;
check('Giường chuyển sang "Tạm giữ – chờ duyệt"', gSauXacNhan.trangThai === 'TAM_GIU_CHO_DUYET');
check('Đã dừng bộ đếm (không còn hạn giữ chỗ)', gSauXacNhan.hanGiuCho === undefined);
check('Giường VẪN được giữ, chưa trả về quỹ',
  tinhQuyCho(phongMuc.maSo).soChoKhaDung === quyChoTruoc - 1);
check('Không còn phiên giữ chỗ đang chạy',
  (await dangKyService.giuChoHienTai(maSv)) === null);

await phaiNem('BR-00: chặn đăng ký lần hai trong cùng một đợt', 'V-00-3',
  () => dangKyService.batDauGiuCho(maSv, soDo.find((g) => g.chonDuoc)!.maGiuong));

tieuDe('10. Hồ sơ của tôi');
const dsDon = await dangKyService.donCuaToi(maSv);
check('Sinh viên thấy đúng 1 hồ sơ', dsDon.length === 1 && dsDon[0].maDon === phien.maDon);
check('Hồ sơ hiển thị đủ phòng, giường, đợt',
  dsDon[0].maPhong === phongMuc.maSo && dsDon[0].maGiuong === phien.maGiuong
  && dsDon[0].tenDot.length > 0);
check('Hồ sơ "Chờ duyệt" vẫn cho phép sinh viên tự hủy', dsDon[0].huyDuoc);
check('Không còn đếm ngược sau khi xác nhận', dsDon[0].msConLai === 0);

tieuDe('11. Hủy đăng ký — trả giường về quỹ');
await dangKyService.huy(phien.maDon);
const gSauHuy = db().giuong.find((g) => g.maGiuong === phien.maGiuong)!;
check('Giường trở về "Trống"', gSauHuy.trangThai === 'TRONG');
check('Đã gỡ liên kết đơn giữ chỗ', gSauHuy.maDonGiuCho === undefined);
check('Quỹ chỗ trở lại như trước khi giữ',
  tinhQuyCho(phongMuc.maSo).soChoKhaDung === quyChoTruoc);

const donSauHuy = db().donDangKy.find((d) => d.maDon === phien.maDon)!;
check('Hồ sơ đã nộp được giữ lại ở trạng thái "Đã hủy" để truy vết',
  donSauHuy.trangThai === 'DA_HUY' && donSauHuy.maGiuong === undefined);

tieuDe('12. BR-02 — hết thời gian giữ chỗ');
const phien2 = await dangKyService.batDauGiuCho(maSv,
  (await dangKyService.soDoGiuong(phongMuc.maSo, maSv)).find((g) => g.chonDuoc)!.maGiuong);
check('Tạo được phiên giữ chỗ mới để thử hết hạn', phien2.msConLai > 0);

// Tua đồng hồ: đẩy mốc hết hạn về quá khứ
db().giuong.find((g) => g.maGiuong === phien2.maGiuong)!.hanGiuCho =
  new Date(Date.now() - 1_000).toISOString();

check('Bộ quét nhận diện phiên đã quá hạn', giuChoService.dsHetHan().length === 1);

// Bất kỳ thao tác đọc nào cũng kích hoạt bộ quét (lazy expiry)
await dangKyService.giuChoHienTai(maSv);

const gHetHan = db().giuong.find((g) => g.maGiuong === phien2.maGiuong)!;
check('Hết giờ → giường tự trở về "Trống"', gHetHan.trangThai === 'TRONG');
check('Hết giờ → gỡ hạn và liên kết đơn',
  gHetHan.hanGiuCho === undefined && gHetHan.maDonGiuCho === undefined);
check('Hết giờ → hồ sơ tạm bị xóa hẳn',
  !db().donDangKy.some((d) => d.maDon === phien2.maDon));
check('Quỹ chỗ được hoàn trả', tinhQuyCho(phongMuc.maSo).soChoKhaDung === quyChoTruoc);
check('Sau khi dọn, không còn phiên nào quá hạn', giuChoService.dsHetHan().length === 0);

await phaiNem('Chặn xác nhận một phiên đã hết hạn', 'V-02-3',
  () => dangKyService.xacNhan(phien2.maDon));

tieuDe('13. Hủy hồ sơ Nháp và bất biến sau kiểm thử');
const phien3 = await dangKyService.batDauGiuCho(maSv,
  (await dangKyService.soDoGiuong(phongMuc.maSo, maSv)).find((g) => g.chonDuoc)!.maGiuong);
await dangKyService.huy(phien3.maDon);
check('Hủy hồ sơ Nháp thì xóa hẳn, không để lại rác',
  !db().donDangKy.some((d) => d.maDon === phien3.maDon));
check('Giường của hồ sơ Nháp đã hủy trở về "Trống"',
  db().giuong.find((g) => g.maGiuong === phien3.maGiuong)!.trangThai === 'TRONG');

const tatCaGiuong = await giuongService.tatCa();
check(`Tổng số giường không đổi: ${tatCaGiuong.length}`, tatCaGiuong.length === 1354);
check('Mọi giường đang giữ chỗ đều trỏ tới một đơn có thật',
  tatCaGiuong.filter((g) => g.trangThai === 'TAM_GIU' || g.trangThai === 'TAM_GIU_CHO_DUYET')
    .every((g) => Boolean(g.maDonGiuCho)
      && db().donDangKy.some((d) => d.maDon === g.maDonGiuCho && d.maGiuong === g.maGiuong)));
check('Không giường nào ở "Tạm giữ" mà thiếu hạn giữ chỗ',
  tatCaGiuong.filter((g) => g.trangThai === 'TAM_GIU').every((g) => Boolean(g.hanGiuCho)));
check('Không giường nào "Tạm giữ – chờ duyệt" còn đếm ngược',
  tatCaGiuong.filter((g) => g.trangThai === 'TAM_GIU_CHO_DUYET').every((g) => !g.hanGiuCho));

  return ketThuc('P3 BƯỚC 2 — ĐĂNG KÝ VÀ GIỮ CHỖ');
}
