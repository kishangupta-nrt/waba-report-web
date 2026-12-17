import { Mail, Phone, Stethoscope, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

function ContactEmail({ email, meta }: { email: string; meta: boolean }) {
  return (
    <a
      href={`mailto:${email}`}
      onClick={meta ? (event) => event.stopPropagation() : undefined}
      className={cn(
        meta ? "flex min-w-0 items-center gap-2 break-all hover:text-foreground" : "flex items-start gap-2 break-all text-primary hover:underline",
      )}
    >
      <Mail className={meta ? "size-3.5 shrink-0" : "mt-0.5 size-3 shrink-0"} />
      <span className={cn(!meta && "min-w-0 break-words")}>{email}</span>
    </a>
  );
}

export function ClientContactList({
  client,
  variant,
}: {
  client: ClientAggregate;
  variant: "card" | "meta";
}) {
  const meta = variant === "meta";
  const fields = [
    { key: "doctor", icon: Stethoscope, value: client.doctorName, tabular: false },
    { key: "poc", icon: UserRound, value: client.poc, tabular: false },
    { key: "contact", icon: Phone, value: client.contact, tabular: true },
  ].filter((field) => field.value);

  if (!fields.length && !client.email) return null;

  return (
    <div className={cn(meta ? "grid gap-1.5 sm:grid-cols-2" : "space-y-1.5")}>
      {fields.map(({ key, icon: Icon, value, tabular }) => (
        <p key={key} className={meta ? "flex items-center gap-2" : "flex items-start gap-2"}>
          <Icon className={meta ? "size-3.5 shrink-0" : "mt-0.5 size-3 shrink-0"} />
          <span
            className={cn(
              !meta && "min-w-0 break-words",
              !meta && tabular && "tabular",
            )}
          >
            {value}
          </span>
        </p>
      ))}
      {client.email ? <ContactEmail email={client.email} meta={meta} /> : null}
    </div>
  );
}
