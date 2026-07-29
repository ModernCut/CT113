import { useCallback, useMemo, useState } from 'react';
import { SO_DONG_MAC_DINH } from '@/config/constants';
import type { ThamSoTruyVan } from '@/types';
import { useDebounce } from './use-debounce';

export interface TrangThaiBang {
  timKiem: string;
  boLoc: Record<string, string>;
  sapXepTheo?: string;
  chieuSapXep: 'asc' | 'desc';
  trang: number;
  soDong: number;
}

/**
 * Quản lý toàn bộ trạng thái của một bảng dữ liệu: tìm kiếm, lọc, sắp xếp, phân trang.
 *
 * Thiết kế theo hướng "server-side": state được đóng gói thành ThamSoTruyVan rồi
 * truyền xuống service. Nhờ vậy khi thay mock bằng API thật, component KHÔNG đổi.
 */
export function useTableState(macDinh?: Partial<TrangThaiBang>) {
  const [timKiemRaw, setTimKiem] = useState(macDinh?.timKiem ?? '');
  const [boLoc, setBoLocState] = useState<Record<string, string>>(macDinh?.boLoc ?? {});
  const [sapXepTheo, setSapXepTheo] = useState<string | undefined>(macDinh?.sapXepTheo);
  const [chieuSapXep, setChieuSapXep] = useState<'asc' | 'desc'>(macDinh?.chieuSapXep ?? 'asc');
  const [trang, setTrang] = useState(macDinh?.trang ?? 1);
  const [soDong, setSoDongState] = useState(macDinh?.soDong ?? SO_DONG_MAC_DINH);

  const timKiem = useDebounce(timKiemRaw);

  /** Đổi bộ lọc -> luôn quay về trang 1, nếu không người dùng sẽ thấy bảng rỗng. */
  const setBoLoc = useCallback((khoa: string, giaTri: string) => {
    setBoLocState((cu) => ({ ...cu, [khoa]: giaTri }));
    setTrang(1);
  }, []);

  const xoaBoLoc = useCallback(() => {
    setBoLocState({});
    setTimKiem('');
    setTrang(1);
  }, []);

  const setSoDong = useCallback((n: number) => {
    setSoDongState(n);
    setTrang(1);
  }, []);

  /** Bấm lần 1: asc, lần 2: desc, lần 3: bỏ sắp xếp. */
  const doiSapXep = useCallback((truong: string) => {
    setSapXepTheo((cu) => {
      if (cu !== truong) { setChieuSapXep('asc'); return truong; }
      let ketQua: string | undefined = truong;
      setChieuSapXep((huong) => {
        if (huong === 'asc') return 'desc';
        ketQua = undefined;
        return 'asc';
      });
      return ketQua;
    });
  }, []);

  const thamSo: ThamSoTruyVan = useMemo(
    () => ({ timKiem, boLoc, sapXepTheo, chieuSapXep, trang, soDong }),
    [timKiem, boLoc, sapXepTheo, chieuSapXep, trang, soDong],
  );

  const coBoLocDangDung = useMemo(
    () => Boolean(timKiemRaw) || Object.values(boLoc).some((v) => v && v !== 'ALL'),
    [timKiemRaw, boLoc],
  );

  return {
    timKiemRaw, setTimKiem,
    boLoc, setBoLoc, xoaBoLoc, coBoLocDangDung,
    sapXepTheo, chieuSapXep, doiSapXep,
    trang, setTrang,
    soDong, setSoDong,
    thamSo,
  };
}
