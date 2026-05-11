import { useState } from "react";
import { useListStreams, useStopStream, useKickStreamViewers, getListStreamsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Activity, Power, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function Streams() {
  const [search, setSearch] = useState("");
  const { data: streams, isLoading } = useListStreams({ search: search || undefined });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const stopMutation = useStopStream();
  const kickMutation = useKickStreamViewers();

  const handleStop = (id: number) => {
    if (confirm("确定要停止该流吗？断开后将无法继续观看。")) {
      stopMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "停止成功" });
          queryClient.invalidateQueries({ queryKey: getListStreamsQueryKey() });
        }
      });
    }
  };

  const handleKick = (id: number) => {
    if (confirm("确定要踢出所有观看者吗？")) {
      kickMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "踢出成功" });
          queryClient.invalidateQueries({ queryKey: getListStreamsQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">流管理</h2>
      </div>

      <div className="flex gap-4 bg-card p-4 rounded-lg border">
        <Input 
          placeholder="搜索流标识..." 
          className="max-w-sm" 
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>流标识</TableHead>
              <TableHead>关联摄像头</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>编码</TableHead>
              <TableHead>分辨率/码率/FPS</TableHead>
              <TableHead>在线人数</TableHead>
              <TableHead>持续时长</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array(3).fill(0).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : streams?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center h-32 text-muted-foreground">无活跃流</TableCell>
              </TableRow>
            ) : (
              streams?.map((stream) => (
                <TableRow key={stream.id}>
                  <TableCell className="font-mono text-sm">{stream.app}/{stream.streamId}</TableCell>
                  <TableCell>{stream.cameraName || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={stream.status === 'pushing' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 'bg-green-500/10 text-green-500 border-green-500/20'}>
                      <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${stream.status === 'pushing' ? 'bg-blue-500' : 'bg-green-500'}`} />
                      {stream.status === 'pushing' ? '推流中' : '拉流中'}
                    </Badge>
                  </TableCell>
                  <TableCell>{stream.codec || "-"}</TableCell>
                  <TableCell className="font-mono text-sm">
                    {stream.resolution || "-"} / {stream.bitrate ? `${stream.bitrate}kbps` : "-"} / {stream.fps || "-"}
                  </TableCell>
                  <TableCell>{stream.viewers || 0}</TableCell>
                  <TableCell>{stream.durationSeconds ? `${Math.floor(stream.durationSeconds/60)}分${stream.durationSeconds%60}秒` : "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" title="踢人" onClick={() => handleKick(stream.id)}>
                        <Users className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="停止" onClick={() => handleStop(stream.id)}>
                        <Power className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
