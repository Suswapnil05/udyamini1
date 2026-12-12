import { isSupabaseConfigured, supabase } from '../lib/supabase'

export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  SHG_PRIVATE_DOCS: 'shg-private-docs',
  USER_AVATARS: 'user-avatars',
  SUPPORT_ATTACHMENTS: 'support-attachments',
  EXPENSE_RECEIPTS: 'expense-receipts',
}

function sanitizeFileName(name) {
  return String(name || 'file')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'upload'
}

export function resolvePublicStorageUrl(bucket, storagePath) {
  if (!storagePath) return ''
  if (storagePath.startsWith('/') || storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
    return storagePath
  }
  if (!isSupabaseConfigured || !supabase) return storagePath
  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath)
  return data?.publicUrl || storagePath
}

async function uploadToBucket({ bucket, userId, prefix, file }) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase Storage is not configured.' }
  }
  if (!userId || !file) {
    return { ok: false, error: 'Authenticated user and file are required.' }
  }

  const objectPath = `${userId}/${prefix ? `${prefix}-` : ''}${Date.now()}-${sanitizeFileName(file.name)}`
  const { error } = await supabase.storage.from(bucket).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  return {
    ok: true,
    bucket,
    storagePath: objectPath,
    fileName: file.name,
    mimeType: file.type || '',
    fileSizeBytes: file.size || 0,
  }
}

export async function uploadProductImage({ userId, file }) {
  const res = await uploadToBucket({
    bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
    userId,
    prefix: 'prod',
    file,
  })
  if (!res.ok) return res
  return {
    ...res,
    publicUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, res.storagePath),
  }
}

export async function uploadPrivateShgDocument({ userId, docType, file }) {
  return uploadToBucket({
    bucket: STORAGE_BUCKETS.SHG_PRIVATE_DOCS,
    userId,
    prefix: docType || 'doc',
    file,
  })
}

export async function uploadUserAvatar({ userId, file }) {
  const res = await uploadToBucket({
    bucket: STORAGE_BUCKETS.USER_AVATARS,
    userId,
    prefix: 'avatar',
    file,
  })
  if (!res.ok) return res
  return {
    ...res,
    publicUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.USER_AVATARS, res.storagePath),
  }
}

export async function uploadSupportAttachment({ userId, file }) {
  return uploadToBucket({
    bucket: STORAGE_BUCKETS.SUPPORT_ATTACHMENTS,
    userId,
    prefix: 'ticket',
    file,
  })
}

export async function uploadExpenseReceipt({ userId, file }) {
  return uploadToBucket({
    bucket: STORAGE_BUCKETS.EXPENSE_RECEIPTS,
    userId,
    prefix: 'expense',
    file,
  })
}

export async function createSignedPrivateFileUrl(bucket, storagePath, expiresInSeconds = 300) {
  if (!isSupabaseConfigured || !supabase || !storagePath) return null
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds)
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}
