import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  FolderOpen,
  Brain,
  LogOut,
  Sparkles,
  Send,
  Mail,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { useAuth } from "@/hooks/use-auth.tsx";
import { Button } from "@/components/ui/button.tsx";

const NAV_ITEMS = [
  { label: "대시보드", icon: LayoutDashboard, path: "/dashboard" },
  { label: "AI 추천", icon: Sparkles, path: "/dashboard/ai" },
  { label: "SNS 생성기", icon: Send, path: "/dashboard/sns" },
  { label: "뉴스레터", icon: Mail, path: "/dashboard/newsletter" },
  { label: "캘린더", icon: CalendarDays, path: "/dashboard/calendar" },
  { label: "콘텐츠 등록", icon: PlusCircle, path: "/dashboard/new" },
  { label: "콘텐츠 목록", icon: FolderOpen, path: "/dashboard/contents" },
] as const;

export default function AppSidebar({ mobile = false }: { mobile?: boolean }) {
  const location = useLocation();
  const { signout } = useAuth();

  if (mobile) {
    return (
      <>
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 px-2 py-1 cursor-pointer",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}
      </>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-sidebar-border">
        <Link to="/dashboard" className="flex items-center gap-2 cursor-pointer">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <span className="font-semibold text-sidebar-foreground">MentalMaster</span>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground cursor-pointer"
          onClick={() => signout()}
        >
          <LogOut className="w-4 h-4" />
          로그아웃
        </Button>
      </div>
    </div>
  );
}
