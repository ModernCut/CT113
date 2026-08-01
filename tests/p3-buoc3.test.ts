/**
 * Kiểm chứng P3 Bước 3: xét duyệt hồ sơ đăng ký và xếp phòng.
 *
 * Chạy thẳng trên tầng service nên khi thay mock bằng API thật vẫn dùng lại được.
 */
import { xetDuyetService, nhatKyService, dangKyService, tinhQuyCho } from '../src/services';
import { kiemTraDuyet, kiemTraTuChoi, kiemTraYeuCauBoSung } from '../src/services';
import { tinhTrangThaiHoSo } from '../src/config/enums';
import { CAU_HINH } from '../src/config/constants';
import { db } from '../src/mock/db';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

export async function chay() {
const maNhanVien = db().nguoiDung.find((u) => u.tenDangNhap === 'nhanvien')!.maSo;
const maAdmin = db().nguoiDung.find((u) => u.tenDangNhap === 'admin')!.maSo;

tieuDe('1. Dữ liệu nền: xếp phòng và nhật ký sinh từ đơn');
const donCapGiuong = db().donDangKy.filter((d) => d.trangThai === 'DA_CAP_GIUONG');
const xp = db().xepPhong;
check(`Mỗi đơn đã cấp giường có đúng 1 bản ghi xếp phòng (${xp.length})`,
  xp.length === donCapGiuong.length);
// P3 Bước 4 tách "Chờ nhận phòng" khỏi "Đang ở": dữ liệu mẫu có cả hai
check('Mọi bản ghi xếp phòng đều còn hiệu lực và trỏ đúng giường của đơn',
  xp.every((x) => {
    const don = db().donDangKy.find((d) => d.maDon === x.maDon);
    return (x.trangThai === 'DANG_O' || x.trangThai === 'CHO_NHAN_PHONG')
      && don?.maGiuong === x.maGiuong && don.maSinhVien === x.maSinhVien;
  }));
check('Mọi bản ghi xếp phòng trỏ tới học kỳ có thật',
  xp.every((x) => db().hocKy.some((h) => h.maSo === x.maHocKy)));

const log = db().nhatKyKiemToan;
check(`Nhật ký có ${log.length} bản ghi`, log.length > 0);
check('Mọi đơn đã cấp giường đều có log DUYET',
  donCapGiuong.every((d) =>
    log.some((l) => l.maDoiTuong === d.maDon && l.hanhDong === 'DUYET')));
check('Mọi đơn bị từ chối đều có log TU_CHOI kèm đúng lý do trên đơn',
  db().donDangKy.filter((d) => d.trangThai === 'BI_TU_CHOI').every((d) => {
    const l = log.find((x) => x.maDoiTuong === d.maDon && x.hanhDong === 'TU_CHOI');
    return Boolean(l) && l!.lyDo === d.lyDoTuChoi;
  }));
check('Mã log không trùng nhau', new Set(log.map((l) => l.maLog)).size === log.length);

tieuDe('2. Trạng thái hiển thị "Hết hạn" suy ra từ thời gian');
const mau = { trangThai: 'CHO_DUYET' as const, thoiDiemVaoTrangThai: new Date().toISOString() };
check('Chờ duyệt trong hạn → giữ nguyên Chờ duyệt',
  tinhTrangThaiHoSo(mau, 7) === 'CHO_DUYET');
check('Chờ duyệt quá 7 ngày → Hết hạn',
  tinhTrangThaiHoSo(
    { ...mau, thoiDiemVaoTrangThai: new Date(Date.now() - 8 * 864e5).toISOString() }, 7,
  ) === 'HET_HAN');
check('Yêu cầu bổ sung quá hạn cũng tính là Hết hạn',
  tinhTrangThaiHoSo(
    { trangThai: 'YEU_CAU_BO_SUNG', thoiDiemVaoTrangThai: new Date(Date.now() - 9 * 864e5).toISOString() }, 7,
  ) === 'HET_HAN');
check('Trạng thái đã chốt KHÔNG bao giờ thành Hết hạn',
  (['DA_CAP_GIUONG', 'BI_TU_CHOI', 'DA_HUY'] as const).every((tt) =>
    tinhTrangThaiHoSo(
      { trangThai: tt, thoiDiemVaoTrangThai: new Date(Date.now() - 400 * 864e5).toISOString() },
      CAU_HINH.HAN_TU_HUY_DON_NGAY,
    ) === tt));

tieuDe('3. Hàng đợi xét duyệt');
const hangDoi = await xetDuyetService.danhSach({ soDong: 0 });
check(`Hàng đợi có ${hangDoi.tongSo} hồ sơ`, hangDoi.tongSo > 0);
check('Hồ sơ "Nháp" không lọt vào hàng đợi',
  hangDoi.duLieu.every((h) => h.trangThai !== 'NHAP'));
check('BR-04: mặc định sắp theo điểm ưu tiên giảm dần, đồng điểm thì nộp sớm đứng trước',
  hangDoi.duLieu.every((h, i, a) => {
    if (i === 0) return true;
    const t = a[i - 1];
    return t.diemUuTien > h.diemUuTien
      || (t.diemUuTien === h.diemUuTien && (t.thoiGianNop ?? '') <= (h.thoiGianNop ?? ''));
  }));
check('Mỗi dòng có đủ thông tin tra cứu cho màn hình',
  hangDoi.duLieu.every((h) => h.hoTenSinhVien !== '—' && h.tenDot.length > 0));
check('Hồ sơ chờ duyệt còn giường đều được đánh dấu duyệt được',
  hangDoi.duLieu.filter((h) => h.trangThai === 'CHO_DUYET').every((h) => h.duyetDuoc));
check('Hồ sơ đã chốt đều KHÔNG duyệt được, kèm lý do',
  hangDoi.duLieu.filter((h) => h.trangThai === 'DA_CAP_GIUONG' || h.trangThai === 'BI_TU_CHOI')
    .every((h) => !h.duyetDuoc && Boolean(h.lyDoKhongDuyet)));

const timTheoTen = await xetDuyetService.danhSach({
  timKiem: hangDoi.duLieu[0].hoTenSinhVien, soDong: 0,
});
check('Tìm kiếm theo họ tên hoạt động', timTheoTen.tongSo > 0);
const locChoDuyet = await xetDuyetService.danhSach({
  boLoc: { trangThai: 'CHO_DUYET' }, soDong: 0,
});
check(`Lọc theo trạng thái: ${locChoDuyet.tongSo} hồ sơ chờ duyệt`,
  locChoDuyet.tongSo > 0 && locChoDuyet.duLieu.every((h) => h.trangThai === 'CHO_DUYET'));

const trang1 = await xetDuyetService.danhSach({ trang: 1, soDong: 10 });
check('Phân trang trả đúng 10 dòng và tổng số đầy đủ',
  trang1.duLieu.length === 10 && trang1.tongSo === hangDoi.tongSo);

tieuDe('4. Duyệt hồ sơ thành công');
const dexuat = locChoDuyet.duLieu.find((h) => h.duyetDuoc)!;
const maPhongDuyet = dexuat.maPhong!;
const quyChoTruoc = tinhQuyCho(maPhongDuyet).soChoKhaDung;
const soXpTruoc = db().xepPhong.length;

const daDuyet = await xetDuyetService.duyet({ maDon: dexuat.maDon, maNguoiXuLy: maNhanVien });
check('Hồ sơ chuyển sang "Đã cấp giường"', daDuyet.trangThai === 'DA_CAP_GIUONG');
check('Ghi nhận người xử lý và thời điểm',
  daDuyet.maNguoiXuLy === maNhanVien && Boolean(daDuyet.thoiDiemXuLy));
check('BR-04: điểm hết "tạm tính" sau khi hậu kiểm', daDuyet.laDiemTamTinh === false);

const gDuyet = db().giuong.find((g) => g.maGiuong === dexuat.maGiuong)!;
check('Giường chuyển sang "Đã cấp"', gDuyet.trangThai === 'DA_CAP');
check('Giường không còn hạn giữ chỗ', gDuyet.hanGiuCho === undefined);
check('Quỹ chỗ của phòng KHÔNG đổi (giường vốn đã bị giữ)',
  tinhQuyCho(maPhongDuyet).soChoKhaDung === quyChoTruoc);

const xpMoi = db().xepPhong.find((x) => x.maDon === dexuat.maDon)!;
// P3 Bước 4: duyệt xong sinh viên MỚI CÓ CHỖ, chưa phải đã ở.
// Việc nhận phòng thực tế do nhan-tra-phong.service.ts xử lý.
check('Sinh bản ghi xếp phòng "Chờ nhận phòng"',
  db().xepPhong.length === soXpTruoc + 1 && xpMoi.trangThai === 'CHO_NHAN_PHONG'
  && xpMoi.maGiuong === dexuat.maGiuong && xpMoi.maSinhVien === dexuat.maSinhVien);
check('Bản ghi mới chưa có mốc nhận phòng', !xpMoi.thoiDiemNhanPhong);
check('Tra cứu được xếp phòng theo sinh viên',
  (await xetDuyetService.xepPhongCuaSinhVien(dexuat.maSinhVien))?.maDon === dexuat.maDon);

tieuDe('5. Không duyệt được hồ sơ sai trạng thái');
await phaiNem('Chặn duyệt lại hồ sơ đã duyệt', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => xetDuyetService.duyet({ maDon: dexuat.maDon, maNguoiXuLy: maNhanVien }));
await phaiNem('Chặn từ chối hồ sơ đã duyệt', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => xetDuyetService.tuChoi({
    maDon: dexuat.maDon, maNguoiXuLy: maNhanVien,
    lyDo: 'Lý do đủ dài để vượt qua ngưỡng hai mươi ký tự theo BR-06.',
  }));

const donDaTuChoi = db().donDangKy.find((d) => d.trangThai === 'BI_TU_CHOI')!;
await phaiNem('Chặn duyệt hồ sơ đã bị từ chối', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => xetDuyetService.duyet({ maDon: donDaTuChoi.maDon, maNguoiXuLy: maNhanVien }));

tieuDe('6. Không duyệt được khi giường có vấn đề');
const hs2 = (await xetDuyetService.danhSach({ boLoc: { trangThai: 'CHO_DUYET' }, soDong: 0 }))
  .duLieu.find((h) => h.duyetDuoc)!;

// (a) giường bị hồ sơ khác chiếm
const gChiem = db().giuong.find((g) => g.maGiuong === hs2.maGiuong)!;
const chuCu = gChiem.maDonGiuCho;
gChiem.maDonGiuCho = 'DON-2026-99999';
await phaiNem('Chặn duyệt khi giường đang giữ cho hồ sơ khác', 'GIUONG_DA_BI_CHIEM',
  () => xetDuyetService.duyet({ maDon: hs2.maDon, maNguoiXuLy: maNhanVien }));
gChiem.maDonGiuCho = chuCu;

// (b) giường đã được cấp cho người khác
gChiem.trangThai = 'DA_CAP';
await phaiNem('Chặn duyệt khi giường đã có người ở', 'GIUONG_DA_BI_CHIEM',
  () => xetDuyetService.duyet({ maDon: hs2.maDon, maNguoiXuLy: maNhanVien }));
gChiem.trangThai = 'TAM_GIU_CHO_DUYET';

// (c) giường không còn tồn tại
const donHs2 = db().donDangKy.find((d) => d.maDon === hs2.maDon)!;
const giuongCu = donHs2.maGiuong;
donHs2.maGiuong = 'ZZ-999-G99';
await phaiNem('Chặn duyệt khi giường không còn tồn tại', 'GIUONG_KHONG_TON_TAI',
  () => xetDuyetService.duyet({ maDon: hs2.maDon, maNguoiXuLy: maNhanVien }));
donHs2.maGiuong = giuongCu;

check('Hồ sơ vẫn nguyên trạng sau các lần bị chặn',
  donHs2.trangThai === 'CHO_DUYET' && donHs2.maGiuong === giuongCu
  && gChiem.trangThai === 'TAM_GIU_CHO_DUYET' && gChiem.maDonGiuCho === chuCu);

tieuDe('7. BR-06 — thẩm quyền và ràng buộc nội dung');
await phaiNem('Từ chối với lý do dưới 20 ký tự bị chặn', 'V-06-1',
  () => xetDuyetService.tuChoi({ maDon: hs2.maDon, maNguoiXuLy: maNhanVien, lyDo: 'Không hợp lệ' }));
await phaiNem('Yêu cầu bổ sung thiếu nội dung bị chặn', 'V-06-2',
  () => xetDuyetService.yeuCauBoSung({
    maDon: hs2.maDon, maNguoiXuLy: maNhanVien, noiDung: 'Thiếu',
    hanBoSung: new Date(Date.now() + 5 * 864e5).toISOString(),
  }));
await phaiNem('Yêu cầu bổ sung với hạn trong quá khứ bị chặn', 'V-06-2',
  () => xetDuyetService.yeuCauBoSung({
    maDon: hs2.maDon, maNguoiXuLy: maNhanVien,
    noiDung: 'Bổ sung giấy xác nhận hộ nghèo còn hiệu lực.',
    hanBoSung: new Date(Date.now() - 864e5).toISOString(),
  }));

const svCuaHs2 = db().nguoiDung.find((u) => u.maSinhVien === hs2.maSinhVien);
if (svCuaHs2) {
  await phaiNem('Không được tự xử lý hồ sơ của chính mình', 'V-06-3',
    () => xetDuyetService.duyet({ maDon: hs2.maDon, maNguoiXuLy: svCuaHs2.maSo }));
} else {
  check('(Bỏ qua) hồ sơ mẫu không thuộc tài khoản nào để thử tự duyệt', true);
}

tieuDe('8. Yêu cầu bổ sung — vẫn giữ giường');
const hanBoSung = new Date(Date.now() + 5 * 864e5).toISOString();
const daYeuCau = await xetDuyetService.yeuCauBoSung({
  maDon: hs2.maDon, maNguoiXuLy: maNhanVien,
  noiDung: 'Bổ sung bản scan rõ nét giấy xác nhận hộ nghèo còn hiệu lực năm 2026.',
  hanBoSung,
});
check('Hồ sơ chuyển sang "Yêu cầu bổ sung"', daYeuCau.trangThai === 'YEU_CAU_BO_SUNG');
check('Lưu nội dung cần bổ sung và hạn chót',
  Boolean(daYeuCau.noiDungCanBoSung) && daYeuCau.hanBoSung === hanBoSung);
check('VẪN giữ giường, không trả về quỹ chung',
  daYeuCau.maGiuong === giuongCu
  && db().giuong.find((g) => g.maGiuong === giuongCu)!.trangThai === 'TAM_GIU_CHO_DUYET');
// BR-05 chỉ cho "Yêu cầu bổ sung" đi tiếp sang "Chờ duyệt" — nhân viên KHÔNG
// duyệt thẳng được, phải chờ chính sinh viên nộp lại giấy tờ.
check('Chưa nộp bổ sung thì KHÔNG duyệt thẳng được (BR-05)',
  kiemTraDuyet(db().donDangKy.find((d) => d.maDon === hs2.maDon)!)?.ma
    === 'CHUYEN_TRANG_THAI_KHONG_HOP_LE');
await phaiNem('Service cũng chặn duyệt thẳng từ "Yêu cầu bổ sung"', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
  () => xetDuyetService.duyet({ maDon: hs2.maDon, maNguoiXuLy: maNhanVien }));

const daNopLai = await dangKyService.nopBoSung(hs2.maDon);
check('Sinh viên nộp bổ sung → hồ sơ quay lại "Chờ duyệt"', daNopLai.trangThai === 'CHO_DUYET');
check('Xóa nội dung cần bổ sung và hạn chót sau khi đã nộp',
  !daNopLai.noiDungCanBoSung && !daNopLai.hanBoSung);
check('Giường vẫn được giữ nguyên suốt quá trình bổ sung',
  daNopLai.maGiuong === giuongCu
  && db().giuong.find((g) => g.maGiuong === giuongCu)!.trangThai === 'TAM_GIU_CHO_DUYET');
check('Sau khi nộp bổ sung thì duyệt được',
  kiemTraDuyet(db().donDangKy.find((d) => d.maDon === hs2.maDon)!) === null);
await phaiNem('Không nộp bổ sung hai lần', 'TRANG_THAI_KHONG_HOP_LE',
  () => dangKyService.nopBoSung(hs2.maDon));
await phaiNem('Không nộp bổ sung cho hồ sơ đang chờ duyệt bình thường', 'TRANG_THAI_KHONG_HOP_LE',
  () => dangKyService.nopBoSung(
    db().donDangKy.find((d) => d.trangThai === 'CHO_DUYET' && d.maDon !== hs2.maDon)!.maDon));

check('Timeline ghi lại mốc sinh viên nộp bổ sung',
  (await nhatKyService.theoDoiTuong('DonDangKy', hs2.maDon))
    .some((l) => l.hanhDong === 'NOP_BO_SUNG' && l.maNguoiDung === hs2.maSinhVien));
check('Sinh viên thấy hồ sơ đã quay lại "Chờ duyệt" ở trang hồ sơ của mình',
  (await dangKyService.donCuaToi(hs2.maSinhVien))
    .find((d) => d.maDon === hs2.maDon)?.trangThai === 'CHO_DUYET');

// BR-05 cho phép "Yêu cầu bổ sung" → "Đã hủy": sinh viên không muốn theo tiếp
// phải rút được ngay, không bắt nộp bổ sung rồi mới cho hủy
const hsBoSung = (await xetDuyetService.danhSach({ soDong: 0 }))
  .duLieu.find((h) => h.trangThai === 'CHO_DUYET' && h.duyetDuoc && h.maDon !== hs2.maDon)!;
await xetDuyetService.yeuCauBoSung({
  maDon: hsBoSung.maDon, maNguoiXuLy: maNhanVien,
  noiDung: 'Bổ sung giấy tờ chứng minh diện ưu tiên còn hiệu lực.',
  hanBoSung: new Date(Date.now() + 4 * 864e5).toISOString(),
});
check('Hồ sơ "Yêu cầu bổ sung" vẫn cho sinh viên tự hủy (BR-05)',
  (await dangKyService.donCuaToi(hsBoSung.maSinhVien))
    .find((d) => d.maDon === hsBoSung.maDon)?.huyDuoc === true);
await dangKyService.huy(hsBoSung.maDon);
check('Hủy từ "Yêu cầu bổ sung" thành công và trả giường về quỹ',
  db().donDangKy.find((d) => d.maDon === hsBoSung.maDon)!.trangThai === 'DA_HUY'
  && db().giuong.find((g) => g.maGiuong === hsBoSung.maGiuong)!.trangThai === 'TRONG');

tieuDe('9. Từ chối — trả giường về quỹ chung');
const hs3 = (await xetDuyetService.danhSach({ boLoc: { trangThai: 'CHO_DUYET' }, soDong: 0 }))
  .duLieu.find((h) => h.duyetDuoc)!;
const maPhongTuChoi = hs3.maPhong!;
const quyChoTruocTuChoi = tinhQuyCho(maPhongTuChoi).soChoKhaDung;
const LY_DO = 'Minh chứng diện ưu tiên đã hết hiệu lực, đề nghị nộp lại bản còn hạn.';

const daTuChoi = await xetDuyetService.tuChoi({
  maDon: hs3.maDon, maNguoiXuLy: maNhanVien, lyDo: LY_DO,
});
check('Hồ sơ chuyển sang "Bị từ chối"', daTuChoi.trangThai === 'BI_TU_CHOI');
check('Lưu lý do từ chối', daTuChoi.lyDoTuChoi === LY_DO);
check('Hồ sơ không còn giữ giường', daTuChoi.maGiuong === undefined);
check('Giường trở về "Trống"',
  db().giuong.find((g) => g.maGiuong === hs3.maGiuong)!.trangThai === 'TRONG');
check('BR-01: quỹ chỗ của phòng tăng đúng 1',
  tinhQuyCho(maPhongTuChoi).soChoKhaDung === quyChoTruocTuChoi + 1);

tieuDe('10. Timeline lịch sử xử lý (BR-09)');
const lichSu = await nhatKyService.theoDoiTuong('DonDangKy', hs2.maDon);
check(`Hồ sơ ${hs2.maDon} có ${lichSu.length} mốc lịch sử`, lichSu.length >= 1);
check('Timeline sắp theo thời gian tăng dần',
  lichSu.every((l, i, a) => i === 0 || a[i - 1].thoiDiem <= l.thoiDiem));
check('Mỗi mốc ghi đủ người thực hiện, hành động và giá trị trước/sau',
  lichSu.every((l) => Boolean(l.maNguoiDung) && Boolean(l.tenNguoiDung)
    && Boolean(l.hanhDong) && Boolean(l.giaTriSau)));
check('Mốc yêu cầu bổ sung ghi đúng người xử lý và lý do',
  lichSu.some((l) => l.hanhDong === 'YEU_CAU_BO_SUNG'
    && l.maNguoiDung === maNhanVien && Boolean(l.lyDo)));

const lichSuTuChoi = await nhatKyService.theoDoiTuong('DonDangKy', hs3.maDon);
check('Timeline hồ sơ bị từ chối ghi đúng lý do',
  lichSuTuChoi.some((l) => l.hanhDong === 'TU_CHOI' && l.lyDo === LY_DO));
check('Nhật ký của nhân viên gom đủ thao tác vừa thực hiện',
  (await nhatKyService.theoNguoiDung(maNhanVien)).length >= 3);

tieuDe('11. Thao tác hàng loạt');
const conLai = (await xetDuyetService.danhSach({ boLoc: { trangThai: 'CHO_DUYET' }, soDong: 0 }))
  .duLieu.filter((h) => h.duyetDuoc).slice(0, 5);
check('Chuẩn bị được 5 hồ sơ để duyệt hàng loạt', conLai.length === 5);

const kqLoat = await xetDuyetService.duyetHangLoat(
  [...conLai.map((h) => h.maDon), 'DON-2026-99999'], maAdmin,
);
check(`Duyệt hàng loạt: ${kqLoat.thanhCong.length} thành công`, kqLoat.thanhCong.length === 5);
check('Hồ sơ không tồn tại được gom vào danh sách thất bại, không làm hỏng cả lượt',
  kqLoat.thatBai.length === 1 && kqLoat.thatBai[0].ma === 'KHONG_TIM_THAY');
check('Cả 5 hồ sơ đều đã cấp giường và có bản ghi xếp phòng',
  conLai.every((h) => {
    const d = db().donDangKy.find((x) => x.maDon === h.maDon)!;
    return d.trangThai === 'DA_CAP_GIUONG' && db().xepPhong.some((x) => x.maDon === h.maDon);
  }));
check('Mỗi hồ sơ duyệt hàng loạt đều có log riêng ghi đúng người duyệt',
  conLai.every((h) => db().nhatKyKiemToan.some(
    (l) => l.maDoiTuong === h.maDon && l.hanhDong === 'DUYET' && l.maNguoiDung === maAdmin)));

const loatTuChoi = (await xetDuyetService.danhSach({ boLoc: { trangThai: 'CHO_DUYET' }, soDong: 0 }))
  .duLieu.filter((h) => h.duyetDuoc).slice(0, 3);
const kqTuChoiLoat = await xetDuyetService.tuChoiHangLoat(
  loatTuChoi.map((h) => h.maDon), maNhanVien,
  'Hồ sơ không đáp ứng tiêu chí xét duyệt của đợt này, mời đăng ký đợt bổ sung.',
);
check(`Từ chối hàng loạt: ${kqTuChoiLoat.thanhCong.length} thành công`,
  kqTuChoiLoat.thanhCong.length === 3 && kqTuChoiLoat.thatBai.length === 0);
check('Giường của cả 3 hồ sơ đều trở về "Trống"',
  loatTuChoi.every((h) => db().giuong.find((g) => g.maGiuong === h.maGiuong)!.trangThai === 'TRONG'));

tieuDe('12. Một sinh viên chỉ có một hồ sơ được duyệt trong cùng đợt');
const svDaDuyet = db().donDangKy.find((d) => d.maDon === dexuat.maDon)!.maSinhVien;
const donTrung = db().donDangKy.find(
  (d) => d.maSinhVien === svDaDuyet && d.maDon !== dexuat.maDon && d.trangThai === 'CHO_DUYET',
);
if (donTrung) {
  check('Hồ sơ thứ hai của cùng sinh viên bị chặn duyệt',
    kiemTraDuyet(donTrung)?.ma === 'V-00-3');
} else {
  // Dựng tình huống: nhân bản một hồ sơ chờ duyệt sang sinh viên đã được duyệt
  const mau = db().donDangKy.find((d) => d.trangThai === 'CHO_DUYET' && d.maGiuong)!;
  const goc = mau.maSinhVien;
  mau.maSinhVien = svDaDuyet;
  check('Hồ sơ thứ hai của cùng sinh viên bị chặn duyệt',
    kiemTraDuyet(mau)?.ma === 'V-00-3');
  mau.maSinhVien = goc;
}

tieuDe('13. Bộ kiểm tra dùng chung giữa màn hình và service');
const donChoDuyet = db().donDangKy.find((d) => d.trangThai === 'CHO_DUYET' && d.maGiuong)!;
check('kiemTraDuyet cho qua hồ sơ hợp lệ', kiemTraDuyet(donChoDuyet) === null);
check('kiemTraTuChoi chặn lý do quá ngắn', kiemTraTuChoi(donChoDuyet, 'ngắn')?.ma === 'V-06-1');
check('kiemTraTuChoi cho qua lý do đủ dài',
  kiemTraTuChoi(donChoDuyet, 'Lý do từ chối đủ dài theo quy định của BR-06.') === null);
check('kiemTraYeuCauBoSung cho qua nội dung và hạn hợp lệ',
  kiemTraYeuCauBoSung(donChoDuyet, 'Bổ sung giấy tờ chứng minh diện ưu tiên.',
    new Date(Date.now() + 3 * 864e5).toISOString()) === null);

tieuDe('14. Bất biến dữ liệu sau toàn bộ thao tác');
const giuongSau = db().giuong;
const donSau = db().donDangKy;
check('Tổng số giường không đổi', giuongSau.length === 1354);
check('Giường "Đã cấp" khớp 1-1 với đơn đã cấp giường',
  giuongSau.filter((g) => g.trangThai === 'DA_CAP').length
  === donSau.filter((d) => d.trangThai === 'DA_CAP_GIUONG').length);
check('Mọi đơn đã cấp giường đều có bản ghi xếp phòng còn hiệu lực',
  donSau.filter((d) => d.trangThai === 'DA_CAP_GIUONG').every((d) =>
    db().xepPhong.some((x) => x.maDon === d.maDon
      && (x.trangThai === 'CHO_NHAN_PHONG' || x.trangThai === 'DANG_O'))));
check('Đơn bị từ chối và đã hủy đều KHÔNG giữ giường (BR-02)',
  donSau.filter((d) => d.trangThai === 'BI_TU_CHOI' || d.trangThai === 'DA_HUY')
    .every((d) => !d.maGiuong));
check('Không giường nào bị hai đơn cùng giữ', (() => {
  const ds = giuongSau.filter((g) => g.maDonGiuCho).map((g) => g.maDonGiuCho!);
  return new Set(ds).size === ds.length;
})());
check('Mọi bản ghi xếp phòng đều trỏ tới giường đang "Đã cấp"',
  db().xepPhong.filter((x) => x.trangThai === 'DANG_O').every((x) =>
    giuongSau.find((g) => g.maGiuong === x.maGiuong)?.trangThai === 'DA_CAP'));

const mb = JSON.stringify(db()).length / 1024 / 1024;
console.log(`     Kích thước DB: ${mb.toFixed(2)} MB · ${db().xepPhong.length} xếp phòng · ${db().nhatKyKiemToan.length} log`);
check('DB vẫn dưới ngưỡng an toàn localStorage', mb < 4.5);

  return ketThuc('P3 BƯỚC 3 — XÉT DUYỆT VÀ XẾP PHÒNG');
}
