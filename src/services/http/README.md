# services/http — Cài đặt gọi API thật

Thư mục này **cố ý để trống** ở giai đoạn frontend-only.

## Khi có backend, làm 3 bước sau:

1. Tạo file `crud-http.service.ts` cài đặt interface `ICrudService<T>` trong
   `services/contracts/crud.contract.ts` bằng `fetch` hoặc `axios`.
2. Tạo `index.ts` export các service với **cùng tên biến** như trong `services/mock/index.ts`
   (`sinhVienService`, `phongService`, ...).
3. Đổi `VITE_DATA_SOURCE=http` trong file `.env`.

**Không cần sửa bất kỳ dòng nào trong `src/features/`.**
Đó là toàn bộ mục đích của lớp trừu tượng này.
