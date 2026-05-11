import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Preview from "@/pages/preview";
import Cameras from "@/pages/cameras";
import CameraDetail from "@/pages/camera-detail";
import Groups from "@/pages/groups";
import Streams from "@/pages/streams";
import Snapshots from "@/pages/snapshots";
import SettingsUsers from "@/pages/settings-users";
import SettingsSystem from "@/pages/settings-system";
import SettingsZlm from "@/pages/settings-zlm";
import SettingsLogs from "@/pages/settings-logs";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/preview" component={Preview} />
        <Route path="/cameras" component={Cameras} />
        <Route path="/cameras/:id" component={CameraDetail} />
        <Route path="/groups" component={Groups} />
        <Route path="/streams" component={Streams} />
        <Route path="/snapshots" component={Snapshots} />
        <Route path="/settings/users" component={SettingsUsers} />
        <Route path="/settings/system" component={SettingsSystem} />
        <Route path="/settings/zlm" component={SettingsZlm} />
        <Route path="/settings/logs" component={SettingsLogs} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Switch>
            <Route path="/login" component={Login} />
            <Route path="/:rest*" component={Router} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
