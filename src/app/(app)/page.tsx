import Library from "@/features/library/library";
import { ViewTransition } from "react";

export default function Page() {
  return (
    <ViewTransition default="page">
      <Library />
    </ViewTransition>
  );
}
