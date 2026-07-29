import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, FileUp, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { docCsv, docFileThanhChuoi, taiFileXuong } from '@/lib/csv';
import { lopService, nhomUuTienService, sinhVienService } from '@/services';
import type { SinhVien } from '@/types';
import { sinhVienSchema } from './sinh-vien.schema';

interface DongNhap {
  dong: number;
  duLieu: Partial<SinhVien>;
  loi: string[];
}

const TIEU_DE_CSV = [
  'maSo', 'hoTen', 'cccd', 'soDienThoai', 'email', 'ngaySinh',
  'gioiTinh', 'diaChi', 'maLop', 'trangThaiHocVu', 'maNhomUuTien', 'diemRenLuyen',
] as const;

/**
 * NHẬP SINH VIÊN TỪ CSV.
 *
 * Quy trình 2 bước có chủ đích: đọc file → HIỂN THỊ KẾT QUẢ KIỂM TRA → mới cho phép ghi.
 * Không bao giờ ghi thẳng dữ liệu chưa được người dùng xem qua, vì một file sai
 * định dạng có thể làm hỏng hàng trăm bản ghi.
 */
export function ImportSinhVienDialog({ moKhi, onDoiTrangThai }: {
  moKhi: boolean; onDoiTrangThai: (mo: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [ketQua, setKetQua] = useState<DongNhap[] | null>(null);
  const [tenFile, setTenFile] = useState('');

  const { data: dsLop = [] } = useQuery({ queryKey: ['lop', 'all'], queryFn: () => lopService.tatCa() });
  const { data: dsNhom = [] } = useQuery({ queryKey: ['nhomUuTien', 'all'], queryFn: () => nhomUuTienService.tatCa() });

  const dong = ketQua ?? [];
  const hopLe = dong.filter((d) => d.loi.length === 0);
  const loi = dong.filter((d) => d.loi.length > 0);

  const taiFileMau = () => {
    const mau = [
      TIEU_DE_CSV.join(','),
      'B26000001,Nguyễn Văn An,012345678901,0912345678,b26000001@student.edu.vn,2008-05-12,NAM,"Số 1, Cần Thơ",' +
        `${dsLop[0]?.maSo ?? 'KTPM261'},DANG_HOC,,85`,
    ].join('\r\n');
    taiFileXuong('﻿' + mau, 'mau-nhap-sinh-vien.csv');
  };

  const chonFile = async (file: File) => {
    setTenFile(file.name);
    try {
      const banGhi = docCsv(await docFileThanhChuoi(file));
      if (banGhi.length === 0) {
        toast.error('File không có dữ liệu hoặc sai định dạng CSV');
        return;
      }

      const daCo = new Set((await sinhVienService.tatCa()).map((s) => s.maSo));
      const trongFile = new Set<string>();

      setKetQua(banGhi.map((r, i) => {
        const loiDong: string[] = [];
        const parsed = sinhVienSchema.safeParse({ ...r, diemRenLuyen: r.diemRenLuyen || 0 });
        if (!parsed.success) {
          for (const e of parsed.error.errors) loiDong.push(`${e.path.join('.')}: ${e.message}`);
        }
        if (r.maSo && daCo.has(r.maSo)) loiDong.push('MSSV đã tồn tại trong hệ thống');
        if (r.maSo && trongFile.has(r.maSo)) loiDong.push('MSSV bị trùng trong chính file này');
        if (r.maSo) trongFile.add(r.maSo);
        if (r.maLop && !dsLop.some((l) => l.maSo === r.maLop)) loiDong.push(`Mã lớp "${r.maLop}" không tồn tại`);
        if (r.maNhomUuTien && !dsNhom.some((n) => n.maSo === r.maNhomUuTien)) {
          loiDong.push(`Nhóm ưu tiên "${r.maNhomUuTien}" không tồn tại`);
        }
        return { dong: i + 2, duLieu: r as Partial<SinhVien>, loi: loiDong };
      }));
    } catch {
      toast.error('Không đọc được file. Hãy đảm bảo file được lưu ở định dạng CSV UTF-8.');
    }
  };

  const ghiMutation = useMutation({
    mutationFn: async () => {
      let dem = 0;
      for (const d of hopLe) {
        await sinhVienService.taoMoi({
          ...(d.duLieu as SinhVien),
          email: d.duLieu.email || undefined,
          maNhomUuTien: d.duLieu.maNhomUuTien || undefined,
          diemRenLuyen: Number(d.duLieu.diemRenLuyen ?? 0),
        });
        dem++;
      }
      return dem;
    },
    onSuccess: (dem) => {
      queryClient.invalidateQueries({ queryKey: ['sinhVien'] });
      toast.success(`Đã nhập thành công ${dem} sinh viên`);
      dong_lai();
    },
    onError: () => toast.error('Có lỗi khi ghi dữ liệu'),
  });

  const dong_lai = () => {
    setKetQua(null);
    setTenFile('');
    if (inputRef.current) inputRef.current.value = '';
    onDoiTrangThai(false);
  };

  return (
    <Dialog open={moKhi} onOpenChange={(m) => (m ? onDoiTrangThai(true) : dong_lai())}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Nhập sinh viên từ file CSV</DialogTitle>
          <DialogDescription>
            File phải có dòng tiêu đề đúng tên cột và được lưu ở định dạng CSV UTF-8.
          </DialogDescription>
        </DialogHeader>

        {!ketQua ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed p-10 transition-colors hover:border-primary hover:bg-accent"
            >
              <FileUp className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm font-medium">Bấm để chọn file CSV</span>
              <span className="text-xs text-muted-foreground">Hoặc kéo thả file vào đây</span>
            </button>
            <input
              ref={inputRef} type="file" accept=".csv,text/csv" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void chonFile(f); }}
            />

            <div className="rounded-lg border bg-muted/40 p-3 text-xs space-y-2">
              <p className="font-medium">Các cột bắt buộc theo đúng thứ tự:</p>
              <code className="block break-all text-[11px]">{TIEU_DE_CSV.join(', ')}</code>
              <Button variant="outline" size="sm" onClick={taiFileMau}>Tải file CSV mẫu</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted-foreground">{tenFile}</span>
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3 w-3" /> {hopLe.length} dòng hợp lệ
              </Badge>
              {loi.length > 0 && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3 w-3" /> {loi.length} dòng có lỗi
                </Badge>
              )}
            </div>

            <div className="max-h-[340px] overflow-auto rounded-lg border">
              <Table>
                <TableHeader className="sticky top-0">
                  <TableRow>
                    <TableHead className="w-16">Dòng</TableHead>
                    <TableHead>MSSV</TableHead>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Kết quả kiểm tra</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dong.map((d) => (
                    <TableRow key={d.dong} className={d.loi.length ? 'bg-destructive/5' : undefined}>
                      <TableCell className="tabular-nums text-muted-foreground">{d.dong}</TableCell>
                      <TableCell className="font-medium tabular-nums">{d.duLieu.maSo || '—'}</TableCell>
                      <TableCell>{d.duLieu.hoTen || '—'}</TableCell>
                      <TableCell>
                        {d.loi.length === 0
                          ? <span className="text-success text-xs">Hợp lệ</span>
                          : <ul className="space-y-0.5 text-xs text-destructive">
                              {d.loi.map((l, i) => <li key={i}>• {l}</li>)}
                            </ul>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {loi.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Chỉ {hopLe.length} dòng hợp lệ được ghi vào hệ thống. Các dòng có lỗi sẽ bị bỏ qua.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={dong_lai}>Hủy</Button>
          {ketQua && (
            <>
              <Button variant="outline" onClick={() => setKetQua(null)}>Chọn file khác</Button>
              <Button
                onClick={() => ghiMutation.mutate()}
                disabled={hopLe.length === 0}
                dangTai={ghiMutation.isPending}
              >
                <Upload /> Nhập {hopLe.length} sinh viên
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
