import { useState } from "react";
import { useListGroups, useCreateGroup, useUpdateGroup, useDeleteGroup, getListGroupsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { FolderTree, Plus, MoreVertical, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Groups() {
  const { data: groups, isLoading } = useListGroups();
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteGroup();

  const handleDelete = (id: number) => {
    if (confirm("确定要删除该分组吗？")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "删除成功" });
          queryClient.invalidateQueries({ queryKey: getListGroupsQueryKey() });
          if (selectedGroup === id) setSelectedGroup(null);
        }
      });
    }
  };

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">分组管理</h2>
        <Button><Plus className="w-4 h-4 mr-2"/> 新增分组</Button>
      </div>

      <div className="flex gap-6 flex-1 overflow-hidden">
        {/* Left: Tree */}
        <Card className="w-1/3 flex flex-col overflow-hidden bg-card">
          <div className="p-4 border-b">
            <Input placeholder="搜索分组..." />
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {isLoading ? (
              <div className="p-4 text-center text-muted-foreground">加载中...</div>
            ) : groups?.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">暂无分组</div>
            ) : (
              groups?.map(group => (
                <div 
                  key={group.id} 
                  className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${selectedGroup === group.id ? 'bg-primary/20 text-primary' : 'hover:bg-muted'}`}
                  onClick={() => setSelectedGroup(group.id)}
                >
                  <div className="flex items-center gap-2">
                    <FolderTree className="w-4 h-4" />
                    <span>{group.name}</span>
                    <span className="text-xs text-muted-foreground">({group.cameraCount})</span>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem><Edit2 className="w-4 h-4 mr-2"/> 编辑</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(group.id)}>
                        <Trash2 className="w-4 h-4 mr-2"/> 删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Right: Detail */}
        <Card className="w-2/3 flex flex-col bg-card overflow-hidden">
          {selectedGroup ? (
            <>
              <div className="p-4 border-b flex justify-between items-center bg-muted/20">
                <h3 className="font-semibold">{groups?.find(g => g.id === selectedGroup)?.name} 包含的设备</h3>
                <Button size="sm" variant="outline">移入摄像头</Button>
              </div>
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                在此处显示该分组的摄像头列表（从 /cameras 接口获取并过滤）
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
              <FolderTree className="w-16 h-16 opacity-20" />
              <p>请在左侧选择一个分组查看详情</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
