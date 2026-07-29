import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send, Wrench } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { MUC_DO_SU_CO_META, MucDoSuCo, toOptions } from '@/config/enums';
import { useAuth } from '@/features/auth/auth.store';
import { dinhDangTien } from '@/lib/format';
import { loaiThietBiService, phongService, thietBiService, yeuCauSuaChuaService } from '@/services';
import { LoiNghiepVu } from '@/types';

const KHONG_LIEN_QUAN_TB = '__KHONG__';

const schema = z.object({
  maPhong: z.string().min(1, 'Vui lòng chọn phòng xảy ra sự cố'),
  maThietBi: z.string(),
  mucDo: z.nativeEnum(MucDoSuCo),
  moTaSuCo: z.string()
    .min(20, 'Mô tả phải có ít nhất 20 ký tự để nhân viên nắm rõ sự cố')
    .max(1000, 'Mô tả tối đa 1000 ký tự'),
});
type FormData = z.infer<typeof schema>;

export function TaoYeuCauSuaChuaPage() {
  const nguoiDung = useAuth((s) => s.nguoiDung);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [maPhongDaChon, setMaPhongDaChon] = useState('');

  const { data: dsPhong = [] } = useQuery({ queryKey: ['phong', 'all'], queryFn: () => phongService.tatCa() });
  const { data: dsLoai = [] } = useQuery({ queryKey: ['loaiThietBi', 'all'], queryFn: () => loaiThietBiService.tatCa() });
  const { data: tbCuaPhong = [] } = useQuery({
    queryKey: ['thietBi', 'theoPhong', maPhongDaChon],
    queryFn: () => thietBiService.theoPhong(maPhongDaChon),
    enabled: Boolean(maPhongDaChon),
  });

  const loaiTheoMa = useMemo(() => Object.fromEntries(dsLoai.map((l) => [l.maSo, l])), [dsLoai]);

  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { maPhong: '', maThietBi: KHONG_LIEN_QUAN_TB, mucDo: 'TRUNG_BINH', moTaSuCo: '' },
  });
  const moTa = watch('moTaSuCo') ?? '';

  const mutation = useMutation({
    mutationFn: (d: FormData) => yeuCauSuaChuaService.taoMoi({
      maSo: '',
      maSinhVienBao: nguoiDung?.maSinhVien ?? '',
      maPhong: d.maPhong,
      maThietBi: d.maThietBi === KHONG_LIEN_QUAN_TB ? undefined : d.maThietBi,
      moTaSuCo: d.moTaSuCo,
      mucDo: d.mucDo,
      trangThai: 'MOI_TAO',
      ngayYeuCau: new Date().toISOString(),
    }),
    onSuccess: (yc) => {
      queryClient.invalidateQueries({ queryKey: ['yeuCauSuaChua'] });
      queryClient.invalidateQueries({ queryKey: ['thietBi'] });
      toast.success(`Đã gửi yêu cầu ${yc.maSo}`, {
        description: 'Ban quản lý sẽ tiếp nhận và phản hồi trong thời gian sớm nhất.',
      });
      navigate('/sua-chua/cua-toi');
    },
    onError: (e) => toast.error(e instanceof LoiNghiepVu ? e.message : 'Không gửi được yêu cầu'),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        tieuDe="Gửi yêu cầu sửa chữa"
        moTa="Báo sự cố về cơ sở vật chất hoặc thiết bị trong phòng"
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Wrench className="h-4 w-4" /> Thông tin sự cố</CardTitle>
          <CardDescription>Mô tả càng cụ thể, nhân viên kỹ thuật càng xử lý nhanh.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Phòng xảy ra sự cố</Label>
                <Controller
                  name="maPhong" control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => { field.onChange(v); setMaPhongDaChon(v); }}
                    >
                      <SelectTrigger><SelectValue placeholder="Chọn phòng" /></SelectTrigger>
                      <SelectContent>
                        {dsPhong.filter((p) => p.tinhTrang !== 'NGUNG_KHAI_THAC').slice(0, 250).map((p) => (
                          <SelectItem key={p.maSo} value={p.maSo}>{p.maSo} — {p.ten}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.maPhong && <p className="text-xs text-destructive">{errors.maPhong.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label>Mức độ</Label>
                <Controller
                  name="mucDo" control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {toOptions(MUC_DO_SU_CO_META).map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-xs text-muted-foreground">Chọn “Khẩn cấp” nếu sự cố gây mất an toàn</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Thiết bị liên quan</Label>
              <Controller
                name="maThietBi" control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={!maPhongDaChon}>
                    <SelectTrigger>
                      <SelectValue placeholder={maPhongDaChon ? 'Chọn thiết bị' : 'Chọn phòng trước'} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={KHONG_LIEN_QUAN_TB}>Không liên quan thiết bị cụ thể</SelectItem>
                      {tbCuaPhong.filter((t) => t.tinhTrang !== 'DA_THANH_LY').map((t) => (
                        <SelectItem key={t.maSo} value={t.maSo}>
                          {t.maSo} — {loaiTheoMa[t.maLoaiThietBi]?.ten ?? t.maLoaiThietBi}
                          {loaiTheoMa[t.maLoaiThietBi] && ` (${dinhDangTien(loaiTheoMa[t.maLoaiThietBi].giaTri)})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <p className="text-xs text-muted-foreground">
                Sự cố như thấm trần, tắc cống, hỏng khóa thì chọn “Không liên quan thiết bị cụ thể”.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <Label>Mô tả sự cố</Label>
                <span className={`text-xs ${moTa.length < 20 ? 'text-muted-foreground' : 'text-success'}`}>
                  {moTa.length}/1000 ký tự
                </span>
              </div>
              <Textarea
                {...register('moTaSuCo')}
                rows={5}
                placeholder="VD: Quạt trần trong phòng kêu to và rung mạnh khi bật số 2 trở lên, đã xảy ra 3 ngày nay…"
              />
              {errors.moTaSuCo && <p className="text-xs text-destructive">{errors.moTaSuCo.message}</p>}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/sua-chua/cua-toi')}>
                Xem yêu cầu của tôi
              </Button>
              <Button type="submit" dangTai={mutation.isPending}><Send /> Gửi yêu cầu</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
