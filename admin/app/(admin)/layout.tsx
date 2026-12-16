import Image from "next/image";
import { AdminNav } from "@/components/admin-nav";
import { signOut } from "@/lib/auth/actions";
import { requireAdmin } from "@/lib/auth/require-admin";

// Admits only the signed-in admin and frames every section with the same navigation.
export default async function AdminLayout({ children }: LayoutProps<"/">) {
  const admin = await requireAdmin();
  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <span className="flex items-center gap-2 font-semibold">
            <Image src="/logo.png" alt="" width={28} height={28} className="size-7 rounded-md" />
            Killobyte Admin
          </span>
          <AdminNav />
          <form action={signOut} className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-secondary lg:inline">{admin.adminId}</span>
            <button type="submit" className="ui-action-secondary">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1400px] flex-col gap-7 px-4 py-8 md:px-8">{children}</main>
    </>
  );
}
