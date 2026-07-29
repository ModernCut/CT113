/**
 * XÁC THỰC MÔ PHỎNG (MOCK AUTH).
 *
 * ⚠️ CẢNH BÁO: đây KHÔNG phải xác thực thật.
 * Mật khẩu được so sánh dạng plaintext trong bộ nhớ trình duyệt, chỉ nhằm mô phỏng
 * luồng đăng nhập và phân quyền ở giai đoạn frontend-only.
 *
 * Khi có backend: thay hàm dangNhap() bằng lời gọi API trả JWT,
 * và lưu token thay vì lưu đối tượng người dùng. Phần còn lại của ứng dụng không đổi.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEY } from '@/config/constants';
import { VAI_TRO_KE_THUA, type VaiTro } from '@/config/enums';
import { db } from '@/mock/db';
import { delay } from '@/lib/utils';
import type { NguoiDung } from '@/types';

interface AuthState {
  nguoiDung: NguoiDung | null;
  dangTai: boolean;
  dangNhap: (tenDangNhap: string, matKhau: string) => Promise<void>;
  dangXuat: () => void;
  /** Kiểm tra người dùng hiện tại có thuộc một trong các vai trò yêu cầu không. */
  coQuyen: (vaiTroYeuCau: VaiTro[]) => boolean;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      nguoiDung: null,
      dangTai: false,

      dangNhap: async (tenDangNhap, matKhau) => {
        set({ dangTai: true });
        try {
          await delay(500); // giả lập độ trễ mạng
          const nd = db().nguoiDung.find(
            (u) => u.tenDangNhap.toLowerCase() === tenDangNhap.trim().toLowerCase(),
          );
          if (!nd || nd.matKhau !== matKhau) {
            throw new Error('Tên đăng nhập hoặc mật khẩu không đúng.');
          }
          if (nd.trangThai === 'KHOA') {
            throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
          }
          set({ nguoiDung: nd });
        } finally {
          set({ dangTai: false });
        }
      },

      dangXuat: () => set({ nguoiDung: null }),

      coQuyen: (vaiTroYeuCau) => {
        const nd = get().nguoiDung;
        if (!nd) return false;
        // Quản trị viên kế thừa quyền của Nhân viên QLKTX
        const cacVaiTroCo = VAI_TRO_KE_THUA[nd.vaiTro];
        return vaiTroYeuCau.some((v) => cacVaiTroCo.includes(v));
      },
    }),
    { name: STORAGE_KEY.AUTH, partialize: (s) => ({ nguoiDung: s.nguoiDung }) },
  ),
);
