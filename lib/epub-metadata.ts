export async function readEpubMetadata(file: File) {
  const { default: ePub } = await import("epubjs");
  const parsed = ePub(await file.arrayBuffer());
  try {
    await parsed.ready;
    const metadata = await parsed.loaded.metadata;
    const path = await parsed.loaded.cover;
    let cover: Blob | null = null;
    if (path) {
      try {
        const image = await parsed.archive.getBlob(path);
        if (image?.type.startsWith("image/")) cover = image;
      } catch { /* Some EPUBs have a missing cover; reading still works. */ }
    }
    return { title: metadata.title?.trim(), author: metadata.creator?.trim(), cover };
  } finally { parsed.destroy(); }
}
