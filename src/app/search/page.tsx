import type { Metadata } from "next";
import { getShellContext } from "@/lib/server/context";
import { SearchView } from "@/components/search/SearchView";

export const metadata: Metadata = {
  title: "Search",
};

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { q = "", type } = await searchParams;
  const { currentUser } = await getShellContext();

  return (
    <SearchView
      initialQuery={q}
      initialType={type === "users" ? "users" : "posts"}
      currentUser={currentUser}
    />
  );
}
