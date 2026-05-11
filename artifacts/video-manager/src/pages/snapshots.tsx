import { useState } from "react";
import { useListSnapshots, useDeleteSnapshot, getListSnapshotsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Trash2, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Snapshots() {
  const [page, setPage] = useState(1);
  const [type, setType] = useState("all");
  const { data: snapshotPage, isLoading } = useListSnapshots({ 
    page, 
    pageSize: 20,
    type: type !== "all" ? type : undefined
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteSnapshot();

  const handleDelete = (id: number) => {
    if (confirm("确定要删除该抓图吗？")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "删除成功" });
          queryClient.invalidateQueries({ queryKey: getListSnapshotsQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">抓图记录</h2>
        <Button variant="destructive" disabled><Trash2 className="w-4 h-4 mr-2"/> 批量删除</Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-lg border">
        <Select>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="全部摄像头" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部摄像头</SelectItem>
            {/* Populated from cameras */}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="全部类型" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部类型</SelectItem>
            <SelectItem value="auto">自动抓图</SelectItem>
            <SelectItem value="manual">手动抓图</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {isLoading ? (
          Array(10).fill(0).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-40 w-full rounded-none" />
              <CardContent className="p-3 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))
        ) : snapshotPage?.items?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card rounded-lg border border-dashed">
            暂无抓图记录
          </div>
        ) : (
          snapshotPage?.items?.map(snapshot => (
            <Card key={snapshot.id} className="overflow-hidden group bg-card">
              <div className="relative aspect-video bg-muted flex items-center justify-center">
                {snapshot.imageUrl ? (
                  <img src={snapshot.imageUrl} alt={snapshot.cameraName} className="object-cover w-full h-full" />
                ) : (
                  <ImageIcon className="w-10 h-10 text-muted-foreground/30" />
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button size="icon" variant="secondary"><Download className="w-4 h-4" /></Button>
                  <Button size="icon" variant="destructive" onClick={() => handleDelete(snapshot.id)}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
              <CardContent className="p-3">
                <div className="font-medium text-sm truncate" title={snapshot.cameraName}>{snapshot.cameraName}</div>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-xs text-muted-foreground">{new Date(snapshot.createdAt).toLocaleString()}</span>
                  <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded text-secondary-foreground">{snapshot.type === 'auto' ? '自动' : '手动'}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
