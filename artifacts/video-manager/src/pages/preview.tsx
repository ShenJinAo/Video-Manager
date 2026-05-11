import { useState } from "react";
import { useListCameras, useListGroups } from "@workspace/api-client-react";
import { Grid2X2, Grid3X3, Maximize, Search, Plus, X, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Preview() {
  const [gridSize, setGridSize] = useState("2x2");
  const [slots, setSlots] = useState<Array<any>>(Array(4).fill(null));
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: cameraPage } = useListCameras({ search: searchQuery });
  const { data: groups } = useListGroups();

  const handleGridChange = (value: string) => {
    if (!value) return;
    setGridSize(value);
    const count = parseInt(value[0]) * parseInt(value[2]);
    setSlots(prev => {
      const next = Array(count).fill(null);
      for (let i = 0; i < Math.min(prev.length, count); i++) {
        next[i] = prev[i];
      }
      return next;
    });
  };

  const handleSelectCamera = (camera: any) => {
    if (selectedSlotIndex !== null) {
      setSlots(prev => {
        const next = [...prev];
        next[selectedSlotIndex] = camera;
        return next;
      });
      setSelectedSlotIndex(null);
    }
  };

  const handleRemoveCamera = (index: number) => {
    setSlots(prev => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "online": return "bg-green-500";
      case "streaming": return "bg-blue-500";
      case "error": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Main Preview Area */}
      <div className="flex-1 flex flex-col gap-4">
        {/* Toolbar */}
        <div className="flex items-center justify-between bg-card p-2 rounded-md border">
          <ToggleGroup type="single" value={gridSize} onValueChange={handleGridChange}>
            <ToggleGroupItem value="1x1" aria-label="1x1">1×1</ToggleGroupItem>
            <ToggleGroupItem value="2x2" aria-label="2x2"><Grid2X2 className="h-4 w-4" /></ToggleGroupItem>
            <ToggleGroupItem value="3x3" aria-label="3x3"><Grid3X3 className="h-4 w-4" /></ToggleGroupItem>
            <ToggleGroupItem value="4x4" aria-label="4x4">4×4</ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => document.documentElement.requestFullscreen()}>
              <Maximize className="h-4 w-4 mr-2" /> 全屏
            </Button>
          </div>
        </div>

        {/* Video Grid */}
        <div className={`flex-1 grid gap-2 ${
          gridSize === "1x1" ? "grid-cols-1 grid-rows-1" :
          gridSize === "2x2" ? "grid-cols-2 grid-rows-2" :
          gridSize === "3x3" ? "grid-cols-3 grid-rows-3" :
          "grid-cols-4 grid-rows-4"
        }`}>
          {slots.map((camera, idx) => (
            <div key={idx} className="relative bg-black rounded-md overflow-hidden border border-border group">
              {camera ? (
                <>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Video className="w-12 h-12 text-muted-foreground/30" />
                  </div>
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="destructive" size="icon" className="h-6 w-6" onClick={() => handleRemoveCamera(idx)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-3 py-1 flex items-center gap-2 text-sm text-white">
                    <div className={`w-2 h-2 rounded-full ${statusColor(camera.status)}`} />
                    {camera.name}
                  </div>
                </>
              ) : (
                <div 
                  className="absolute inset-0 flex items-center justify-center cursor-pointer hover:bg-white/5 transition-colors"
                  onClick={() => setSelectedSlotIndex(idx)}
                >
                  <Plus className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <Card className="w-64 flex flex-col hidden lg:flex">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="搜索摄像头..." 
              className="pl-8" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1 p-2">
          {groups?.map(group => {
            const groupCameras = cameraPage?.items?.filter(c => c.groupId === group.id) || [];
            if (searchQuery && groupCameras.length === 0) return null;
            return (
              <div key={group.id} className="mb-4">
                <h3 className="font-semibold text-sm mb-2 px-2 text-muted-foreground">{group.name} ({groupCameras.length})</h3>
                <div className="space-y-1">
                  {groupCameras.map(camera => (
                    <div 
                      key={camera.id}
                      className="flex items-center gap-2 px-2 py-1.5 hover:bg-accent rounded-md cursor-pointer text-sm"
                      onClick={() => handleSelectCamera(camera)}
                    >
                      <div className={`w-2 h-2 rounded-full ${statusColor(camera.status)}`} />
                      <span className="truncate">{camera.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </ScrollArea>
      </Card>

      {/* Mobile/Dialog Picker */}
      <Dialog open={selectedSlotIndex !== null} onOpenChange={(open) => !open && setSelectedSlotIndex(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>选择摄像头</DialogTitle>
          </DialogHeader>
          <div className="h-[400px] flex flex-col">
            <Input 
              placeholder="搜索摄像头..." 
              className="mb-4"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <ScrollArea className="flex-1">
              <div className="space-y-2">
                {cameraPage?.items?.map(camera => (
                  <div 
                    key={camera.id}
                    className="flex items-center justify-between p-2 hover:bg-accent rounded-md cursor-pointer border"
                    onClick={() => handleSelectCamera(camera)}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${statusColor(camera.status)}`} />
                      <span>{camera.name}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{camera.ip}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
