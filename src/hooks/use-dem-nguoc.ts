import { useEffect, useRef, useState } from 'react';
import { NGUONG_CANH_BAO_GIU_CHO_MS } from '@/config/constants';
import { dinhDangDemNguoc } from '@/lib/format';

export interface KetQuaDemNguoc {
  msConLai: number;
  /** Chuỗi mm:ss đã định dạng sẵn. */
  chuoi: string;
  /** Còn dưới ngưỡng cảnh báo — UI chuyển sang màu cảnh báo. */
  sapHetGio: boolean;
  daHetGio: boolean;
}

function conLaiMs(hanChot: string | null | undefined): number {
  if (!hanChot) return 0;
  return Math.max(0, new Date(hanChot).getTime() - Date.now());
}

/**
 * ĐỒNG HỒ ĐẾM NGƯỢC GIỮ CHỖ (BR-02).
 *
 * Thời gian còn lại KHÔNG được lưu vào state mà tính lại ở mỗi lần render từ
 * mốc hết hạn tuyệt đối. Bộ đếm giây chỉ có nhiệm vụ đánh nhịp render, không
 * mang giá trị. Khác biệt này quan trọng: trình duyệt bóp tần suất setInterval
 * khi tab chạy nền, nếu trừ dần một biến đếm thì rời tab 5 phút rồi quay lại sẽ
 * thấy đồng hồ gần như còn nguyên — tức sinh viên được giữ chỗ lâu hơn quy định.
 *
 * onHetGio được gọi ĐÚNG MỘT LẦN cho mỗi mốc hạn TRONG PHẠM VI MỘT INSTANCE.
 * Nếu cùng một mốc hạn hiển thị ở nhiều nơi (VD vừa ở banner vừa trong hộp thoại
 * xác nhận), mỗi instance vẫn bắn một lần — nên hàm nhận vào chính mốc hạn đã hết
 * để phía gọi khử trùng lặp ở cấp màn hình.
 */
export function useDemNguoc(
  hanChot: string | null | undefined,
  onHetGio?: (hanChotDaHet: string) => void,
): KetQuaDemNguoc {
  /** Chỉ dùng để đánh nhịp render mỗi giây; giá trị không mang ý nghĩa. */
  const [, danhNhip] = useState(0);

  /** Giữ callback mới nhất mà không phải khởi động lại bộ đếm khi hàm đổi. */
  const onHetGioRef = useRef(onHetGio);
  /** Mốc hạn đã bắn sự kiện hết giờ — chặn gọi lặp. */
  const daBanRef = useRef<string | null>(null);

  useEffect(() => {
    onHetGioRef.current = onHetGio;
  });

  useEffect(() => {
    if (!hanChot) return;

    const id = setInterval(() => {
      danhNhip((n) => n + 1);
      // Hết giờ thì thôi đánh nhịp, tránh render vô ích mỗi giây
      if (conLaiMs(hanChot) <= 0) clearInterval(id);
    }, 1000);

    return () => clearInterval(id);
  }, [hanChot]);

  const msConLai = conLaiMs(hanChot);

  useEffect(() => {
    if (!hanChot || msConLai > 0 || daBanRef.current === hanChot) return;
    daBanRef.current = hanChot;
    onHetGioRef.current?.(hanChot);
  }, [hanChot, msConLai]);

  return {
    msConLai,
    chuoi: dinhDangDemNguoc(msConLai),
    sapHetGio: msConLai > 0 && msConLai <= NGUONG_CANH_BAO_GIU_CHO_MS,
    daHetGio: Boolean(hanChot) && msConLai <= 0,
  };
}
