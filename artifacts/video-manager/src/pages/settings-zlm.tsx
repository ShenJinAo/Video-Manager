import { useGetZlmSettings, useUpdateZlmSettings, useTestZlmConnection, getGetZlmSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, Link as LinkIcon, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const zlmSchema = z.object({
  apiUrl: z.string().url("请输入有效的URL"),
  apiSecret: z.string().min(1, "请输入API Secret"),
  hookUrl: z.string().url("请输入有效的URL").optional().or(z.literal("")),
});

type ZlmValues = z.infer<typeof zlmSchema>;

export default function ZlmSettings() {
  const { data: settings, isLoading } = useGetZlmSettings();
  const updateMutation = useUpdateZlmSettings();
  const testMutation = useTestZlmConnection();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [testResult, setTestResult] = useState<{success: boolean, msg: string} | null>(null);

  const form = useForm<ZlmValues>({
    resolver: zodResolver(zlmSchema),
    defaultValues: {
      apiUrl: "",
      apiSecret: "",
      hookUrl: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        apiUrl: settings.apiUrl,
        apiSecret: settings.apiSecret || "",
        hookUrl: settings.hookUrl,
      });
    }
  }, [settings, form]);

  const onSubmit = (data: ZlmValues) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "保存成功" });
        queryClient.invalidateQueries({ queryKey: getGetZlmSettingsQueryKey() });
      }
    });
  };

  const handleTest = () => {
    testMutation.mutate(undefined, {
      onSuccess: (res) => {
        setTestResult({ success: res.success, msg: res.message + (res.version ? ` (${res.version})` : "") });
      },
      onError: () => {
        setTestResult({ success: false, msg: "连接失败，请检查配置和网络。" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8"><Skeleton className="h-[400px] w-full max-w-2xl"/></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">ZLMediaKit 配置</h2>
        <p className="text-muted-foreground">配置底层流媒体服务器的连接信息</p>
      </div>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle>连接参数</CardTitle>
          <CardDescription>控制台需要通过HTTP API与ZLMediaKit进行通信</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="apiUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API 地址</FormLabel>
                    <FormControl>
                      <Input placeholder="http://127.0.0.1:8080" {...field} />
                    </FormControl>
                    <FormDescription>ZLM服务器的HTTP/HTTPS API基础地址</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="apiSecret"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Secret</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="输入secret" {...field} />
                    </FormControl>
                    <FormDescription>config.ini中的api.secret配置项</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hookUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hook 回调地址</FormLabel>
                    <FormControl>
                      <Input placeholder="http://YOUR_HOST/api/webhook" {...field} />
                    </FormControl>
                    <FormDescription>供ZLM回调本系统的地址，用于接收流状态变化等事件</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {testResult && (
                <Alert variant={testResult.success ? "default" : "destructive"} className={testResult.success ? "bg-green-500/10 border-green-500/50 text-green-500" : ""}>
                  {testResult.success ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  <AlertTitle>{testResult.success ? "连接成功" : "连接失败"}</AlertTitle>
                  <AlertDescription>{testResult.msg}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-4">
                <Button type="button" variant="outline" onClick={handleTest} disabled={testMutation.isPending}>
                  <LinkIcon className="w-4 h-4 mr-2" />
                  {testMutation.isPending ? "测试中..." : "测试连接"}
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  <Save className="w-4 h-4 mr-2" />
                  保存配置
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
