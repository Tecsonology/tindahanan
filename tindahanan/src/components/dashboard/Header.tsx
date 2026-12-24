
import { Menu, Bell, Search, ChevronDown } from "lucide-react";

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

function DashboardHeader({ onMenuClick }: DashboardHeaderProps) {
  return (
    <header className="h-[78px] bg-white border-b border-gray-100 sticky top-0 z-30 px-5 md:px-10 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden text-gray-500 hover:text-gray-900"
        >
          <Menu size={23} />
        </button>

        <div className="hidden sm:block">
          <p className="text-[11px] text-gray-400">
            MineYu Workspace
          </p>
          <p className="text-sm font-semibold text-gray-800">
            Store Management
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <button
          className="hidden md:flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-400"
          type="button"
        >
          <Search size={15} />
          Search
          <span className="text-[10px] bg-gray-100 px-1.5 py-1 rounded">
            Ctrl K
          </span>
        </button>

        <button
          type="button"
          className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500"
        >
          <Bell size={19} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-orange-500 rounded-full border-2 border-white" />
        </button>

        <div className="h-8 w-px bg-gray-200" />

        <button className="flex items-center gap-2" type="button">
          <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm">
            M
          </div>

          <div className="hidden sm:block text-left">
            <p className="text-xs font-semibold text-gray-800">
              My Account
            </p>
            <p className="text-[10px] text-gray-400">
              Store Owner
            </p>
          </div>

          <ChevronDown size={15} className="hidden sm:block text-gray-400" />
        </button>
      </div>
    </header>
  );
}

export default DashboardHeader;
