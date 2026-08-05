/**
 * Kiểm chứng P4.1: quản lý hợp đồng lưu trú (UC-23).
 *
 * Trọng tâm là ADR-001: HopDong.maPhong là ảnh chụp lúc ký và KHÔNG đổi khi sinh
 * viên chuyển phòng; phòng hiện tại luôn tính từ XepPhong còn hiệu lực.
 *
 * Bảng hopDong CỐ Ý rỗng trong dữ liệu mẫu (quyết định P4.1), nên mọi hợp đồng
 * dùng ở đây đều do chính bộ kiểm thử tạo qua luồng nghiệp vụ thật.
 */
import {
  hopDongService, chuyenPhongService, luuTruService, nhatKyService,
} from '../src/services';
import {
  kiemTraKichHoat, kiemTraMocThoiGian, kiemTraSua, kiemTraThanhLy, kiemTraXoa,
} from '../src/services';
import {
  laChuyenTrangThaiHopDongHopLe, tinhTrangThaiHopDong, TrangThaiHopDong,
} from '../src/config/enums';
import { CAU_HINH } from '../src/config/constants';
import { db } from '../src/mock/db';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

/** yyyy-mm-dd cách hôm nay `soNgay` ngày. */
const ngay = (soNgay: number) =>
  new Date(Date.now() + soNgay * 86_400_000).toISOString().slice(0, 10);

export async function chay() {
const maNhanVien = db().nguoiDung.find((u) => u.tenDangNhap === 'nhanvien')!.maSo;
const maAdmin = db().nguoiDung.find((u) => u.tenDangNhap === 'admin')!.maSo;

tieuDe('1. Trạng thái lưu trữ tách khỏi trạng thái hiển thị');
check('Enum lưu trữ chỉ có 3 giá trị, KHÔNG chứa SAP_HET_HAN / DA_HET_HAN',
  Object.keys(TrangThaiHopDong).length === 3
  && !('SAP_HET_HAN' in TrangThaiHopDong) && !('DA_HET_HAN' in TrangThaiHopDong));

const mau = { trangThai: 'DANG_HIEU_LUC' as const, ngayBatDau: ngay(-60) };
check('Đang hiệu lực, còn xa hạn → giữ nguyên DANG_HIEU_LUC',
  tinhTrangThaiHopDong({ ...mau, ngayKetThuc: ngay(90) }, 30) === 'DANG_HIEU_LUC');
check('Còn đúng ngưỡng cảnh báo → SAP_HET_HAN',
  tinhTrangThaiHopDong({ ...mau, ngayKetThuc: ngay(29) }, 30) === 'SAP_HET_HAN');
check('Quá hạn → DA_HET_HAN',
  tinhTrangThaiHopDong({ ...mau, ngayKetThuc: ngay(-1) }, 30) === 'DA_HET_HAN');
check('Dự thảo và đã thanh lý KHÔNG bao giờ thành sắp/đã hết hạn',
  tinhTrangThaiHopDong({ trangThai: 'DU_THAO', ngayBatDau: ngay(-90), ngayKetThuc: ngay(-30) }, 30) === 'DU_THAO'
  && tinhTrangThaiHopDong({ trangThai: 'DA_THANH_LY', ngayBatDau: ngay(-90), ngayKetThuc: ngay(-30) }, 30) === 'DA_THANH_LY');
check('Ngưỡng lấy từ CAU_HINH.NGUONG_SAP_HET_HAN_NGAY',
  CAU_HINH.NGUONG_SAP_HET_HAN_NGAY === 30);

check('Máy trạng thái một chiều, không quay ngược',
  laChuyenTrangThaiHopDongHopLe('DU_THAO', 'DANG_HIEU_LUC')
  && laChuyenTrangThaiHopDongHopLe('DU_THAO', 'DA_THANH_LY')
  && laChuyenTrangThaiHopDongHopLe('DANG_HIEU_LUC', 'DA_THANH_LY')
  && !laChuyenTrangThaiHopDongHopLe('DANG_HIEU_LUC', 'DU_THAO')
  && !laChuyenTrangThaiHopDongHopLe('DA_THANH_LY', 'DANG_HIEU_LUC'));

tieuDe('2. Dữ liệu nền — bảng hợp đồng cố ý rỗng');
check('Không có hợp đồng nào trong dữ liệu mẫu', db().hopDong.length === 0);
check('Không bản ghi lưu trú nào trỏ tới hợp đồng',
  db().xepPhong.every((x) => x.maHopDong === undefined));

const ungVien = await hopDongService.ungVienKyHopDong();
check(`Có ${ungVien.length} sinh viên đủ điều kiện ký hợp đồng`, ungVien.length > 0);
check('Mỗi sinh viên chỉ xuất hiện MỘT lần dù có nhiều bản ghi lưu trú (TD-05)',
  new Set(ungVien.map((u) => u.maSinhVien)).size === ungVien.length);
check('Ứng viên có sẵn phòng, giường, đơn và mốc thời gian gợi ý (UC-23 bước 2)',
  ungVien.every((u) => u.maPhong && u.maGiuong && u.maDon
    && u.ngayBatDauGoiY && u.ngayKetThucGoiY));

tieuDe('3. Tạo hợp đồng (UC-23 bước 3)');
const uv = ungVien[0];
const hd = await hopDongService.taoMoi({
  maSinhVien: uv.maSinhVien,
  ngayKy: uv.ngayBatDauGoiY,
  ngayBatDau: uv.ngayBatDauGoiY,
  ngayKetThuc: uv.ngayKetThucGoiY,
  ghiChu: 'Hợp đồng học kỳ 1 năm học 2026-2027.',
  maNguoiThucHien: maNhanVien,
});
check('Mã hợp đồng đúng định dạng HD-[năm]-[5 chữ số]', /^HD-\d{4}-\d{5}$/.test(hd.maHopDong));
check('Trạng thái khởi tạo là "Dự thảo"', hd.trangThai === 'DU_THAO');
check('Tự điền maPhong, maGiuongBanDau, maDon từ bản ghi lưu trú (UC-23 bước 2)',
  hd.maPhong === uv.maPhong && hd.maGiuongBanDau === uv.maGiuong && hd.maDon === uv.maDon);
check('Bản ghi lưu trú được nối ngược về hợp đồng',
  db().xepPhong.find((x) => x.maXepPhong === uv.maXepPhong)!.maHopDong === hd.maHopDong);
check('Ghi nhật ký TAO_HOP_DONG (BR-09)',
  db().nhatKyKiemToan.some((l) => l.loaiDoiTuong === 'HopDong'
    && l.maDoiTuong === hd.maHopDong && l.hanhDong === 'TAO_HOP_DONG'));

const coTt = (await hopDongService.danhSach({ soDong: 0 })).duLieu
  .find((h) => h.maHopDong === hd.maHopDong)!;
check('Sinh viên vừa ký biến mất khỏi danh sách ứng viên',
  (await hopDongService.ungVienKyHopDong()).every((u) => u.maSinhVien !== uv.maSinhVien));

tieuDe('4. ADR-001 — phòng lúc ký tách khỏi phòng hiện tại');
check('Ngay sau khi ký, phòng hiện tại trùng phòng lúc ký',
  coTt.phongHienTai === hd.maPhong && coTt.daChuyenPhong === false);
check('Trường phongHienTai KHÔNG được lưu trong dữ liệu',
  !('phongHienTai' in db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!));

tieuDe('5. UC-23 G2 — ràng buộc mốc thời gian');
check('kiemTraMocThoiGian cho qua bộ ngày hợp lệ',
  kiemTraMocThoiGian({ ngayKy: ngay(0), ngayBatDau: ngay(1), ngayKetThuc: ngay(120) }) === null);
check('Chặn ngày ký sau ngày bắt đầu',
  kiemTraMocThoiGian({ ngayKy: ngay(5), ngayBatDau: ngay(1), ngayKetThuc: ngay(120) })?.ma === 'G2');
check('Chặn ngày kết thúc trước ngày bắt đầu',
  kiemTraMocThoiGian({ ngayKy: ngay(0), ngayBatDau: ngay(30), ngayKetThuc: ngay(10) })?.ma === 'G2');

const uv2 = (await hopDongService.ungVienKyHopDong())[0];
await phaiNem('Service chặn tạo hợp đồng có ngày ký sau ngày bắt đầu', 'G2',
  () => hopDongService.taoMoi({
    maSinhVien: uv2.maSinhVien, ngayKy: ngay(10), ngayBatDau: ngay(1),
    ngayKetThuc: ngay(120), maNguoiThucHien: maNhanVien,
  }));

tieuDe('6. UC-23 G1 — mỗi sinh viên tối đa một hợp đồng còn hiệu lực');
await phaiNem('Chặn tạo hợp đồng thứ hai cho cùng sinh viên', 'G1',
  () => hopDongService.taoMoi({
    maSinhVien: uv.maSinhVien, ngayKy: ngay(0), ngayBatDau: ngay(0),
    ngayKetThuc: ngay(120), maNguoiThucHien: maNhanVien,
  }));

const svChuaXepCho = db().sinhVien.find(
  (s) => !db().xepPhong.some((x) => x.maSinhVien === s.maSo
    && (x.trangThai === 'DANG_O' || x.trangThai === 'CHO_NHAN_PHONG')),
)!;
await phaiNem('Chặn ký hợp đồng cho sinh viên chưa được xếp chỗ', 'CHUA_XEP_PHONG',
  () => hopDongService.taoMoi({
    maSinhVien: svChuaXepCho.maSo, ngayKy: ngay(0), ngayBatDau: ngay(0),
    ngayKetThuc: ngay(120), maNguoiThucHien: maNhanVien,
  }));

tieuDe('7. Sửa bản dự thảo');
const daSua = await hopDongService.capNhat(hd.maHopDong, {
  ngayKetThuc: ngay(150), ghiChu: 'Đã hiệu chỉnh thời hạn theo lịch học kỳ.',
});
check('Cập nhật được ngày kết thúc và ghi chú',
  daSua.ngayKetThuc === ngay(150) && daSua.ghiChu?.includes('hiệu chỉnh') === true);
check('maPhong KHÔNG đổi sau khi sửa (ADR-001)', daSua.maPhong === hd.maPhong);
await phaiNem('Chặn sửa thành bộ ngày không hợp lệ', 'G2',
  () => hopDongService.capNhat(hd.maHopDong, { ngayBatDau: ngay(200) }));

tieuDe('8. UC-23 bước 4 — kích hoạt');
const daKichHoat = await hopDongService.kichHoat(hd.maHopDong, maNhanVien);
check('Chuyển sang "Đang hiệu lực"', daKichHoat.trangThai === 'DANG_HIEU_LUC');
check('Ghi nhật ký KICH_HOAT_HOP_DONG với giá trị trước/sau',
  db().nhatKyKiemToan.some((l) => l.maDoiTuong === hd.maHopDong
    && l.hanhDong === 'KICH_HOAT_HOP_DONG'
    && l.giaTriTruoc === 'DU_THAO' && l.giaTriSau === 'DANG_HIEU_LUC'));
await phaiNem('Không kích hoạt lại hợp đồng đã hiệu lực', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => hopDongService.kichHoat(hd.maHopDong, maNhanVien));
check('Hợp đồng đã kích hoạt thì KHÔNG sửa được nữa',
  kiemTraSua(db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!)?.ma === 'HOP_DONG_DA_KY');
await phaiNem('Service chặn sửa hợp đồng đã kích hoạt', 'HOP_DONG_DA_KY',
  () => hopDongService.capNhat(hd.maHopDong, { ghiChu: 'thử sửa' }));

tieuDe('9. UC-23 G3 — chỉ xóa được bản dự thảo');
await phaiNem('Chặn xóa hợp đồng đang hiệu lực', 'G3',
  () => hopDongService.xoa(hd.maHopDong));
check('Bộ kiểm tra nói đúng lý do cho màn hình',
  kiemTraXoa(db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!)?.ma === 'G3');

const uvXoa = (await hopDongService.ungVienKyHopDong())[0];
const hdXoa = await hopDongService.taoMoi({
  maSinhVien: uvXoa.maSinhVien, ngayKy: ngay(0), ngayBatDau: ngay(0),
  ngayKetThuc: ngay(120), maNguoiThucHien: maNhanVien,
});
check('Bản dự thảo xóa được', kiemTraXoa(hdXoa) === null);
await hopDongService.xoa(hdXoa.maHopDong);
check('Đã xóa khỏi dữ liệu',
  !db().hopDong.some((h) => h.maHopDong === hdXoa.maHopDong));
check('Gỡ liên kết trên bản ghi lưu trú, không để tham chiếu treo',
  db().xepPhong.every((x) => x.maHopDong !== hdXoa.maHopDong));
check('Sinh viên quay lại danh sách ứng viên sau khi xóa dự thảo',
  (await hopDongService.ungVienKyHopDong()).some((u) => u.maSinhVien === uvXoa.maSinhVien));

tieuDe('10. ADR-001 — chuyển phòng KHÔNG đụng tới hợp đồng');
const luuTru = db().xepPhong.find((x) => x.maHopDong === hd.maHopDong)!;
// Chỉ chuyển được khi đang ở; nếu bản ghi mới chờ nhận phòng thì check-in trước
if (luuTru.trangThai === 'CHO_NHAN_PHONG') {
  await (await import('../src/services')).nhanTraPhongService.checkIn({
    maXepPhong: luuTru.maXepPhong, maNguoiThucHien: maNhanVien,
  });
}

const phongLucKy = hd.maPhong;
const ungVienGiuong = await luuTruService.giuongChuyenDuoc(luuTru.maXepPhong);
const giuongMoi = ungVienGiuong.find((g) => g.chonDuoc && g.maPhongHienThi !== phongLucKy)!;

const kqChuyen = await chuyenPhongService.chuyenPhong({
  maXepPhong: luuTru.maXepPhong,
  maGiuongMoi: giuongMoi.maGiuong,
  maNguoiThucHien: maNhanVien,
  lyDo: 'Kiểm chứng ADR-001: hợp đồng không được đổi theo.',
});

const hdSauChuyen = db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!;
check('⭐ maPhong của hợp đồng GIỮ NGUYÊN phòng lúc ký',
  hdSauChuyen.maPhong === phongLucKy);
check('⭐ maGiuongBanDau cũng giữ nguyên',
  hdSauChuyen.maGiuongBanDau === hd.maGiuongBanDau);
check('Bản ghi lưu trú mới kế thừa maHopDong',
  kqChuyen.moi.maHopDong === hd.maHopDong);

const sauChuyen = (await hopDongService.danhSach({ soDong: 0 })).duLieu
  .find((h) => h.maHopDong === hd.maHopDong)!;
check('⭐ phongHienTai đọc ra PHÒNG MỚI, không phải phòng lúc ký',
  sauChuyen.phongHienTai === giuongMoi.maPhongHienThi
  && sauChuyen.phongHienTai !== sauChuyen.maPhong);
check('⭐ Cờ daChuyenPhong bật lên để màn hình cảnh báo được',
  sauChuyen.daChuyenPhong === true);
check('giuongHienTai trỏ đúng giường mới',
  sauChuyen.giuongHienTai === giuongMoi.maGiuong);

tieuDe('11. Chi tiết hợp đồng — một hợp đồng bao nhiều bản ghi lưu trú');
const chiTiet = await hopDongService.chiTiet(hd.maHopDong);
check('Trả đủ thông tin sinh viên và học vụ',
  chiTiet !== null && chiTiet.sinhVien.maSo === hd.maSinhVien
  && chiTiet.hocVu.tenLop.length > 0);
check('Liệt kê được cả hai bản ghi lưu trú của hợp đồng (CDM v2 §3.12)',
  (chiTiet?.lichSuLuuTru.length ?? 0) === 2
  && chiTiet!.lichSuLuuTru.some((x) => x.maXepPhong === kqChuyen.cu.maXepPhong)
  && chiTiet!.lichSuLuuTru.some((x) => x.maXepPhong === kqChuyen.moi.maXepPhong));
check('Lịch sử lưu trú sắp theo thời gian tăng dần',
  chiTiet!.lichSuLuuTru.every((x, i, a) => i === 0 || a[i - 1].ngayVao <= x.ngayVao));
check('Timeline có mốc tạo và kích hoạt hợp đồng',
  chiTiet!.lichSu.some((l) => l.hanhDong === 'TAO_HOP_DONG')
  && chiTiet!.lichSu.some((l) => l.hanhDong === 'KICH_HOAT_HOP_DONG'));

tieuDe('12. UC-23 G4 — thanh lý');
await phaiNem('Chặn thanh lý khi lý do quá ngắn', 'G4',
  () => hopDongService.thanhLy(hd.maHopDong, maAdmin, 'ngắn'));
check('Bộ kiểm tra nói đúng lý do',
  kiemTraThanhLy(db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!, 'x')?.ma === 'G4');

const LY_DO_TL = 'Sinh viên thôi học giữa kỳ, hai bên thống nhất chấm dứt hợp đồng sớm.';
const daThanhLy = await hopDongService.thanhLy(hd.maHopDong, maAdmin, LY_DO_TL);
check('Chuyển sang "Đã thanh lý"', daThanhLy.trangThai === 'DA_THANH_LY');
check('Lý do được nối vào ghi chú của hợp đồng',
  daThanhLy.ghiChu?.includes(LY_DO_TL) === true);
check('Ghi nhật ký THANH_LY_HOP_DONG kèm lý do',
  db().nhatKyKiemToan.some((l) => l.maDoiTuong === hd.maHopDong
    && l.hanhDong === 'THANH_LY_HOP_DONG' && l.lyDo === LY_DO_TL));
await phaiNem('Không thao tác tiếp trên hợp đồng đã thanh lý', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => hopDongService.kichHoat(hd.maHopDong, maAdmin));
check('Hợp đồng đã thanh lý không còn chặn sinh viên ký hợp đồng mới',
  kiemTraKichHoat(db().hopDong.find((h) => h.maHopDong === hd.maHopDong)!) !== null
  && (await hopDongService.ungVienKyHopDong()).some((u) => u.maSinhVien === hd.maSinhVien));

tieuDe('13. Danh sách, tìm kiếm, lọc, phân trang');
const uvA = (await hopDongService.ungVienKyHopDong()).slice(0, 3);
for (const u of uvA) {
  await hopDongService.taoMoi({
    maSinhVien: u.maSinhVien, ngayKy: ngay(0), ngayBatDau: ngay(0),
    ngayKetThuc: ngay(100), maNguoiThucHien: maNhanVien,
  });
}
const ds = await hopDongService.danhSach({ soDong: 0 });
check(`Danh sách có ${ds.tongSo} hợp đồng`, ds.tongSo === db().hopDong.length);
check('Mặc định đẩy bản dự thảo lên đầu',
  ds.duLieu[0].trangThaiHienThi === 'DU_THAO');
check('Mỗi dòng có đủ thông tin tra cứu',
  ds.duLieu.every((h) => h.hoTenSinhVien !== '—' && h.maSinhVienHienThi.length > 0));

const locDuThao = await hopDongService.danhSach({ boLoc: { trangThai: 'DU_THAO' }, soDong: 0 });
check(`Lọc theo trạng thái lưu trữ: ${locDuThao.tongSo} dự thảo`,
  locDuThao.tongSo === 3 && locDuThao.duLieu.every((h) => h.trangThai === 'DU_THAO'));

const tim = await hopDongService.danhSach({ timKiem: uvA[0].hoTen, soDong: 0 });
check('Tìm kiếm theo họ tên hoạt động', tim.tongSo > 0);

const trang1 = await hopDongService.danhSach({ trang: 1, soDong: 2 });
check('Phân trang trả đúng 2 dòng', trang1.duLieu.length === 2 && trang1.tongSo === ds.tongSo);

const tk = await hopDongService.thongKe();
check('Thống kê nhất quán với danh sách',
  tk.tongSo === ds.tongSo && tk.duThao === 3 && tk.daThanhLy === 1);

// Sinh viên này có thể đã ký hợp đồng mới ở mục 13 sau khi hợp đồng cũ được
// thanh lý, nên chỉ khẳng định hợp đồng đã thanh lý vẫn tra ra được
const cuaSv = await hopDongService.cuaSinhVien(hd.maSinhVien);
check('Tra được toàn bộ hợp đồng của một sinh viên, kể cả bản đã thanh lý',
  cuaSv.length >= 1
  && cuaSv.some((h) => h.maHopDong === hd.maHopDong && h.trangThai === 'DA_THANH_LY'));
check('Danh sách hợp đồng của sinh viên sắp mới trước cũ sau',
  cuaSv.every((h, i, a) => i === 0 || a[i - 1].ngayBatDau >= h.ngayBatDau));

// Cửa đọc dành cho sinh viên: quyền sở hữu kiểm ở TẦNG DỊCH VỤ, không để màn
// hình tự lọc sau khi đã nhận dữ liệu
const cuaChinhMinh = await hopDongService.chiTietChoSinhVien(hd.maHopDong, hd.maSinhVien);
check('Sinh viên đọc được chi tiết hợp đồng của chính mình',
  cuaChinhMinh !== null && cuaChinhMinh.maHopDong === hd.maHopDong
  && cuaChinhMinh.lichSu.length === 3);
check('Chi tiết cho sinh viên giữ nguyên lịch sử lưu trú của hợp đồng', (() => {
  // Bản ghi lưu trú ĐANG hiệu lực có thể đã chuyển sang hợp đồng mới sau khi hợp
  // đồng này được thanh lý — đó là hành vi đúng. Bản ghi đã đóng vẫn thuộc về đây.
  const con = db().xepPhong.filter((x) => x.maHopDong === hd.maHopDong).length;
  return cuaChinhMinh!.lichSuLuuTru.length === con;
})());

const svKhac = db().sinhVien.find((s) => s.maSo !== hd.maSinhVien)!;
check('Sinh viên KHÁC không đọc được hợp đồng không thuộc về mình',
  (await hopDongService.chiTietChoSinhVien(hd.maHopDong, svKhac.maSo)) === null);
check('Mã hợp đồng không tồn tại trả về null thay vì ném lỗi',
  (await hopDongService.chiTietChoSinhVien('HD-KHONG-CO', hd.maSinhVien)) === null);

tieuDe('14. Bất biến dữ liệu sau toàn bộ thao tác');
check('Mọi hợp đồng chỉ mang trạng thái ĐƯỢC PHÉP LƯU',
  db().hopDong.every((h) => ['DU_THAO', 'DANG_HIEU_LUC', 'DA_THANH_LY'].includes(h.trangThai)));
check('Không sinh viên nào có hai hợp đồng còn hiệu lực (CDM v2 §3.12)', (() => {
  const dem = new Map<string, number>();
  for (const h of db().hopDong) {
    if (h.trangThai === 'DU_THAO' || h.trangThai === 'DANG_HIEU_LUC') {
      dem.set(h.maSinhVien, (dem.get(h.maSinhVien) ?? 0) + 1);
    }
  }
  return [...dem.values()].every((n) => n <= 1);
})());
check('Mọi hợp đồng trỏ tới sinh viên, phòng và đơn có thật',
  db().hopDong.every((h) =>
    db().sinhVien.some((s) => s.maSo === h.maSinhVien)
    && db().phong.some((p) => p.maSo === h.maPhong)
    && (!h.maDon || db().donDangKy.some((x) => x.maDon === h.maDon))));
check('Mã hợp đồng không trùng nhau',
  new Set(db().hopDong.map((h) => h.maHopDong)).size === db().hopDong.length);
check('Bản ghi lưu trú trỏ tới hợp đồng thì hợp đồng phải tồn tại',
  db().xepPhong.filter((x) => x.maHopDong)
    .every((x) => db().hopDong.some((h) => h.maHopDong === x.maHopDong)));

const logHopDong = await nhatKyService.theoDoiTuong('HopDong', hd.maHopDong);
check('Nhật ký hợp đồng đủ 3 mốc: tạo → kích hoạt → thanh lý',
  logHopDong.length === 3
  && logHopDong.map((l) => l.hanhDong).join(',')
    === 'TAO_HOP_DONG,KICH_HOAT_HOP_DONG,THANH_LY_HOP_DONG');

  return ketThuc('P4 BƯỚC 1 — QUẢN LÝ HỢP ĐỒNG');
}
