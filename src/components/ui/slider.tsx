"use client";

import { cn } from "cn";
import type { ReactNode } from "react";
import {
  SliderFill,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
  type SliderProps as SliderPrimitiveProps,
} from "react-aria-components";

type SliderValue = number | number[];
type SliderProps<T extends SliderValue = SliderValue> = Omit<
  SliderPrimitiveProps<T>,
  "className"
> & {
  className?: string;
  valueTooltip?: (value: number) => ReactNode;
};

function Slider<T extends SliderValue = SliderValue>({
  className,
  valueTooltip,
  ...props
}: SliderProps<T>) {
  return (
    <SliderPrimitive
      className={cn(
        "group relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col",
        className,
      )}
      data-slot="slider"
      {...props}
    >
      {({ state }) => {
        return (
          <>
            <SliderTrack
              data-slot="slider-track"
              className="relative grow overflow-hidden rounded-4xl bg-muted ring-1 ring-inset ring-border select-none dark:ring-0 data-horizontal:h-3 data-horizontal:w-full data-vertical:h-full data-vertical:w-3"
            >
              <SliderFill
                data-slot="slider-range"
                className="absolute bg-primary select-none data-horizontal:h-full data-vertical:w-full"
              />
            </SliderTrack>
            {state.values.map((_, index) => (
              <SliderThumb
                data-slot="slider-thumb"
                key={index}
                index={index}
                className={cn(
                  "block size-4 shrink-0 rounded-4xl border border-primary bg-background dark:bg-white shadow-sm ring-ring/50 transition-colors select-none group-data-horizontal:top-[50%] group-data-vertical:left-[50%] hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50",
                  valueTooltip && "group/thumb relative",
                )}
              >
                {valueTooltip && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-[11px] leading-none font-medium text-background tabular-nums opacity-0 shadow-md transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/thumb:opacity-100 group-focus-visible/thumb:opacity-100 group-data-[dragging]/thumb:opacity-100 motion-reduce:transition-none"
                  >
                    {valueTooltip(state.values[index])}
                  </span>
                )}
              </SliderThumb>
            ))}
          </>
        );
      }}
    </SliderPrimitive>
  );
}

export { Slider };
