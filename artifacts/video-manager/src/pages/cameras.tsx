import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListCameras, 
  getListCamerasQueryKey,
  useDeleteCamera,
  useListGroups
} from "@workspace/api-client-react";
import { Plus, Search, Upload, Download, Play, Edit, Trash2, Camera as CameraIcon, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { CameraDialog } from "@/components/camera-dialog";

export default function Cameras() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [groupId, setGroupId] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState<any | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cameraPage, isLoading } = useListCameras({
    page,
    pageSize: 20,
    search: search || undefined,
    status: status !== "all" ? status : undefined,
    groupId: groupId !== "all" ? parseInt(groupId) : undefined
  });

  const { data: groups } = useListGroups();
  const deleteMutation = useDeleteCamera();

  const handleDelete = (id: number) => {
    if (confirm("确定要删除该摄像头吗？")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "删除成功" });
          queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
        }
      });
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "online": return "bg-green-500/10 text-green-500 border-green-500/20";
      case "streaming": return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "error": return "bg-red-500/10 text-red-500 border-red-500/20";
      default: return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
  };

  const statusText = (s: string) => {
    switch (s) {
      case "online": return "在线";
      case "streaming": return "推流中";
      case "error": return "异常";
      default: return "离线";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight">摄像头管理</h2>
        <div className="flex gap-2">
          <Button variant="outline"><Upload className="w-4 h-4 mr-2"/> 批量导入</Button>
          <Button variant="outline"><Download className="w-4 h-4 mr-2"/> 导出列表</Button>
          <Button onClick={() => { setSelectedCamera(null); setDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-2"/> 新增摄像头
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-lg border">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="搜索摄像头名称/IP..." 
            className="pl-8" 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={groupId} onValueChange={setGroupId}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="全部分组" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部分组</SelectItem>
            {groups?.map(g => (
              <SelectItem key={g.id} value={g.id.toString()}>{g.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部状态</SelectItem>
            <SelectItem value="online">在线</SelectItem>
            <SelectItem value="offline">离线</SelectItem>
            <SelectItem value="error">异常</SelectItem>
            <SelectItem value="streaming">推流中</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">缩略图</TableHead>
              <TableHead>摄像头名称</TableHead>
              <TableHead>IP地址</TableHead>
              <TableHead>通道号</TableHead>
              <TableHead>所属分组</TableHead>
              <TableHead>策略</TableHead>
              <TableHead>状态</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array(5).fill(0).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-12 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : cameraPage?.items?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center h-32 text-muted-foreground">暂无数据</TableCell>
              </TableRow>
            ) : (
              cameraPage?.items?.map((camera) => (
                <TableRow key={camera.id} className="hover:bg-muted/50 transition-colors">
                  <TableCell>
                    <div className="w-16 h-12 bg-muted rounded flex items-center justify-center">
                      <CameraIcon className="w-4 h-4 text-muted-foreground/50" />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    <Link href={`/cameras/${camera.id}`}>
                      <span className="hover:underline hover:text-primary cursor-pointer">{camera.name}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{camera.ip}</TableCell>
                  <TableCell>{camera.channel}</TableCell>
                  <TableCell>{camera.groupName || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {camera.streamPolicy === "on_demand" ? "按需" : "常驻"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusColor(camera.status)}>
                      <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        camera.status === 'online' ? 'bg-green-500' : 
                        camera.status === 'streaming' ? 'bg-blue-500' : 
                        camera.status === 'error' ? 'bg-red-500' : 'bg-gray-400'
                      }`} />
                      {statusText(camera.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" title="播放">
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="抓图">
                        <CameraIcon className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="启停流">
                        <Power className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="编辑" onClick={() => { setSelectedCamera(camera); setDialogOpen(true); }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" title="删除" onClick={() => handleDelete(camera.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <CameraDialog 
        open={dialogOpen} 
        onOpenChange={setDialogOpen} 
        camera={selectedCamera} 
      />
    </div>
  );
}
