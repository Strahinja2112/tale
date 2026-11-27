export async function readAudioMetadata(file: File) {
  const { parseBlob, selectCover } = await import("music-metadata");
  const { common } = await parseBlob(file, { duration: false });
  const picture = selectCover(common.picture);
  return {
    title: common.album?.trim() || common.title?.trim(),
    author: common.artist?.trim(),
    cover:
      picture?.format.startsWith("image/") && picture.data.length <= 20_000_000
        ? new Blob([new Uint8Array(picture.data)], { type: picture.format })
        : null,
  };
}
