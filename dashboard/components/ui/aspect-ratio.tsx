/* aspect ratio ka reusable UI component. Screens me isko import karte hain. */
"use client";

import { AspectRatio as AspectRatioPrimitive } from "radix-ui";
function AspectRatio({
  ...props
}: React.ComponentProps<typeof AspectRatioPrimitive.Root>) {
  return <AspectRatioPrimitive.Root data-slot="aspect-ratio" {...props} />;
}
export { AspectRatio };
