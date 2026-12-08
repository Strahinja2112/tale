import { useLocale } from "react-aria-components";

export function useDirection() {
  const { direction } = useLocale();
  return direction;
}
