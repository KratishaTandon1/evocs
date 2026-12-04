"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingNotesView } from "@/components/notes/MeetingNotesView";
import { useApp } from "@/context/AppContext";
import { useMeetings } from "@/hooks";
import { Meeting } from "@/types/meeting";

function MeetingNotesContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { getMeetingById, isLoading } = useMeetings();
  const { services } = useApp();
  const contextMeeting = getMeetingById(id);
  const [directLookup, setDirectLookup] = useState<{
    id: string;
    meeting: Meeting | null;
    done: boolean;
  }>({ id: "", meeting: null, done: false });

  useEffect(() => {
    if (isLoading || contextMeeting) return;
    let active = true;
    services.meetings
      .getMeetingById(id)
      .then((res) => {
        if (active) setDirectLookup({ id, meeting: res, done: true });
      })
      .catch(() => {
        if (active) setDirectLookup({ id, meeting: null, done: true });
      });
    return () => {
      active = false;
    };
  }, [id, isLoading, contextMeeting, services.meetings]);

  const isFetchingDirect =
    !isLoading && !contextMeeting && !(directLookup.done && directLookup.id === id);
  const meeting =
    contextMeeting || (directLookup.id === id ? directLookup.meeting : null);

  if (isLoading || isFetchingDirect) {
    return (
      <AppShell pageTitle="Loading Notes...">
        <div className="h-64 animate-pulse rounded-3xl border border-[#EAE8F4] bg-white" />
      </AppShell>
    );
  }

  if (!meeting) {
    return (
      <AppShell pageTitle="Meeting Not Found">
        <div className="evocs-card mx-auto max-w-lg rounded-3xl p-8 text-center">
          <h1 className="text-lg font-bold text-[#26334A]">
            Meeting notes not found
          </h1>
          <p className="mt-2 text-sm text-[#68758A]">
            This meeting may not exist on the active backend or may have been cleared.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-xl bg-[#7966E8] px-4 py-2 text-sm font-bold text-white hover:bg-[#8E7BF0]"
          >
            Return to Dashboard
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell pageTitle={meeting.title}>
      <MeetingNotesView meeting={meeting} />
    </AppShell>
  );
}

export default function MeetingNotesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="evocs-canvas min-h-screen p-8">
          <div className="mx-auto h-64 max-w-5xl animate-pulse rounded-3xl border border-[#EAE8F4] bg-white" />
        </div>
      }
    >
      <MeetingNotesContent params={params} />
    </Suspense>
  );
}
