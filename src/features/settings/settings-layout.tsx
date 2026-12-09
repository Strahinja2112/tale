import {
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useId, type ReactNode } from "react";

export function SettingsContent({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <DrawerContent className="bg-background text-foreground [--drawer-bleed-background:var(--color-background)]">
      <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        <DrawerHeader className="mb-5">
          <DrawerTitle className="text-2xl font-semibold tracking-tight">
            {title}
          </DrawerTitle>
        </DrawerHeader>
        <div className="space-y-5">{children}</div>
      </div>
    </DrawerContent>
  );
}

export function SettingsGroup({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <h3
        id={titleId}
        className="mb-2 px-3 text-xs font-medium text-muted-foreground"
      >
        {title}
      </h3>
      <div className="overflow-hidden rounded-xl border border-border/70 bg-card text-card-foreground">
        {children}
      </div>
      {description && (
        <p className="mt-2 px-3 text-xs text-muted-foreground">{description}</p>
      )}
    </section>
  );
}
