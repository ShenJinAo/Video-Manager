import { useParams, Link } from "wouter";
import { useGetCamera, getGetCameraQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Video, Activity, Image as ImageIcon, History } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function CameraDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");

  const { data: camera, isLoading } = useGetCamera(id, {
    query: { queryKey: getGetCameraQueryKey(id), enabled: !!id }
  });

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

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48"/><Skeleton className="h-[300px] w-full"/></div>;
  }

  if (!camera) return <div>未找到摄像头</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/cameras">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4"/></Button>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight">{camera.name}</h2>
        <Badge variant="outline" className={statusColor(camera.status)}>
          {statusText(camera.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 bg-card">
          <CardHeader>
            <CardTitle className="text-lg">基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">IP地址</span>
              <span className="col-span-2 font-mono">{camera.ip}:{camera.port}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">所属分组</span>
              <span className="col-span-2">{camera.groupName || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">拉流策略</span>
              <span className="col-span-2">{camera.streamPolicy === "on_demand" ? "按需拉流" : "常驻拉流"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">安装位置</span>
              <span className="col-span-2">{camera.location || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">设备品牌</span>
              <span className="col-span-2">{camera.brand || "-"}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-muted-foreground">上次在线</span>
              <span className="col-span-2">{camera.lastOnlineAt ? new Date(camera.lastOnlineAt).toLocaleString() : "-"}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-black overflow-hidden flex flex-col">
          <div className="flex-1 flex items-center justify-center min-h-[300px]">
            <Video className="w-16 h-16 text-muted-foreground/30" />
          </div>
          <div className="bg-black/80 text-white p-3 border-t border-white/10 flex justify-between items-center">
            <span>实时画面</span>
            <Button size="sm" variant="secondary">停止拉流</Button>
          </div>
        </Card>
      </div>

      <Tabs defaultValue="stream" className="w-full">
        <TabsList>
          <TabsTrigger value="stream"><Activity className="w-4 h-4 mr-2"/> 流信息</TabsTrigger>
          <TabsTrigger value="snapshots"><ImageIcon className="w-4 h-4 mr-2"/> 抓图记录</TabsTrigger>
          <TabsTrigger value="logs"><History className="w-4 h-4 mr-2"/> 操作记录</TabsTrigger>
        </TabsList>
        <TabsContent value="stream" className="pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardContent className="pt-6"><div className="text-muted-foreground mb-2">视频编码</div><div className="text-xl font-mono">H.264</div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="text-muted-foreground mb-2">分辨率</div><div className="text-xl font-mono">1920x1080</div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="text-muted-foreground mb-2">码率</div><div className="text-xl font-mono">2048 kbps</div></CardContent></Card>
            <Card><CardContent className="pt-6"><div className="text-muted-foreground mb-2">帧率</div><div className="text-xl font-mono">25 FPS</div></CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="snapshots" className="pt-4">
          <div className="text-center p-8 text-muted-foreground border rounded-lg border-dashed">
            暂无抓图记录
          </div>
        </TabsContent>
        <TabsContent value="logs" className="pt-4">
          <div className="text-center p-8 text-muted-foreground border rounded-lg border-dashed">
            暂无操作记录
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
