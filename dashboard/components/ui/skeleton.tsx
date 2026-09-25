/* skeleton ka reusable UI component. Screens me isko import karte hain. */
import { cn } from "@/lib/utils";
function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-accent", className)} {...props} />;
}
export { Skeleton };
