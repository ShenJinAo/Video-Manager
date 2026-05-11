import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useGetMe, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import {
  LogOut,
  LayoutDashboard,
  MonitorPlay,
  Camera,
  FolderTree,
  Activity,
  Image as ImageIcon,
  Settings,
  Users,
  SlidersHorizontal,
  Server,
  FileText,
  ChevronDown,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "控制台首页", href: "/", icon: LayoutDashboard },
  { name: "实时预览", href: "/preview", icon: MonitorPlay },
  { name: "摄像头管理", href: "/cameras", icon: Camera },
  { name: "分组管理", href: "/groups", icon: FolderTree },
  { name: "流管理", href: "/streams", icon: Activity },
  { name: "抓图记录", href: "/snapshots", icon: ImageIcon },
];

const settingsNav = [
  { name: "用户管理", href: "/settings/users", icon: Users },
  { name: "系统参数", href: "/settings/system", icon: SlidersHorizontal },
  { name: "ZLM配置", href: "/settings/zlm", icon: Server },
  { name: "操作日志", href: "/settings/logs", icon: FileText },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  
  // Use a query key for getMe, although here we might just rely on the token check.
  // The prompt asks to check token in localStorage.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token && location !== "/login") {
      setLocation("/login");
    }
  }, [location, setLocation]);

  const { data: user, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: !!localStorage.getItem("token") && location !== "/login",
      retry: false,
    },
  });

  const logoutMutation = useLogout();

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("token");
      setLocation("/login");
    }
  }, [isError, setLocation]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        localStorage.removeItem("token");
        setLocation("/login");
      },
    });
  };

  if (location === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b bg-card px-4 lg:px-6">
        <div className="flex items-center gap-2 font-bold text-primary text-lg">
          <MonitorPlay className="h-6 w-6" />
          <span>视频管理控制台</span>
        </div>
        <div className="flex items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-2">
                <span className="text-sm font-medium">{user?.username || "操作员"}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive/10">
                <LogOut className="mr-2 h-4 w-4" />
                <span>退出登录</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r bg-sidebar text-sidebar-foreground flex flex-col">
          <ScrollArea className="flex-1 py-4">
            <nav className="space-y-1 px-2">
              {navigation.map((item) => {
                const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link key={item.name} href={item.href}>
                    <span
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/80"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.name}
                    </span>
                  </Link>
                );
              })}

              <Collapsible defaultOpen className="pt-4">
                <CollapsibleTrigger className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors">
                  <span className="flex items-center gap-2">
                    <Settings className="h-4 w-4" /> 系统设置
                  </span>
                  <ChevronDown className="h-3 w-3" />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-1 px-2 pt-1">
                  {settingsNav.map((item) => {
                    const isActive = location === item.href;
                    return (
                      <Link key={item.name} href={item.href}>
                        <span
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer pl-9",
                            isActive
                              ? "bg-primary/20 text-primary"
                              : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/80"
                          )}
                        >
                          <item.icon className="h-4 w-4" />
                          {item.name}
                        </span>
                      </Link>
                    );
                  })}
                </CollapsibleContent>
              </Collapsible>
            </nav>
          </ScrollArea>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-background p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
