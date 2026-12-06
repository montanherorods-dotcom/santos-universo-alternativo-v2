import { badgeVariants } from "@/components/ui/badge";
import { COUNTRIES } from "@/sim/data";
import { cn } from "@/lib/utils";

export function countryLabel(code: string): string {
  const normalized = code.trim().toUpperCase();
  return normalized === "ECU" ? "EQU" : normalized;
}

export function CountryBadge({ country }: { country: string }) {
  const code = countryLabel(country);
  const name = COUNTRIES.find((c) => countryLabel(c.code) === code)?.name ?? code;
  return (
    <span
      title={name}
      aria-label={`País: ${name}`}
      className={cn(badgeVariants({ variant: "outline" }), "inline-flex h-5 w-10 shrink-0 justify-center rounded-sm bg-secondary px-1 py-0 align-middle text-xs font-semibold leading-none")}
    >
      {code}
    </span>
  );
}