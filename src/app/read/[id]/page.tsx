"use client";

import ReadingScreen, {
  ReadingLoadingScreen,
} from "@/features/reading/reading-screen";
import { useParams } from "next/navigation";
import { Suspense, ViewTransition } from "react";

export default function Page() {
  return (
    <ViewTransition default="page">
      <Suspense fallback={<ReadingLoadingScreen />}>
        <ReadPage />
      </Suspense>
    </ViewTransition>
  );
}

function ReadPage() {
  const { id } = useParams<{ id: string }>();
  return <ReadingScreen key={id} id={id} />;
}
