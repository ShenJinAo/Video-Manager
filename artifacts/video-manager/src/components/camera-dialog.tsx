import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateCamera, 
  useUpdateCamera, 
  useTestCameraConnection,
  getListCamerasQueryKey,
  useListGroups
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Link as LinkIcon, Loader2 } from "lucide-react";

const cameraSchema = z.object({
  name: z.string().min(1, "请输入摄像头名称"),
  groupId: z.coerce.number().optional(),
  sourceType: z.enum(["direct", "nvr"]),
  ip: z.string().min(1, "请输入IP地址"),
  port: z.coerce.number().min(1).max(65535),
  username: z.string().min(1, "请输入用户名"),
  password: z.string().min(1, "请输入密码"),
  channel: z.coerce.number().min(1),
  rtspUrl: z.string().optional(),
  streamPolicy: z.enum(["on_demand", "persistent"]),
  location: z.string().optional(),
  remark: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
});

type CameraFormValues = z.infer<typeof cameraSchema>;

interface CameraDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  camera?: any | null;
}

export function CameraDialog({ open, onOpenChange, camera }: CameraDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  
  const { data: groups } = useListGroups();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const createMutation = useCreateCamera();
  const updateMutation = useUpdateCamera();
  const testMutation = useTestCameraConnection();

  const form = useForm<CameraFormValues>({
    resolver: zodResolver(cameraSchema),
    defaultValues: {
      name: "",
      sourceType: "direct",
      ip: "",
      port: 554,
      username: "admin",
      password: "",
      channel: 101,
      rtspUrl: "",
      streamPolicy: "on_demand",
      location: "",
      remark: "",
      brand: "海康威视",
      model: "",
    },
  });

  useEffect(() => {
    if (open && camera) {
      form.reset({
        name: camera.name,
        groupId: camera.groupId || undefined,
        sourceType: camera.sourceType || "direct",
        ip: camera.ip,
        port: camera.port,
        username: camera.username || "",
        password: camera.password || "", // note: password might not be returned by api
        channel: camera.channel,
        rtspUrl: camera.rtspUrl || "",
        streamPolicy: camera.streamPolicy || "on_demand",
        location: camera.location || "",
        remark: camera.remark || "",
        brand: camera.brand || "",
        model: camera.model || "",
      });
    } else if (open && !camera) {
      form.reset({
        name: "",
        sourceType: "direct",
        ip: "",
        port: 554,
        username: "admin",
        password: "",
        channel: 101,
        rtspUrl: "",
        streamPolicy: "on_demand",
        location: "",
        remark: "",
        brand: "海康威视",
        model: "",
      });
      setTestResult(null);
    }
  }, [open, camera, form]);

  const handleTest = async () => {
    if (!camera?.id) return;
    testMutation.mutate({ id: camera.id }, {
      onSuccess: (res) => {
        setTestResult({ success: res.success, message: res.message });
      },
      onError: () => {
        setTestResult({ success: false, message: "连接失败" });
      }
    });
  };

  const onSubmit = (data: CameraFormValues) => {
    if (camera) {
      updateMutation.mutate({ id: camera.id, data }, {
        onSuccess: () => {
          toast({ title: "修改成功" });
          queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
          onOpenChange(false);
        }
      });
    } else {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "创建成功" });
          queryClient.invalidateQueries({ queryKey: getListCamerasQueryKey() });
          onOpenChange(false);
        }
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{camera ? "编辑摄像头" : "新增摄像头"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>摄像头名称 <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>所属分组</FormLabel>
                    <Select onValueChange={(val) => field.onChange(val ? parseInt(val) : undefined)} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="选择分组" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {groups?.map(g => (
                          <SelectItem key={g.id} value={g.id.toString()}>{g.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="sourceType"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>来源类型</FormLabel>
                    <FormControl>
                      <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="direct" /></FormControl>
                          <FormLabel className="font-normal">直连摄像头</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="nvr" /></FormControl>
                          <FormLabel className="font-normal">通过 NVR</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="ip"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>IP地址 <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="port"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>端口 <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>用户名 <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>密码 <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input type={showPassword ? "text" : "password"} {...field} />
                        <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full" onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="channel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>通道号</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="rtspUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>RTSP地址 (可选)</FormLabel>
                    <FormControl><Input placeholder="留空自动拼接" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="streamPolicy"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>拉流策略</FormLabel>
                    <FormControl>
                      <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="on_demand" /></FormControl>
                          <FormLabel className="font-normal">按需</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="persistent" /></FormControl>
                          <FormLabel className="font-normal">常驻</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField control={form.control} name="brand" render={({ field }) => (
                <FormItem><FormLabel>设备品牌</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="model" render={({ field }) => (
                <FormItem><FormLabel>设备型号</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              
              <FormField control={form.control} name="location" render={({ field }) => (
                <FormItem className="col-span-2"><FormLabel>安装位置</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="remark" render={({ field }) => (
                <FormItem className="col-span-2"><FormLabel>备注</FormLabel><FormControl><Textarea {...field} /></FormControl></FormItem>
              )} />
            </div>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={handleTest} disabled={testMutation.isPending || !camera?.id}>
                  {testMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LinkIcon className="w-4 h-4 mr-2" />}
                  测试连接
                </Button>
                {testResult && (
                  <span className={`text-sm ${testResult.success ? "text-green-500" : "text-destructive"}`}>
                    {testResult.message}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>保存</Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
