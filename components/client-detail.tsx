import { Badge } from "@/components/ui/badge";
import { ClientContactList } from "@/components/client-contact-list";
import { money, pct } from "@/lib/format";
import type { ClientAggregate } from "@/lib/types";

function ClientBadges({
  client,
  collectionPct,
}: {
  client: ClientAggregate;
  collectionPct: number;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {client.novemberBill != null ? (
        <Badge variant="outline">Nov bill {money(client.novemberBill)}</Badge>
      ) : null}
      {client.currentBalance != null ? (
        <Badge variant="info">Balance {money(client.currentBalance)}</Badge>
      ) : null}
      <Badge variant="secondary">Collection {pct(collectionPct, 0)}</Badge>
    </div>
  );
}

export function ClientMeta({
  client,
  showContacts,
}: {
  client: ClientAggregate;
  showContacts: boolean;
}) {
  if (!showContacts) return null;
  const hasDetails =
    client.doctorName ||
    client.poc ||
    client.contact ||
    client.email ||
    client.notes ||
    client.feedback;
  if (!hasDetails) return null;
  const collectionPct = client.totals.billed
    ? (client.totals.paid / client.totals.billed) * 100
    : 0;

  return (
    <div className="space-y-3 text-xs">
      <ClientBadges client={client} collectionPct={collectionPct} />
      <div className="text-muted-foreground">
        <ClientContactList client={client} variant="meta" />
      </div>
      {client.notes || client.feedback ? (
        <p className="rounded-xl border border-border/80 bg-card px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {client.feedback || client.notes}
        </p>
      ) : null}
    </div>
  );
}

export function ClientCollectionBadges({ client }: { client: ClientAggregate }) {
  const collectionPct = client.totals.billed
    ? (client.totals.paid / client.totals.billed) * 100
    : 0;
  return <ClientBadges client={client} collectionPct={collectionPct} />;
}
