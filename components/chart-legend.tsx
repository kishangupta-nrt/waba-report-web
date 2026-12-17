import { cn } from "@/lib/utils";

export function ChartLegend({
  items,
  className,
}: {
  items: Array<{ label: string; color: string; value?: string }>;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1.5", className)}>
      {items.map((item) => (
        <span
          key={item.label}
          className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground"
        >
          <span
            className="size-1.5 rounded-full ring-2 ring-background"
            style={{ backgroundColor: item.color }}
          />
          {item.label}
          {item.value ? (
            <span className="tabular font-semibold text-foreground">{item.value}</span>
          ) : null}
        </span>
      ))}
    </div>
  );
}
