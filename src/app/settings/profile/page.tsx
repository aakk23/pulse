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
    <div>
      <div className="sticky top-0 z-30 bg-[var(--bg)]/85 backdrop-blur border-b border-[var(--border)] px-4 py-3">
        <h1 className="text-lg font-extrabold">Edit profile</h1>
      </div>
      <EditProfileForm profile={currentUser} />
    </div>
  );
}
