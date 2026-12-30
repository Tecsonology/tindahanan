import { Outlet } from "react-router";
import DashboardSidebar from "./Sidebar";
import DashboardHeader from "./Header";
import { DashboardStoreProvider } from "./DashboardStoreContext";
import { useState } from "react";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <DashboardStoreProvider>
      <div className="min-h-screen bg-gray-100">
        {/* SIDEBAR */}
        <DashboardSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpen={() => setSidebarOpen(true)}
        />

        {/* MAIN CONTENT */}
        <div className="flex min-h-screen flex-col md:ml-[270px]">
          <DashboardHeader
            onMenuClick={() => setSidebarOpen(true)}
          />

          <main className="flex-1 p-5 pb-24 md:p-8 md:pb-8">
            <Outlet />
          </main>
        </div>
      </div>
    </DashboardStoreProvider>
  );
}

export default DashboardLayout;
