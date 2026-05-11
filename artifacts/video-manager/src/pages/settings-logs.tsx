import { useState } from "react";
import { useListLogs } from "@workspace/api-client-react";
import { Search, Calendar as CalendarIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export default function Logs() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("all");
  
  const { data: logPage, isLoading } = useListLogs({
    page,
    pageSize: 20,
    action: action !== "all" ? action : undefined
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">操作日志</h2>
      </div>

      <div className="flex gap-4 bg-card p-4 rounded-lg border">
        <Select>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="所有用户" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">所有用户</SelectItem>
          </SelectContent>
        </Select>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="全部操作" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部操作</SelectItem>
            <SelectItem value="login">登录</SelectItem>
            <SelectItem value="camera_create">新增摄像头</SelectItem>
            <SelectItem value="camera_update">编辑摄像头</SelectItem>
            <SelectItem value="camera_delete">删除摄像头</SelectItem>
            <SelectItem value="stream_stop">停止推流</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative max-w-sm flex-1">
          <CalendarIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="选择日期范围..." className="pl-8 bg-muted/50 cursor-not-allowed" readOnly />
        </div>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>时间</TableHead>
              <TableHead>用户</TableHead>
              <TableHead>操作类型</TableHead>
              <TableHead>操作对象</TableHead>
              <TableHead>IP地址</TableHead>
              <TableHead>详情</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array(10).fill(0).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                </TableRow>
              ))
            ) : logPage?.items?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center h-32 text-muted-foreground">无日志记录</TableCell>
              </TableRow>
            ) : (
              logPage?.items?.map((log) => (
                <TableRow key={log.id} className="text-sm">
                  <TableCell className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="font-medium">{log.username}</TableCell>
                  <TableCell>{log.action}</TableCell>
                  <TableCell>{log.target}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{log.ip}</TableCell>
                  <TableCell>
                    <span className="text-primary hover:underline cursor-pointer">查看</span>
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
