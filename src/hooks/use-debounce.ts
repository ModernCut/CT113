import { useEffect, useState } from 'react';

/** Trì hoãn giá trị — dùng cho ô tìm kiếm để không gọi service mỗi lần gõ phím. */
export function useDebounce<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}
