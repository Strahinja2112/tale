"use client";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { RadioGroup } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { useAppShell } from "@/hooks/use-app-shell";
import {
  audiobookSkipOptions,
  setAudiobookSkipSeconds,
  useAudiobookSkipSeconds,
} from "@/hooks/use-audiobook-skip";
import { Settings02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Radio } from "react-aria-components";
import { toast } from "sonner";
import { SettingsContent, SettingsGroup } from "./settings-layout";

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
};

const themes = [
  {
    value: "light",
    label: "Light",
    background: "#f7f4f9",
    page: "#ffffff",
    ink: "#382e42",
  },
  {
    value: "dark",
    label: "Dark",
    background: "#25202d",
    page: "#302a38",
    ink: "#eee8f3",
  },
  {
    value: "olive",
    label: "Olive",
    background: "#22291e",
    page: "#303a2c",
    ink: "#e8ebdc",
  },
  {
    value: "midnight",
    label: "Midnight",
    background: "#1d2028",
    page: "#292d37",
    ink: "#e4e8ed",
  },
] as const;

export default function SettingsDrawer() {
  const [open, setOpen] = useState(false);
  const [canPickFolder, setCanPickFolder] = useState<boolean | null>(null);
  const [folderBusy, setFolderBusy] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const { defaultFolder, setDefaultFolder } = useAppShell();
  const skipSeconds = useAudiobookSkipSeconds();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setCanPickFolder(
        "showDirectoryPicker" in window && "showOpenFilePicker" in window,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function chooseFolder() {
    const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
    if (!picker || folderBusy) return;
    setFolderBusy(true);
    void picker
      .call(window)
      .then(setDefaultFolder)
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        toast.error("Could not save default folder. Try again.");
      })
      .finally(() => setFolderBusy(false));
  }

  function clearFolder() {
    if (folderBusy) return;
    setFolderBusy(true);
    void setDefaultFolder(null)
      .catch(() => toast.error("Could not clear default folder. Try again."))
      .finally(() => setFolderBusy(false));
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Open settings"
        onPress={() => setOpen(true)}
      >
        <HugeiconsIcon
          icon={Settings02Icon}
          strokeWidth={1.7}
          className="size-5"
        />
      </Button>
      <SettingsContent title="Settings">
        <SettingsGroup title="Appearance">
          <RadioGroup
            aria-label="Appearance"
            value={resolvedTheme ?? "dark"}
            onChange={setTheme}
            className="gap-0 divide-y divide-border/70"
          >
            {themes.map(({ value, label, background, page, ink }) => (
              <Radio
                key={value}
                value={value}
                className="group/radio flex min-h-10 cursor-pointer items-center gap-3 px-3 py-1.5 text-sm outline-none hover:bg-muted/50 data-focus-visible:bg-muted"
              >
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border/60"
                  style={{ background }}
                  aria-hidden="true"
                >
                  <span
                    className="grid size-4 place-items-center rounded-xs font-serif text-[10px]"
                    style={{ background: page, color: ink }}
                  >
                    Aa
                  </span>
                </span>
                <span className="flex-1">{label}</span>
                <HugeiconsIcon
                  icon={Tick02Icon}
                  className="size-4 text-primary opacity-0 group-data-selected/radio:opacity-100"
                  aria-hidden="true"
                />
              </Radio>
            ))}
          </RadioGroup>
        </SettingsGroup>
        <SettingsGroup title="Audiobooks">
          <div className="flex min-h-10 items-center justify-between gap-3 border-b border-border/70 px-3 py-2 text-sm">
            <span>Skip interval</span>
            <span className="tabular-nums text-muted-foreground">
              {skipSeconds}s
            </span>
          </div>
          <div className="flex flex-col gap-2 px-5 pt-3 pb-2">
            <Slider
              minValue={0}
              maxValue={audiobookSkipOptions.length - 1}
              step={1}
              value={audiobookSkipOptions.indexOf(skipSeconds)}
              aria-label={`Audiobook skip interval, ${skipSeconds} seconds`}
              onChange={(index) =>
                setAudiobookSkipSeconds(String(audiobookSkipOptions[index]))
              }
            />
            <div className="relative h-7 w-full" aria-hidden="true">
              {audiobookSkipOptions.map((seconds, index) => (
                <div
                  key={seconds}
                  className="absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] tabular-nums text-muted-foreground"
                  style={{
                    left: `${(index / (audiobookSkipOptions.length - 1)) * 100}%`,
                  }}
                >
                  <span className="h-2 w-px bg-border" />
                  <span>{seconds}s</span>
                </div>
              ))}
            </div>
          </div>
        </SettingsGroup>
        <SettingsGroup
          title="Library"
          description={
            canPickFolder === false
              ? "This browser cannot set a default folder. Add book still opens its file picker."
              : "Choose where Add book opens."
          }
        >
          <div className="flex min-h-10 items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="shrink-0">Default book folder</span>
            {canPickFolder === true && (
              <span
                className="min-w-0 truncate text-muted-foreground"
                title={defaultFolder?.name}
                aria-live="polite"
              >
                {defaultFolder?.name ?? "None"}
              </span>
            )}
          </div>
          {canPickFolder === true && (
            <div className="flex justify-end gap-1 border-t border-border/70 px-2 py-1">
              <Button
                variant="ghost"
                size="sm"
                onPress={chooseFolder}
                isDisabled={folderBusy}
              >
                {folderBusy
                  ? "Please wait…"
                  : defaultFolder
                    ? "Change folder"
                    : "Choose folder"}
              </Button>
              {defaultFolder && (
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={clearFolder}
                  isDisabled={folderBusy}
                  aria-label="Clear default book folder"
                >
                  Clear
                </Button>
              )}
            </div>
          )}
        </SettingsGroup>
      </SettingsContent>
    </Drawer>
  );
}
