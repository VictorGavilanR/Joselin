import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import { SAVE_TIMEOUT_MS, toSaveResult, type SaveResult } from './saveResult.ts'

const BUCKET = 'avatars'
/** Lifetime of the links used to show the photo. */
export const SIGNED_URL_SECONDS = 60 * 60

/** Path of the current photo in the bucket, kept in the user's metadata. */
export function avatarPathOf(user: User): string | null {
  const path: unknown = user.user_metadata?.avatar_path
  return typeof path === 'string' && path !== '' ? path : null
}

/** Temporary link to a photo of the private bucket. */
export async function getAvatarUrl(path: string) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS)

  if (error) throw error
  return data.signedUrl
}

/** Rejects once `ms` have passed; the request itself is not cancelled. */
function withTimeout<T>(promise: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out')), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

async function setAvatarPath(path: string | null): Promise<SaveResult> {
  try {
    const { error } = await withTimeout(
      supabase.auth.updateUser({ data: { avatar_path: path } }),
      SAVE_TIMEOUT_MS,
    )
    return toSaveResult({ error, status: error?.status ?? 0 })
  } catch {
    return 'unconfirmed'
  }
}

/** Best effort: a photo left behind only takes up space. */
function removeObject(path: string) {
  supabase.storage
    .from(BUCKET)
    .remove([path])
    .catch(() => {})
}

/**
 * Uploads the photo under a new name, so a cached link never shows an old one,
 * then makes it the current photo and removes the previous one.
 */
export async function saveAvatar(
  userId: string,
  photo: Blob,
  previousPath: string | null,
): Promise<SaveResult> {
  const path = `${userId}/avatar-${Date.now()}.jpg`

  try {
    const { error } = await withTimeout(
      supabase.storage.from(BUCKET).upload(path, photo, { contentType: 'image/jpeg' }),
      SAVE_TIMEOUT_MS,
    )
    // The current photo has not changed, whatever happened to the upload.
    if (error) return 'rejected'
  } catch {
    return 'rejected'
  }

  const result = await setAvatarPath(path)
  // Unconfirmed: either photo may be the current one, so both stay.
  if (result === 'saved' && previousPath) removeObject(previousPath)
  if (result === 'rejected') removeObject(path)
  return result
}

/** Goes back to the logo and removes the photo. */
export async function removeAvatar(path: string): Promise<SaveResult> {
  const result = await setAvatarPath(null)
  if (result === 'saved') removeObject(path)
  return result
}
