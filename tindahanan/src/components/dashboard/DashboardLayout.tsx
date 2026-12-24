
import { Outlet } from "react-router";
import DashboardSidebar from "./Sidebar";
import DashboardHeader from "./Header";
import { DashboardStoreProvider } from "./DashboardStoreContext";
import { useState } from "react";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <DashboardStoreProvider>
      <div className="min-h-screen bg-gray-50">
        {/* SIDEBAR */}
        <DashboardSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* MAIN CONTENT */}
        <div className="md:ml-[270px] min-h-screen flex flex-col">
          <DashboardHeader
            onMenuClick={() => setSidebarOpen(true)}
          />

          <main className="flex-1 p-5 md:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </DashboardStoreProvider>
  );
}

export default DashboardLayout;
