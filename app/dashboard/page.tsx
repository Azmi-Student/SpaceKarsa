import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/modules/auth/auth.service";
import { DashboardShell } from "@/modules/workspaces/components/DashboardShell";
import { listUserWorkspaces } from "@/modules/workspaces/workspaces.service";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardDataLoader() {
  const user = await requirePageUser("/dashboard");
  const workspaces = await listUserWorkspaces(user.id);

  return (
    <DashboardShell
      key={user.id}
      user={user}
      initialWorkspaces={workspaces}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 bg-white">
      <div className="hidden w-60 border-r border-zinc-200/80 bg-zinc-50/75 p-4 lg:block">
        <div className="h-8 w-32 animate-pulse rounded-lg bg-zinc-200/80" />
        <div className="mt-8 space-y-2">
          <div className="h-9 w-full animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-9 w-full animate-pulse rounded-lg bg-zinc-200/70" />
        </div>
      </div>
      <div className="flex-1 p-6 lg:p-8">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-100" />
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="h-52 animate-pulse rounded-xl bg-zinc-100" />
          <div className="h-52 animate-pulse rounded-xl bg-zinc-100" />
          <div className="h-52 animate-pulse rounded-xl bg-zinc-100" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardDataLoader />
    </Suspense>
  );
}
