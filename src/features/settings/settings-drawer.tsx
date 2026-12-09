"use client";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
      <DrawerContent className="px-4 pb-5 pt-4">
        <DrawerHeader className="pb-2">
          <DrawerTitle className="text-2xl">Settings</DrawerTitle>
          <DrawerDescription>Tweak your apps settings.</DrawerDescription>
        </DrawerHeader>
        <div className="divide-y divide-border/70">
          <div className="py-3">
            <span className="text-sm font-medium">Appearance</span>
            <RadioGroup
              aria-label="Appearance"
              value={resolvedTheme ?? "dark"}
              onChange={setTheme}
              className="mt-3 grid grid-cols-2 gap-2"
            >
              {themes.map(({ value, label, background, page, ink }) => (
                <Radio
                  key={value}
                  value={value}
                  className="group/radio cursor-pointer rounded-lg border border-border bg-card p-2 outline-none transition-colors hover:border-primary/50"
                >
                  <div
                    className="flex h-18 items-center justify-center rounded-md"
                    style={{ background }}
                    aria-hidden="true"
                  >
                    <div
                      className="w-24 rounded-xs px-3 py-2 shadow-sm"
                      style={{ background: page, color: ink }}
                    >
                      <p className="font-serif text-[10px] leading-tight">
                        A quiet place to read
                      </p>
                      <div className="mt-2 h-px w-full bg-current opacity-20" />
                      <div className="mt-1 h-px w-2/3 bg-current opacity-20" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-1 pt-2 text-sm font-medium">
                    {label}
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      className="size-4 text-primary opacity-0 group-data-selected/radio:opacity-100"
                    />
                  </div>
                </Radio>
              ))}
            </RadioGroup>
          </div>
          <div className="py-3">
            <div className="flex items-center justify-between gap-3 text-sm font-medium">
              <span>Audiobook skip interval</span>
              <span className="tabular-nums">{skipSeconds}s</span>
            </div>
            <div className="mt-3 flex flex-col gap-3 px-2">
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
          </div>
          <div className="py-3">
            <h3 className="text-sm font-medium">Default book folder</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose where Add book opens.
            </p>
            {canPickFolder === true ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p
                  className="min-w-0 flex-1 truncate text-sm font-medium"
                  title={defaultFolder?.name}
                  aria-live="polite"
                >
                  {defaultFolder?.name ?? "No folder selected"}
                </p>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="outline"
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
              </div>
            ) : canPickFolder === false ? (
              <p className="mt-2 text-sm text-muted-foreground">
                This browser cannot set a default folder. Add book still opens
                its file picker.
              </p>
            ) : null}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
