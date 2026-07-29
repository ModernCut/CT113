# HỆ THỐNG QUẢN LÝ KÝ TÚC XÁ — BÁO CÁO PHÂN TÍCH GIAI ĐOẠN 0

**Phạm vi:** Phân tích CDM + Đối chiếu Business Rules → Xác định tài liệu thiếu → Kế hoạch phát triển Frontend
**Trạng thái:** CHƯA VIẾT CODE — chờ bổ sung tài liệu và xác nhận
**Tài liệu đầu vào đã nhận:** CDM (1 ảnh), Business Rules BR-00 → BR-09 (mục 2.2.4)
**Ngày:** 27/07/2026

---

## 0. TÓM TẮT ĐIỀU HÀNH — 3 VẤN ĐỀ PHẢI GIẢI QUYẾT TRƯỚC KHI CODE

Sau khi đối chiếu CDM với 10 quy tắc nghiệp vụ, tôi phải nói thẳng: **CDM và Business Rules đang mô tả hai hệ thống khác nhau.** Đây không phải lỗi nhỏ về thuộc tính, mà là lệch về mức độ trừu tượng của nghiệp vụ.

| # | Vấn đề | Mức độ | Hệ quả nếu bỏ qua |
|---|--------|--------|-------------------|
| **P1** | **CDM quản lý ở mức PHÒNG, Business Rules quản lý ở mức GIƯỜNG.** CDM không có thực thể `GIUONG`. Nhưng BR-01, BR-02, BR-08 đều xây trên giường (`SoGiuongThietKe`, `SoGiuongDaCap`, `SoGiuongDangTamGiu`, `MaGiuong = [MaPhong]-G[STT]`, vòng đời Trống → Tạm giữ → Đã cấp). | **BLOCKER** | Không thể code màn hình "Chọn giường", không thể mô phỏng cơ chế giữ chỗ 10 phút — tức là mất luôn tính năng hay nhất của đồ án. |
| **P2** | **CDM không có thực thể `DON_DANGKY` (đơn đăng ký lưu trú).** 6/10 quy tắc (BR-00, 02, 04, 05, 06, 07) đều xoay quanh vòng đời của một cái Đơn mà CDM không hề mô tả. `XEP_PHONG` là *kết quả* của đơn, không phải cái đơn. | **BLOCKER** | Mất toàn bộ luồng nghiệp vụ trung tâm: nộp đơn → thanh toán → duyệt → xếp giường. Đồ án sẽ chỉ còn là một bộ CRUD danh mục. |
| **P3** | **Không có bảng từ điển dữ liệu / danh sách giá trị enum.** CDM ghi `PHONG_TINHTRANG`, `XP_TRANGTHAI`, `YC_TRANGTHAI`, `HD_TRANGTHAI`, `PT_TRANGTHAI`, `TB_TINHTRANG` nhưng không có ở đâu liệt kê các giá trị hợp lệ. | **CAO** | Frontend không thể định nghĩa Badge màu, bộ lọc, state machine. Tôi sẽ buộc phải tự bịa — vi phạm yêu cầu "không tự suy đoán" của bạn. |

**Kết luận:** Cần bổ sung tài liệu (mục 6) và chốt 4 quyết định (mục 9) trước khi viết dòng code đầu tiên.

---

## 1. PHÂN TÍCH CDM

### 1.1 Danh mục thực thể (24 thực thể)

| # | Thực thể | Thuộc tính | Loại | Vai trò nghiệp vụ |
|---|----------|-----------|------|-------------------|
| 1 | `DONVIDAOTAO` | DVDT_MASO, DVDT_TEN | Master | Khoa / đơn vị đào tạo |
| 2 | `NGANH` | N_MASO, N_TEN | Master | Ngành học |
| 3 | `LOP` | L_MASO, L_TEN | Master | Lớp |
| 4 | `KHOAHOC` | KH_MASO, KH_TEN, KH_NamNhapHoc, KH_NamTNDuKien | Master | Khóa (K20, K21…) |
| 5 | `SINHVIEN` | SV_MASO, SV_HOTEN, SV_CCCD, SV_SDT, SV_NGAYSINH, SV_DIACHI | Master | Đối tượng lưu trú |
| 6 | `KHUKTX` | KHU_MASO, KHU_TEN, KHU_DIACHI | Master | Khu ký túc xá |
| 7 | `DAYNHA` | DN_MASO, DN_TEN, DN_SOTANG | Master | Dãy nhà / tòa nhà |
| 8 | `PHONG` | PHONG_MASO, PHONG_TEN, PHONG_TINHTRANG | Master | Phòng ở |
| 9 | `LOAI_PHONG` | LP_MASO, LP_TENLOAI, LP_PHANLOAINAMNU, LP_SUCCHUA | Master | Loại phòng (4 người nam, 8 người nữ…) |
| 10 | `GIAPHONG` | GIA | Master (giá) | Giá phòng theo loại × học kỳ |
| 11 | `HOCKY` | HOCKY | Master | Học kỳ |
| 12 | `NHANVIENQL` | NV_MASO, NV_HOTEN, NV_CHUCVU, NV_SDT | Master | Nhân sự quản lý |
| 13 | `XEP_PHONG` | XP_NGAYVAO, XP_NGAYRA, XP_TRANGTHAI | **Giao dịch (associative)** | Lượt ở của SV tại 1 phòng trong 1 học kỳ |
| 14 | `PHIEU_THUPHONG` | PT_MASO, PT_SOTIEN, PT_NGAYTHU, PT_TRANGTHAI | Giao dịch | Thu tiền phòng |
| 15 | `LOAI_TB` | LTB_MASO, LTB_TEN, LTB_GIATRI, LTB_DONVITINH | Master | Loại thiết bị |
| 16 | `THIETBI` | TB_MASO, TB_NGAYTRANGBI, TB_TINHTRANG, TB_GHICHU | Master | Thiết bị cụ thể trong phòng |
| 17 | `YEUCAU_SUACHUA` | YC_MASO, YC_NGAYYEUCAU, YC_MOTASUCO, YC_TRANGTHAI, YC_NGAYHOANTHANH, YC_CHIPHI | Giao dịch | Yêu cầu sửa chữa |
| 18 | `DICHVU` | DV_MASO, DV_TEN, DV_DONVITINH | Master | Dịch vụ (điện, nước, giữ xe, giặt…) |
| 19 | `GIA_DICHVU` | DONGIA | Master (giá) | Đơn giá dịch vụ theo tháng |
| 20 | `DK_DICHVU` | SOLUONG, NGAYDANGKY | Giao dịch | Phòng đăng ký dịch vụ |
| 21 | `SUDUNG_DICHVU` | SD_SOLUONG | Giao dịch | Lượng dịch vụ thực dùng, ghi vào hóa đơn |
| 22 | `CS_DIENNUOC` | CS_DIEN, CS_NUOC | Giao dịch | Chỉ số điện/nước của phòng theo tháng |
| 23 | `THANG` | THANG, NAM | Master (thời gian) | Kỳ tính hóa đơn |
| 24 | `HOADON` | HD_MASO, HD_TRANGTHAI | Giao dịch | Hóa đơn dịch vụ theo tháng của phòng |

### 1.2 Bản đồ quan hệ theo cụm

**Cụm A — Học vụ (nguồn dữ liệu sinh viên)**
```
DONVIDAOTAO --QUANLY--> NGANH --COCACLOP--> LOP --QUANLYSINHVIEN--> SINHVIEN
                                              |
                                        THUOCKHOAHOC
                                              v
                                          KHOAHOC
```

**Cụm B — Hạ tầng lưu trú**
```
KHUKTX --QL_DAYNHA--> DAYNHA --QUANLY_PHONG--> PHONG --PHONG_LOAIPHONG--> LOAI_PHONG
                        ^                                                      |
                 PHUTRACH_DAYNHA                                     QUYDINHGIAPHONG
                        |                                                      v
                   NHANVIENQL                          HOCKY --GIAPHONGTHEOHOCKY--> GIAPHONG
```

**Cụm C — Xếp phòng & Thu tiền (lõi nghiệp vụ)**
```
SINHVIEN --SV_XEPPHONG--> XEP_PHONG <--PHONG_XEPPHONG-- PHONG
                               ^  |
              HOCKY_XEPPHONG ---|  |--- THUTIENPHONG ---> PHIEU_THUPHONG
                    |
                  HOCKY
```

**Cụm D — Tài sản & Sửa chữa**
```
LOAI_TB --PHANLOAI--> THIETBI --TRANGBI--> PHONG
                          |
                     SUACHUATB
                          v
SINHVIEN --BAOSUACHUA--> YEUCAU_SUACHUA <--XULY-- NHANVIENQL
```

**Cụm E — Dịch vụ, Chỉ số & Hóa đơn**
```
DICHVU --QUYDINHGIA--> GIA_DICHVU <--GIATHEOTHANG-- THANG
   ^                                                   ^
DICHVUDANGKY                                    CSDN_THANG / HOADONTHEOTHANG
   |                                                   |
PHONG --PHONG_DKDV--> DK_DICHVU --SDDV_DK--> SUDUNG_DICHVU --GHINHAN_DVDASD--> HOADON
   |                                                                              ^
   |--CSDN_PHONG--> CS_DIENNUOC                                                   |
   |--------------------------- HOADON_SDDV -------------------------------------|
```

### 1.3 Nhận định về chất lượng mô hình

**Điểm mạnh**
- Tách `LOAI_PHONG` khỏi `PHONG`, tách `LOAI_TB` khỏi `THIETBI` — chuẩn, tránh trùng lặp.
- Đặt giá thành thực thể riêng (`GIAPHONG`, `GIA_DICHVU`) gắn với chiều thời gian (`HOCKY`, `THANG`) — thiết kế tốt, cho phép lịch sử giá.
- `XEP_PHONG` là associative entity có thuộc tính (ngày vào/ra/trạng thái) — đúng cách xử lý quan hệ N-N có dữ liệu.
- Phân cấp `KHUKTX → DAYNHA → PHONG` rõ ràng.

**Điểm yếu (xếp theo mức nghiêm trọng)**

| Mã | Vấn đề | Phân tích |
|----|--------|-----------|
| W1 | **Thiếu `GIUONG`** | Sức chứa nằm ở `LOAI_PHONG.LP_SUCCHUA` — tức là *mọi phòng cùng loại đều có sức chứa giống nhau và không đổi*. BR-08 lại yêu cầu thay đổi sức chứa từng phòng và "ngừng khai thác" từng giường. Mâu thuẫn trực tiếp. |
| W2 | **Thiếu `DON_DANGKY` và `DOT_DANGKY`** | Không có nơi lưu trạng thái đơn, thời điểm nộp, lý do từ chối, hạn bổ sung, đợt đăng ký. |
| W3 | **`SINHVIEN` không có giới tính** | BR-01: `GioiTinh(SinhVien) = GioiTinhPhucVu(Phong)`. Vế trái không tồn tại trong CDM. Đây là lỗi khiến quy tắc lọc phòng **không thể thực thi**. |
| W4 | **`SINHVIEN` không có trạng thái học vụ** | BR-00 điều kiện (1) yêu cầu trạng thái = "Đang học". Không có thuộc tính này. |
| W5 | **`PHONG` không có số tầng** | BR-08: `MaPhong = [MaKhuNha]-[Tang][SoPhong]`. `DAYNHA` có `DN_SOTANG` (tổng số tầng), nhưng phòng không biết mình ở tầng mấy. |
| W6 | **Mâu thuẫn phân cấp trong quy tắc mã hóa** | BR-08 ví dụ `B2-305` gọi `B2` là "MaKhuNha", nhưng CDM có 2 cấp trên phòng: `KHUKTX` và `DAYNHA`. Cần chốt: mã phòng lấy theo Khu hay theo Dãy? |
| W7 | **`HOADON` quá mỏng** | Chỉ có mã + trạng thái. Không có tổng tiền, ngày lập, hạn thanh toán, ngày thanh toán. Frontend không có gì để hiển thị. |
| W8 | **`HOCKY` chỉ có 1 thuộc tính** | BR-03 cần `SoThangCuaHocKy`; BR-00 cần biết học kỳ hiện tại. Thiếu ngày bắt đầu/kết thúc, năm học. |
| W9 | **Xung đột đơn vị giá phòng** | CDM: `GIAPHONG.GIA` gắn với `HOCKY` ⇒ giá **theo học kỳ**. BR-03: `DonGiaPhong_Thang × SoThangCuaHocKy` ⇒ giá **theo tháng**. Hai cách hiểu khác nhau, ra hai con số khác nhau. |
| W10 | **`CS_DIENNUOC` hard-code đúng 2 dịch vụ** | Hai cột `CS_DIEN`, `CS_NUOC` cố định. Nếu sau này thêm "nước nóng" hay "gas" thì phải sửa cấu trúc bảng. Nên tổng quát hóa thành `CHISO(Phong, Thang, DichVu, ChiSoDau, ChiSoCuoi)`. |
| W11 | **`DK_DICHVU.SOLUONG` vs `SUDUNG_DICHVU.SD_SOLUONG` trùng ngữ nghĩa** | Cần định nghĩa rõ: cái nào là "đăng ký", cái nào là "thực dùng"? Nếu giống nhau thì thừa 1 thực thể. |
| W12 | **`YEUCAU_SUACHUA` bắt buộc gắn `THIETBI`** | Sự cố không liên quan thiết bị (thấm trần, nứt tường, tắc cống) không thể ghi nhận vị trí. Nên cho phép gắn `PHONG` trực tiếp và để `THIETBI` là tùy chọn. |
| W13 | **`PHIEU_THUPHONG` gắn vào `XEP_PHONG`** | BR-05 quy định thanh toán ở bước "Chờ thanh toán", **trước** khi duyệt và **trước** khi có xếp phòng. Về mặt thời gian, phiếu thu tồn tại trước khi `XEP_PHONG` được tạo ⇒ khóa ngoại không thể tồn tại tại thời điểm ghi nhận. **Đây là mâu thuẫn logic, không phải mâu thuẫn thẩm mỹ.** |
| W14 | **`HOADON` gắn với `PHONG`, nhưng BR-03 tính phí theo sinh viên** | Hóa đơn 1 phòng 8 người thì ai trả? Cần chốt: chia đều, chia theo số ngày ở thực tế, hay 1 người đại diện? |
| W15 | **Không có mô hình Người dùng / Vai trò** | BR-06 nhắc vai trò "Nhân viên Quản lý KTX", BR-08 nhắc "Quản trị viên". `NHANVIENQL.NV_CHUCVU` là text tự do, không phải role. Frontend cần role để dựng sidebar và guard route. |

---

## 2. ĐỐI CHIẾU BUSINESS RULES ↔ CDM (GAP ANALYSIS)

Ký hiệu: ✅ CDM đáp ứng · ⚠️ Đáp ứng một phần · ❌ CDM không có

| BR | Dữ liệu quy tắc yêu cầu | CDM | Thiếu gì |
|----|-------------------------|-----|----------|
| **BR-00** Điều kiện tạo đơn | Trạng thái học vụ SV | ❌ | `SINHVIEN.TrangThaiHocVu` |
| | Công nợ KTX các kỳ trước = 0 | ⚠️ | `HOADON` không có số tiền ⇒ không tính được công nợ |
| | Không có đơn ở trạng thái Chờ TT/Chờ duyệt/Đã duyệt trong cùng đợt | ❌ | `DON_DANGKY` + `DOT_DANGKY` |
| | Không có kỷ luật "Buộc rời KTX" còn hiệu lực | ❌ | `KY_LUAT` (loại, mức, ngày hiệu lực, ngày hết hiệu lực) |
| | `[NgayMoDon, NgayDongDon]`, trạng thái đợt = "Đang mở", tối đa 1 đợt/học kỳ | ❌ | `DOT_DANGKY` |
| **BR-01** Chọn phòng hợp lệ | `SoGiuongThietKe`, `SoGiuongDaCap`, `SoGiuongDangTamGiu`, `SoGiuongNgungKhaiThac` | ❌ | Toàn bộ — cần `GIUONG` hoặc 4 trường đếm trên `PHONG` |
| | `GioiTinh(SinhVien)` | ❌ | `SINHVIEN.GioiTinh` |
| | `GioiTinhPhucVu(Phong)` | ⚠️ | Có `LOAI_PHONG.LP_PHANLOAINAMNU` — chấp nhận được, nhưng phải chốt tập giá trị |
| **BR-02** Tạm giữ & giải phóng chỗ | Trạng thái giường: Trống / Tạm giữ / Tạm giữ–chờ duyệt / Đã cấp | ❌ | `GIUONG.TrangThai` |
| | Mã đơn gắn vào giường, hạn 10 phút | ❌ | `GIUONG.MaDonGiuCho`, `GIUONG.HanGiuCho` |
| | Ràng buộc: 1 SV giữ tối đa 1 giường | ❌ | Không có đối tượng để ràng buộc |
| **BR-03** Giá phòng & lệ phí | `DonGiaPhong_Thang` | ⚠️ | CDM là giá/học kỳ (xem W9) |
| | `SoThangCuaHocKy` | ❌ | `HOCKY.NgayBatDau/NgayKetThuc` hoặc `SoThang` |
| | `TienTheChanTaiSan` | ❌ | Chưa có |
| | `MienGiam(NhomUuTien)` | ❌ | `NHOM_UUTIEN` (mã, tên, điểm, % hoặc số tiền miễn giảm) |
| | `[NgayHieuLuc, NgayHetHieuLuc]` trên bản ghi giá, không chồng lấn | ❌ | `GIAPHONG` chỉ có `GIA` |
| | Đơn snapshot giá tại thời điểm tạo | ❌ | Cần trường giá đóng băng trên `DON_DANGKY` |
| **BR-04** Minh chứng & điểm ưu tiên | File .jpg/.png/.pdf, ≤5MB, tối đa 5 file/đơn | ❌ | `MINH_CHUNG` |
| | `DiemDoiTuongChinhSach` | ❌ | `SINHVIEN.NhomUuTien` → `NHOM_UUTIEN.Diem` |
| | `DiemKhoangCachDiaLy` | ❌ | Cần bảng quy đổi khoảng cách theo địa chỉ/tỉnh |
| | `DiemRenLuyen` | ❌ | `SINHVIEN.DiemRenLuyen` (theo học kỳ) |
| | Trạng thái điểm "Tạm tính" / đã hậu kiểm | ❌ | Cờ trên `DON_DANGKY` |
| | `ThoiGianNopDon` (tie-break) | ❌ | `DON_DANGKY.ThoiGianNop` |
| **BR-05** Vòng đời trạng thái đơn | 7 trạng thái + chuyển tiếp một chiều | ❌ | `DON_DANGKY.TrangThai` + bảng chuyển trạng thái |
| | Tự hủy sau 7 ngày ở "Chờ duyệt" | ❌ | Cần mốc thời gian vào trạng thái |
| **BR-06** Thẩm quyền xử lý đơn | Vai trò "Nhân viên Quản lý KTX" | ⚠️ | Chỉ có `NV_CHUCVU` dạng text (xem W15) |
| | Chặn nhân viên xử lý đơn do chính mình đứng tên | ❌ | Cần liên kết tài khoản NV ↔ SV |
| | Lý do từ chối ≥ 20 ký tự | ❌ | `DON_DANGKY.LyDoTuChoi` |
| | Nội dung + hạn chót yêu cầu bổ sung | ❌ | `DON_DANGKY.NoiDungBoSung`, `HanBoSung` |
| **BR-07** Hoàn tiền | Phiếu hoàn tiền, trạng thái, hàng đợi thử lại | ❌ | `PHIEU_HOANTIEN` |
| | `TongDaThanhToan`, `PhiHanhChinh` | ⚠️ | Có `PT_SOTIEN`, thiếu phí hành chính |
| **BR-08** Ràng buộc danh mục | `MaPhong = [MaKhuNha]-[Tang][SoPhong]` | ❌ | `PHONG.Tang`, `PHONG.SoPhong`; và chốt Khu hay Dãy (W6) |
| | `MaGiuong = [MaPhong]-G[STT]` | ❌ | `GIUONG` |
| | Cấm xóa vật lý, chỉ chuyển "Ngừng khai thác" | ⚠️ | Có `PHONG_TINHTRANG` nhưng chưa biết tập giá trị |
| | `SoSinhVienDangO`, `SoGiuongTamGiu` = 0 mới được ngừng | ❌ | Trường tính toán, cần định nghĩa |
| | Giảm quỹ giường khi đợt đang mở phải chờ QTV phê duyệt | ❌ | Quy trình phê duyệt thay đổi danh mục — chưa có |
| **BR-09** Nhật ký kiểm toán | Người thực hiện, thời điểm, đối tượng, giá trị trước–sau, lý do | ❌ | `NHATKY_KIEMTOAN` (chỉ đọc) |

**Thống kê:** Trên **37 yêu cầu dữ liệu** rút ra từ BR-00→BR-09: **✅ 0 · ⚠️ 6 · ❌ 31**. Không có yêu cầu nào được CDM đáp ứng đầy đủ; tỷ lệ đáp ứng một phần ≈ **16%**.

Con số này không có nghĩa CDM sai — nó có nghĩa **CDM được vẽ cho một phạm vi khác** (quản lý vận hành KTX: phòng, tài sản, hóa đơn) trong khi Business Rules được viết cho phạm vi **quy trình đăng ký lưu trú online**. Cần hợp nhất hai phạm vi này.

---

## 3. ĐỀ XUẤT BỔ SUNG MÔ HÌNH DỮ LIỆU

### 3.1 Vấn đề P1 — Giường: hai phương án

| | **PA-A: Bổ sung thực thể `GIUONG`** | **PA-B: Giữ mức Phòng, viết lại BR** |
|---|---|---|
| Mô tả | Thêm `GIUONG(MaGiuong, MaPhong, STT, TrangThai, MaDonGiuCho, HanGiuCho)` | Bỏ khái niệm giường; sinh viên chọn *phòng*, hệ thống chỉ đếm slot còn trống |
| Ưu điểm | Bám sát BR-01/02/08; UI "sơ đồ giường" rất ấn tượng khi demo; mô phỏng đúng KTX thật; giữ nguyên tài liệu BR đã viết | Ít thực thể hơn, ít màn hình hơn; CDM không phải sửa nhiều |
| Nhược điểm | Thêm 1 thực thể + ~3 màn hình; khối lượng code tăng ~15% | **Phải viết lại BR-01, BR-02, BR-08** — tức sửa tài liệu đã nộp; mất tính năng giữ chỗ 10 phút |
| Rủi ro | Thấp | Cao — giảng viên có thể hỏi tại sao BR viết giường mà hệ thống làm phòng |
| **Khuyến nghị** | ⭐ **Nên chọn.** BR đã viết rất kỹ ở mức giường, sửa CDM rẻ hơn sửa BR. | Chỉ chọn nếu deadline quá gấp |

### 3.2 Các thực thể cần bổ sung (giả định chọn PA-A)

| Thực thể mới | Thuộc tính chính | Phục vụ BR |
|--------------|------------------|-----------|
| `GIUONG` | MaGiuong, MaPhong, STT, TrangThai {Trống, Tạm giữ, Tạm giữ–chờ duyệt, Đã cấp, Ngừng khai thác}, MaDonGiuCho, HanGiuCho | 01, 02, 08 |
| `DOT_DANGKY` | MaDot, MaHocKy, TenDot, NgayMoDon, NgayDongDon, TrangThai {Nháp, Đang mở, Đã đóng} | 00 |
| `DON_DANGKY` | MaDon, MaSV, MaDot, MaGiuong, TrangThai (7 giá trị), ThoiGianNop, DiemUuTien, LaDiemTamTinh, GiaSnapshot, TienTheChan, MienGiam, TongLePhi, LyDoTuChoi, NoiDungBoSung, HanBoSung, ThoiGianVaoTrangThai | 00, 02–07 |
| `MINH_CHUNG` | MaMinhChung, MaDon, TenFile, LoaiFile, KichThuoc, DuongDan, NgayTai | 04 |
| `NHOM_UUTIEN` | MaNhom, TenNhom, Diem, TyLeMienGiam (hoặc SoTienMienGiam), YeuCauMinhChung | 03, 04 |
| `KY_LUAT` | MaKyLuat, MaSV, MucDo, LyDo, NgayHieuLuc, NgayHetHieuLuc | 00 |
| `PHIEU_HOANTIEN` | MaPhieu, MaDon, SoTien, PhiHanhChinh, TrangThai, NgayTao, NgayHoanThanh, SoLanThuLai | 07 |
| `NGUOIDUNG` | MaND, TenDangNhap, MaSV/MaNV, VaiTro {SinhVien, NhanVienQLKTX, QuanTriVien}, TrangThai | 06, 08 |
| `NHATKY_KIEMTOAN` | MaLog, ThoiDiem, MaND, HanhDong, DoiTuong, MaDoiTuong, GiaTriTruoc, GiaTriSau, LyDo | 09 |
| `THONGBAO` | MaTB, MaND, TieuDe, NoiDung, Loai, DaDoc, ThoiDiem | UI |

### 3.3 Thuộc tính cần bổ sung vào thực thể sẵn có

| Thực thể | Bổ sung | Lý do |
|----------|---------|-------|
| `SINHVIEN` | `SV_GIOITINH`, `SV_EMAIL`, `SV_TRANGTHAIHOCVU`, `SV_MANHOMUUTIEN`, `SV_DIEMRENLUYEN` | BR-00, 01, 04 |
| `PHONG` | `PHONG_TANG`, `PHONG_SOPHONG`, `PHONG_SUCCHUA` (ghi đè sức chứa loại), `PHONG_GIOITINHPHUCVU` | BR-01, 08 |
| `HOCKY` | `HK_TEN`, `HK_NAMHOC`, `HK_NGAYBATDAU`, `HK_NGAYKETTHUC`, `HK_SOTHANG` | BR-03 |
| `GIAPHONG` | `NGAYHIEULUC`, `NGAYHETHIEULUC`, `DONVI` {tháng \| học kỳ} | BR-03 |
| `GIA_DICHVU` | `NGAYHIEULUC`, `NGAYHETHIEULUC` | BR-03 (nhất quán) |
| `HOADON` | `HD_NGAYLAP`, `HD_HANTHANHTOAN`, `HD_TONGTIEN`, `HD_NGAYTHANHTOAN`, `HD_MASV` (nếu chốt PA hóa đơn theo SV) | W7, W14 |
| `PHIEU_THUPHONG` | `PT_MADON` (thay/bổ sung cho liên kết `XEP_PHONG`), `PT_PHUONGTHUC`, `PT_MAGIAODICH` | W13, BR-05 |
| `YEUCAU_SUACHUA` | `YC_MAPHONG` (bắt buộc), `YC_MATHIETBI` (tùy chọn), `YC_MUCDO` | W12 |
| `NHANVIENQL` | `NV_EMAIL`, `NV_MADAYNHA` (phụ trách) | Vận hành |

---

## 4. DANH SÁCH ACTOR ĐỀ XUẤT

| Actor | Mô tả | Quyền chính |
|-------|-------|-------------|
| **Sinh viên** | Người lưu trú / ứng viên đăng ký | Xem đợt đăng ký, tạo đơn, chọn giường, thanh toán, theo dõi đơn, xem hóa đơn, gửi yêu cầu sửa chữa, xem thông báo |
| **Nhân viên Quản lý KTX** | Vận hành hằng ngày | Duyệt/từ chối/yêu cầu bổ sung đơn, xếp & chuyển phòng, ghi chỉ số điện nước, lập hóa đơn, xử lý yêu cầu sửa chữa, quản lý thiết bị |
| **Quản trị viên** | Cấu hình hệ thống | Toàn bộ quyền NV + quản lý danh mục, bảng giá, đợt đăng ký, người dùng & vai trò, xem nhật ký kiểm toán, phê duyệt thay đổi quỹ giường (BR-08) |
| *(Kế toán)* | *Tùy chọn* | *Nếu tách vai trò tài chính khỏi vận hành — cần bạn xác nhận* |

> ⚠️ Tài liệu chưa xác định actor. Bảng trên là **đề xuất suy ra từ BR-06 và BR-08**, cần bạn xác nhận hoặc gửi Danh sách Actor chính thức.

---

## 5. DANH SÁCH MODULE & MÀN HÌNH (SITEMAP FRONTEND)

**Ghi chú vai trò:** SV = Sinh viên · NV = Nhân viên QLKTX · QTV = Quản trị viên

### M0 — Xác thực & Layout
| Màn hình | Route | Vai trò |
|---|---|---|
| Đăng nhập (mock, chọn vai trò) | `/login` | Tất cả |
| Quên mật khẩu (UI only) | `/forgot-password` | Tất cả |
| Layout Dashboard (Sidebar + Topbar + Breadcrumb + Notification + Theme toggle) | — | Tất cả |
| Hồ sơ cá nhân | `/profile` | Tất cả |
| 403 / 404 / Empty / Error boundary | — | Tất cả |

### M1 — Dashboard
| Màn hình | Route | Vai trò |
|---|---|---|
| Dashboard sinh viên (đơn của tôi, phòng của tôi, hóa đơn chưa TT, thông báo) | `/` | SV |
| Dashboard quản trị (thẻ KPI: tỷ lệ lấp đầy, đơn chờ duyệt, doanh thu tháng, sự cố mở; biểu đồ Recharts) | `/` | NV, QTV |

### M2 — Danh mục Học vụ
| Màn hình | Route | Vai trò |
|---|---|---|
| Đơn vị đào tạo (list/create/edit/detail) | `/hocvu/don-vi-dao-tao` | QTV |
| Ngành | `/hocvu/nganh` | QTV |
| Lớp | `/hocvu/lop` | QTV |
| Khóa học | `/hocvu/khoa-hoc` | QTV |
| Học kỳ | `/hocvu/hoc-ky` | QTV |

### M3 — Quản lý Sinh viên
| Màn hình | Route | Vai trò |
|---|---|---|
| Danh sách SV (search, filter theo lớp/khóa/giới tính/trạng thái, sort, pagination, export, import) | `/sinh-vien` | NV, QTV |
| Chi tiết SV (tab: Thông tin · Lịch sử lưu trú · Đơn đăng ký · Hóa đơn · Kỷ luật) | `/sinh-vien/:id` | NV, QTV |
| Thêm / Sửa SV | `/sinh-vien/new`, `/sinh-vien/:id/edit` | NV, QTV |
| Nhóm ưu tiên (danh mục) | `/sinh-vien/nhom-uu-tien` | QTV |
| Kỷ luật | `/sinh-vien/ky-luat` | NV, QTV |

### M4 — Hạ tầng Lưu trú
| Màn hình | Route | Vai trò |
|---|---|---|
| Khu KTX | `/luu-tru/khu` | QTV |
| Dãy nhà (kèm phân công NV phụ trách) | `/luu-tru/day-nha` | QTV |
| Loại phòng | `/luu-tru/loai-phong` | QTV |
| Danh sách phòng (filter theo khu/dãy/tầng/loại/tình trạng/còn chỗ) | `/luu-tru/phong` | NV, QTV |
| Chi tiết phòng (sơ đồ giường, danh sách SV đang ở, thiết bị, chỉ số điện nước, hóa đơn) | `/luu-tru/phong/:id` | NV, QTV |
| Sơ đồ giường / Bản đồ lấp đầy theo tầng | `/luu-tru/so-do` | NV, QTV |

### M5 — Đăng ký & Xếp phòng ⭐ *(lõi nghiệp vụ)*
| Màn hình | Route | Vai trò |
|---|---|---|
| Quản lý đợt đăng ký | `/dang-ky/dot` | QTV |
| **Wizard đăng ký của SV** — B1 Kiểm tra điều kiện (BR-00) → B2 Khai ưu tiên + upload minh chứng (BR-04) → B3 Chọn phòng/giường + đếm ngược 10' (BR-01, 02) → B4 Xác nhận lệ phí (BR-03) → B5 Thanh toán mô phỏng → B6 Kết quả | `/dang-ky/tao-don` | SV |
| Đơn của tôi (theo dõi trạng thái, nộp bổ sung, hủy đơn) | `/dang-ky/don-cua-toi` | SV |
| Hàng đợi duyệt đơn (sắp xếp theo DiemUuTien ↓, tie-break ThoiGianNop ↑; duyệt hàng loạt) | `/dang-ky/duyet-don` | NV, QTV |
| Chi tiết đơn + hành động Duyệt / Từ chối / Yêu cầu bổ sung (BR-05, BR-06) | `/dang-ky/don/:id` | NV, QTV |
| Danh sách xếp phòng (`XEP_PHONG`) | `/xep-phong` | NV, QTV |
| Chuyển phòng | `/xep-phong/chuyen-phong` | NV, QTV |
| Trả phòng / Kết thúc lưu trú | `/xep-phong/tra-phong` | NV, QTV |

### M6 — Tài chính
| Màn hình | Route | Vai trò |
|---|---|---|
| Bảng giá phòng (theo loại × học kỳ × khoảng hiệu lực, cảnh báo chồng lấn — BR-03) | `/tai-chinh/gia-phong` | QTV |
| Bảng giá dịch vụ (theo tháng × khoảng hiệu lực) | `/tai-chinh/gia-dich-vu` | QTV |
| Phiếu thu tiền phòng | `/tai-chinh/phieu-thu` | NV, QTV |
| Hóa đơn — danh sách & chi tiết | `/tai-chinh/hoa-don`, `/:id` | NV, QTV |
| Lập hóa đơn hàng tháng (chọn tháng → sinh hàng loạt) | `/tai-chinh/lap-hoa-don` | NV, QTV |
| Hóa đơn của tôi | `/tai-chinh/hoa-don-cua-toi` | SV |
| Phiếu hoàn tiền (BR-07) | `/tai-chinh/hoan-tien` | NV, QTV |
| Công nợ theo sinh viên | `/tai-chinh/cong-no` | NV, QTV |

### M7 — Dịch vụ & Tiện ích
| Màn hình | Route | Vai trò |
|---|---|---|
| Danh mục dịch vụ | `/dich-vu` | QTV |
| Đăng ký dịch vụ của phòng | `/dich-vu/dang-ky` | NV, QTV |
| Ghi chỉ số điện nước (nhập theo lô, so sánh tháng trước) | `/dich-vu/chi-so` | NV, QTV |
| Ghi nhận sử dụng dịch vụ | `/dich-vu/su-dung` | NV, QTV |

### M8 — Tài sản & Sửa chữa
| Màn hình | Route | Vai trò |
|---|---|---|
| Loại thiết bị | `/tai-san/loai-thiet-bi` | QTV |
| Thiết bị (filter theo phòng/loại/tình trạng) | `/tai-san/thiet-bi` | NV, QTV |
| Gửi yêu cầu sửa chữa | `/sua-chua/tao-yeu-cau` | SV |
| Yêu cầu sửa chữa của tôi | `/sua-chua/cua-toi` | SV |
| Quản lý yêu cầu sửa chữa (Kanban theo trạng thái hoặc bảng; phân công NV, cập nhật chi phí) | `/sua-chua` | NV, QTV |

### M9 — Nhân sự
| Màn hình | Route | Vai trò |
|---|---|---|
| Nhân viên quản lý | `/nhan-su/nhan-vien` | QTV |
| Phân công phụ trách dãy nhà | `/nhan-su/phan-cong` | QTV |

### M10 — Báo cáo & Thống kê
| Màn hình | Route | Vai trò |
|---|---|---|
| Báo cáo lấp đầy theo khu/dãy/loại phòng | `/bao-cao/lap-day` | NV, QTV |
| Báo cáo doanh thu theo tháng/học kỳ | `/bao-cao/doanh-thu` | NV, QTV |
| Báo cáo tiêu thụ điện nước | `/bao-cao/dien-nuoc` | NV, QTV |
| Báo cáo sự cố & chi phí sửa chữa | `/bao-cao/sua-chua` | NV, QTV |
| Thống kê đợt đăng ký | `/bao-cao/dang-ky` | NV, QTV |

### M11 — Hệ thống
| Màn hình | Route | Vai trò |
|---|---|---|
| Người dùng & vai trò | `/he-thong/nguoi-dung` | QTV |
| Nhật ký kiểm toán (chỉ đọc, filter theo người/đối tượng/thời gian — BR-09) | `/he-thong/nhat-ky` | QTV |
| Trung tâm thông báo | `/thong-bao` | Tất cả |
| Cấu hình hệ thống (thời gian giữ chỗ, phí hành chính, hạn tự hủy…) | `/he-thong/cau-hinh` | QTV |

**Tổng ước tính: 12 module · ~58 màn hình** (đã gộp form thêm/sửa vào modal ở phần lớn màn hình danh mục).

> ⚠️ **Cảnh báo khối lượng:** Đây là quy mô của một sản phẩm thương mại nhỏ, không phải một đồ án môn học thông thường. Tôi khuyến nghị chia phase (mục 7) và chốt phạm vi bắt buộc vs. tùy chọn với bạn trước khi bắt đầu.

---

## 6. TÀI LIỆU CÒN THIẾU — CHECKLIST YÊU CẦU BỔ SUNG

### Nhóm A — BẮT BUỘC, không có thì không thể code chính xác

| # | Tài liệu | Vì sao cần | Nếu không có thì sao |
|---|----------|-----------|---------------------|
| A1 | **Từ điển dữ liệu + Danh sách giá trị enum** cho: `PHONG_TINHTRANG`, `XP_TRANGTHAI`, `YC_TRANGTHAI`, `HD_TRANGTHAI`, `PT_TRANGTHAI`, `TB_TINHTRANG`, `LP_PHANLOAINAMNU` | Quyết định Badge màu, bộ lọc, state machine, validation | Tôi phải tự bịa → sai lệch với báo cáo của bạn |
| A2 | **Danh sách Use Case + Đặc tả Use Case** (ít nhất cho luồng Đăng ký lưu trú, Duyệt đơn, Lập hóa đơn, Xử lý sửa chữa) | Xác định luồng màn hình, luồng thay thế, thông báo lỗi | Không biết luồng ngoại lệ, UI thiếu nhánh xử lý |
| A3 | **Danh sách Actor chính thức + Ma trận phân quyền** (Actor × Chức năng) | Dựng sidebar, route guard, ẩn/hiện nút | Phân quyền tùy tiện, không khớp báo cáo |
| A4 | **Quyết định về `GIUONG`** (PA-A hay PA-B — mục 3.1) | Ảnh hưởng ~15 màn hình | Blocker tuyệt đối |
| A5 | **CDM cập nhật** sau khi bổ sung `DON_DANGKY`, `DOT_DANGKY`, `MINH_CHUNG`… (hoặc bạn ủy quyền cho tôi đề xuất bản v2) | Nguồn sự thật duy nhất cho `types/` | Kiểu dữ liệu TypeScript không có căn cứ |

### Nhóm B — QUAN TRỌNG, thiếu thì tôi sẽ phải giả định và ghi rõ giả định

| # | Tài liệu | Dùng để |
|---|----------|---------|
| B1 | **SRS / Đặc tả yêu cầu chức năng** (danh sách FR có mã) | Truy vết màn hình ↔ yêu cầu, làm bảng traceability trong báo cáo |
| B2 | **Business Rules còn lại** (BR-10 trở đi, nếu có) — đặc biệt về hóa đơn, chỉ số điện nước, chuyển phòng, trả phòng | Cụm E và M6/M7 hiện chưa có quy tắc nào |
| B3 | **Quy tắc validation từng trường** (định dạng MSSV, CCCD, SĐT, độ dài, bắt buộc/không) | React Hook Form + Zod schema |
| B4 | **Activity Diagram** cho luồng đăng ký và luồng duyệt đơn | Đảm bảo wizard đúng thứ tự bước |
| B5 | **Sequence Diagram** cho ≥2 luồng phức tạp nhất | Xác định thứ tự gọi service, chuẩn bị cho backend sau này |

### Nhóm C — HỮU ÍCH, có thì tốt, không có thì tôi tự đề xuất

| # | Tài liệu | Ghi chú |
|---|----------|---------|
| C1 | Wireframe / Mockup / Figma | Nếu không có, tôi sẽ tự thiết kế theo chuẩn dashboard hiện đại và trình bạn duyệt trước |
| C2 | Bộ nhận diện (logo, màu chủ đạo, tên trường) | Nếu không có, dùng hệ màu mặc định (xanh dương làm primary) |
| C3 | Dữ liệu mẫu thật (danh sách lớp, khu, phòng thực tế) | Nếu không có, tôi sinh mock data giả lập hợp lý (~500 SV, ~10 dãy, ~200 phòng) |
| C4 | Báo cáo/biểu mẫu cần in (mẫu hợp đồng, mẫu hóa đơn) | Prompt của bạn có nhắc "CRUD hợp đồng" nhưng **CDM không có thực thể `HOPDONG`** — cần làm rõ |

---

## 7. KẾ HOẠCH PHÁT TRIỂN FRONTEND

### 7.1 Kiến trúc — nguyên tắc "thay Backend không phải viết lại Frontend"

Điểm quan trọng nhất về mặt kỹ thuật: **UI không bao giờ được gọi trực tiếp vào mock data.** Chèn một lớp trừu tượng ở giữa.

```
src/
├── app/                      # Khởi tạo app, providers, router
│   ├── providers/            # QueryClient, Theme, Toast, Auth
│   └── router.tsx
├── config/                   # Hằng số, enum, cấu hình hệ thống
│   └── enums.ts              # ⚠️ Sinh từ tài liệu A1
├── types/                    # Interface TypeScript ánh xạ 1-1 với CDM
│   ├── entities/             # SinhVien.ts, Phong.ts, DonDangKy.ts…
│   └── common.ts             # Paginated<T>, ApiResult<T>, QueryParams
├── services/                 # ⭐ LỚP TRỪU TƯỢNG — chìa khóa của yêu cầu này
│   ├── contracts/            # ISinhVienService, IPhongService… (interface thuần)
│   ├── mock/                 # Cài đặt mock: đọc/ghi vào mockDb, có delay giả lập
│   ├── http/                 # Cài đặt thật (để trống, làm sau khi có backend)
│   └── index.ts              # Factory: đọc VITE_DATA_SOURCE=mock|http → trả về impl
├── mock/
│   ├── seed/                 # Dữ liệu gốc (JSON)
│   └── db.ts                 # In-memory DB + persist localStorage
├── features/                 # Tổ chức theo module nghiệp vụ (không theo loại file)
│   ├── sinh-vien/            # components/ hooks/ pages/ schemas/
│   ├── dang-ky/
│   ├── luu-tru/
│   ├── tai-chinh/
│   └── ...
├── components/
│   ├── ui/                   # shadcn/ui primitives
│   └── shared/               # DataTable, PageHeader, ConfirmDialog, StatusBadge,
│                             # EmptyState, TableSkeleton, ExportButton, ImportDialog
├── layouts/                  # DashboardLayout, AuthLayout
├── hooks/                    # useDebounce, useTableState, usePermission…
├── lib/                      # utils, formatters (tiền VNĐ, ngày), validators
└── assets/
```

**Cơ chế đổi Mock → API thật:** đổi 1 biến môi trường `VITE_DATA_SOURCE` và viết các file trong `services/http/` theo đúng interface trong `services/contracts/`. **Không sửa một dòng nào trong `features/`.**

**Bổ sung so với stack bạn đề xuất:** thêm **TanStack Query** để quản lý server state (cache, loading, invalidate). Đây là mảnh ghép thiếu — không có nó thì khi gắn API thật bạn sẽ phải viết lại toàn bộ logic fetch/loading/error trong từng component. Thêm **Zustand** (nhẹ) cho client state (auth mock, theme, sidebar).

### 7.2 Lộ trình theo Phase

| Phase | Nội dung | Đầu ra kiểm chứng được |
|-------|----------|------------------------|
| **P0 — Nền tảng** | Khởi tạo Vite + TS + Tailwind + shadcn; router + layout + sidebar + topbar + breadcrumb; dark mode; toast; `DataTable` dùng chung (search/filter/sort/pagination); mock auth 3 vai trò; service layer + mockDb | Đăng nhập 3 vai trò, thấy sidebar khác nhau, bật/tắt dark mode |
| **P1 — Danh mục** | M2 Học vụ, M4 Hạ tầng lưu trú, M9 Nhân sự, M7 danh mục dịch vụ, M8 loại thiết bị | CRUD đầy đủ, dữ liệu bền qua reload |
| **P2 — Sinh viên** | M3 đầy đủ (kèm import/export UI, tab chi tiết) | Import CSV giả lập → 500 SV lên bảng |
| **P3 — Lõi nghiệp vụ ⭐** | M5 toàn bộ: đợt đăng ký, wizard 6 bước, đếm ngược giữ chỗ, hàng đợi duyệt, state machine BR-05, xếp/chuyển/trả phòng | Demo end-to-end: SV nộp đơn → NV duyệt → SV thấy giường được cấp |
| **P4 — Tài chính & Dịch vụ** | M6, M7 (chỉ số điện nước, lập hóa đơn hàng loạt), hoàn tiền | Ghi chỉ số → sinh hóa đơn → thanh toán mô phỏng |
| **P5 — Tài sản & Sửa chữa** | M8 đầy đủ | SV báo hỏng → NV phân công → hoàn thành + ghi chi phí |
| **P6 — Báo cáo & Hệ thống** | M10 biểu đồ Recharts, M11 nhật ký kiểm toán, thông báo, cấu hình | Dashboard có số liệu động từ mockDb |
| **P7 — Hoàn thiện** | Framer Motion, responsive mobile, skeleton toàn bộ, empty state, kiểm thử luồng, viết README + hướng dẫn gắn backend | Sản phẩm demo được trên điện thoại |

### 7.3 Quy ước đặt tên (chốt một lần, dùng xuyên suốt)

| Đối tượng | Quy ước | Ví dụ |
|-----------|---------|-------|
| Interface/Type | PascalCase tiếng Việt không dấu | `SinhVien`, `DonDangKy`, `XepPhong` |
| Thuộc tính | camelCase, bỏ tiền tố loại của CDM | `SV_HOTEN` → `hoTen`, `PHONG_MASO` → `maSo` |
| Component | PascalCase tiếng Anh | `StudentTable`, `RoomPickerDialog` |
| Route | kebab-case tiếng Việt không dấu | `/dang-ky/duyet-don` |
| Enum | PascalCase + giá trị SCREAMING_SNAKE | `TrangThaiDon.CHO_DUYET` |
| File feature | kebab-case | `don-dang-ky-detail.page.tsx` |

> Đề nghị bạn xác nhận quy ước này, vì đổi giữa chừng sẽ rất tốn công.

---

## 8. RỦI RO DỰ ÁN

| Rủi ro | Xác suất | Tác động | Giảm thiểu |
|--------|----------|----------|-----------|
| Khối lượng 58 màn hình vượt quá thời gian đồ án | Cao | Cao | Chốt "phạm vi bắt buộc" (P0–P3 + M6 rút gọn), phần còn lại làm nếu kịp |
| CDM sẽ còn thay đổi sau khi bổ sung thực thể | Cao | Trung bình | Đóng băng `types/` sau khi chốt CDM v2; mọi thay đổi sau đó phải qua bạn duyệt |
| Enum tự bịa → không khớp báo cáo nộp thầy | Trung bình | Cao | Ưu tiên số 1: bạn gửi tài liệu A1 |
| Mock data không đủ đa dạng để demo bộ lọc/biểu đồ | Trung bình | Thấp | Sinh dữ liệu có phân phối thực tế (tỷ lệ lấp đầy 60–95%, sự cố rải rác 12 tháng) |
| Đơn/giường không đồng bộ khi mô phỏng hết hạn 10 phút | Thấp | Trung bình | Viết `holdManager` tập trung trong service layer, không rải setTimeout trong component |

---

## 9. BỐN QUYẾT ĐỊNH CẦN BẠN CHỐT

1. **Giường hay Phòng?** — PA-A (thêm `GIUONG`, khuyến nghị) hay PA-B (giữ mức phòng, sửa lại BR-01/02/08)?
2. **Đơn vị giá phòng?** — Giá theo **tháng** (đúng BR-03) hay theo **học kỳ** (đúng CDM)? *(Khuyến nghị: theo tháng, và sửa CDM cho khớp BR.)*
3. **Hóa đơn dịch vụ tính cho ai?** — Cho **phòng** rồi chia đều cho SV đang ở, chia theo **số ngày ở thực tế**, hay xuất trực tiếp **cho từng sinh viên**?
4. **Mã phòng lấy theo Khu hay theo Dãy nhà?** — BR-08 ghi `[MaKhuNha]-[Tang][SoPhong]` (VD `B2-305`), nhưng CDM có cả `KHUKTX` lẫn `DAYNHA`.

---

## 10. BƯỚC TIẾP THEO

**Tôi sẽ KHÔNG viết code cho đến khi:**

- [ ] Bạn trả lời 4 quyết định ở mục 9
- [ ] Bạn gửi (hoặc ủy quyền tôi soạn) tài liệu nhóm A: A1 → A5
- [ ] Bạn xác nhận phạm vi bắt buộc (những phase nào là must-have)
- [ ] Bạn duyệt quy ước đặt tên ở mục 7.3

**Nếu bạn không có sẵn tài liệu nhóm A**, tôi có thể soạn bản đề xuất v1 cho từng tài liệu (Từ điển dữ liệu, Danh sách Use Case, Ma trận phân quyền, CDM v2) để bạn review và chỉnh sửa — cách này thường nhanh hơn bạn tự viết từ đầu, và đảm bảo tài liệu khớp 100% với code sẽ viết.
