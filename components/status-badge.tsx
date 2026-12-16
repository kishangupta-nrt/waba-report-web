import { Badge } from "@/components/ui/badge";
import { statusKey, serviceKey } from "@/lib/aggregate";

const variants: Record<string, "success" | "secondary" | "warning" | "destructive" | "violet" | "outline"> = {
  Active: "success",
  Inactive: "secondary",
  "Karix / legacy": "warning",
  Restricted: "destructive",
  "Payment follow-up": "violet",
  Migrated: "warning",
  "Migrated to another provider": "warning",
  Unknown: "outline",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = statusKey(status);
  return (
    <Badge variant={variants[key] ?? "outline"} className={className} title={status}>
      {key}
    </Badge>
  );
}

export function PlanBadge({ serviceType }: { serviceType: string }) {
  const key = serviceKey(serviceType);
  if (key === "Prepaid") return <Badge variant="info">Prepaid</Badge>;
  if (key === "Postpaid") return <Badge variant="secondary">Postpaid</Badge>;
  return <Badge variant="outline">{serviceType || "—"}</Badge>;
}
