# TỪ ĐIỂN DỮ LIỆU & DANH SÁCH GIÁ TRỊ ENUM (BẢN ĐỀ XUẤT)

**Trạng thái:** v1 đề xuất — chờ bạn review
**Mục đích:** Nguồn sự thật duy nhất cho `src/types/` và `src/config/enums.ts`
**Ngày:** 27/07/2026

> ⚠️ **Đây là phần bạn cần review kỹ nhất.** CDM gốc chỉ ghi tên trường trạng thái mà không liệt kê giá trị hợp lệ, nên toàn bộ tập giá trị dưới đây là **do tôi đề xuất** dựa trên Business Rules và thực tế vận hành KTX. Mỗi giá trị có suy ra từ BR nào đều được ghi rõ ở cột "Nguồn". Những dòng ghi **(đề xuất)** là tôi tự thêm — hãy kiểm tra xem có khớp với báo cáo bạn đã nộp không.

---

## PHẦN A — DANH SÁCH ENUM

### A1. `TrangThaiDon` — Trạng thái đơn đăng ký ⭐

| Giá trị | Nhãn hiển thị | Badge | Nguồn |
|---|---|---|---|
| `NHAP` | Nháp | Xám | BR-05 |
| `CHO_THANH_TOAN` | Chờ thanh toán | Cam | BR-05 |
| `CHO_DUYET` | Chờ duyệt | Xanh dương | BR-05 |
| `YEU_CAU_BO_SUNG` | Yêu cầu bổ sung | Vàng | BR-05 |
| `DA_DUYET` | Đã duyệt | Xanh lá nhạt | BR-05 |
| `DA_CAP_GIUONG` | Đã cấp giường | Xanh lá đậm | BR-05 |
| `BI_TU_CHOI` | Bị từ chối | Đỏ | BR-05 |
| `DA_HUY` | Đã hủy | Xám đậm | BR-05 |

**Chuyển tiếp hợp lệ (mọi chuyển tiếp khác bị chặn + ghi log theo BR-05, BR-09):**

| Từ | Đến | Điều kiện |
|---|---|---|
| `NHAP` | `CHO_THANH_TOAN` | Thỏa BR-00 + BR-01, đã chọn giường (giường ở `TAM_GIU`) |
| `CHO_THANH_TOAN` | `CHO_DUYET` | Thanh toán thành công |
| `CHO_THANH_TOAN` | `DA_HUY` | SV hủy · hết 10 phút · giao dịch lỗi |
| `CHO_DUYET` | `DA_DUYET` | NV/QTV duyệt (BR-06) |
| `CHO_DUYET` | `BI_TU_CHOI` | NV/QTV từ chối, lý do ≥ 20 ký tự (BR-06) |
| `CHO_DUYET` | `YEU_CAU_BO_SUNG` | NV/QTV yêu cầu bổ sung, có nội dung + hạn chót (BR-06) |
| `CHO_DUYET` | `DA_HUY` | SV tự hủy · hệ thống tự hủy sau 7 ngày (BR-05) |
| `YEU_CAU_BO_SUNG` | `CHO_DUYET` | SV nộp bổ sung (BR-05) |
| `DA_DUYET` | `DA_CAP_GIUONG` | Hệ thống cấp giường (BR-02) |

### A2. `TrangThaiGiuong` — Trạng thái giường ⭐

| Giá trị | Nhãn | Badge | Nguồn |
|---|---|---|---|
| `TRONG` | Trống | Xanh lá | BR-02 |
| `TAM_GIU` | Tạm giữ | Cam (có đếm ngược) | BR-02 |
| `TAM_GIU_CHO_DUYET` | Tạm giữ – chờ duyệt | Vàng | BR-02 |
| `DA_CAP` | Đã cấp | Xanh dương | BR-02 |
| `NGUNG_KHAI_THAC` | Ngừng khai thác | Xám gạch chéo | BR-08 |

### A3. `TrangThaiPhong`

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `DANG_KHAI_THAC` | Đang khai thác | (đề xuất) |
| `DANG_SUA_CHUA` | Đang sửa chữa | (đề xuất) |
| `NGUNG_KHAI_THAC` | Ngừng khai thác | BR-08 |

**Ràng buộc BR-08:** chỉ chuyển sang `NGUNG_KHAI_THAC` khi `SoSinhVienDangO = 0` **VÀ** `SoGiuongTamGiu = 0`.

### A4. `TrangThaiXepPhong`

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `DANG_O` | Đang ở | (đề xuất) |
| `DA_TRA_PHONG` | Đã trả phòng | (đề xuất) |
| `DA_CHUYEN_PHONG` | Đã chuyển phòng | (đề xuất) |

> Trường hợp bị buộc rời KTX **không** là một trạng thái riêng, mà là `DA_TRA_PHONG` + `lyDoKetThuc = BI_KY_LUAT`. Tách như vậy tránh trùng ngữ nghĩa giữa "trạng thái" và "lý do kết thúc".

### A5. `TrangThaiHoaDon`

| Giá trị | Nhãn | Badge | Nguồn |
|---|---|---|---|
| `NHAP` | Nháp | Xám | (đề xuất) |
| `CHUA_THANH_TOAN` | Chưa thanh toán | Cam | (đề xuất) |
| `DA_THANH_TOAN` | Đã thanh toán | Xanh lá | (đề xuất) |
| `QUA_HAN` | Quá hạn | Đỏ | (đề xuất — cần cho BR-00 kiểm tra công nợ) |
| `DA_HUY` | Đã hủy | Xám đậm | (đề xuất) |

### A6. `TrangThaiPhieuThu`

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `CHO_XU_LY` | Chờ xử lý | (đề xuất) |
| `THANH_CONG` | Thành công | BR-05 ("thanh toán thành công") |
| `THAT_BAI` | Thất bại | BR-02 ("giao dịch lỗi") |
| `DA_HOAN_TIEN` | Đã hoàn tiền | BR-07 |

### A7. `TrangThaiHoanTien`

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `CHO_XU_LY` | Chờ xử lý | BR-07 |
| `DANG_XU_LY` | Đang xử lý | BR-07 |
| `THANH_CONG` | Hoàn tất | BR-07 |
| `THAT_BAI_CHO_THU_LAI` | Thất bại – chờ thử lại | BR-07 ("đưa vào hàng đợi thử lại") |

### A8. `TrangThaiYeuCauSuaChua`

| Giá trị | Nhãn | Badge | Nguồn |
|---|---|---|---|
| `MOI_TAO` | Mới tạo | Xanh dương | (đề xuất) |
| `DA_TIEP_NHAN` | Đã tiếp nhận | Tím | (đề xuất) |
| `DANG_XU_LY` | Đang xử lý | Cam | (đề xuất) |
| `HOAN_THANH` | Hoàn thành | Xanh lá | (đề xuất — CDM có `YC_NGAYHOANTHANH` nên trạng thái này chắc chắn tồn tại) |
| `TU_CHOI` | Từ chối | Đỏ | (đề xuất) |

### A9. `TinhTrangThietBi`

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `TOT` | Tốt | (đề xuất) |
| `DANG_HONG` | Đang hỏng | (đề xuất) |
| `DANG_SUA` | Đang sửa | (đề xuất) |
| `DA_THANH_LY` | Đã thanh lý | (đề xuất) |

### A10. `TrangThaiHocVu` (BR-00)

| Giá trị | Nhãn | Cho phép tạo đơn? |
|---|---|---|
| `DANG_HOC` | Đang học | ✅ **Chỉ giá trị này** (BR-00 điều kiện 1) |
| `BAO_LUU` | Bảo lưu | ❌ |
| `DINH_CHI` | Đình chỉ | ❌ |
| `THOI_HOC` | Thôi học | ❌ |
| `DA_TOT_NGHIEP` | Đã tốt nghiệp | ❌ |

### A11. `TrangThaiDot` (BR-00)

| Giá trị | Nhãn | Ghi chú |
|---|---|---|
| `NHAP` | Nháp | Chưa công bố cho SV |
| `DANG_MO` | Đang mở | **Tối đa 1 đợt/học kỳ** (BR-00) |
| `DA_DONG` | Đã đóng | |

### A12. `VaiTro` (BR-06, BR-08)

| Giá trị | Nhãn | Nguồn |
|---|---|---|
| `SINH_VIEN` | Sinh viên | (suy ra) |
| `NHAN_VIEN_QLKTX` | Nhân viên Quản lý KTX | BR-06 (nêu đích danh) |
| `QUAN_TRI_VIEN` | Quản trị viên | BR-08 (nêu đích danh) |

### A13. `MucDoKyLuat` (BR-00)

| Giá trị | Nhãn | Chặn tạo đơn? |
|---|---|---|
| `KHIEN_TRACH` | Khiển trách | ❌ |
| `CANH_CAO` | Cảnh cáo | ❌ |
| `BUOC_ROI_KTX` | Buộc rời KTX | ✅ **Chặn khi còn hiệu lực** (BR-00 điều kiện 4) |

### A14. `TrangThaiHopDong` (bổ sung theo yêu cầu)

| Giá trị | Nhãn | Badge | Ghi chú |
|---|---|---|---|
| `DU_THAO` | Dự thảo | Xám | Chưa ký |
| `DANG_HIEU_LUC` | Đang hiệu lực | Xanh lá | `NgayBatDau ≤ now ≤ NgayKetThuc` |
| `SAP_HET_HAN` | Sắp hết hạn | Cam | **Trạng thái tính toán** — còn ≤ 30 ngày tới `NgayKetThuc`. Không cho set thủ công |
| `DA_HET_HAN` | Đã hết hạn | Đỏ nhạt | `now > NgayKetThuc` |
| `DA_THANH_LY` | Đã thanh lý | Xám đậm | Kết thúc sớm theo thỏa thuận |

### A15. Các enum phụ

| Enum | Giá trị |
|---|---|
| `GioiTinh` | `NAM` · `NU` |
| `PhanLoaiNamNu` (`LP_PHANLOAINAMNU`) | `NAM` · `NU` — *(đề xuất; nếu KTX có phòng hỗn hợp, cần thêm `HON_HOP`)* |
| `LoaiFileMinhChung` (BR-04) | `JPG` · `PNG` · `PDF` |
| `MucDoSuCo` | `THAP` · `TRUNG_BINH` · `CAO` · `KHAN_CAP` *(đề xuất)* |
| `PhuongThucThanhToan` | `CHUYEN_KHOAN` · `VI_DIEN_TU` · `TIEN_MAT` *(đề xuất, mô phỏng)* |
| `LyDoHoanTien` (BR-07) | `BI_TU_CHOI` · `HE_THONG_TU_HUY` · `SV_TU_HUY_CHO_DUYET` · `SV_TU_HUY_SAU_DUYET` |
| `LyDoKetThucXepPhong` | `HET_HOC_KY` · `TU_NGUYEN_TRA` · `CHUYEN_PHONG` · `BI_KY_LUAT` *(đề xuất)* |
| `HanhDongKiemToan` (BR-09) | `DUYET` · `TU_CHOI` · `YEU_CAU_BO_SUNG` · `THAY_DOI_DANH_MUC` · `CAU_HINH_BANG_GIA` · `CHUYEN_TRANG_THAI_KHONG_HOP_LE` |
| `TrangThaiTaiKhoan` | `HOAT_DONG` · `KHOA` |

---

## PHẦN B — TỪ ĐIỂN DỮ LIỆU (các thực thể trong phạm vi P0–P3)

**Ký hiệu:** PK = khóa chính · FK = khóa ngoại · ✔ = bắt buộc · CALC = trường tính toán, không lưu

### B1. `SINHVIEN`

| Trường | Kiểu | ✔ | Ràng buộc / Validation |
|---|---|---|---|
| `maSo` | string(9) | ✔ | PK. Regex **`^B\d{8}$`** — chữ `B` + 8 chữ số. VD `B12345678`, `B21004567` ✅ *(đã chốt)* |
| `hoTen` | string(100) | ✔ | 2–100 ký tự, cho phép dấu tiếng Việt |
| `cccd` | string(12) | ✔ | Regex `^[0-9]{12}$`, UNIQUE |
| `soDienThoai` | string(10) | ✔ | Regex `^0[35789][0-9]{8}$` |
| `email` | string(100) | ✖ | Định dạng email |
| `ngaySinh` | date | ✔ | Tuổi ≥ 16 tại ngày nộp đơn |
| `gioiTinh` | `GioiTinh` | ✔ | **Trường mới — BR-01** |
| `diaChi` | string(255) | ✔ | |
| `maLop` | FK → LOP | ✔ | |
| `trangThaiHocVu` | `TrangThaiHocVu` | ✔ | **Trường mới — BR-00** |
| `maNhomUuTien` | FK → NHOM_UUTIEN | ✖ | **Trường mới — BR-03/04** |
| `diemRenLuyen` | decimal(5,2) | ✖ | 0–100. **Trường mới — BR-04** |
| `congNoKyTruoc` | decimal | CALC | Tổng `CHITIET_PHANBO_HOADON` chưa thanh toán của các kỳ trước — BR-00 điều kiện 2 |

### B2. `PHONG`

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maSo` | string(20) | ✔ | PK. Sinh tự động `[MaDayNha]-[Tang][SoPhong]` (BR-08). **Khóa không cho sửa** khi đã phát sinh dữ liệu liên quan |
| `ten` | string(50) | ✔ | |
| `maDayNha` | FK → DAYNHA | ✔ | |
| `maLoaiPhong` | FK → LOAI_PHONG | ✔ | |
| `tang` | int | ✔ | 1 ≤ tang ≤ `DAYNHA.soTang`. **Trường mới** |
| `soPhong` | string(10) | ✔ | **Trường mới** |
| `sucChua` | int | ✔ | **Trường mới.** BR-08: `SucChuaMoi ≥ SoSinhVienDangOThucTe`; giảm sức chứa chỉ tác động lên giường `TRONG` |
| `gioiTinhPhucVu` | `GioiTinh` | ✔ | **Trường mới — BR-01** |
| `tinhTrang` | `TrangThaiPhong` | ✔ | |
| `soGiuongThietKe` | int | CALC | `COUNT(GIUONG)` |
| `soGiuongDaCap` | int | CALC | BR-01 |
| `soGiuongDangTamGiu` | int | CALC | BR-01 |
| `soGiuongNgungKhaiThac` | int | CALC | BR-01 |
| `soChoKhaDung` | int | CALC | BR-01 — **phải tính lại tại thời điểm ghi, không dùng lại giá trị đã hiển thị** |

### B3. `GIUONG` ⭐

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maGiuong` | string(25) | ✔ | PK. `[MaPhong]-G[STT]` (BR-08), STT đệm 2 chữ số |
| `maPhong` | FK → PHONG | ✔ | |
| `stt` | int | ✔ | 1 ≤ stt ≤ `PHONG.sucChua`. `UNIQUE(maPhong, stt)` |
| `trangThai` | `TrangThaiGiuong` | ✔ | |
| `maDonGiuCho` | FK → DON_DANGKY | ✖ | NOT NULL khi `trangThai IN (TAM_GIU, TAM_GIU_CHO_DUYET)` |
| `hanGiuCho` | datetime | ✖ | NOT NULL khi `trangThai = TAM_GIU`. = thời điểm giữ + `THOI_GIAN_GIU_CHO_PHUT` |
| `ghiChu` | string(255) | ✖ | Bắt buộc khi `trangThai = NGUNG_KHAI_THAC` |

### B4. `DOT_DANGKY`

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maDot` | string(20) | ✔ | PK |
| `maHocKy` | FK → HOCKY | ✔ | |
| `tenDot` | string(100) | ✔ | |
| `ngayMoDon` | datetime | ✔ | < `ngayDongDon` |
| `ngayDongDon` | datetime | ✔ | |
| `trangThai` | `TrangThaiDot` | ✔ | **Tối đa 1 `DANG_MO` / học kỳ** (BR-00) |
| `moTa` | text | ✖ | |
| `dangMoNhan` | bool | CALC | `trangThai = DANG_MO AND now ∈ [ngayMoDon, ngayDongDon]` |

### B5. `DON_DANGKY` ⭐

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maDon` | string(20) | ✔ | PK. Đề xuất `DON-[năm]-[số thứ tự 5 chữ số]` |
| `maSV` | FK → SINHVIEN | ✔ | BR-00: SV không được có đơn khác ở `CHO_THANH_TOAN`/`CHO_DUYET`/`DA_DUYET` trong cùng đợt |
| `maDot` | FK → DOT_DANGKY | ✔ | Đợt phải `DANG_MO` và trong khoảng thời gian |
| `maGiuong` | FK → GIUONG | ✖ | NULL khi `NHAP`; NOT NULL từ `CHO_THANH_TOAN` trở đi |
| `trangThai` | `TrangThaiDon` | ✔ | Chỉ chuyển theo bảng A1 |
| `thoiDiemVaoTrangThai` | datetime | ✔ | Cập nhật mỗi lần đổi trạng thái. Dùng tính hạn 7 ngày (BR-05) |
| `thoiGianNop` | datetime | ✖ | Set khi rời `NHAP`. Tie-break xếp hạng (BR-04) |
| `diemDoiTuongChinhSach` | decimal(5,2) | ✔ | Mặc định 0 |
| `diemKhoangCachDiaLy` | decimal(5,2) | ✔ | Mặc định 0 |
| `diemRenLuyen` | decimal(5,2) | ✔ | Snapshot từ SV |
| `diemUuTien` | decimal(5,2) | CALC | Tổng 3 trường trên (BR-04) |
| `laDiemTamTinh` | bool | ✔ | Mặc định TRUE (BR-04) |
| `donGiaPhongThangSnapshot` | decimal | ✔ | **Đóng băng — không đổi khi bảng giá thay đổi** (BR-03) |
| `soThangCuaHocKy` | int | ✔ | Snapshot từ `HOCKY` |
| `tienTheChanTaiSan` | decimal | ✔ | |
| `mienGiam` | decimal | ✔ | |
| `tongLePhi` | decimal | ✔ | `ceil1000(donGia × soThang + theChan − mienGiam)` (BR-03) |
| `maNguoiXuLy` | FK → NGUOIDUNG | ✖ | BR-06: phải khác tài khoản của `maSV` |
| `thoiDiemXuLy` | datetime | ✖ | |
| `lyDoTuChoi` | text | ✖ | **Bắt buộc ≥ 20 ký tự** khi chuyển sang `BI_TU_CHOI` (BR-06) |
| `noiDungCanBoSung` | text | ✖ | Bắt buộc khi `YEU_CAU_BO_SUNG` (BR-06) |
| `hanBoSung` | datetime | ✖ | Bắt buộc khi `YEU_CAU_BO_SUNG`, phải > hiện tại (BR-06) |

### B6. `MINH_CHUNG` (BR-04)

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maMinhChung` | string | ✔ | PK |
| `maDon` | FK → DON_DANGKY | ✔ | **Tối đa 5 bản ghi / đơn** |
| `tenFile` | string(255) | ✔ | |
| `loaiFile` | `LoaiFileMinhChung` | ✔ | Chỉ JPG · PNG · PDF |
| `kichThuocByte` | int | ✔ | **≤ 5.242.880** (5 MB) |
| `duongDan` | string | ✔ | Mock: data URL |
| `ngayTai` | datetime | ✔ | |

### B7. `XEP_PHONG`

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maXepPhong` | string | ✔ | PK *(CDM v1 không có PK rõ — đề xuất thêm)* |
| `maSV` | FK → SINHVIEN | ✔ | 1 SV chỉ có tối đa 1 bản ghi `DANG_O` tại một thời điểm (BR-02) |
| `maGiuong` | FK → GIUONG | ✔ | **Đổi từ `maPhong` sang `maGiuong`** |
| `maHocKy` | FK → HOCKY | ✔ | |
| `maDon` | FK → DON_DANGKY | ✔ | **Trường mới** — truy vết nguồn gốc |
| `ngayVao` | date | ✔ | |
| `ngayRa` | date | ✖ | NULL khi `DANG_O`; ≥ `ngayVao` |
| `trangThai` | `TrangThaiXepPhong` | ✔ | |
| `lyDoKetThuc` | `LyDoKetThucXepPhong` | ✖ | Bắt buộc khi `trangThai ≠ DANG_O` |

### B8. `PHIEU_THUPHONG`

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maSo` | string | ✔ | PK |
| `maDon` | FK → DON_DANGKY | ✔ | **Đổi từ `XEP_PHONG`** — xem CDM v2 §4.7 |
| `soTien` | decimal | ✔ | > 0 |
| `ngayThu` | datetime | ✔ | |
| `phuongThuc` | `PhuongThucThanhToan` | ✔ | **Trường mới** |
| `maGiaoDich` | string | ✖ | **Trường mới** — mô phỏng mã giao dịch cổng thanh toán |
| `trangThai` | `TrangThaiPhieuThu` | ✔ | |

### B9. `HOPDONG` (bổ sung theo yêu cầu)

| Trường | Kiểu | ✔ | Ràng buộc |
|---|---|---|---|
| `maHopDong` | string(20) | ✔ | PK. `HD-[năm]-[STT 5 chữ số]` |
| `maSinhVien` | FK → SINHVIEN | ✔ | **Tối đa 1 hợp đồng `DANG_HIEU_LUC` / sinh viên** |
| `maPhong` | FK → PHONG | ✔ | Phòng **tại thời điểm ký**, không phải phòng hiện tại |
| `ngayBatDau` | date | ✔ | |
| `ngayKetThuc` | date | ✔ | ≥ `ngayBatDau` |
| `ngayKy` | date | ✔ | ≤ `ngayBatDau` |
| `trangThai` | `TrangThaiHopDong` | ✔ | |
| `ghiChu` | text | ✖ | |
| `maDon` | FK → DON_DANGKY | ✖ | Truy vết nguồn gốc |
| `maGiuongBanDau` | FK → GIUONG | ✖ | |
| `phongHienTai` | string | CALC | Đọc từ `XEP_PHONG` trạng thái `DANG_O` |
| `soNgayConLai` | int | CALC | `ngayKetThuc − now`; < 0 nghĩa là đã hết hạn |

---

## PHẦN C — QUY TẮC VALIDATION (dùng cho Zod schema)

### C1. Validation cấp trường

| Trường | Quy tắc | Thông báo lỗi |
|---|---|---|
| MSSV | `^B\d{8}$` | "Mã số sinh viên phải bắt đầu bằng chữ B và theo sau 8 chữ số (VD: B12345678)" |
| CCCD | `^[0-9]{12}$`, UNIQUE | "Số CCCD phải gồm đúng 12 chữ số" / "Số CCCD này đã tồn tại" |
| Số điện thoại | `^0[35789][0-9]{8}$` | "Số điện thoại không hợp lệ" |
| Email | RFC 5322 rút gọn | "Email không hợp lệ" |
| Ngày sinh | ≤ hôm nay − 16 năm | "Sinh viên phải từ 16 tuổi trở lên" |
| Điểm rèn luyện | 0 ≤ x ≤ 100 | "Điểm rèn luyện phải từ 0 đến 100" |
| Lý do từ chối | length ≥ 20 | "Lý do từ chối phải có ít nhất 20 ký tự" (BR-06) |
| File minh chứng | ext ∈ {jpg,png,pdf} ∧ size ≤ 5MB | "Chỉ chấp nhận .jpg, .png, .pdf dưới 5MB" (BR-04) |
| Số file minh chứng | ≤ 5 | "Mỗi đơn chỉ được đính kèm tối đa 5 file" (BR-04) |
| Khoảng hiệu lực giá | không chồng lấn với bản ghi khác cùng loại phòng | "Khoảng hiệu lực bị chồng lấn với bảng giá từ {ngày} đến {ngày}" (BR-03) |
| Sức chứa phòng | `sucChuaMoi ≥ soSinhVienDangOThucTe` | "Không thể giảm sức chứa xuống dưới {n} — số sinh viên đang ở thực tế" (BR-08) |

### C2. Validation cấp nghiệp vụ (kiểm tra ở service layer)

| Mã | Quy tắc | Thông báo khi vi phạm | BR |
|---|---|---|---|
| V-00-1 | Trạng thái học vụ = `DANG_HOC` | "Bạn không đủ điều kiện: trạng thái học vụ hiện tại là {x}" | BR-00 |
| V-00-2 | Công nợ KTX các kỳ trước = 0 | "Bạn còn công nợ {số tiền} từ các kỳ trước. Vui lòng thanh toán trước khi đăng ký." | BR-00 |
| V-00-3 | Không có đơn đang mở trong cùng đợt | "Bạn đã có đơn {mã đơn} ở trạng thái {x} trong đợt này" | BR-00 |
| V-00-4 | Không có kỷ luật `BUOC_ROI_KTX` còn hiệu lực | "Bạn đang chịu kỷ luật Buộc rời KTX, có hiệu lực đến {ngày}" | BR-00 |
| V-00-5 | Đợt `DANG_MO` và `now ∈ [ngayMoDon, ngayDongDon]` | "Hiện không có đợt đăng ký nào đang mở" | BR-00 |
| V-01-1 | `soChoKhaDung > 0` (tính lại tại thời điểm ghi) | "Giường này vừa được người khác chọn. Vui lòng chọn giường khác." | BR-01 |
| V-01-2 | `gioiTinh(SV) = gioiTinhPhucVu(Phong)` | Phòng không thỏa **bị ẩn khỏi kết quả tìm kiếm**, không hiện lỗi | BR-01 |
| V-02-1 | 1 SV giữ tối đa 1 giường | "Bạn đang giữ giường {mã}. Hủy giữ chỗ trước khi chọn giường khác." | BR-02 |
| V-05-1 | Chuyển trạng thái phải nằm trong bảng A1 | "Không thể chuyển từ {A} sang {B}" + **ghi log BR-09** | BR-05 |
| V-06-1 | Người xử lý ≠ chủ đơn | "Bạn không được xử lý đơn do chính mình đứng tên" | BR-06 |
| V-06-2 | Chỉ vai trò `NHAN_VIEN_QLKTX` / `QUAN_TRI_VIEN` | Nút hành động **bị ẩn**, không hiện lỗi | BR-06 |
| V-06-3 | Duyệt hàng loạt: cùng 1 đợt + đã đủ minh chứng | "Chỉ có thể xử lý hàng loạt các đơn cùng đợt và đã đủ minh chứng" | BR-06 |
| V-08-1 | Cấm xóa vật lý khi đã phát sinh dữ liệu liên quan | "Không thể xóa {đối tượng} vì đã phát sinh {n} bản ghi liên quan. Bạn có thể chuyển sang Ngừng khai thác." | BR-08 |
| V-08-2 | Ngừng khai thác chỉ khi `SoSVDangO = 0 ∧ SoGiuongTamGiu = 0` | "Còn {n} sinh viên đang ở và {m} giường đang tạm giữ" | BR-08 |
| V-08-3 | Giảm quỹ giường khi đợt đang mở → chờ QTV phê duyệt | "Thay đổi này làm giảm quỹ giường trong khi đợt {x} đang mở. Yêu cầu đã gửi Quản trị viên phê duyệt." | BR-08 |

---

## PHẦN D — TRẠNG THÁI XÁC NHẬN

| # | Vấn đề | Trạng thái |
|---|---|---|
| 1 | Định dạng MSSV | ✅ **`^B\d{8}$`** — chữ B + 8 chữ số |
| 2 | `PhiHanhChinh` (BR-07) | ✅ **100.000 VNĐ cố định** |
| 3 | `DiemKhoangCachDiaLy` (BR-04) | ✅ **Nhập tay** ở phiên bản này |
| 4 | Thực thể `HOPDONG` | ✅ **Bổ sung** — xem §B9 và CDM v2 §3.12 |
| 5 | Giữ giường khi `YEU_CAU_BO_SUNG` | ✅ **Vẫn giữ.** Chỉ trả về quỹ khi `BI_TU_CHOI` hoặc `DA_HUY` |
| 6 | Đơn vị giá phòng | ✅ **Theo tháng** |
| 7 | Quy tắc mã phòng | ✅ **`[MaDayNha]-[Tang][SoPhong]`**. "MaKhuNha" trong BR-08 = `MaDayNha` |
| **8** | **KTX có phòng hỗn hợp nam/nữ không?** | ⏳ **Chưa xác nhận** — tôi tạm dùng 2 giá trị `NAM`/`NU`. Nếu cần `HON_HOP` thì báo, sửa 1 dòng enum |
| **9** | **`TrangThaiPhong`, `TrangThaiYeuCauSuaChua`, `TinhTrangThietBi` có khớp báo cáo bạn đã nộp?** | ⏳ **Chưa xác nhận** — đây là các giá trị tôi đề xuất. Bạn đối chiếu giúp khi có thời gian; không chặn tiến độ P0 |
