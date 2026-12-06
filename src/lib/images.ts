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

export function deleteAllImages() {
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // Nothing to clean up.
  }
}
