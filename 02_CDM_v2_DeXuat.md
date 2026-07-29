# CDM v2 — MÔ HÌNH DỮ LIỆU KHÁI NIỆM (BẢN ĐỀ XUẤT)

**Trạng thái:** v1 đề xuất — chờ bạn review
**Cơ sở:** CDM v1 (24 thực thể) + Business Rules BR-00→BR-09 + quyết định đã chốt
**Ngày:** 27/07/2026

---

## 0. CÁC QUYẾT ĐỊNH ĐÃ ÁP DỤNG

| Quyết định | Lựa chọn | Ảnh hưởng |
|---|---|---|
| Mức quản lý chỗ ở | ✅ **Bổ sung `GIUONG`** | Thêm 1 thực thể; `XEP_PHONG` chuyển sang gắn với giường |
| Hóa đơn dịch vụ | ✅ **Lập cho phòng, chia đều cho SV đang ở** | `HOADON` giữ liên kết với `PHONG`; thêm `CHITIET_PHANBO_HOADON` để lưu phần chia cho từng SV |
| Đơn vị giá phòng | ✅ **Theo THÁNG** | `TienPhong = DonGiaPhong_Thang × SoThangCuaHocKy`. `GIAPHONG` chuyển từ gắn `HOCKY` sang gắn khoảng hiệu lực |
| Quy tắc mã phòng | ✅ **`MaPhong = [MaDayNha]-[Tang][SoPhong]`** | VD `A1-101`, `A1-205`, `B2-305`, `C1-402`. **Trong BR-08, "MaKhuNha" được hiểu là "MaDayNha"** — thống nhất dùng `MaDayNha` trên toàn hệ thống |
| Thực thể `HOPDONG` | ✅ **Bổ sung** | Tầng pháp lý, tách khỏi `XEP_PHONG` (tầng vật lý). Có màn hình CRUD riêng |
| Giữ chỗ khi `YEU_CAU_BO_SUNG` | ✅ **Vẫn giữ giường** | Chỉ trả giường về quỹ khi `BI_TU_CHOI` hoặc `DA_HUY` |
| `PhiHanhChinh` (BR-07) | ✅ **100.000 VNĐ cố định** | Không tính theo % |
| `DiemKhoangCachDiaLy` (BR-04) | ✅ **Nhập tay** | Chưa tích hợp tính tự động; thiết kế để mở rộng sau |
| Định dạng MSSV | ✅ **`^B\d{8}$`** | VD `B12345678`, `B21004567` |

> ✅ Toàn bộ quyết định trên đã được chốt và trở thành **nghiệp vụ chính thức** cho phiên bản frontend hiện tại.

---

## 1. TỔNG QUAN THAY ĐỔI

| Nhóm | Số lượng |
|---|---|
| Thực thể giữ nguyên từ CDM v1 | 21 |
| Thực thể v1 bị thay đổi cấu trúc | 3 (`GIAPHONG`, `PHIEU_THUPHONG`, `XEP_PHONG`) |
| Thực thể mới bổ sung | 13 |
| **Tổng thực thể CDM v2** | **37** |

**13 thực thể mới:**

| Thực thể | BR phục vụ | Lý do |
|---|---|---|
| `GIUONG` | 01, 02, 08 | Đơn vị chỗ ở nhỏ nhất — nền tảng của cơ chế giữ chỗ |
| `DOT_DANGKY` | 00 | Khung thời gian mở/đóng đơn theo học kỳ |
| `DON_DANGKY` | 00, 02–07 | Thực thể trung tâm của toàn bộ quy trình đăng ký |
| `MINH_CHUNG` | 04 | File đính kèm chứng minh diện ưu tiên |
| `NHOM_UUTIEN` | 03, 04 | Điểm ưu tiên + mức miễn giảm |
| `KY_LUAT` | 00 | Chặn SV bị "Buộc rời KTX" |
| `PHIEU_HOANTIEN` | 07 | Hoàn tiền khi từ chối/hủy đơn |
| `NGUOIDUNG` | 06, 08 | Tài khoản + vai trò (phân quyền) |
| `NHATKY_KIEMTOAN` | 09 | Log bất biến |
| `THONGBAO` | — | Yêu cầu UI (Notification center) |
| `CHITIET_PHANBO_HOADON` | — | Chia hóa đơn phòng cho từng SV (theo quyết định đã chốt) |
| `CAUHINH_HETHONG` | 02, 05, 07 | Tham số vận hành: thời gian giữ chỗ, hạn tự hủy, phí hành chính |
| `HOPDONG` | — | Văn bản pháp lý giữa SV và KTX (yêu cầu bổ sung của chủ nhiệm đề tài) |

---

## 2. SƠ ĐỒ ER — CDM v2

```mermaid
erDiagram
    DONVIDAOTAO ||--o{ NGANH : QUANLY
    NGANH       ||--o{ LOP : COCACLOP
    KHOAHOC     ||--o{ LOP : THUOCKHOAHOC
    LOP         ||--o{ SINHVIEN : QUANLYSINHVIEN
    NHOM_UUTIEN ||--o{ SINHVIEN : THUOCNHOM
    SINHVIEN    ||--o{ KY_LUAT : BICHIU

    KHUKTX      ||--o{ DAYNHA : QL_DAYNHA
    NHANVIENQL  ||--o{ DAYNHA : PHUTRACH
    DAYNHA      ||--o{ PHONG : QUANLY_PHONG
    LOAI_PHONG  ||--o{ PHONG : PHONG_LOAIPHONG
    PHONG       ||--o{ GIUONG : COGIUONG
    LOAI_PHONG  ||--o{ GIAPHONG : QUYDINHGIA

    HOCKY       ||--o{ DOT_DANGKY : DOTTHEOHOCKY
    DOT_DANGKY  ||--o{ DON_DANGKY : DONTRONGDOT
    SINHVIEN    ||--o{ DON_DANGKY : SVNOPDON
    GIUONG      ||--o{ DON_DANGKY : DONCHONGIUONG
    DON_DANGKY  ||--o{ MINH_CHUNG : DINHKEM
    DON_DANGKY  ||--o{ PHIEU_THUPHONG : THANHTOANDON
    DON_DANGKY  ||--o| PHIEU_HOANTIEN : HOANTIENDON
    DON_DANGKY  ||--o| XEP_PHONG : SINHRA
    NGUOIDUNG   ||--o{ DON_DANGKY : XULYDON

    SINHVIEN    ||--o{ XEP_PHONG : SV_XEPPHONG
    GIUONG      ||--o{ XEP_PHONG : GIUONG_XEPPHONG
    HOCKY       ||--o{ XEP_PHONG : HOCKY_XEPPHONG

    SINHVIEN    ||--o{ HOPDONG : SVKYHOPDONG
    PHONG       ||--o{ HOPDONG : PHONGBANDAU
    DON_DANGKY  ||--o| HOPDONG : PHATSINHTU
    HOPDONG     ||--o{ XEP_PHONG : THUOCHOPDONG

    LOAI_TB     ||--o{ THIETBI : PHANLOAI
    PHONG       ||--o{ THIETBI : TRANGBI
    PHONG       ||--o{ YEUCAU_SUACHUA : SUCOTAIPHONG
    THIETBI     ||--o{ YEUCAU_SUACHUA : SUACHUATB
    SINHVIEN    ||--o{ YEUCAU_SUACHUA : BAOSUACHUA
    NHANVIENQL  ||--o{ YEUCAU_SUACHUA : XULY

    DICHVU      ||--o{ GIA_DICHVU : QUYDINHGIA
    THANG       ||--o{ GIA_DICHVU : GIATHEOTHANG
    PHONG       ||--o{ DK_DICHVU : PHONG_DKDV
    DICHVU      ||--o{ DK_DICHVU : DICHVUDANGKY
    DK_DICHVU   ||--o{ SUDUNG_DICHVU : SDDV_DK
    PHONG       ||--o{ CS_DIENNUOC : CSDN_PHONG
    THANG       ||--o{ CS_DIENNUOC : CSDN_THANG
    PHONG       ||--o{ HOADON : HOADON_SDDV
    THANG       ||--o{ HOADON : HOADONTHEOTHANG
    HOADON      ||--o{ SUDUNG_DICHVU : GHINHAN_DVDASD
    HOADON      ||--o{ CHITIET_PHANBO_HOADON : PHANBO
    SINHVIEN    ||--o{ CHITIET_PHANBO_HOADON : SVCHIUPHI

    NGUOIDUNG   ||--o{ NHATKY_KIEMTOAN : THUCHIEN
    NGUOIDUNG   ||--o{ THONGBAO : NHANTB
    SINHVIEN    ||--o| NGUOIDUNG : TAIKHOANSV
    NHANVIENQL  ||--o| NGUOIDUNG : TAIKHOANNV
```

---

## 3. ĐẶC TẢ THỰC THỂ MỚI

### 3.1 `GIUONG` — Giường ⭐

| Thuộc tính | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `MaGiuong` | string | ✔ | PK. Sinh tự động: `[MaPhong]-G[STT]`, VD `B2-305-G03` (BR-08) |
| `MaPhong` | FK → PHONG | ✔ | Phòng chứa giường |
| `STT` | int | ✔ | Số thứ tự trong phòng, 1..n |
| `TrangThai` | enum `TrangThaiGiuong` | ✔ | TRONG · TAM_GIU · TAM_GIU_CHO_DUYET · DA_CAP · NGUNG_KHAI_THAC |
| `MaDonGiuCho` | FK → DON_DANGKY | ✖ | Đơn đang giữ chỗ. NULL khi TRONG hoặc NGUNG_KHAI_THAC |
| `HanGiuCho` | datetime | ✖ | Thời điểm hết hạn giữ (BR-02: +10 phút). NULL nếu không ở trạng thái TAM_GIU |
| `GhiChu` | string | ✖ | Lý do ngừng khai thác |

**Ràng buộc:**
- `UNIQUE(MaPhong, STT)`
- `TrangThai = TAM_GIU` ⟹ `MaDonGiuCho IS NOT NULL AND HanGiuCho IS NOT NULL`
- `TrangThai = DA_CAP` ⟹ tồn tại đúng 1 `XEP_PHONG` đang hiệu lực trỏ tới giường này
- Cấm xóa vật lý nếu đã phát sinh `XEP_PHONG` hoặc `DON_DANGKY` (BR-08)

**Máy trạng thái (BR-02):**
```
TRONG ──[SV chọn giường]──> TAM_GIU ──[thanh toán thành công]──> TAM_GIU_CHO_DUYET
  ^                            │                                        │
  │                     [hết 10 phút]                            [NV duyệt đơn]
  │                     [SV hủy / lỗi GD]                                v
  └────────────────────────────┴──────[NV từ chối / SV hủy]────────── DA_CAP
                                                                        │
                                                        [trả phòng / kết thúc HK]
                                                                        v
                                                                     TRONG

Bất kỳ trạng thái nào (trừ DA_CAP, TAM_GIU*) ──[QTV]──> NGUNG_KHAI_THAC
```

### 3.2 `DOT_DANGKY` — Đợt đăng ký

| Thuộc tính | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `MaDot` | string | ✔ | PK |
| `MaHocKy` | FK → HOCKY | ✔ | Học kỳ áp dụng |
| `TenDot` | string | ✔ | VD "Đợt 1 — HK1 2026-2027" |
| `NgayMoDon` | datetime | ✔ | BR-00 |
| `NgayDongDon` | datetime | ✔ | BR-00 |
| `TrangThai` | enum `TrangThaiDot` | ✔ | NHAP · DANG_MO · DA_DONG |
| `MoTa` | text | ✖ | Ghi chú cho sinh viên |

**Ràng buộc (BR-00):** `NgayMoDon < NgayDongDon`; **tối đa 1 đợt `DANG_MO` trên mỗi học kỳ**.

### 3.3 `DON_DANGKY` — Đơn đăng ký lưu trú ⭐

| Nhóm | Thuộc tính | Kiểu | Mô tả |
|---|---|---|---|
| Định danh | `MaDon` | string | PK |
| | `MaSV` | FK → SINHVIEN | Người nộp đơn |
| | `MaDot` | FK → DOT_DANGKY | Đợt đăng ký |
| | `MaGiuong` | FK → GIUONG | Giường đã chọn/giữ (NULL khi còn NHAP) |
| Trạng thái | `TrangThai` | enum `TrangThaiDon` | 8 giá trị — xem §3.3.1 |
| | `ThoiDiemVaoTrangThai` | datetime | Mốc tính hạn tự hủy 7 ngày (BR-05) |
| | `ThoiGianNop` | datetime | Tie-break khi bằng điểm (BR-04) |
| Điểm ưu tiên | `DiemDoiTuongChinhSach` | decimal | Từ `NHOM_UUTIEN.Diem` (BR-04) |
| | `DiemKhoangCachDiaLy` | decimal | BR-04 |
| | `DiemRenLuyen` | decimal | BR-04 |
| | `DiemUuTien` | decimal | = tổng 3 điểm trên (trường tính toán) |
| | `LaDiemTamTinh` | bool | TRUE cho tới khi Ban QL hậu kiểm (BR-04) |
| Tài chính | `DonGiaPhongThang_Snapshot` | decimal | Đóng băng giá tại thời điểm tạo đơn (BR-03) |
| | `SoThangCuaHocKy` | int | Snapshot từ `HOCKY` |
| | `TienTheChanTaiSan` | decimal | BR-03 |
| | `MienGiam` | decimal | Từ `NHOM_UUTIEN` (BR-03) |
| | `TongLePhi` | decimal | Kết quả BR-03, làm tròn lên bội số 1.000đ |
| Xử lý | `MaNguoiXuLy` | FK → NGUOIDUNG | Người duyệt/từ chối (BR-06) |
| | `ThoiDiemXuLy` | datetime | |
| | `LyDoTuChoi` | text | Tối thiểu 20 ký tự (BR-06) |
| | `NoiDungCanBoSung` | text | BR-06 |
| | `HanBoSung` | datetime | BR-06 |

**Công thức BR-03:**
```
TongLePhi = ceil1000( DonGiaPhongThang_Snapshot × SoThangCuaHocKy
                      + TienTheChanTaiSan
                      − MienGiam )
```

#### 3.3.1 Máy trạng thái đơn (BR-05)

```mermaid
stateDiagram-v2
    [*] --> NHAP
    NHAP --> CHO_THANH_TOAN : Nộp đơn (thỏa BR-00, BR-01)
    CHO_THANH_TOAN --> CHO_DUYET : Thanh toán thành công
    CHO_THANH_TOAN --> DA_HUY : SV hủy / hết hạn giữ chỗ
    CHO_DUYET --> DA_DUYET : NV duyệt
    CHO_DUYET --> BI_TU_CHOI : NV từ chối (lý do >= 20 ký tự)
    CHO_DUYET --> YEU_CAU_BO_SUNG : NV yêu cầu bổ sung
    CHO_DUYET --> DA_HUY : SV tự hủy / hệ thống tự hủy sau 7 ngày
    YEU_CAU_BO_SUNG --> CHO_DUYET : SV nộp bổ sung
    DA_DUYET --> DA_CAP_GIUONG : Hệ thống cấp giường (BR-02)
    BI_TU_CHOI --> [*]
    DA_HUY --> [*]
    DA_CAP_GIUONG --> [*]
```

**Ràng buộc BR-05:** Mọi chuyển trạng thái **ngoài** sơ đồ trên bị từ chối và ghi log vào `NHATKY_KIEMTOAN`.

### 3.4 `MINH_CHUNG` — Minh chứng (BR-04)

| Thuộc tính | Kiểu | Ràng buộc |
|---|---|---|
| `MaMinhChung` | string | PK |
| `MaDon` | FK → DON_DANGKY | Tối đa **5 file/đơn** |
| `TenFile` | string | |
| `LoaiFile` | enum | Chỉ `.jpg` · `.png` · `.pdf` |
| `KichThuocByte` | int | ≤ 5 MB (5.242.880 byte) |
| `DuongDan` | string | Mock: base64 hoặc URL giả lập |
| `NgayTai` | datetime | |

### 3.5 `NHOM_UUTIEN` — Nhóm ưu tiên (BR-03, BR-04)

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaNhom` | string | PK |
| `TenNhom` | string | VD "Con thương binh", "Hộ nghèo", "Dân tộc thiểu số" |
| `Diem` | decimal | Cộng vào `DiemDoiTuongChinhSach` |
| `TyLeMienGiam` | decimal | 0.0–1.0 |
| `SoTienMienGiamCoDinh` | decimal | Dùng khi không tính theo tỷ lệ |
| `YeuCauMinhChung` | bool | Nếu TRUE, đơn bắt buộc đính kèm ≥1 file |

### 3.6 `KY_LUAT` — Kỷ luật (BR-00)

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaKyLuat` | string | PK |
| `MaSV` | FK → SINHVIEN | |
| `MucDo` | enum `MucDoKyLuat` | KHIEN_TRACH · CANH_CAO · BUOC_ROI_KTX |
| `LyDo` | text | |
| `NgayHieuLuc` / `NgayHetHieuLuc` | date | BR-00 chỉ chặn khi **còn hiệu lực** |
| `MaNguoiLap` | FK → NGUOIDUNG | |

### 3.7 `PHIEU_HOANTIEN` — Phiếu hoàn tiền (BR-07)

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaPhieuHoan` | string | PK |
| `MaDon` | FK → DON_DANGKY | |
| `SoTienGoc` | decimal | = `TongDaThanhToan` |
| `PhiHanhChinh` | decimal | 0 nếu hoàn 100% (từ chối/tự hủy khi Chờ duyệt) |
| `SoTienHoan` | decimal | = `SoTienGoc − PhiHanhChinh` |
| `LyDo` | enum | BI_TU_CHOI · HE_THONG_TU_HUY · SV_TU_HUY_CHO_DUYET · SV_TU_HUY_SAU_DUYET |
| `TrangThai` | enum `TrangThaiHoanTien` | CHO_XU_LY · DANG_XU_LY · THANH_CONG · THAT_BAI_CHO_THU_LAI |
| `SoLanThuLai` | int | BR-07: cổng lỗi ⇒ đưa vào hàng đợi thử lại |
| `NgayTao` / `NgayHoanThanh` | datetime | SLA: ≤ 7 ngày làm việc |

### 3.8 `NGUOIDUNG` — Tài khoản (BR-06, BR-08)

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaND` | string | PK |
| `TenDangNhap` | string | UNIQUE |
| `MatKhauHash` | string | Mock: lưu plaintext, có comment cảnh báo |
| `VaiTro` | enum `VaiTro` | SINH_VIEN · NHAN_VIEN_QLKTX · QUAN_TRI_VIEN |
| `MaSV` | FK → SINHVIEN | Chỉ khi VaiTro = SINH_VIEN |
| `MaNV` | FK → NHANVIENQL | Chỉ khi VaiTro ≠ SINH_VIEN |
| `TrangThai` | enum | HOAT_DONG · KHOA |

**Ràng buộc BR-06:** khi xử lý đơn, kiểm tra `DON_DANGKY.MaSV ≠ NGUOIDUNG.MaSV` của người xử lý (chặn tự duyệt đơn của chính mình).

### 3.9 `NHATKY_KIEMTOAN` — Nhật ký kiểm toán (BR-09)

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaLog` | string | PK |
| `ThoiDiem` | datetime | |
| `MaND` | FK → NGUOIDUNG | Người thực hiện |
| `HanhDong` | enum | DUYET · TU_CHOI · YEU_CAU_BO_SUNG · THAY_DOI_DANH_MUC · CAU_HINH_BANG_GIA · CHUYEN_TRANG_THAI_KHONG_HOP_LE |
| `LoaiDoiTuong` / `MaDoiTuong` | string | VD "DON_DANGKY" / "DON-2026-00123" |
| `GiaTriTruoc` / `GiaTriSau` | JSON | |
| `LyDo` | text | |

**Ràng buộc:** chỉ INSERT và SELECT. **Không có UI sửa/xóa** — đây là ràng buộc phải thể hiện được ở tầng giao diện.

### 3.10 `CHITIET_PHANBO_HOADON` — Phân bổ hóa đơn cho sinh viên

| Thuộc tính | Kiểu | Mô tả |
|---|---|---|
| `MaPhanBo` | string | PK |
| `MaHoaDon` | FK → HOADON | |
| `MaSV` | FK → SINHVIEN | SV đang ở phòng tại tháng của hóa đơn |
| `SoTienPhaiTra` | decimal | = `HOADON.TongTien / SoSVDangO` (chia đều — theo quyết định đã chốt) |
| `TrangThai` | enum `TrangThaiHoaDon` | Theo dõi thanh toán từng SV |

### 3.11 `CAUHINH_HETHONG` — Tham số vận hành

| Khóa | Giá trị mặc định | BR |
|---|---|---|
| `THOI_GIAN_GIU_CHO_PHUT` | 10 | BR-02 |
| `HAN_TU_HUY_DON_NGAY` | 7 | BR-05 |
| `SLA_HOAN_TIEN_NGAY_LAM_VIEC` | 7 | BR-07 |
| `PHI_HANH_CHINH` | **100.000** (VNĐ, cố định) | BR-07 |
| `DO_DAI_TOI_THIEU_LY_DO_TU_CHOI` | 20 | BR-06 |
| `SO_FILE_MINH_CHUNG_TOI_DA` | 5 | BR-04 |
| `KICH_THUOC_FILE_TOI_DA_MB` | 5 | BR-04 |
| `LAM_TRON_LE_PHI` | 1000 | BR-03 |

> Đưa các hằng số này vào bảng cấu hình thay vì hard-code là quyết định kiến trúc có chủ đích: giảng viên thường đánh giá cao việc tách tham số nghiệp vụ ra khỏi mã nguồn.

### 3.12 `HOPDONG` — Hợp đồng lưu trú

**Nguyên tắc tách vai trò (quan trọng — tránh lệch dữ liệu):**

| Thực thể | Tầng | Nội dung | Tần suất thay đổi |
|---|---|---|---|
| `HOPDONG` | **Pháp lý** | Văn bản cam kết giữa SV và Ban QL KTX: ký ngày nào, cam kết ở từ ngày nào đến ngày nào, còn hiệu lực không | Ít — chỉ khi ký mới / gia hạn / thanh lý |
| `XEP_PHONG` | **Vật lý** | SV đang thực nằm ở giường nào, từ ngày nào | Nhiều — mỗi lần chuyển phòng |

Một `HOPDONG` có thể bao **nhiều** `XEP_PHONG` (sinh viên chuyển phòng giữa kỳ nhưng hợp đồng không đổi).

| Thuộc tính | Kiểu | ✔ | Mô tả |
|---|---|---|---|
| `MaHopDong` | string(20) | ✔ | PK. `HD-[năm]-[STT 5 chữ số]`, VD `HD-2026-00042` |
| `MaSinhVien` | FK → SINHVIEN | ✔ | Bên ký |
| `MaPhong` | FK → PHONG | ✔ | **Phòng tại thời điểm ký.** Phòng *hiện tại* luôn đọc từ `XEP_PHONG`, không đọc từ đây |
| `NgayBatDau` | date | ✔ | Ngày bắt đầu hiệu lực |
| `NgayKetThuc` | date | ✔ | ≥ `NgayBatDau` |
| `NgayKy` | date | ✔ | ≤ `NgayBatDau` |
| `TrangThai` | enum `TrangThaiHopDong` | ✔ | DU_THAO · DANG_HIEU_LUC · SAP_HET_HAN · DA_HET_HAN · DA_THANH_LY |
| `GhiChu` | text | ✖ | |
| `MaDon` | FK → DON_DANGKY | ✖ | **(bổ sung)** Đơn phát sinh ra hợp đồng — truy vết nguồn gốc |
| `MaGiuongBanDau` | FK → GIUONG | ✖ | **(bổ sung)** Giường tại thời điểm ký; chi tiết hơn `MaPhong` |
| `PhongHienTai` | — | CALC | Đọc từ `XEP_PHONG` đang `DANG_O` của SV. **Không lưu** — đây chính là cách chống lệch dữ liệu |

**Ràng buộc:**
- Một SV chỉ có tối đa **1** hợp đồng `DANG_HIEU_LUC` tại một thời điểm.
- `SAP_HET_HAN` là trạng thái **tính toán**: `DANG_HIEU_LUC` và còn ≤ 30 ngày tới `NgayKetThuc`. Không cho phép set thủ công.
- Cấm xóa vật lý hợp đồng đã ở trạng thái `DANG_HIEU_LUC` trở đi — chỉ cho `DA_THANH_LY` (nhất quán với tinh thần BR-08).
- Mọi thay đổi trạng thái ghi `NHATKY_KIEMTOAN` (nhất quán với BR-09).

> ⚠️ **Nếu bạn muốn `HOPDONG` hoàn toàn độc lập với `XEP_PHONG`** (tức `MaPhong` là nguồn sự thật về phòng, không phải trường tính toán), báo tôi — nhưng khi đó bạn cần chấp nhận rủi ro lệch dữ liệu khi SV chuyển phòng, và nên bổ sung nghiệp vụ "phụ lục hợp đồng" mỗi lần chuyển.

---

## 4. THAY ĐỔI TRÊN THỰC THỂ CŨ

### 4.1 `SINHVIEN` — bổ sung 5 thuộc tính

| Thuộc tính mới | Kiểu | BR |
|---|---|---|
| `SV_GIOITINH` | enum `GioiTinh` (NAM · NU) | **BR-01 — thiếu trường này thì không lọc được phòng nam/nữ** |
| `SV_EMAIL` | string | Vận hành, gửi thông báo |
| `SV_TRANGTHAIHOCVU` | enum `TrangThaiHocVu` | BR-00 điều kiện (1) |
| `SV_MANHOMUUTIEN` | FK → NHOM_UUTIEN (nullable) | BR-03, BR-04 |
| `SV_DIEMRENLUYEN` | decimal | BR-04 |

### 4.2 `PHONG` — bổ sung 4 thuộc tính

| Thuộc tính mới | Kiểu | BR |
|---|---|---|
| `PHONG_TANG` | int | BR-08 (quy tắc mã hóa) |
| `PHONG_SOPHONG` | string | BR-08 |
| `PHONG_SUCCHUA` | int | BR-08 — sức chứa riêng của phòng, ghi đè `LOAI_PHONG.LP_SUCCHUA` |
| `PHONG_GIOITINHPHUCVU` | enum `GioiTinh` | BR-01 — cho phép khác với loại phòng khi cần |

**Trường tính toán (không lưu, tính từ `GIUONG`) — BR-01, BR-08:**
```
SoGiuongThietKe        = COUNT(GIUONG)
SoGiuongDaCap          = COUNT(GIUONG WHERE TrangThai = DA_CAP)
SoGiuongDangTamGiu     = COUNT(GIUONG WHERE TrangThai IN (TAM_GIU, TAM_GIU_CHO_DUYET))
SoGiuongNgungKhaiThac  = COUNT(GIUONG WHERE TrangThai = NGUNG_KHAI_THAC)
SoChoKhaDung           = SoGiuongThietKe − SoGiuongDaCap − SoGiuongDangTamGiu − SoGiuongNgungKhaiThac
```

> ⚠️ **BR-01 nhấn mạnh:** `SoChoKhaDung` phải tính lại tại đúng thời điểm ghi dữ liệu, không dùng lại kết quả đã hiển thị. Về mặt frontend, điều này có nghĩa: khi SV bấm "Chọn giường", phải **gọi lại service kiểm tra** chứ không tin vào dữ liệu trong bảng đang hiển thị. Tôi sẽ hiện thực đúng như vậy.

### 4.3 `HOCKY` — bổ sung 5 thuộc tính

`HK_TEN`, `HK_NAMHOC`, `HK_NGAYBATDAU`, `HK_NGAYKETTHUC`, `HK_SOTHANG` (BR-03).

### 4.4 `GIAPHONG` — thay đổi cấu trúc ⚠️

**v1:** `GIAPHONG(GIA)` gắn với `LOAI_PHONG` × `HOCKY` → giá theo học kỳ.
**v2 đề xuất:**

| Thuộc tính | Kiểu | BR |
|---|---|---|
| `MaGiaPhong` | string | PK |
| `MaLoaiPhong` | FK → LOAI_PHONG | |
| `DonGiaThang` | decimal | BR-03 |
| `NgayHieuLuc` / `NgayHetHieuLuc` | date | BR-03 — các khoảng của **cùng một loại phòng không được chồng lấn** |

> Bỏ liên kết trực tiếp tới `HOCKY`. Học kỳ nào áp giá nào được suy ra từ khoảng hiệu lực. Đây là thay đổi làm CDM khớp BR-03.

### 4.5 `GIA_DICHVU` — bổ sung khoảng hiệu lực

Thêm `NgayHieuLuc`, `NgayHetHieuLuc` cho nhất quán với `GIAPHONG`. Giữ liên kết `THANG` để tương thích ngược.

### 4.6 `HOADON` — bổ sung 4 thuộc tính

`HD_NGAYLAP`, `HD_HANTHANHTOAN`, `HD_TONGTIEN`, `HD_NGAYTHANHTOAN`. Không có 4 trường này thì màn hình hóa đơn không có gì để hiển thị.

### 4.7 `PHIEU_THUPHONG` — chuyển liên kết ⚠️ (sửa mâu thuẫn W13)

| | v1 | v2 |
|---|---|---|
| Liên kết | `XEP_PHONG` | **`DON_DANGKY`** |
| Lý do | — | BR-05: thanh toán xảy ra ở trạng thái CHO_THANH_TOAN, **trước** khi có xếp phòng. Gắn vào `XEP_PHONG` là bất khả thi về mặt thời gian. |

Bổ sung: `PT_PHUONGTHUC` (enum), `PT_MAGIAODICH` (string).

### 4.8 `XEP_PHONG` — chuyển liên kết

| | v1 | v2 |
|---|---|---|
| Liên kết chỗ ở | `PHONG` | **`GIUONG`** (phòng suy ra từ giường) |
| Bổ sung | — | `MaDon` (FK → DON_DANGKY), `XP_LYDOKETTHUC` (enum) |

### 4.9 `YEUCAU_SUACHUA` — bổ sung 3 thuộc tính (sửa W12)

| Thuộc tính | Ghi chú |
|---|---|
| `YC_MAPHONG` | **Bắt buộc** — mọi sự cố đều xảy ra ở một phòng |
| `YC_MATHIETBI` | **Tùy chọn** — cho phép báo sự cố không liên quan thiết bị (thấm trần, tắc cống) |
| `YC_MUCDO` | enum: THAP · TRUNG_BINH · CAO · KHAN_CAP |

---

## 5. VẤN ĐỀ CÒN BỎ NGỎ (cần bạn quyết)

| # | Vấn đề | Đề xuất của tôi |
|---|---|---|
| 1 | `CS_DIENNUOC` hard-code 2 cột `CS_DIEN`, `CS_NUOC` | Giữ nguyên trong v2 để không phá vỡ CDM gốc quá nhiều. Nếu bạn muốn mở rộng: đổi thành `CHISO(MaPhong, MaThang, MaDichVu, ChiSoDau, ChiSoCuoi)`. Việc này ảnh hưởng 1 màn hình. |
| 2 | `DK_DICHVU.SOLUONG` vs `SUDUNG_DICHVU.SD_SOLUONG` trùng ngữ nghĩa | Đề xuất: `DK_DICHVU.SOLUONG` = số lượng **đăng ký cố định hằng tháng** (VD 2 xe máy); `SUDUNG_DICHVU.SD_SOLUONG` = **lượng thực dùng trong tháng cụ thể** ghi vào hóa đơn. Nếu bạn hiểu khác, báo tôi. |
| ~~3~~ | ~~Thực thể `HOPDONG`~~ | ✅ **Đã chốt** — bổ sung, xem §3.12 |
| ~~4~~ | ~~`PhiHanhChinh`~~ | ✅ **Đã chốt** — 100.000 VNĐ cố định |
| ~~5~~ | ~~`DiemKhoangCachDiaLy`~~ | ✅ **Đã chốt** — nhập tay ở phiên bản này |
| 6 | `HOPDONG.MaPhong` là nguồn sự thật hay trường tham chiếu? | Xem cảnh báo cuối §3.12. Tôi đang triển khai theo hướng **trường tham chiếu**; phòng hiện tại đọc từ `XEP_PHONG` |
