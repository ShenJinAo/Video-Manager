import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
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
import StreamUrls from "@/pages/stream-urls";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function isAuthenticated() {
  return !!localStorage.getItem("token");
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  if (!isAuthenticated()) {
    return <Redirect to="/login" />;
  }
  return (
    <Layout>
      <Component />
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
            <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
            <Route path="/preview" component={() => <ProtectedRoute component={Preview} />} />
            <Route path="/cameras" component={() => <ProtectedRoute component={Cameras} />} />
            <Route path="/cameras/:id" component={() => <ProtectedRoute component={CameraDetail} />} />
            <Route path="/groups" component={() => <ProtectedRoute component={Groups} />} />
            <Route path="/streams" component={() => <ProtectedRoute component={Streams} />} />
            <Route path="/snapshots" component={() => <ProtectedRoute component={Snapshots} />} />
            <Route path="/settings/users" component={() => <ProtectedRoute component={SettingsUsers} />} />
            <Route path="/settings/system" component={() => <ProtectedRoute component={SettingsSystem} />} />
            <Route path="/settings/zlm" component={() => <ProtectedRoute component={SettingsZlm} />} />
            <Route path="/settings/logs" component={() => <ProtectedRoute component={SettingsLogs} />} />
            <Route path="/stream-urls" component={() => <ProtectedRoute component={StreamUrls} />} />
            <Route component={NotFound} />
          </Switch>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
