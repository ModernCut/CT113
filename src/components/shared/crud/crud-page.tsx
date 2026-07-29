import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import type { DefaultValues, FieldValues } from 'react-hook-form';
import { toast } from 'sonner';
import type { ZodType } from 'zod';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DataTable, type CotBang } from '@/components/shared/data-table';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTableState } from '@/hooks/use-table-state';
import type { ICrudService } from '@/services/contracts';
import { LoiNghiepVu } from '@/types';
import { CrudFormDialog } from './crud-form.dialog';
import type { HanhDongThem, TruongForm } from './crud.types';

interface CrudPageProps<T, TForm extends FieldValues> {
  tieuDe: string;
  moTa?: string;
  /** Dùng trong câu thông báo: "Đã thêm {tenThucThe}". Viết thường. */
  tenThucThe: string;
  service: ICrudService<T>;
  /** Khóa cache của TanStack Query. */
  queryKey: string;
  layKhoa: (row: T) => string;
  /** Nhãn hiển thị trong hộp thoại xác nhận xóa. */
  layNhan: (row: T) => string;
  cot: CotBang<T>[];
  truong: TruongForm[];
  schema: ZodType<TForm>;
  giaTriMacDinh: DefaultValues<TForm>;
  /** Bản ghi → giá trị form khi mở dialog chỉnh sửa. Mặc định dùng nguyên bản ghi. */
  sangForm?: (row: T) => TForm;
  /**
   * Giá trị form → dữ liệu lưu xuống service.
   * Cần khi đơn vị hiển thị khác đơn vị lưu trữ (VD: nhập 30 (%) nhưng lưu 0.3).
   */
  tuForm?: (duLieu: TForm) => Record<string, unknown>;
  placeholderTimKiem?: string;
  /**
   * Bộ lọc bổ sung. Nhận vào chính trạng thái bảng của CrudPage để các Select
   * lọc thật sự tác động lên truy vấn — nếu truyền ReactNode tĩnh với state riêng
   * thì bộ lọc sẽ không có tác dụng.
   */
  boLocThem?: (bang: ReturnType<typeof useTableState>) => ReactNode;
  sapXepMacDinh?: string;
  /** Ẩn nút Thêm/Sửa/Xóa — dùng cho vai trò chỉ được xem. */
  chiXem?: boolean;
  /** Hành động bổ sung trong menu ngữ cảnh của từng dòng. */
  hanhDongThem?: HanhDongThem<T>[];
  /** Nút bổ sung cạnh nút "Thêm mới". */
  hanhDongTrang?: ReactNode;
  onBamDong?: (row: T) => void;
}

/**
 * TRANG CRUD DÙNG CHUNG.
 *
 * Gộp trọn vòng đời một màn hình danh mục: danh sách + tìm kiếm + lọc + sắp xếp
 * + phân trang + thêm + sửa + xóa + xác nhận + thông báo.
 *
 * Lý do tồn tại: hệ thống có hơn 10 màn hình danh mục gần như giống hệt nhau.
 * Viết tay từng màn hình sẽ tạo ra hàng nghìn dòng trùng lặp và mỗi lần sửa
 * hành vi chung lại phải sửa ở 10 nơi. Ở đây mỗi danh mục chỉ còn phần cấu hình.
 */
export function CrudPage<T, TForm extends FieldValues>({
  tieuDe, moTa, tenThucThe, service, queryKey, layKhoa, layNhan,
  cot, truong, schema, giaTriMacDinh, sangForm, tuForm,
  placeholderTimKiem, boLocThem, sapXepMacDinh, chiXem = false,
  hanhDongThem = [], hanhDongTrang, onBamDong,
}: CrudPageProps<T, TForm>) {
  const bang = useTableState({ sapXepTheo: sapXepMacDinh });
  const queryClient = useQueryClient();

  const [moForm, setMoForm] = useState(false);
  const [dangSua, setDangSua] = useState<T | null>(null);
  const [dangXoa, setDangXoa] = useState<T | null>(null);

  const { data, isFetching } = useQuery({
    queryKey: [queryKey, bang.thamSo],
    queryFn: () => service.danhSach(bang.thamSo),
  });

  const lamMoi = () => queryClient.invalidateQueries({ queryKey: [queryKey] });

  const luuMutation = useMutation({
    mutationFn: async (duLieu: TForm) => {
      const payload = (tuForm ? tuForm(duLieu) : duLieu) as never;
      return dangSua ? service.capNhat(layKhoa(dangSua), payload) : service.taoMoi(payload);
    },
    onSuccess: () => {
      lamMoi();
      toast.success(dangSua ? `Đã cập nhật ${tenThucThe}` : `Đã thêm ${tenThucThe} mới`);
      setMoForm(false);
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Có lỗi xảy ra, vui lòng thử lại'),
  });

  const xoaMutation = useMutation({
    mutationFn: (ma: string) => service.xoa(ma),
    onSuccess: () => { lamMoi(); toast.success(`Đã xóa ${tenThucThe}`); },
    onError: (e) => toast.error(
      e instanceof LoiNghiepVu ? e.message : `Không thể xóa ${tenThucThe}`,
      { duration: 6000 },
    ),
  });

  const coMenu = !chiXem || hanhDongThem.length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        tieuDe={tieuDe}
        moTa={moTa}
        hanhDong={
          <>
            {hanhDongTrang}
            {!chiXem && (
              <Button onClick={() => { setDangSua(null); setMoForm(true); }}>
                <Plus /> Thêm mới
              </Button>
            )}
          </>
        }
      />

      <DataTable
        cot={cot}
        duLieu={data?.duLieu ?? []}
        tongSo={data?.tongSo ?? 0}
        layKhoa={layKhoa}
        dangTai={isFetching}
        bang={bang}
        placeholderTimKiem={placeholderTimKiem}
        boLocThem={boLocThem?.(bang)}
        onBamDong={onBamDong}
        tieuDeRong={`Chưa có ${tenThucThe} nào`}
        moTaRong={chiXem ? undefined : 'Bấm “Thêm mới” để tạo bản ghi đầu tiên.'}
        renderHanhDong={coMenu ? (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Thao tác"><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {!chiXem && (
                <DropdownMenuItem onClick={() => { setDangSua(row); setMoForm(true); }}>
                  <Pencil /> Chỉnh sửa
                </DropdownMenuItem>
              )}

              {hanhDongThem.map((hd) => {
                const lyDoChan = hd.voHieuHoa?.(row) ?? null;
                return (
                  <DropdownMenuItem
                    key={hd.nhan}
                    disabled={Boolean(lyDoChan)}
                    title={lyDoChan ?? undefined}
                    className={hd.nguyHiem ? 'text-destructive focus:text-destructive' : undefined}
                    onClick={() => hd.onChon(row)}
                  >
                    {hd.icon} {hd.nhan}
                  </DropdownMenuItem>
                );
              })}

              {!chiXem && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setDangXoa(row)}
                  >
                    <Trash2 /> Xóa
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : undefined}
      />

      <CrudFormDialog<TForm>
        moKhi={moForm}
        onDoiTrangThai={setMoForm}
        tieuDe={dangSua ? `Chỉnh sửa ${tenThucThe}` : `Thêm ${tenThucThe}`}
        moTa={dangSua ? 'Các trường bị khóa là khóa định danh, không thể thay đổi.' : undefined}
        truong={truong}
        schema={schema}
        giaTriMacDinh={giaTriMacDinh}
        giaTriBanDau={dangSua ? (sangForm ? sangForm(dangSua) : (dangSua as unknown as TForm)) : null}
        dangLuu={luuMutation.isPending}
        onLuu={(d) => luuMutation.mutate(d)}
      />

      <ConfirmDialog
        moKhi={Boolean(dangXoa)}
        onDoiTrangThai={(mo) => !mo && setDangXoa(null)}
        tieuDe={`Xóa ${tenThucThe}?`}
        nguyHiem
        nhanXacNhan="Xóa"
        moTa={
          <span>
            Bạn sắp xóa <strong>{dangXoa ? layNhan(dangXoa) : ''}</strong>. Thao tác này không thể hoàn tác.
            <br />
            <span className="text-xs">
              Hệ thống sẽ chặn nếu bản ghi đã phát sinh dữ liệu liên quan (BR-08).
            </span>
          </span>
        }
        onXacNhan={async () => { if (dangXoa) await xoaMutation.mutateAsync(layKhoa(dangXoa)); }}
      />
    </div>
  );
}
