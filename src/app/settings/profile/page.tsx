import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getShellContext } from "@/lib/server/context";
import { EditProfileForm } from "@/components/profile/EditProfileForm";

export const metadata: Metadata = {
  title: "Edit profile",
};

export const dynamic = "force-dynamic";

export default async function EditProfilePage() {
  const { currentUser } = await getShellContext();
  if (!currentUser) redirect("/login");

  return (
    <div className="space-y-4">
      <div className="rounded-3xl pulse-card p-5">
        <h1 className="text-xl font-extrabold tracking-tight">Edit profile</h1>
        <p className="text-xs text-[var(--muted)] mt-0.5">
          Update how you appear across Pulse.
        </p>
      </div>
      <EditProfileForm profile={currentUser} />
    </div>
  );
}
