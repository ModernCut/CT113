import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { LyDoKetThucXepPhong } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import type { useTableState } from '@/hooks/use-table-state';
import { chuyenPhongService, luuTruService, nhanTraPhongService } from '@/services';
import type { KetQuaHangLoatLuuTru } from '@/services';
import { LoiNghiepVu } from '@/types';

/**
 * HOOK QUẢN LÝ LƯU TRÚ (residenceHook).
 *
 * Gom toàn bộ phần "nói chuyện với tầng dịch vụ" của module lưu trú, đúng vai
 * trò mà use-xet-duyet.ts đảm nhận ở Bước 3. Trang chỉ bày dữ liệu và bắt sự
 * kiện; không nơi nào trong component phải biết cache key nào cần xóa sau khi
 * check-out, hay bóc lỗi nghiệp vụ ra sao.
 */
export function useLuuTru(bang: ReturnType<typeof useTableState>) {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maNguoiThucHien = nguoiDung?.maSo ?? '';
  const queryClient = useQueryClient();

  const [daChon, setDaChon] = useState<string[]>([]);

  /*
   * Check-out và chuyển phòng làm đổi trạng thái giường lẫn quỹ chỗ, nên phải
   * xóa cache của cả module Phòng — nếu không, màn hình Sơ đồ giường vẫn hiện
   * giường đã trả là "Đã cấp" cho tới khi tải lại trang.
   */
  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['luuTru'] });
    queryClient.invalidateQueries({ queryKey: ['phong'] });
    queryClient.invalidateQueries({ queryKey: ['giuong'] });
    queryClient.invalidateQueries({ queryKey: ['xetDuyet'] });
  };

  const baoLoi = (e: unknown) =>
    toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại, vui lòng thử lại', {
      duration: 9000,
    });

  const baoKetQuaHangLoat = (kq: KetQuaHangLoatLuuTru) => {
    if (kq.thanhCong.length > 0) {
      toast.success(`Đã trả phòng cho ${kq.thanhCong.length} sinh viên`, {
        description: kq.thatBai.length > 0
          ? `${kq.thatBai.length} bản ghi không xử lý được, xem chi tiết bên dưới.`
          : undefined,
      });
    }
    if (kq.thatBai.length > 0) {
      toast.error(`${kq.thatBai.length} bản ghi không trả phòng được`, {
        description: kq.thatBai.slice(0, 3).map((t) => `${t.maXepPhong}: ${t.lyDo}`).join('\n'),
        duration: 12_000,
      });
    }
  };

  const { data, isFetching } = useQuery({
    queryKey: ['luuTru', 'danhSach', bang.thamSo],
    queryFn: () => luuTruService.danhSach(bang.thamSo),
  });

  const { data: thongKe } = useQuery({
    queryKey: ['luuTru', 'thongKe'],
    queryFn: () => luuTruService.thongKe(),
  });

  const sauKhiXong = (thongBao: string) => {
    lamMoi();
    setDaChon([]);
    toast.success(thongBao);
  };

  const checkIn = useMutation({
    mutationFn: (t: { maXepPhong: string; ghiChu?: string }) =>
      nhanTraPhongService.checkIn({ ...t, maNguoiThucHien }),
    onSuccess: (xp) => sauKhiXong(`Đã nhận phòng cho sinh viên ${xp.maSinhVien}`),
    onError: baoLoi,
  });

  const checkOut = useMutation({
    mutationFn: (t: { maXepPhong: string; lyDo: LyDoKetThucXepPhong; ghiChu?: string }) =>
      nhanTraPhongService.checkOut({ ...t, maNguoiThucHien }),
    onSuccess: (xp) => sauKhiXong(`Đã trả phòng cho sinh viên ${xp.maSinhVien}`),
    onError: baoLoi,
  });

  const huyChoChuaNhan = useMutation({
    mutationFn: (t: { maXepPhong: string; ghiChu?: string }) =>
      nhanTraPhongService.huyChoChuaNhan({ ...t, maNguoiThucHien }),
    onSuccess: () => sauKhiXong('Đã thu hồi chỗ và trả giường về quỹ chung'),
    onError: baoLoi,
  });

  const chuyenPhong = useMutation({
    mutationFn: (t: { maXepPhong: string; maGiuongMoi: string; lyDo: string }) =>
      chuyenPhongService.chuyenPhong({ ...t, maNguoiThucHien }),
    onSuccess: (kq) =>
      sauKhiXong(`Đã chuyển từ giường ${kq.cu.maGiuong} sang ${kq.moi.maGiuong}`),
    onError: baoLoi,
  });

  const checkOutHangLoat = useMutation({
    mutationFn: (t: { ds: string[]; lyDo: LyDoKetThucXepPhong; ghiChu?: string }) =>
      nhanTraPhongService.checkOutHangLoat(t.ds, maNguoiThucHien, t.lyDo, t.ghiChu),
    onSuccess: (kq) => { lamMoi(); setDaChon([]); baoKetQuaHangLoat(kq); },
    onError: baoLoi,
  });

  const dangXuLy = checkIn.isPending || checkOut.isPending || huyChoChuaNhan.isPending
    || chuyenPhong.isPending || checkOutHangLoat.isPending;

  return {
    maNguoiThucHien,
    data,
    thongKe,
    isFetching,
    daChon,
    setDaChon,
    checkIn,
    checkOut,
    huyChoChuaNhan,
    chuyenPhong,
    checkOutHangLoat,
    dangXuLy,
  };
}
