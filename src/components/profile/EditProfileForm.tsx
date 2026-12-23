"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ProfileDTO } from "@/lib/types/domain";
import { useToast } from "@/components/ui/ToastProvider";

interface EditProfileFormProps {
  profile: ProfileDTO;
}

export function EditProfileForm({ profile }: EditProfileFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          handle: handle.trim().toLowerCase(),
          bio,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || "Failed to update profile");
      showToast("Profile updated");
      router.push(`/${encodeURIComponent(json.data.handle)}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="rounded-3xl pulse-card p-6 space-y-4">
      <div>
        <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
          Display name
        </label>
        <input
          type="text"
          required
          maxLength={50}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[var(--muted)] mb-1">
          Handle
        </label>
        <input
          type="text"
          required
          maxLength={24}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm font-mono-num"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-semibold text-[var(--muted)]">Bio</label>
          <span className="text-xs text-[var(--muted)] font-mono-num">
            {bio.length}/160
          </span>
        </div>
        <textarea
          rows={3}
          maxLength={160}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border)] focus:border-[var(--accent)] outline-none text-sm resize-none"
        />
      </div>

      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-full bg-gradient-to-r from-[#ff563f] to-[#f59e0b] hover:brightness-110 disabled:opacity-60 text-white font-bold text-sm transition cursor-pointer"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-hover)] text-sm font-semibold transition cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
