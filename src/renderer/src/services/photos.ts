import { supabase } from '@renderer/lib/supabase'
import type { Photo, PickedImage } from '../../../shared/types'

const PHOTOS_BUCKET = 'photos'
const SIGNED_URL_EXPIRY_SECONDS = 3600

//matching exact snakecase cols of public.photos in my DB
interface PhotoRow {
  id: string
  user_id: string
  file_path: string
  file_name: string
  size_bytes: number
  created_at: string
}

export interface ListPhotosResult {
  photos: Photo[]
  signedUrls: Record<string, string> // keyed by photo.id so Gallery can look them up in O(1)
}

//making an untrusted filename safe for storage object
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_') //inside bracket means in b/w
    .replace(/^\.+/, '') //strips leading dots

  return cleaned || 'photo'
}

//converting postgres snake_case row into our apps camelCase phto type
function mapPhotoRow(row: PhotoRow): Photo {
  return {
    id: row.id,
    userId: row.user_id,
    filePath: row.file_path,
    fileName: row.file_name,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at
  }
}

export async function uploadPhoto(userId: string, image: PickedImage): Promise<Photo> {
  //1.build filePath:
  const filePath = `${userId}/${crypto.randomUUID()}-${sanitizeFileName(image.name)}`
  //2.create a blob:
  const blob = new Blob([new Uint8Array(image.data)], { type: image.mimeType })
  //3. upload to storage:
  const { error: uploadError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .upload(filePath, blob, { contentType: image.mimeType, upsert: false })

  if (uploadError) {
    throw new Error(uploadError.message)
  }
  //4. now insert a row into photos Table:
  const { data, error: dbError } = await supabase
    .from('photos')
    .insert({
      user_id: userId,
      file_path: filePath,
      file_name: image.name,
      size_bytes: image.sizeBytes
    })
    .select()
    .single()

  if (dbError || !data) {
    //Compensating cleanup
    await supabase.storage.from(PHOTOS_BUCKET).remove([filePath])
    throw new Error(`Failed to save photo: ${dbError?.message ?? 'No row returned'}`)
  }

  return mapPhotoRow(data as PhotoRow)
}

export async function listPhotos(): Promise<ListPhotosResult> {
  //1. query the photos table
  const { data, error: dbError } = await supabase
    .from('photos')
    .select('*')
    .order('created_at', { ascending: false })
  if (dbError) {
    throw new Error(`Failed to load photos: ${dbError.message}`)
  }
  //2. map row to Photo[]
  const photos = ((data ?? []) as PhotoRow[]).map(mapPhotoRow)
  if (photos.length === 0) {
    return { photos: [], signedUrls: {} }
  }
  //3. Batch-mint signed URLs in ONE network call
  const paths = photos.map((photo) => photo.filePath)

  const { data: signedData, error: signError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_EXPIRY_SECONDS)
  if (signError) {
    throw new Error(signError.message)
  }

  const urlByPath = new Map<string, string>()
  for (const item of signedData ?? []) {
    if (item.path && item.signedUrl) {
      urlByPath.set(item.path, item.signedUrl)
    }
  }

  const signedUrls: Record<string, string> = {}
  for (const photo of photos) {
    const url = urlByPath.get(photo.filePath)
    if (url) {
      signedUrls[photo.id] = url
    }
  }

  return { photos, signedUrls }
}

// Delete Storage object first, then DB row — if Storage delete fails, the row remains so the user can retry
export async function deletePhoto(photo: Photo): Promise<void> {
  const { error: storageError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .remove([photo.filePath])

  if (storageError) {
    throw new Error(`Failed to delete photo file: ${storageError.message}`)
  }

  // Always filter by id — RLS prevents deleting other users' rows, but .eq('id', ...) scopes it to this one photo
  const { error: dbError } = await supabase.from('photos').delete().eq('id', photo.id)

  if (dbError) {
    throw new Error(`Failed to delete photo record: ${dbError.message}`)
  }
}

/* REGEX:-
^ inside [...] means NOT(negation): "match any character that is NOT a letter, digit, dot, underscore, or hyphen".
^ outside [...] (like /^\.+/) means start of the string.

*/
