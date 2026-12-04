import { IconRail } from "@/components/navigation/icon-rail";
import { AppTopbar } from "@/components/workspace/app-topbar";
import { SignOutButton } from "@/components/workspace/sign-out-button";
import { UserAvatar } from "@/components/workspace/user-avatar";
import { getCurrentSession } from "@/lib/api/server-session";
import { redirect } from "next/navigation";

export const instant = false;

// Protects workspace pages and keeps their compact navigation and top bar visible.
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (!session) redirect("/connect");

  return (
    <>
      <IconRail footer={
        <>
          <span title={session.user.email}><UserAvatar name={session.user.name} avatarUrl={session.user.avatarUrl} className="size-9" /></span>
          <SignOutButton compact />
        </>
      } />
      <div className="md:pl-22">
        <AppTopbar user={session.user} />
        <main className="min-h-screen w-full bg-background pt-16">
          <div className="mx-auto flex w-full max-w-[1520px] flex-col gap-7 px-4 py-8 md:px-8">
            {children}
          </div>
        </main>
      </div>
    </>
  );
}
