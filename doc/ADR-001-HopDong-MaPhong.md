# ADR-001 — `HOPDONG.MaPhong` là ảnh chụp lịch sử, phòng hiện tại đọc từ `XEP_PHONG`

| | |
|---|---|
| **Trạng thái** | ✅ Đã chấp thuận |
| **Ngày quyết định** | 01/08/2026 |
| **Người quyết định** | Chủ nhiệm đề tài |
| **Phase** | P4.1 — Quản lý Hợp đồng lưu trú |
| **Ảnh hưởng tới** | Chuyển phòng · Gia hạn · Hóa đơn · Thanh toán · Hoàn tiền · Lịch sử lưu trú |

---

## 1. Bối cảnh

Dự án sắp triển khai phân hệ **Hợp đồng lưu trú** (P4.1). Hai thực thể cùng mang thông tin
"sinh viên ở phòng nào":

| Thực thể | Tầng | Nội dung | Tần suất thay đổi |
|---|---|---|---|
| `HOPDONG` | **Pháp lý** | Văn bản cam kết: ký ngày nào, ở từ ngày nào đến ngày nào | Ít — chỉ khi ký mới / gia hạn / thanh lý |
| `XEP_PHONG` | **Vật lý** | Sinh viên đang thực nằm ở giường nào, từ ngày nào | Nhiều — mỗi lần chuyển phòng |

Một `HOPDONG` bao **nhiều** `XEP_PHONG`: sinh viên chuyển phòng giữa kỳ nhưng hợp đồng
không đổi. Tại thời điểm ra quyết định, phân hệ chuyển phòng (P3 Bước 4) đã hoạt động và
sinh ra chuỗi bản ghi `XEP_PHONG` cho mỗi lần chuyển.

## 2. Vấn đề

`HOPDONG.MaPhong` mang ý nghĩa gì khi sinh viên chuyển phòng?

CDM v2 mục 5 "Vấn đề còn bỏ ngỏ" đặt câu hỏi này ở dòng số 6 và để ngỏ cho chủ nhiệm đề
tài quyết. Nếu không chốt trước khi viết code, hai lập trình viên khác nhau có thể hiểu
ngược nhau và tạo ra lệch dữ liệu không thể phát hiện bằng test.

## 3. Hai phương án đã phân tích

### Phương án A — `MaPhong` là ảnh chụp lịch sử

`HOPDONG.MaPhong` đóng băng phòng tại thời điểm ký, **không bao giờ đổi**. Phòng hiện tại
là trường **tính toán** (`PhongHienTai`), đọc từ bản ghi `XEP_PHONG` còn hiệu lực.

| Ưu | Nhược |
|---|---|
| Không thể lệch dữ liệu — chỉ một nơi lưu phòng hiện tại | Mỗi lần hiển thị phòng hiện tại phải join sang `XEP_PHONG` |
| Chuyển phòng không đụng tới hợp đồng | |
| Giữ đúng ngữ nghĩa pháp lý: văn bản đã ký không tự đổi nội dung | |
| Trả lời được câu "ký ở phòng nào" — dữ liệu có giá trị khi tranh chấp | |

### Phương án B — `MaPhong` là nguồn sự thật

`HOPDONG.MaPhong` luôn phản ánh phòng hiện tại. Mỗi lần chuyển phòng phải cập nhật hợp
đồng, kèm nghiệp vụ **phụ lục hợp đồng** để giữ vết pháp lý.

| Ưu | Nhược |
|---|---|
| Đọc phòng hiện tại nhanh, một truy vấn | **Hai nguồn sự thật** — quên cập nhật một chỗ là lệch vĩnh viễn |
| Hợp đồng "tự đủ", in ra là đúng thực tế | Mất thông tin "ký ở phòng nào" |
| | Phát sinh thực thể `PHULUC_HOPDONG` chưa có trong CDM (37 thực thể) |
| | Giao dịch chuyển phòng phình từ 2 bảng lên 4 |

## 4. Quyết định

> **Chọn Phương án A.**
>
> - `HOPDONG.MaPhong` = phòng tại thời điểm ký hợp đồng (ảnh chụp lịch sử).
> - Phòng hiện tại **KHÔNG** lưu trong `HOPDONG`.
> - Phòng hiện tại luôn tính từ bản ghi `XEP_PHONG` đang còn hiệu lực.
> - **Không tồn tại hai nguồn sự thật cho cùng một dữ liệu.**

Kéo theo:

- Không cập nhật `HOPDONG.MaPhong` khi chuyển phòng.
- Không tạo thực thể `PHULUC_HOPDONG` ở giai đoạn này.
- Không sửa CDM, Từ điển dữ liệu hoặc Use Case để đi theo phương án B.
- Mọi nghiệp vụ chuyển phòng tiếp tục dựa trên lịch sử `XEP_PHONG`.

## 5. Lý do lựa chọn

**5.1 — Hóa đơn ở P4.3 vô hiệu hóa lợi thế duy nhất của phương án B.**
Lợi thế của B là đọc phòng hiện tại nhanh. Nhưng `HOADON` lập theo *phòng × tháng* rồi chia
cho sinh viên đang ở (quyết định đã chốt tại CDM v2 §0). Muốn biết **tháng 3 ai ở phòng
nào** thì bắt buộc đọc `XEP_PHONG` vì chỉ nó có `ngayVao`/`ngayRa`. `HOPDONG.MaPhong` chỉ
cho biết phòng *hiện tại*, vô dụng khi lập hóa đơn cho tháng đã qua. Hệ thống vẫn phải join
sang `XEP_PHONG` — B gánh toàn bộ rủi ro lệch dữ liệu để đổi lấy một tối ưu không dùng được.

**5.2 — Ba tài liệu và mã nguồn hiện tại đã nhất quán theo A.**
Xem mục 10. Chọn B là phải sửa CDM v2 §3.12, Từ điển dữ liệu §B9, UC-23 luồng G5, cộng thêm
dựng một thực thể chưa từng có trong mô hình.

**5.3 — B tái tạo đúng loại lỗi mà TD-05 đang cho thấy hậu quả.**
Hai nguồn sự thật cho cùng một dữ kiện là gốc của mọi lệch dữ liệu. Chính CDM v2 §3.12 cảnh
báo điều này bằng chữ, và `doc/technical-debt.md` TD-05 là ví dụ sống về cái giá phải trả
khi dữ liệu không nhất quán với quy tắc.

**5.4 — Giữ đúng ngữ nghĩa pháp lý.**
Hợp đồng là văn bản đã ký. Nội dung của nó không tự thay đổi vì một sự kiện vận hành xảy ra
sau đó. Phương án A phản ánh đúng bản chất này; phương án B biến hợp đồng thành một bản ghi
trạng thái, mất tính chất văn bản.

## 6. Hệ quả đối với từng nghiệp vụ

| Nghiệp vụ | Hệ quả |
|---|---|
| **Chuyển phòng** (P3 Bước 4, đã xong) | Không đụng tới hợp đồng. `chuyen-phong.service.ts` đóng bản ghi `XEP_PHONG` cũ, mở bản ghi mới và **chép nguyên `maHopDong`** sang. Hợp đồng giữ nguyên `MaPhong` và `MaGiuongBanDau` |
| **Gia hạn** (P4.2) | Chỉ tác động `HOPDONG.NgayKetThuc`. Không đụng `MaPhong`, không đụng `XEP_PHONG`. Đây cũng là lý do gia hạn thuộc về hợp đồng chứ không phải thêm cột hạn trên `XEP_PHONG` — xem ADR-003 dự kiến |
| **Hóa đơn** (P4.3) | Lập theo *phòng × tháng*, chia cho sinh viên **đang ở phòng đó trong tháng đó**. Nguồn dữ liệu là `XEP_PHONG` với khoảng `[ngayVao, ngayRa]`, **không** phải `HOPDONG.MaPhong`. Sinh viên chuyển phòng giữa tháng sẽ xuất hiện ở hai hóa đơn theo tỷ lệ ngày ở |
| **Thanh toán** (P4.3) | Không ảnh hưởng. `PHIEU_THUPHONG` gắn với `DON_DANGKY` (CDM v2 §4.7), không đi qua hợp đồng |
| **Hoàn tiền** (P4.4) | Không ảnh hưởng. `PHIEU_HOANTIEN` gắn với `DON_DANGKY`, tính theo BR-07 |
| **Lịch sử lưu trú** | Nguyên vẹn và đầy đủ hơn phương án B. Chuỗi `XEP_PHONG` kể toàn bộ diễn biến; hợp đồng cho biết điểm xuất phát pháp lý. Timeline hiện gộp theo **hồ sơ đăng ký** — khi có hợp đồng sẽ gộp được theo hợp đồng vì một hợp đồng bao nhiều `XEP_PHONG` |

## 7. Các giả định

| # | Giả định | Nếu sai thì sao |
|---|---|---|
| GD-1 | Một sinh viên có tối đa **một** hợp đồng `DANG_HIEU_LUC` tại một thời điểm (ràng buộc CDM v2 §3.12) | Không xác định được hợp đồng nào bao bản ghi lưu trú hiện tại; phải bổ sung quy tắc chọn |
| GD-2 | Một sinh viên có tối đa **một** bản ghi `XEP_PHONG` còn hiệu lực | `PhongHienTai` không xác định. **Giả định này hiện KHÔNG đúng với dữ liệu mẫu** — xem TD-05 và mục 8 |
| GD-3 | Chuyển phòng luôn giữ nguyên `maHopDong` khi mở bản ghi mới | Chuỗi lưu trú bị đứt khỏi hợp đồng; không truy vết được |
| GD-4 | Hợp đồng được ký **sau** khi đơn đạt `DA_CAP_GIUONG` (tiền điều kiện UC-23) | `MaPhong` và `MaGiuongBanDau` không có nguồn để điền tự động |

## 8. Các rủi ro

| # | Rủi ro | Mức | Giảm thiểu |
|---|---|---|---|
| RR-1 | **`PhongHienTai` không xác định khi sinh viên có nhiều bản ghi `XEP_PHONG` còn hiệu lực.** Dữ liệu mẫu hiện có 155 sinh viên với tối đa 7 bản ghi (TD-05) | Trung bình | Đã có logic phòng thủ: `luuTruHienTai()` và `xepPhongCuaSinhVien()` sắp theo `ngayVao` giảm dần rồi lấy bản mới nhất. P4.1 sẽ dùng lại đúng cách này cho `PhongHienTai` |
| RR-2 | Lập trình viên sau này vô tình cập nhật `HOPDONG.MaPhong` khi chuyển phòng, tạo nguồn sự thật thứ hai | Trung bình | Comment tại `HopDong.maPhong` và `XepPhong.maHopDong` trỏ về ADR này; test bất biến trong `p3-buoc4` khẳng định chuyển phòng không đụng hợp đồng |
| RR-3 | Hiệu năng: mỗi lần hiển thị danh sách hợp đồng phải join sang `XEP_PHONG` | Thấp | Quy mô mock ~940 bản ghi, không đáng kể. Khi có backend, đây là một câu JOIN thông thường |
| RR-4 | Hợp đồng in ra ghi phòng lúc ký, người đọc tưởng là phòng hiện tại | Thấp | UI luôn hiển thị **hai cột tách bạch**: "Phòng lúc ký" và "Phòng hiện tại", có nhãn rõ ràng |

## 9. Trạng thái thực thi

| Việc | Trạng thái |
|---|---|
| Comment tại `HopDong.maPhong` | ✅ Đã có (P3), mở rộng ở P4.1 |
| Comment tại `XepPhong.maHopDong` | ✅ Bổ sung tại P4.1 |
| `chuyen-phong.service.ts` chép `maHopDong` sang bản ghi mới | ✅ Đã có từ P3 Bước 4 |
| `PhongHienTai` là trường tính toán | ⏳ Sẽ hiện thực ở P4.1 |
| Không tạo `PHULUC_HOPDONG` | ✅ Không tạo |

## 10. Tham chiếu

Ba tài liệu độc lập đều mô tả cùng một hướng — quyết định này **xác nhận** chúng chứ không
thay đổi gì:

| Nguồn | Trích dẫn |
|---|---|
| **CDM v2 §3.12** (`doc/02_CDM_v2_DeXuat.md`) | `MaPhong` — *"**Phòng tại thời điểm ký.** Phòng hiện tại luôn đọc từ `XEP_PHONG`, không đọc từ đây"* · `PhongHienTai` — *"Đọc từ `XEP_PHONG` đang `DANG_O` của SV. **Không lưu** — đây chính là cách chống lệch dữ liệu"* |
| **CDM v2 §5**, vấn đề số 6 | *"`HOPDONG.MaPhong` là nguồn sự thật hay trường tham chiếu? … Tôi đang triển khai theo hướng **trường tham chiếu**; phòng hiện tại đọc từ `XEP_PHONG`"* |
| **Từ điển dữ liệu §B9** (`doc/03_TuDienDuLieu_va_Enum.md`) | `maPhong` — *"Phòng **tại thời điểm ký**, không phải phòng hiện tại"* · `phongHienTai` — CALC, *"Đọc từ `XEP_PHONG` trạng thái `DANG_O`"* |
| **UC-23 luồng thay thế G5** (`doc/04_Actor_PhanQuyen_UseCase.md`) | *"SV chuyển phòng → **Hợp đồng KHÔNG đổi.** `MaPhong` giữ nguyên (phòng lúc ký); cột 'Phòng hiện tại' trên UI đọc từ `XEP_PHONG`"* |
| **`doc/technical-debt.md`** | TD-05 — ví dụ về hậu quả khi dữ liệu không nhất quán với quy tắc |

> **Lưu ý về tài liệu gốc.** `doc/02_CDM_v2_DeXuat.md` mục 5 vẫn liệt kê vấn đề số 6 là "cần
> bạn quyết". Đây là **chủ ý**: tài liệu đặc tả gốc được giữ nguyên làm bản ghi lịch sử,
> không sửa lại nội dung đã viết. ADR này là nơi ghi nhận vấn đề đó đã được quyết ra sao.

---

## ADR Backlog

Các quyết định kiến trúc đã được đưa ra nhưng **chưa được viết thành ADR**. Chúng hiện chỉ
nằm trong README, comment và lịch sử trao đổi — đúng thứ mà hệ thống ADR sinh ra để khắc phục.

| Mã dự kiến | Chủ đề | Bối cảnh | Ưu tiên |
|---|---|---|---|
| **ADR-002** | Bổ sung trạng thái `CHO_NHAN_PHONG` vào `TrangThaiXepPhong` | P3 Bước 4. CDM v2 §A4 chỉ có 3 trạng thái, không phân biệt "đã được cấp chỗ" với "thực sự đang ở". Mở rộng lên 4 trạng thái, kéo theo sửa 2 test của Bước 3 và đóng TD-02 | Trung bình |
| **ADR-003** | Gia hạn lưu trú thực hiện qua Hợp đồng, không thêm thời hạn vào `XEP_PHONG` | P3 Bước 4. `XEP_PHONG` không có "ngày kết thúc dự kiến"; CDM v2 §3.12 đặt `NgayBatDau`/`NgayKetThuc` ở `HOPDONG`. Thêm cột hạn trên `XEP_PHONG` sẽ tạo nguồn sự thật thứ hai | Cao — chặn P4.2 |

### Quy ước đánh số

- ADR đánh số tuần tự từ **ADR-001**, không tái sử dụng số đã cấp kể cả khi ADR bị thay thế.
- Tên file: `doc/ADR-00N-<chu-de-ngan-gon>.md`.
- Một ADR bị thay thế thì **không xóa** — đổi trạng thái thành `Bị thay thế bởi ADR-00M` và
  giữ nguyên nội dung, vì lý do của quyết định cũ vẫn là thông tin có giá trị.
- Khi số lượng ADR đủ lớn, tách `doc/ADR-000-index.md` làm mục lục và chuyển backlog sang đó.

### Tiêu chí: khi nào cần viết ADR?

Viết ADR khi quyết định thỏa **cả ba**:

1. Có **nhiều hơn một** phương án khả thi.
2. Có **đánh đổi** thật, không phải chọn cái hiển nhiên tốt hơn.
3. Ảnh hưởng tới **kiến trúc, mô hình dữ liệu hoặc Business Rule** — tức thay đổi về sau sẽ tốn kém.

Quyết định chỉ ảnh hưởng một màn hình hoặc dễ đảo ngược thì ghi comment tại chỗ là đủ.
