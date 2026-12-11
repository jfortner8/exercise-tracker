import { format, parseISO } from "date-fns";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/dal";
import { listSportSuggestions } from "@/lib/db/repo";
import { env } from "@/lib/env";
import { searchSports } from "@et/core/sports";

export const metadata: Metadata = { title: "Sport suggestions" };

/** Typed in by this many people or more: worth adding to the list. */
const SUGGEST_AT = 3;

async function Suggestions() {
  const user = await requireUser();
  // Only for the people in ADMIN_EMAILS; everyone else gets a plain 404.
  if (!env.adminEmails.includes(user.email.toLowerCase())) notFound();
  const rows = await listSportSuggestions();
  const header = (
    <PageHeader
      title="Sport suggestions"
      subtitle={`Sports people typed in, most people first. At ${SUGGEST_AT}+ people, consider adding it to packages/core/src/sports.ts.`}
    />
  );
  if (!rows.length) {
    return (
      <>
        {header}
        <p className="text-sm text-muted">Nobody has typed in a sport yet.</p>
      </>
    );
  }

  return (
    <>
      {header}
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Typed as</th>
              <th className="px-4 py-2 text-right font-medium">People</th>
              <th className="px-4 py-2 font-medium">Last</th>
              <th className="px-4 py-2 font-medium">Close to</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              // A listed sport it may already be (an alias, a near spelling), to add as an alias instead.
              const near = searchSports(r.names[0] ?? "").slice(0, 2);
              return (
                <tr key={r.normalized} className="border-t border-border">
                  <td className="px-4 py-2">
                    {r.users >= SUGGEST_AT && (
                      <span className="mr-1.5 rounded bg-accent/10 px-1.5 py-0.5 text-xs text-accent-ink">
                        Add?
                      </span>
                    )}
                    {r.names.join(" · ")}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {r.users}
                  </td>
                  <td className="px-4 py-2 text-muted">
                    {format(parseISO(r.lastAt), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-2 text-muted">
                    {near.map((s) => `${s.emoji} ${s.label}`).join(", ") || "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}

/** Only for the people in ADMIN_EMAILS. Others get the not-found page (with a 200, as it streams). */
export default function SportSuggestionsPage() {
  return (
    <div className="space-y-4">
      <Suspense
        fallback={
          <div className="h-40 animate-pulse rounded-xl bg-surface-2" />
        }
      >
        <Suggestions />
      </Suspense>
    </div>
  );
}
