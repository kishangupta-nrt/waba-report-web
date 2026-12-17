import { TableCell } from "@/components/ui/table";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

export function MoneyCell({
  value,
  tone = "default",
  className,
}: {
  value: number;
  tone?: "default" | "paid" | "pending";
  className?: string;
}) {
  return (
    <TableCell
      className={cn(
        "text-right font-semibold tabular",
        tone === "paid" && "text-emerald-600 dark:text-emerald-400",
        tone === "pending" && "text-rose-600 dark:text-rose-400",
        className,
      )}
    >
      {money(value)}
    </TableCell>
  );
}
