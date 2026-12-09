export type LinkedFile = {
  handle: FileSystemFileHandle;
  name: string;
  size: number;
};

export function linkFile(handle: FileSystemFileHandle, file: File): LinkedFile {
  return { handle, name: file.name, size: file.size };
}

type PermissionHandle = FileSystemHandle & {
  requestPermission?: () => Promise<PermissionState>;
};

export async function requestFileAccess(handle: PermissionHandle) {
  try {
    await handle.requestPermission?.();
  } catch {
    throw new Error(
      "Could not request access to the original files. Try again.",
    );
  }
}

export async function openFile(
  source: File | LinkedFile,
  requestAccess: boolean,
): Promise<File> {
  if (!("handle" in source)) return source;

  if (requestAccess) await requestFileAccess(source.handle);
  try {
    return await source.handle.getFile();
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") {
      throw new Error(
        "The original file is missing. Check that your drive or SD card is connected.",
      );
    }
    throw new Error(
      "Could not access the original file. Check your file permissions and try again.",
    );
  }
}
