import { AppSidebar } from "@/components/workspace/app-sidebar";
import { AppTopbar } from "@/components/workspace/app-topbar";

// Shared signed-in shell (sidebar and top bar) for every workspace page such as the dashboard.
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppSidebar />
      <div className="lg:pl-72">
        <AppTopbar />
        <main className="min-h-screen w-full bg-background pt-16">
          <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-7 px-4 py-8 md:px-8">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
