import { type ReactNode } from 'react';
import {
  ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  ChevronsUpDown, Download, Search, Upload, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TUY_CHON_SO_DONG } from '@/config/constants';
import { cn } from '@/lib/utils';
import { dinhDangSo } from '@/lib/format';
import type { useTableState } from '@/hooks/use-table-state';
import { EmptyState } from './empty-state';
import { TableSkeleton } from './table-skeleton';

export interface CotBang<T> {
  /** Khóa cột — trùng tên trường của thực thể nếu muốn sắp xếp được. */
  khoa: string;
  tieuDe: string;
  /** Hàm render ô. Nếu bỏ trống sẽ hiển thị giá trị thô của trường cùng tên khóa. */
  render?: (row: T) => ReactNode;
  /** Cho phép bấm tiêu đề để sắp xếp. */
  sapXep?: boolean;
  className?: string;
  /** Căn phải cho cột số/tiền. */
  canPhai?: boolean;
}

interface DataTableProps<T> {
  cot: CotBang<T>[];
  duLieu: T[];
  tongSo: number;
  /** Hàm lấy khóa duy nhất của mỗi dòng — bắt buộc, tránh dùng index làm key. */
  layKhoa: (row: T) => string;
  dangTai?: boolean;
  /** Trạng thái bảng từ hook useTableState. */
  bang: ReturnType<typeof useTableState>;
  placeholderTimKiem?: string;
  /** Khu vực bộ lọc bổ sung (Select trạng thái, khu, dãy…). */
  boLocThem?: ReactNode;
  /** Hành động khi bấm vào một dòng. */
  onBamDong?: (row: T) => void;
  /** Cột hành động cuối bảng (Sửa/Xóa/Xem). */
  renderHanhDong?: (row: T) => ReactNode;
  hienNutXuatNhap?: boolean;
  onXuatFile?: () => void;
  onNhapFile?: () => void;
  tieuDeRong?: string;
  moTaRong?: string;
}

/**
 * BẢNG DỮ LIỆU DÙNG CHUNG.
 *
 * Gói trọn: tìm kiếm, bộ lọc, sắp xếp, phân trang, skeleton, empty state, xuất/nhập.
 * Mọi màn hình danh sách trong hệ thống đều dùng component này để đảm bảo
 * trải nghiệm nhất quán và không lặp code.
 */
export function DataTable<T>({
  cot, duLieu, tongSo, layKhoa, dangTai = false, bang,
  placeholderTimKiem = 'Tìm kiếm…', boLocThem, onBamDong, renderHanhDong,
  hienNutXuatNhap = false, onXuatFile, onNhapFile,
  tieuDeRong = 'Không có dữ liệu', moTaRong,
}: DataTableProps<T>) {
  const { timKiemRaw, setTimKiem, xoaBoLoc, coBoLocDangDung,
    sapXepTheo, chieuSapXep, doiSapXep, trang, setTrang, soDong, setSoDong } = bang;

  const tongSoTrang = soDong > 0 ? Math.max(1, Math.ceil(tongSo / soDong)) : 1;
  const tuDong = tongSo === 0 ? 0 : (trang - 1) * soDong + 1;
  const denDong = Math.min(trang * soDong, tongSo);
  const soCotHienThi = cot.length + (renderHanhDong ? 1 : 0);

  return (
    <div className="space-y-3">
      {/* ── Thanh công cụ: tìm kiếm + lọc + xuất/nhập ── */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={timKiemRaw}
              onChange={(e) => { setTimKiem(e.target.value); setTrang(1); }}
              placeholder={placeholderTimKiem}
              className="pl-8"
            />
          </div>
          {boLocThem}
          {coBoLocDangDung && (
            <Button variant="ghost" size="sm" onClick={xoaBoLoc}>
              <X /> Xóa lọc
            </Button>
          )}
        </div>

        {hienNutXuatNhap && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onNhapFile}><Upload /> Nhập</Button>
            <Button variant="outline" size="sm" onClick={onXuatFile}><Download /> Xuất</Button>
          </div>
        )}
      </div>

      {/* ── Bảng ── */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {cot.map((c) => {
                const dangSapXep = sapXepTheo === c.khoa;
                return (
                  <TableHead key={c.khoa} className={cn(c.className, c.canPhai && 'text-right')}>
                    {c.sapXep ? (
                      <button
                        type="button"
                        onClick={() => doiSapXep(c.khoa)}
                        className={cn(
                          'inline-flex items-center gap-1 hover:text-foreground transition-colors',
                          dangSapXep && 'text-foreground font-semibold',
                        )}
                      >
                        {c.tieuDe}
                        {dangSapXep
                          ? (chieuSapXep === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)
                          : <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />}
                      </button>
                    ) : c.tieuDe}
                  </TableHead>
                );
              })}
              {renderHanhDong && <TableHead className="w-[1%] text-right">Thao tác</TableHead>}
            </TableRow>
          </TableHeader>

          <TableBody>
            {dangTai ? (
              <TableSkeleton soDong={Math.min(soDong, 8)} soCot={soCotHienThi} />
            ) : duLieu.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={soCotHienThi} className="p-0">
                  <EmptyState
                    tieuDe={coBoLocDangDung ? 'Không tìm thấy kết quả phù hợp' : tieuDeRong}
                    moTa={coBoLocDangDung ? 'Thử điều chỉnh từ khóa hoặc xóa bớt bộ lọc.' : moTaRong}
                    hanhDong={coBoLocDangDung ? <Button variant="outline" size="sm" onClick={xoaBoLoc}>Xóa bộ lọc</Button> : undefined}
                  />
                </TableCell>
              </TableRow>
            ) : (
              duLieu.map((row) => (
                <TableRow
                  key={layKhoa(row)}
                  onClick={onBamDong ? () => onBamDong(row) : undefined}
                  className={cn(onBamDong && 'cursor-pointer')}
                >
                  {cot.map((c) => (
                    <TableCell key={c.khoa} className={cn(c.className, c.canPhai && 'text-right tabular-nums')}>
                      {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.khoa] ?? '—')}
                    </TableCell>
                  ))}
                  {renderHanhDong && (
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      {renderHanhDong(row)}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* ── Phân trang ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {tongSo === 0
            ? 'Không có bản ghi nào'
            : <>Hiển thị <span className="font-medium text-foreground">{dinhDangSo(tuDong)}–{dinhDangSo(denDong)}</span> trên tổng <span className="font-medium text-foreground">{dinhDangSo(tongSo)}</span> bản ghi</>}
        </p>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Số dòng</span>
            <Select value={String(soDong)} onValueChange={(v) => setSoDong(Number(v))}>
              <SelectTrigger className="h-8 w-[72px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TUY_CHON_SO_DONG.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground whitespace-nowrap mr-2">
              Trang {trang}/{tongSoTrang}
            </span>
            <Button variant="outline" size="icon-sm" disabled={trang <= 1} onClick={() => setTrang(1)} aria-label="Trang đầu">
              <ChevronsLeft />
            </Button>
            <Button variant="outline" size="icon-sm" disabled={trang <= 1} onClick={() => setTrang(trang - 1)} aria-label="Trang trước">
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon-sm" disabled={trang >= tongSoTrang} onClick={() => setTrang(trang + 1)} aria-label="Trang sau">
              <ChevronRight />
            </Button>
            <Button variant="outline" size="icon-sm" disabled={trang >= tongSoTrang} onClick={() => setTrang(tongSoTrang)} aria-label="Trang cuối">
              <ChevronsRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
