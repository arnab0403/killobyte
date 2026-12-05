import { cn } from "@/lib/utils";
import "./shimmer.css";

// Renders a decorative loading placeholder sized to the content it stands in for.
export function Shimmer({ className }: { className: string }) {
  return <div aria-hidden="true" className={cn("ui-shimmer rounded-md", className)} />;
}
