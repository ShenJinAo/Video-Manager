import { useGetSystemSettings, useUpdateSystemSettings, getGetSystemSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const settingsSchema = z.object({
  snapshotIntervalMinutes: z.coerce.number().min(1).max(1440),
  snapshotRetentionDays: z.coerce.number().min(1).max(365),
  streamIdleTimeoutSeconds: z.coerce.number().min(60).max(86400),
  defaultStreamPolicy: z.enum(["on_demand", "persistent"]),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export default function SystemSettings() {
  const { data: settings, isLoading } = useGetSystemSettings();
  const updateMutation = useUpdateSystemSettings();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      snapshotIntervalMinutes: 60,
      snapshotRetentionDays: 30,
      streamIdleTimeoutSeconds: 300,
      defaultStreamPolicy: "on_demand",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset(settings);
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsValues) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "保存成功" });
        queryClient.invalidateQueries({ queryKey: getGetSystemSettingsQueryKey() });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8"><Skeleton className="h-[400px] w-full max-w-2xl"/></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">系统参数</h2>
        <p className="text-muted-foreground">配置全局运行参数和默认策略</p>
      </div>

      <Card className="bg-card">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <FormField
                control={form.control}
                name="defaultStreamPolicy"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>默认拉流策略</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-1"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value="on_demand" /></FormControl>
                          <FormLabel className="font-normal">按需拉流 (有用户观看时才拉流，节省带宽)</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl><RadioGroupItem value="persistent" /></FormControl>
                          <FormLabel className="font-normal">常驻拉流 (持续拉流并可能进行录像，耗费带宽)</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-6 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="streamIdleTimeoutSeconds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>流自动断开时长 (秒)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormDescription>按需拉流时，无人观看后多长时间自动停止</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="snapshotIntervalMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>自动抓图频率 (分钟)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="snapshotRetentionDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>抓图保留天数</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button type="submit" disabled={updateMutation.isPending}>
                <Save className="w-4 h-4 mr-2" />
                {updateMutation.isPending ? "保存中..." : "保存设置"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
