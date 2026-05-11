import { useState } from "react";
import { useListCameras, useGetCameraStreamUrls, getGetCameraStreamUrlsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Link2,
  Copy,
  Check,
  RefreshCw,
  Wifi,
  WifiOff,
  Code2,
  Play,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const protocols = [
  {
    key: "hls" as const,
    label: "HLS",
    badge: "推荐",
    badgeColor: "bg-green-500/10 text-green-400 border-green-500/20",
    desc: "HTTP Live Streaming，兼容性最好，支持所有现代浏览器和移动端",
    icon: "📱",
  },
  {
    key: "httpFlv" as const,
    label: "HTTP-FLV",
    badge: "低延迟",
    badgeColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    desc: "基于HTTP的FLV流，延迟低，适合需要快速响应的场景",
    icon: "⚡",
  },
  {
    key: "webrtc" as const,
    label: "WebRTC",
    badge: "超低延迟",
    badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    desc: "网页实时通信，延迟极低（<1s），适合实时互动场景",
    icon: "🎥",
  },
  {
    key: "rtmp" as const,
    label: "RTMP",
    badge: "推流",
    badgeColor: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    desc: "实时消息传输协议，常用于推流到直播平台",
    icon: "📡",
  },
  {
    key: "rtsp" as const,
    label: "RTSP",
    badge: "原始流",
    badgeColor: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    desc: "实时流传输协议，支持VLC等播放器直接播放",
    icon: "🖥️",
  },
  {
    key: "ts" as const,
    label: "TS分片",
    badge: "HLS备选",
    badgeColor: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    desc: "MPEG-TS格式的HLS分片地址，用于直接获取TS视频片段",
    icon: "🗂️",
  },
];

type UrlKeys = "hls" | "httpFlv" | "webrtc" | "rtmp" | "rtsp" | "ts";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: "已复制到剪贴板" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "复制失败", variant: "destructive" });
    }
  };

  return (
    <Button
      size="icon"
      variant="ghost"
      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
      onClick={handleCopy}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
    </Button>
  );
}

function UrlRow({ label, url }: { label: string; url: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-muted/40 border border-border/50 px-3 py-2">
      <span className="w-24 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <code className="flex-1 truncate text-xs text-foreground font-mono">{url}</code>
      <CopyButton text={url} />
    </div>
  );
}

export default function StreamUrls() {
  const [selectedCameraId, setSelectedCameraId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: camerasData, isLoading: camerasLoading } = useListCameras({ pageSize: 200, page: 1 });
  const cameras = camerasData?.items ?? [];

  const { data: urls, isLoading: urlsLoading, isFetching } = useGetCameraStreamUrls(
    selectedCameraId ?? 0,
    {
      query: {
        queryKey: getGetCameraStreamUrlsQueryKey(selectedCameraId ?? 0),
        enabled: !!selectedCameraId,
      },
    }
  );

  const handleRefresh = () => {
    if (selectedCameraId) {
      queryClient.invalidateQueries({ queryKey: getGetCameraStreamUrlsQueryKey(selectedCameraId) });
    }
  };

  const hlsEmbedCode = urls
    ? `<!-- 引入 hls.js -->
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>

<video id="video" controls autoplay muted style="width:100%;max-width:1280px;"></video>
<script>
  var video = document.getElementById('video');
  var src = '${urls.hls}';
  if (Hls.isSupported()) {
    var hls = new Hls();
    hls.loadSource(src);
    hls.attachMedia(video);
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = src;
  }
</script>`
    : "";

  const flvEmbedCode = urls
    ? `<!-- 引入 flv.js -->
<script src="https://cdn.jsdelivr.net/npm/flv.js@latest/dist/flv.min.js"></script>

<video id="videoElement" controls autoplay muted style="width:100%;max-width:1280px;"></video>
<script>
  if (flvjs.isSupported()) {
    var player = flvjs.createPlayer({
      type: 'flv',
      url: '${urls.httpFlv}'
    });
    player.attachMediaElement(document.getElementById('videoElement'));
    player.load();
    player.play();
  }
</script>`
    : "";

  const iframeEmbedCode = urls
    ? `<iframe
  src="${urls.hls}"
  width="1280"
  height="720"
  frameborder="0"
  allowfullscreen
  allow="autoplay; fullscreen">
</iframe>`
    : "";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">播放地址获取</h2>
        <p className="text-muted-foreground">获取摄像头转码后的各协议播放地址，可嵌入第三方平台</p>
      </div>

      {/* Camera Selector */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Link2 className="h-4 w-4 text-primary" />
            选择摄像头
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Select
              value={selectedCameraId?.toString() ?? ""}
              onValueChange={(val) => setSelectedCameraId(parseInt(val))}
            >
              <SelectTrigger className="w-[320px]">
                <SelectValue placeholder={camerasLoading ? "加载中..." : "请选择摄像头"} />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {cameras.map((cam) => (
                  <SelectItem key={cam.id} value={cam.id.toString()}>
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-block h-1.5 w-1.5 rounded-full",
                          cam.status === "online" || cam.status === "streaming"
                            ? "bg-green-500"
                            : cam.status === "error"
                            ? "bg-red-500"
                            : "bg-gray-400"
                        )}
                      />
                      <span>{cam.name}</span>
                      {cam.ip && (
                        <span className="text-xs text-muted-foreground">{cam.ip}</span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedCameraId && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isFetching}
                className="gap-2"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
                刷新
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {selectedCameraId && urlsLoading && (
        <div className="space-y-3">
          {Array(3).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      )}

      {/* URLs */}
      {urls && !urlsLoading && (
        <>
          {/* Status Banner */}
          <div className={cn(
            "flex items-center gap-3 rounded-lg border px-4 py-3",
            urls.isStreaming
              ? "border-green-500/20 bg-green-500/5"
              : "border-yellow-500/20 bg-yellow-500/5"
          )}>
            {urls.isStreaming ? (
              <Wifi className="h-4 w-4 text-green-500 shrink-0" />
            ) : (
              <WifiOff className="h-4 w-4 text-yellow-500 shrink-0" />
            )}
            <div>
              <p className="text-sm font-medium">
                {urls.isStreaming ? "摄像头正在推流中" : "摄像头当前未推流"}
              </p>
              <p className="text-xs text-muted-foreground">
                {urls.isStreaming
                  ? `App: ${urls.app}  Stream ID: ${urls.streamId}`
                  : "下方地址在推流开始后才可正常播放"}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground font-mono">
              <span>{urls.app}/{urls.streamId}</span>
            </div>
          </div>

          {/* Protocol Cards */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {protocols.map((p) => {
              const url = urls[p.key as UrlKeys];
              return (
                <Card key={p.key} className="border-border/50 bg-card/50 hover:border-primary/30 transition-colors">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{p.icon}</span>
                        <CardTitle className="text-sm font-semibold">{p.label}</CardTitle>
                        <span className={cn("text-xs border rounded-full px-2 py-0.5 font-medium", p.badgeColor)}>
                          {p.badge}
                        </span>
                      </div>
                    </div>
                    <CardDescription className="text-xs mt-1">{p.desc}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 rounded-md bg-muted/50 border border-border/50 px-3 py-2">
                      <code className="flex-1 truncate text-xs font-mono text-foreground">{url}</code>
                      <CopyButton text={url} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* All URLs at a glance */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Play className="h-4 w-4 text-primary" />
                全部地址汇总
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <UrlRow label="HLS (.m3u8)" url={urls.hls} />
              <UrlRow label="HTTP-FLV" url={urls.httpFlv} />
              <UrlRow label="WebRTC" url={urls.webrtc} />
              <UrlRow label="RTMP" url={urls.rtmp} />
              <UrlRow label="RTSP" url={urls.rtsp} />
              <UrlRow label="TS分片" url={urls.ts} />
            </CardContent>
          </Card>

          {/* Embed Code */}
          <Card className="border-border/50 bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary" />
                嵌入代码
              </CardTitle>
              <CardDescription>将以下代码复制到您的网页或第三方平台</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="hls">
                <TabsList className="mb-4">
                  <TabsTrigger value="hls">HLS.js (H5)</TabsTrigger>
                  <TabsTrigger value="flv">FLV.js (H5)</TabsTrigger>
                  <TabsTrigger value="iframe">IFrame 嵌入</TabsTrigger>
                </TabsList>
                {[
                  { value: "hls", code: hlsEmbedCode, label: "HLS.js 嵌入代码" },
                  { value: "flv", code: flvEmbedCode, label: "FLV.js 嵌入代码" },
                  { value: "iframe", code: iframeEmbedCode, label: "IFrame 嵌入代码" },
                ].map(({ value, code, label }) => (
                  <TabsContent key={value} value={value}>
                    <div className="relative">
                      <pre className="rounded-lg bg-muted/60 border border-border/50 p-4 text-xs font-mono text-foreground overflow-x-auto whitespace-pre leading-relaxed">
                        {code}
                      </pre>
                      <div className="absolute top-2 right-2">
                        <CopyButton text={code} />
                      </div>
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}

      {/* Empty State */}
      {!selectedCameraId && !camerasLoading && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/50 bg-card/30 py-20 text-center">
          <Link2 className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">请先选择摄像头</h3>
          <p className="text-sm text-muted-foreground/60 mt-1">
            从上方下拉框选择一个摄像头，即可获取其所有协议的播放地址
          </p>
        </div>
      )}
    </div>
  );
}
