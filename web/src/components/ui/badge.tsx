import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "secondary" | "outline" | "success" | "warning" | "destructive" }) {
  const styles = {
    default: "bg-[--color-primary] text-[--color-primary-foreground]",
    secondary:
      "bg-[--color-secondary] text-[--color-secondary-foreground]",
    outline: "border border-[--color-border]",
    success: "bg-emerald-600 text-white",
    warning: "bg-amber-500 text-black",
    destructive:
      "bg-[--color-destructive] text-[--color-destructive-foreground]",
  } as const;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
