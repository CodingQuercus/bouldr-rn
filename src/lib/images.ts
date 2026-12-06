import { Directory, File, Paths } from 'expo-file-system';

/**
 * Photos are copied into the app's own documents folder so they survive
 * the picker's temporary cache being cleared. Only the file name is stored
 * in the database: on iOS the container path changes between installs.
 */
const dir = () => new Directory(Paths.document, 'route-images');

export async function storeImage(sourceUri: string): Promise<string> {
  const target = dir();
  target.create({ intermediates: true, idempotent: true });
  const ext = sourceUri.split('?')[0].split('.').pop()?.toLowerCase();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext && ext.length <= 4 ? ext : 'jpg'}`;
  await new File(sourceUri).copy(new File(target, name));
  return name;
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

/** Writes a photo from a backup back into the image folder under its old name. */
export function writeImageBase64(name: string, data: string) {
  const target = dir();
  target.create({ intermediates: true, idempotent: true });
  const f = new File(target, name);
  if (f.exists) f.delete();
  f.create();
  f.write(data, { encoding: 'base64' });
}

export function deleteAllImages() {
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // Nothing to clean up.
  }
}
