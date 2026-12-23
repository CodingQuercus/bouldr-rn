import { Directory, File, Paths } from 'expo-file-system';

/**
 * Photos are copied into the app's own documents folder so they survive
 * the picker's temporary cache being cleared. Only the file name is stored
 * in the database: on iOS the container path changes between installs.
 */
const dir = () => new Directory(Paths.document, 'route-images');

export async function storeImage(sourceUri: string): Promise<string> {
  const file = newFile(sourceUri.split('?')[0]);
  await new File(sourceUri).copy(file);
  return file.name;
}

/** A file in the image folder with a name nothing else has, and the same extension as the source. */
function newFile(source: string): File {
  const target = dir();
  target.create({ intermediates: true, idempotent: true });
  const ext = source.split('.').pop()?.toLowerCase();
  return new File(target, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext && ext.length <= 4 ? ext : 'jpg'}`);
}

export function imageUri(name: string | null | undefined): string | null {
  if (!name) return null;
  return new File(dir(), name).uri;
}

export function deleteImage(name: string | null | undefined) {
  if (!name) return;
  try {
    const f = new File(dir(), name);
    if (f.exists) f.delete();
  } catch {
    // A missing file is fine; the row is what matters.
  }
}

/** A stored photo's bytes as base64, for a backup, or null if the file is missing. */
export async function readImageBase64(name: string): Promise<string | null> {
  try {
    const f = new File(dir(), name);
    return f.exists ? await f.base64() : null;
  } catch {
    return null;
  }
}

/** Writes a photo from a backup to a new file and returns its name. Photos already there are never overwritten. */
export async function writeImageBase64(oldName: string, data: string): Promise<string> {
  const f = newFile(oldName);
  try {
    f.create();
    await f.write(data, { encoding: 'base64' });
  } catch (e) {
    deleteImage(f.name);
    throw e;
  }
  return f.name;
}

/** Deletes every photo that isn't in the list. */
export function deleteImagesExcept(keep: Set<string>) {
  try {
    for (const f of dir().list()) if (!keep.has(f.name)) deleteImage(f.name);
  } catch {
    // No folder yet, so nothing to clean up.
  }
}

export function deleteAllImages() {
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // Nothing to clean up.
  }
}
