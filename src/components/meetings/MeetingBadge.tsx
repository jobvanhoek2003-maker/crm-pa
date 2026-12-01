import { Badge } from "@/components/ui/Badge";
import { formLabel } from "@/lib/meetings";

// Online / fysiek / telefonisch, met een klein icoon.
export function MeetingBadge({ form }: { form: string }) {
  const tone = form === "ONLINE" ? "accent" : form === "PHONE" ? "warn" : "neutral";
  return (
    <Badge tone={tone} className="gap-1">
      {form === "ONLINE" ? (
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="1.5" y="3.5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.5 7l4-2.5v7L10.5 9" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      ) : form === "PHONE" ? (
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 2.5h3l1 3-1.8 1.2a8 8 0 003.1 3.1L10.5 8l3 1v3a1.5 1.5 0 01-1.6 1.5A10.5 10.5 0 012 4.1 1.5 1.5 0 013 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 14s4.5-4 4.5-7.5a4.5 4.5 0 10-9 0C3.5 10 8 14 8 14z" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )}
      {formLabel(form)}
    </Badge>
  );
}
