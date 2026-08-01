import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, DoorOpen, Repeat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { SoDoChonGiuong } from '@/features/dang-ky/components/so-do-chon-giuong';
import { luuTruService } from '@/services';
import type { GiuongChuyenDuoc, LuuTruCoThongTin } from '@/services';
import { cn } from '@/lib/utils';

interface DialogChuyenPhongProps {
  luuTru: LuuTruCoThongTin | null;
  onDong: () => void;
  dangLuu?: boolean;
  onXacNhan: (d: { maGiuongMoi: string; lyDo: string }) => void;
}

/**
 * Hộp thoại chuyển phòng — ba bước trong một màn hình: chọn phòng → chọn giường
 * → nhập lý do.
 *
 * Danh sách phòng và giường do service lọc sẵn theo BR-01 (đúng giới tính phục
 * vụ, phòng đang khai thác), nên hộp thoại này không tự suy luận điều kiện nào.
 */
export function DialogChuyenPhong({
  luuTru, onDong, dangLuu = false, onXacNhan,
}: DialogChuyenPhongProps) {
  /*
   * Không reset state bằng useEffect: trang cha truyền `key` theo mã bản ghi nên
   * mỗi lần mở cho sinh viên khác, component được remount và state tự về giá trị
   * khởi tạo. Reset trong effect sẽ tạo thêm một vòng render thừa và là đúng thứ
   * quy tắc set-state-in-effect cảnh báo.
   */
  const [maPhongMoi, setMaPhongMoi] = useState('');
  const [giuongChon, setGiuongChon] = useState<GiuongChuyenDuoc | null>(null);
  const [lyDo, setLyDo] = useState('');

  const { data: dsPhong = [], isLoading: dangTaiPhong } = useQuery({
    queryKey: ['luuTru', 'phongChuyenDuoc', luuTru?.maXepPhong],
    queryFn: () => luuTruService.phongChuyenDuoc(luuTru!.maXepPhong),
    enabled: Boolean(luuTru),
  });

  const { data: dsGiuong = [], isFetching: dangTaiGiuong } = useQuery({
    queryKey: ['luuTru', 'giuongChuyenDuoc', luuTru?.maXepPhong, maPhongMoi],
    queryFn: () => luuTruService.giuongChuyenDuoc(luuTru!.maXepPhong, maPhongMoi),
    enabled: Boolean(luuTru) && Boolean(maPhongMoi),
  });

  if (!luuTru) return null;

  const phongDangChon = dsPhong.find((p) => p.maPhong === maPhongMoi);
  const sanSang = Boolean(giuongChon) && lyDo.trim().length > 0;

  return (
    <Dialog open onOpenChange={(mo) => !mo && onDong()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-info" /> Chuyển phòng
          </DialogTitle>
          <DialogDescription>
            {luuTru.hoTenSinhVien} · {luuTru.maSinhVien} — chỉ hiện phòng đang khai thác và
            đúng giới tính phục vụ (BR-01).
          </DialogDescription>
        </DialogHeader>

        {/* Chỗ hiện tại → chỗ mới */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
          <span className="flex flex-col">
            <span className="text-xs text-muted-foreground">Đang ở</span>
            <span className="font-medium tabular-nums">{luuTru.maGiuong}</span>
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <span className="flex flex-col">
            <span className="text-xs text-muted-foreground">Chuyển tới</span>
            <span className={cn('font-medium tabular-nums', !giuongChon && 'text-muted-foreground')}>
              {giuongChon?.maGiuong ?? 'Chưa chọn'}
            </span>
          </span>
        </div>

        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label>Bước 1 — Chọn phòng mới</Label>
            <Select
              value={maPhongMoi}
              onValueChange={(v) => { setMaPhongMoi(v); setGiuongChon(null); }}
              disabled={dangTaiPhong}
            >
              <SelectTrigger>
                <SelectValue placeholder={dangTaiPhong ? 'Đang tải…' : 'Chọn phòng còn chỗ'} />
              </SelectTrigger>
              <SelectContent>
                {dsPhong.map((p) => (
                  <SelectItem key={p.maPhong} value={p.maPhong}>
                    {p.maPhong} · {p.tenLoaiPhong} — còn {p.soChoTrong} chỗ
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!dangTaiPhong && dsPhong.length === 0 && (
              <p className="text-xs text-destructive">
                Không còn phòng nào phù hợp để chuyển. Hãy kiểm tra lại quỹ chỗ.
              </p>
            )}
          </div>

          {maPhongMoi && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Bước 2 — Chọn giường</Label>
                {phongDangChon && (
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <DoorOpen className="h-3.5 w-3.5" />
                    {phongDangChon.tenDayNha} · Tầng {phongDangChon.tang}
                    <Badge variant="success">{phongDangChon.soChoTrong} chỗ trống</Badge>
                  </span>
                )}
              </div>
              <SoDoChonGiuong
                giuong={dsGiuong}
                maGiuongDangChon={giuongChon?.maGiuong}
                dangTai={dangTaiGiuong}
                sucChua={dsGiuong.length || 4}
                onChon={setGiuongChon}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="lyDoChuyen">Bước 3 — Lý do chuyển phòng</Label>
            <Textarea
              id="lyDoChuyen"
              rows={3}
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
              placeholder="VD: Sinh viên đề nghị chuyển sang phòng gần lớp học hơn…"
            />
            <p className="text-xs text-muted-foreground">
              Lý do được lưu vào nhật ký kiểm toán và hiện trên timeline lưu trú (BR-09).
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onDong} disabled={dangLuu}>Hủy</Button>
          <Button
            disabled={!sanSang}
            dangTai={dangLuu}
            onClick={() => giuongChon && onXacNhan({ maGiuongMoi: giuongChon.maGiuong, lyDo })}
          >
            <Repeat /> Xác nhận chuyển phòng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
