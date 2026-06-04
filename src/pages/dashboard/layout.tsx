import { Outlet } from "react-router-dom";
import { Authenticated, AuthLoading, Unauthenticated } from "@/hooks/use-auth.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import AppSidebar from "./_components/app-sidebar.tsx";
import { Brain } from "lucide-react";

export default function AppLayout() {
  return (
    <>
      <AuthLoading>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="space-y-4 w-full max-w-md px-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </AuthLoading>
      <Unauthenticated>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center space-y-6 px-4">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Brain className="w-7 h-7 text-primary" />
              </div>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              MentalMaster Hub
            </h1>
            <p className="text-muted-foreground max-w-sm mx-auto">
              스포츠 멘탈코칭 콘텐츠를 수집하고, SNS 게시물로 변환하고, 뉴스레터를 보내는 올인원 도구
            </p>
            <SignInButton />
          </div>
        </div>
      </Unauthenticated>
      <Authenticated>
        <div className="flex h-screen">
          <aside className="hidden md:flex md:w-64 flex-col border-r bg-sidebar">
            <AppSidebar />
          </aside>
          <main className="flex-1 overflow-auto pb-24 md:pb-0">
            <Outlet />
          </main>
          <nav className="fixed bottom-0 left-0 right-0 flex justify-around border-t bg-background md:hidden py-2">
            <AppSidebar mobile />
          </nav>
        </div>
      </Authenticated>
    </>
  );
}
