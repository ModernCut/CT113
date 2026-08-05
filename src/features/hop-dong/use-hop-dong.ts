import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth.store';
import type { useTableState } from '@/hooks/use-table-state';
import { hopDongService } from '@/services';
import type { ThamSoTaoHopDong } from '@/services';
import { LoiNghiepVu } from '@/types';

/**
 * HOOK QUẢN LÝ HỢP ĐỒNG (contractHook) — P4.1 Bước 2.
 *
 * Gom toàn bộ phần "nói chuyện với tầng dịch vụ", đúng vai trò use-xet-duyet.ts
 * và use-luu-tru.ts đảm nhận ở P3. Trang chỉ bày dữ liệu và bắt sự kiện.
 *
 * KHÔNG tính lại trạng thái hợp đồng ở đây: `trangThaiHienThi` do service suy ra
 * bằng tinhTrangThaiHopDong(). Quy tắc nghiệp vụ chỉ có một nơi định nghĩa.
 */
export function useHopDong(bang: ReturnType<typeof useTableState>) {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maNguoiThucHien = nguoiDung?.maSo ?? '';
  const laQuanTriVien = nguoiDung?.vaiTro === 'QUAN_TRI_VIEN';
  const queryClient = useQueryClient();

  const [daChon, setDaChon] = useState<string[]>([]);

  /*
   * Tạo/xóa hợp đồng làm đổi trường maHopDong trên bản ghi lưu trú, nên phải xóa
   * cache của module lưu trú — nếu không, màn hình Quản lý lưu trú vẫn hiện dữ
   * liệu cũ cho tới khi tải lại trang.
   */
  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['hopDong'] });
    queryClient.invalidateQueries({ queryKey: ['luuTru'] });
  };

  const baoLoi = (e: unknown) =>
    toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại, vui lòng thử lại', {
      duration: 9000,
    });

  const sauKhiXong = (thongBao: string, moTa?: string) => {
    lamMoi();
    setDaChon([]);
    toast.success(thongBao, moTa ? { description: moTa } : undefined);
  };

  const { data, isFetching } = useQuery({
    queryKey: ['hopDong', 'danhSach', bang.thamSo],
    queryFn: () => hopDongService.danhSach(bang.thamSo),
  });

  const { data: thongKe } = useQuery({
    queryKey: ['hopDong', 'thongKe'],
    queryFn: () => hopDongService.thongKe(),
  });

  const { data: ungVien = [] } = useQuery({
    queryKey: ['hopDong', 'ungVien'],
    queryFn: () => hopDongService.ungVienKyHopDong(),
  });

  const taoMoi = useMutation({
    mutationFn: (t: Omit<ThamSoTaoHopDong, 'maNguoiThucHien'>) =>
      hopDongService.taoMoi({ ...t, maNguoiThucHien }),
    onSuccess: (hd) =>
      sauKhiXong(`Đã tạo hợp đồng ${hd.maHopDong}`, 'Hợp đồng đang ở trạng thái Dự thảo — bấm “Kích hoạt” khi hai bên đã ký.'),
    onError: baoLoi,
  });

  const capNhat = useMutation({
    mutationFn: (t: {
      maHopDong: string;
      duLieu: { ngayKy?: string; ngayBatDau?: string; ngayKetThuc?: string; ghiChu?: string };
    }) => hopDongService.capNhat(t.maHopDong, t.duLieu),
    onSuccess: (hd) => sauKhiXong(`Đã cập nhật hợp đồng ${hd.maHopDong}`),
    onError: baoLoi,
  });

  const kichHoat = useMutation({
    mutationFn: (maHopDong: string) => hopDongService.kichHoat(maHopDong, maNguoiThucHien),
    onSuccess: (hd) =>
      sauKhiXong(`Đã kích hoạt hợp đồng ${hd.maHopDong}`, `Hiệu lực đến ${hd.ngayKetThuc}.`),
    onError: baoLoi,
  });

  const thanhLy = useMutation({
    mutationFn: (t: { maHopDong: string; lyDo: string }) =>
      hopDongService.thanhLy(t.maHopDong, maNguoiThucHien, t.lyDo),
    onSuccess: (hd) => sauKhiXong(`Đã thanh lý hợp đồng ${hd.maHopDong}`),
    onError: baoLoi,
  });

  const xoa = useMutation({
    mutationFn: (maHopDong: string) => hopDongService.xoa(maHopDong),
    onSuccess: () => sauKhiXong('Đã xóa bản dự thảo'),
    onError: baoLoi,
  });

  const dangXuLy = taoMoi.isPending || capNhat.isPending || kichHoat.isPending
    || thanhLy.isPending || xoa.isPending;

  return {
    maNguoiThucHien,
    laQuanTriVien,
    data,
    thongKe,
    ungVien,
    isFetching,
    daChon,
    setDaChon,
    taoMoi,
    capNhat,
    kichHoat,
    thanhLy,
    xoa,
    dangXuLy,
  };
}
