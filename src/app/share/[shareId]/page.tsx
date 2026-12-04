"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import { Logo } from "@/components/shared/Logo";
import { MeetingNotesView } from "@/components/notes/MeetingNotesView";
import { EmptyStateIllustration } from "@/components/graphics/EvocsIllustrations";
import { useMeetings } from "@/hooks";

function SharedNoteContent({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = use(params);
  const { getMeetingByShareId, meetings, isLoading } = useMeetings();
  const meeting = getMeetingByShareId(shareId);

  if (isLoading) {
    return (
      <div className="evocs-canvas min-h-screen p-8">
        <div className="mx-auto h-64 max-w-5xl animate-pulse rounded-3xl border border-[#EAE8F4] bg-white" />
      </div>
    );
  }

  if (!meeting) {
    const fallback = meetings[0];
    return (
      <div className="evocs-canvas min-h-screen">
        <header className="border-b border-[#EAE8F4] bg-white px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <Logo href="/" size="sm" showBadge />
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#7966E8] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#8E7BF0]"
            >
              Open Workspace
            </Link>
          </div>
        </header>
        <div className="mx-auto mt-16 max-w-md px-4">
          <EmptyStateIllustration
            title="Shared note not found"
            description={`No mock meeting matched share ID "${shareId}".`}
            action={
              fallback ? (
                <Link
                  href={`/share/${fallback.shareId}`}
                  className="inline-flex rounded-xl bg-[#7966E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#8E7BF0]"
                >
                  View Sample Shared Note
                </Link>
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="evocs-canvas min-h-screen">
      <MeetingNotesView meeting={meeting} readOnly />
    </div>
  );
}

export default function SharedNoteReadOnlyPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="evocs-canvas min-h-screen p-8">
          <div className="mx-auto h-64 max-w-5xl animate-pulse rounded-3xl border border-[#EAE8F4] bg-white" />
        </div>
      }
    >
      <SharedNoteContent params={params} />
    </Suspense>
  );
}
