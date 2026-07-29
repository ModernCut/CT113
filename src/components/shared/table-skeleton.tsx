import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableRow } from '@/components/ui/table';

interface TableSkeletonProps {
  soDong?: number;
  soCot: number;
}

/** Khung xương khi đang tải dữ liệu bảng — giữ nguyên layout, tránh giật trang. */
export function TableSkeleton({ soDong = 8, soCot }: TableSkeletonProps) {
  return (
    <>
      {Array.from({ length: soDong }).map((_, i) => (
        <TableRow key={i}>
          {Array.from({ length: soCot }).map((__, j) => (
            <TableCell key={j}>
              <Skeleton className="h-4" style={{ width: `${55 + ((i * 7 + j * 13) % 40)}%` }} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
