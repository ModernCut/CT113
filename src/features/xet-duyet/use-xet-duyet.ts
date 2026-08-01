import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/auth.store';
import type { useTableState } from '@/hooks/use-table-state';
import { xetDuyetService } from '@/services';
import type { KetQuaHangLoat } from '@/services';
import { LoiNghiepVu } from '@/types';

/**
 * HOOK XÉT DUYỆT (approvalHook).
 *
 * Gom toàn bộ phần "nói chuyện với tầng dịch vụ" của màn hình xét duyệt: truy
 * vấn, mutation, thông báo, làm mới cache. Trang chỉ còn việc bày dữ liệu và
 * bắt sự kiện — không nơi nào trong component phải biết cache key nào cần xóa
 * sau khi duyệt, hay lỗi nghiệp vụ được bóc ra sao.
 */
export function useXetDuyet(bang: ReturnType<typeof useTableState>) {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const maNguoiXuLy = nguoiDung?.maSo ?? '';
  const queryClient = useQueryClient();

  const [daChon, setDaChon] = useState<string[]>([]);

  /*
   * Duyệt/từ chối làm đổi giường và quỹ chỗ, nên phải xóa cache của cả hai
   * module kia — nếu không, màn hình Phòng vẫn hiện số chỗ cũ cho tới khi tải lại.
   */
  const lamMoi = () => {
    queryClient.invalidateQueries({ queryKey: ['xetDuyet'] });
    queryClient.invalidateQueries({ queryKey: ['dangKy'] });
    queryClient.invalidateQueries({ queryKey: ['phong'] });
    queryClient.invalidateQueries({ queryKey: ['giuong'] });
  };

  const baoLoi = (e: unknown) =>
    toast.error(e instanceof LoiNghiepVu ? e.message : 'Thao tác thất bại, vui lòng thử lại', {
      duration: 9000,
    });

  /** Hàng loạt luôn thành công một phần — báo cáo cả hai vế cho trung thực. */
  const baoKetQuaHangLoat = (kq: KetQuaHangLoat, viec: string) => {
    if (kq.thanhCong.length > 0) {
      toast.success(`Đã ${viec} ${kq.thanhCong.length} hồ sơ`, {
        description: kq.thatBai.length > 0
          ? `${kq.thatBai.length} hồ sơ không xử lý được, xem chi tiết bên dưới.`
          : undefined,
      });
    }
    if (kq.thatBai.length > 0) {
      toast.error(`${kq.thatBai.length} hồ sơ không ${viec} được`, {
        description: kq.thatBai.slice(0, 3).map((t) => `${t.maDon}: ${t.lyDo}`).join('\n'),
        duration: 12_000,
      });
    }
  };

  const { data, isFetching } = useQuery({
    queryKey: ['xetDuyet', 'danhSach', bang.thamSo],
    queryFn: () => xetDuyetService.danhSach(bang.thamSo),
  });

  const { data: thongKe } = useQuery({
    queryKey: ['xetDuyet', 'thongKe'],
    queryFn: () => xetDuyetService.thongKe(),
  });

  const sauKhiXuLy = (thongBao: string) => {
    lamMoi();
    setDaChon([]);
    toast.success(thongBao);
  };

  const duyet = useMutation({
    mutationFn: (maDon: string) => xetDuyetService.duyet({ maDon, maNguoiXuLy }),
    onSuccess: (don) => sauKhiXuLy(`Đã duyệt hồ sơ ${don.maDon}`),
    onError: baoLoi,
  });

  const tuChoi = useMutation({
    mutationFn: ({ maDon, lyDo }: { maDon: string; lyDo: string }) =>
      xetDuyetService.tuChoi({ maDon, maNguoiXuLy, lyDo }),
    onSuccess: (don) => sauKhiXuLy(`Đã từ chối hồ sơ ${don.maDon}`),
    onError: baoLoi,
  });

  const yeuCauBoSung = useMutation({
    mutationFn: (t: { maDon: string; noiDung: string; hanBoSung: string }) =>
      xetDuyetService.yeuCauBoSung({ ...t, maNguoiXuLy }),
    onSuccess: (don) => sauKhiXuLy(`Đã gửi yêu cầu bổ sung cho hồ sơ ${don.maDon}`),
    onError: baoLoi,
  });

  const duyetHangLoat = useMutation({
    mutationFn: (dsMaDon: string[]) => xetDuyetService.duyetHangLoat(dsMaDon, maNguoiXuLy),
    onSuccess: (kq) => { lamMoi(); setDaChon([]); baoKetQuaHangLoat(kq, 'duyệt'); },
    onError: baoLoi,
  });

  const tuChoiHangLoat = useMutation({
    mutationFn: ({ dsMaDon, lyDo }: { dsMaDon: string[]; lyDo: string }) =>
      xetDuyetService.tuChoiHangLoat(dsMaDon, maNguoiXuLy, lyDo),
    onSuccess: (kq) => { lamMoi(); setDaChon([]); baoKetQuaHangLoat(kq, 'từ chối'); },
    onError: baoLoi,
  });

  const dangXuLy = duyet.isPending || tuChoi.isPending || yeuCauBoSung.isPending
    || duyetHangLoat.isPending || tuChoiHangLoat.isPending;

  return {
    maNguoiXuLy,
    data,
    thongKe,
    isFetching,
    daChon,
    setDaChon,
    duyet,
    tuChoi,
    yeuCauBoSung,
    duyetHangLoat,
    tuChoiHangLoat,
    dangXuLy,
  };
}
