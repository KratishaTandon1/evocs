"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMeetings } from "@/hooks";

export default function NotesIndexPage() {
  const router = useRouter();
  const { meetings, isLoading } = useMeetings();

  useEffect(() => {
    if (isLoading) return;
    const first = meetings[0];
    if (first) {
      router.replace(`/notes/${first.id}`);
    } else {
      router.replace("/dashboard");
    }
  }, [meetings, isLoading, router]);

  return null;
}
