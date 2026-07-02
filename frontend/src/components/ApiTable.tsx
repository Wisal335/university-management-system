import { useEffect, useState, type ReactNode } from "react";
import { api, showError } from "@/lib/api";
import { LoadingRows, EmptyState } from "@/components/DataState";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

interface Col<T> {
  header: string;
  cell: (row: T) => ReactNode;
}

export function ApiTable<T>({
  url,
  columns,
  empty = "No records found",
  reloadKey,
}: {
  url: string;
  columns: Col<T>[];
  empty?: string;
  reloadKey?: unknown;
}) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api
      .get(url)
      .then((r) => {
        if (!mounted) return;
        const data = r.data;
        setRows(Array.isArray(data) ? data : data?.items ?? []);
      })
      .catch((e) => {
        showError(e);
        setRows([]);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [url, reloadKey]);

  if (loading) return <LoadingRows />;
  if (!rows || rows.length === 0) return <EmptyState message={empty} />;

  return (
    <div className="rounded-xl border bg-card/50 backdrop-blur overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.header}>{c.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r, i) => (
            <TableRow key={i}>
              {columns.map((c) => (
                <TableCell key={c.header}>{c.cell(r)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
