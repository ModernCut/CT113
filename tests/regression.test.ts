/**
 * KIỂM THỬ HỒI QUY — các bất biến cốt lõi của P0, P1, P2.
 *
 * Chạy trước mỗi lần bàn giao phase mới để chắc chắn phần đã hoàn thành
 * không bị phá vỡ bởi thay đổi sau này.
 *
 *   npm run test
 */
import {
  sinhVienService, phongService, giuongService, lopService, khuKtxService,
  loaiThietBiService, thietBiService, yeuCauSuaChuaService, kyLuatService,
  nhomUuTienService, namHocService, hocKyService, tinhQuyCho, VI_TRI_KHO,
} from '../src/services';
import { docCsv, taoCsv } from '../src/lib/csv';
import { db } from '../src/mock/db';
import { LoiNghiepVu } from '../src/types';
import { check, phaiNem, ketThuc, tieuDe } from './helper';

export async function chay() {
  tieuDe('P0 — Tầng service: tìm kiếm, lọc, sắp xếp, phân trang');
  const sv = await sinhVienService.tatCa();
  check(`Sinh viên: ${sv.length}`, sv.length === 240);
  check('MSSV đúng định dạng ^B\\d{8}$', sv.every(s => /^B\d{8}$/.test(s.maSo)));

  const t1 = await sinhVienService.danhSach({ trang: 1, soDong: 10 });
  check('Phân trang trả đúng 10 dòng và tổng số đầy đủ', t1.duLieu.length === 10 && t1.tongSo === 240);

  const khongDau = await sinhVienService.danhSach({ timKiem: 'nguyen' });
  const coDau = await sinhVienService.danhSach({ timKiem: 'Nguyễn' });
  check('Tìm kiếm bỏ qua dấu tiếng Việt', khongDau.tongSo === coDau.tongSo && khongDau.tongSo > 0);

  const locNu = await sinhVienService.danhSach({ boLoc: { gioiTinh: 'NU' }, soDong: 0 });
  check('Bộ lọc hoạt động', locNu.duLieu.every(s => s.gioiTinh === 'NU') && locNu.tongSo > 0);
  check('Giá trị ALL bị bỏ qua',
    (await sinhVienService.danhSach({ boLoc: { gioiTinh: 'ALL' }, soDong: 0 })).tongSo === 240);

  const sx = await sinhVienService.danhSach({ sapXepTheo: 'hoTen', chieuSapXep: 'asc', soDong: 0 });
  check('Sắp xếp theo locale tiếng Việt',
    sx.duLieu.every((s, i, a) => i === 0 || a[i - 1].hoTen.localeCompare(s.hoTen, 'vi') <= 0));

  await phaiNem('Chặn trùng khóa chính', 'TRUNG_KHOA',
    () => sinhVienService.taoMoi({ ...sv[0] }));

  tieuDe('P1 — Danh mục, quy tắc mã hóa và quỹ chỗ (BR-01, BR-08)');
  const phong = await phongService.tatCa();
  const giuong = await giuongService.tatCa();
  check(`Phòng: ${phong.length} · Giường: ${giuong.length}`, phong.length === 224 && giuong.length > 1300);
  check('Mã phòng = [MaDayNha]-[Tang][SoPhong]',
    phong.every(p => p.maSo === `${p.maDayNha}-${p.tang}${p.soPhong}`));
  check('Mã giường = [MaPhong]-G[STT]',
    giuong.every(g => g.maGiuong === `${g.maPhong}-G${String(g.stt).padStart(2, '0')}`));
  check('Tầng phòng không vượt số tầng của dãy',
    phong.every(p => p.tang <= db().dayNha.find(d => d.maSo === p.maDayNha)!.soTang));

  const q = tinhQuyCho(phong[0].maSo);
  check('soChoKhaDung = thiết kế − đã cấp − tạm giữ − ngừng khai thác',
    q.soChoKhaDung === q.soGiuongThietKe - q.soGiuongDaCap - q.soGiuongDangTamGiu - q.soGiuongNgungKhaiThac);

  const namHoc = await namHocService.tatCa();
  check('Đúng 1 năm học được đánh dấu hiện tại', namHoc.filter(n => n.laHienTai).length === 1);
  check('Mọi học kỳ trỏ tới năm học tồn tại',
    (await hocKyService.tatCa()).every(h => namHoc.some(n => n.maSo === h.maNamHoc)));

  await phaiNem('BR-08: chặn xóa lớp còn sinh viên', 'V-08-1',
    () => lopService.xoa(db().lop[0].maSo));
  await phaiNem('BR-08: chặn xóa khu còn dãy nhà', 'V-08-1', () => khuKtxService.xoa('KHU-A'));
  await phaiNem('BR-08: chặn ngừng khai thác giường đã cấp', 'V-08-2',
    () => giuongService.doiNgungKhaiThac(giuong.find(g => g.trangThai === 'DA_CAP')!.maGiuong, true));

  tieuDe('P2 — Tài sản và sửa chữa');
  const tb = await thietBiService.tatCa();
  check(`Thiết bị: ${tb.length}`, tb.length > 1200);
  check('Thiết bị đã phân bổ trỏ tới phòng tồn tại',
    tb.filter(t => t.maPhong).every(t => phong.some(p => p.maSo === t.maPhong)));

  const kho = await thietBiService.trongKho();
  check(`Kho có thiết bị: ${kho.length}`, kho.length > 20 && kho.every(t => !t.maPhong));
  check('Lọc vị trí "Trong kho" khớp',
    (await thietBiService.danhSach({ boLoc: { viTri: VI_TRI_KHO }, soDong: 0 })).tongSo
      === tb.filter(t => !t.maPhong).length);

  const phongDich = phong.find(p => p.tinhTrang === 'DANG_KHAI_THAC')!.maSo;
  const ba = kho.slice(0, 3).map(t => t.maSo);
  check('Phân bổ 3 thiết bị', (await thietBiService.phanBo(ba, phongDich)) === 3);
  await phaiNem('Chặn phân bổ thiết bị đã ở phòng khác', 'TB_DA_PHAN_BO',
    () => thietBiService.phanBo(ba, phong.find(p => p.maSo !== phongDich && p.tinhTrang === 'DANG_KHAI_THAC')!.maSo));
  check('Thu hồi về kho', (await thietBiService.thuHoi(ba)) === 3);

  const yc = await yeuCauSuaChuaService.tatCa();
  check(`Yêu cầu sửa chữa: ${yc.length}`, yc.length >= 86);
  check('YCSC có thiết bị thì thiết bị thuộc đúng phòng',
    yc.filter(y => y.maThietBi).every(y => tb.find(t => t.maSo === y.maThietBi)?.maPhong === y.maPhong));
  check('YCSC hoàn thành đều có ngày hoàn thành và chi phí',
    yc.filter(y => y.trangThai === 'HOAN_THANH').every(y => y.ngayHoanThanh && y.chiPhi !== undefined));

  const ycMoi = yc.find(y => y.trangThai === 'MOI_TAO');
  if (ycMoi) {
    await phaiNem('Chặn nhảy cóc trạng thái sửa chữa', 'CHUYEN_TRANG_THAI_KHONG_HOP_LE',
      () => yeuCauSuaChuaService.chuyenTrangThai({ maYeuCau: ycMoi.maSo, trangThaiMoi: 'HOAN_THANH', chiPhi: 0 }));
  }
  await phaiNem('Chặn xóa loại thiết bị đang có thiết bị', 'V-08-1',
    () => loaiThietBiService.xoa('LTB-QUAT'));

  const kl = await kyLuatService.tatCa();
  check('Có kỷ luật BUOC_ROI_KTX còn hiệu lực (cần cho BR-00)',
    kl.some(k => k.mucDo === 'BUOC_ROI_KTX'
      && new Date(k.ngayHieuLuc) <= new Date() && new Date() <= new Date(k.ngayHetHieuLuc)));
  check('Tỷ lệ miễn giảm nhóm ưu tiên nằm trong [0, 1]',
    (await nhomUuTienService.tatCa()).every(n => n.tyLeMienGiam >= 0 && n.tyLeMienGiam <= 1));

  tieuDe('Tiện ích CSV');
  const csv = taoCsv(sv.slice(0, 3), [
    { khoa: 'maSo', tieuDe: 'maSo' },
    { khoa: 'hoTen', tieuDe: 'hoTen' },
    { khoa: 'diaChi', tieuDe: 'diaChi' },
  ]);
  check('CSV có BOM cho Excel đọc đúng tiếng Việt', csv.startsWith('\uFEFF'));
  const doc = docCsv(csv);
  check('Đọc lại đúng nội dung có dấu và có dấu phẩy',
    doc.length === 3 && doc[0].hoTen === sv[0].hoTen && doc[0].diaChi === sv[0].diaChi);
  const d2 = docCsv('a,b\r\n"x, phẩy","dòng 1\ndòng 2"\r\n"có ""nháy""",z');
  check('Xử lý dấu phẩy, xuống dòng và nháy kép lồng nhau',
    d2.length === 2 && d2[0].a === 'x, phẩy' && d2[0].b === 'dòng 1\ndòng 2' && d2[1].a === 'có "nháy"');

  void LoiNghiepVu;
  return ketThuc('HỒI QUY P0–P2');
}
