import { Meeting } from "@/types/meeting";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

export function formatDurationLabel(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${secs > 0 ? `${secs}s` : ""}`.trim();
  }
  return `${secs}s`;
}

export function formatClockFromBase(offsetSeconds: number): string {
  // Base demo clock at 10:32:04 so initial lines match 10:32:04, 10:32:09, 10:32:15
  const baseTotal = 10 * 3600 + 32 * 60 + 4 + offsetSeconds;
  const hrs = Math.floor(baseTotal / 3600) % 24;
  const mins = Math.floor((baseTotal % 3600) / 60);
  const secs = baseTotal % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, "0")).join(":");
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function buildMeetingPlainText(meeting: Meeting): string {
  const lines: string[] = [];
  lines.push(`${meeting.title}`);
  lines.push(`${meeting.date} • ${meeting.durationFormatted} • ${meeting.speakers.length} Speakers`);
  lines.push("");
  lines.push("=== MEETING SUMMARY ===");
  lines.push(meeting.summary);
  lines.push("");
  lines.push("=== KEY DISCUSSION POINTS ===");
  meeting.keyPoints.forEach((p, idx) => lines.push(`${idx + 1}. ${p}`));
  lines.push("");
  lines.push("=== DECISIONS ===");
  meeting.decisions.forEach((d) =>
    lines.push(`• [${d.impact}] ${d.title} (${d.owner}, ${d.timestamp}): ${d.description}`)
  );
  lines.push("");
  lines.push("=== ACTION ITEMS ===");
  meeting.actionItems.forEach((a) =>
    lines.push(`- [${a.completed ? "x" : " "}] ${a.task} — ${a.assignee} (Due: ${a.dueDate})`)
  );
  if (meeting.highlights.length > 0) {
    lines.push("");
    lines.push("=== HIGHLIGHTED MOMENTS ===");
    meeting.highlights.forEach((h) =>
      lines.push(`★ [${h.timestamp}] ${h.speakerLabel}: "${h.quote}"${h.note ? ` — Note: ${h.note}` : ""}`)
    );
  }
  lines.push("");
  lines.push("=== TRANSCRIPT ===");
  meeting.transcript.forEach((t) =>
    lines.push(`[${t.timestamp}] ${t.speakerLabel} (${t.speakerName}): ${t.text}`)
  );
  return lines.join("\n");
}

export function buildMeetingMarkdown(meeting: Meeting): string {
  const lines: string[] = [];
  lines.push(`# ${meeting.title}`);
  lines.push(
    `**Date:** ${meeting.date} | **Duration:** ${meeting.durationFormatted} | **Language:** ${meeting.language}`
  );
  lines.push("");
  lines.push("## Meeting Summary");
  lines.push(meeting.summary);
  lines.push("");
  lines.push("## Key Discussion Points");
  meeting.keyPoints.forEach((p) => lines.push(`- ${p}`));
  lines.push("");
  lines.push("## Decisions");
  meeting.decisions.forEach((d) =>
    lines.push(`- **${d.title}** _(${d.owner} · ${d.timestamp})_: ${d.description}`)
  );
  lines.push("");
  lines.push("## Action Items");
  meeting.actionItems.forEach((a) =>
    lines.push(`- [${a.completed ? "x" : " "}] **${a.task}** — ${a.assignee} *(Due ${a.dueDate})*`)
  );
  lines.push("");
  lines.push("## Full Transcript");
  meeting.transcript.forEach((t) =>
    lines.push(`- **${t.timestamp} — ${t.speakerLabel} (${t.speakerName}):** ${t.text}`)
  );
  return lines.join("\n");
}
