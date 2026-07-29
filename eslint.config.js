/**
 * CẤU HÌNH ESLINT (flat config, ESLint 10).
 *
 * Ba nhóm file có môi trường chạy khác hẳn nhau nên được tách rõ:
 *   src/    — React + TypeScript, chạy trên trình duyệt
 *   tests/  — script Node thuần, được esbuild đóng gói rồi chạy bằng `node`
 *   *.config.* ở gốc — cấu hình build, cũng chạy trên Node
 *
 * Gộp chung sẽ phải khai báo cả biến toàn cục của trình duyệt lẫn của Node ở
 * mọi nơi, và lint sẽ bỏ sót đúng loại lỗi mà nó cần bắt (VD dùng `document`
 * trong file test, hoặc `process` trong component).
 */

import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules', 'coverage', '.claude', '*.tsbuildinfo'],
  },

  /* ── Nền chung cho mọi file TypeScript ── */
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      /*
       * Quy ước sẵn có của dự án: biến cố ý không dùng được đặt tiền tố `_`
       * (xem crud-mock.service.ts khi loại khóa chính ra khỏi payload cập nhật).
       */
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
      }],
      // Tầng mock phải ép kiểu ở vài ranh giới đã được cô lập và ghi chú rõ
      '@typescript-eslint/no-explicit-any': 'warn',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  /* ── Mã nguồn ứng dụng: React chạy trên trình duyệt ── */
  {
    files: ['src/**/*.{ts,tsx}'],
    // Dùng nhánh `flat`: `recommended-latest` vẫn là định dạng eslintrc cũ
    // (khai báo plugins bằng mảng chuỗi) nên ESLint 10 từ chối nạp.
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
    },
  },

  /* ── Primitive shadcn/ui: mã sinh sẵn, không sửa tay ── */
  {
    files: ['src/components/ui/**/*.tsx'],
    rules: {
      /*
       * shadcn/ui cố ý export kèm biến thể CVA (`buttonVariants`, `badgeVariants`)
       * bên cạnh component để nơi khác tái dùng class. Tách ra file riêng sẽ lệch
       * khỏi cấu trúc chuẩn và mọi lần `npx shadcn add` sau này lại ghi đè về cũ.
       * Cái giá phải trả chỉ là mất hot-reload cho đúng mấy file primitive này.
       */
      'react-refresh/only-export-components': 'off',
    },
  },

  /* ── Kiểm thử và script cấu hình: chạy trên Node ── */
  {
    files: ['tests/**/*.ts', '*.config.{ts,js}', 'eslint.config.js'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Bộ kiểm thử báo kết quả ra màn hình bằng console.log — đó là đầu ra của nó
      'no-console': 'off',
    },
  },
);
