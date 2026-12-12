import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { resolvePublicStorageUrl, STORAGE_BUCKETS, uploadProductImage } from './storageService'

const STUDIO_LOCAL_KEY = 'udyamini_instant_studio_projects_v1'

function readLocalProjects(shgId) {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(`${STUDIO_LOCAL_KEY}__${shgId || 'local'}`)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalProjects(shgId, list) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(`${STUDIO_LOCAL_KEY}__${shgId || 'local'}`, JSON.stringify(list))
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function isSchemaMissing(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.code === '42P01' ||
    err?.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  )
}

/**
 * Invokes the secure `instant-studio-ai` Edge Function for AI copy generation or AI image
 * processing. Never exposes API keys in the browser and never pretends unconfigured AI succeeded.
 */
export async function invokeInstantStudioAi({
  operation,
  productHint,
  categoryHint,
  sellerIngredients,
  packagingInput,
}) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      configured: false,
      reason: 'Supabase backend is not configured. Sign in with an SHG account to use server AI.',
    }
  }

  const { data, error } = await supabase.functions.invoke('instant-studio-ai', {
    body: {
      operation,
      productHint,
      categoryHint,
      sellerIngredients,
      packagingInput,
    },
  })

  if (error) {
    return {
      ok: false,
      configured: false,
      reason: error.message || 'Instant Studio Edge Function is unreachable or not yet deployed.',
    }
  }

  return data || { ok: false, configured: false, reason: 'Empty response from Edge Function.' }
}

export async function fetchStudioProjectsForShg(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    return readLocalProjects(shgId)
  }

  const { data, error } = await supabase
    .from('instant_studio_projects')
    .select('*, instant_studio_assets (*)')
    .eq('shg_id', shgId)
    .order('created_at', { ascending: false })

  if (error) {
    if (isSchemaMissing(error)) {
      return readLocalProjects(shgId)
    }
    return []
  }

  return (Array.isArray(data) ? data : []).map((row) => ({
    id: row.id,
    shgId: row.shg_id,
    productId: row.product_id,
    title: row.title,
    operationType: row.operation_type,
    stylePreset: row.style_preset,
    originalImagePath: row.original_image_path,
    originalImageUrl: resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, row.original_image_path),
    approvalStatus: row.approval_status,
    generatedCopy: row.generated_copy_json || {},
    createdAt: row.created_at,
    assets: (Array.isArray(row.instant_studio_assets) ? row.instant_studio_assets : []).map((a) => ({
      id: a.id,
      role: a.asset_role,
      storagePath: a.storage_path,
      publicUrl: resolvePublicStorageUrl(a.storage_bucket || STORAGE_BUCKETS.PRODUCT_IMAGES, a.storage_path),
      width: a.width,
      height: a.height,
      isApproved: Boolean(a.is_approved),
      isAiGenerated: Boolean(a.is_ai_generated),
      providerNote: a.provider_note || '',
    })),
    fromSupabase: true,
  }))
}

export async function saveStudioProjectAndAssets({
  userId,
  shgId,
  title,
  operationType,
  stylePreset,
  originalFile,
  originalPreviewUrl,
  processedBlob,
  processedDataUrl,
  assetRole = 'generated',
  width,
  height,
  productId = null,
  generatedCopy = {},
  approvalStatus = 'approved',
}) {
  if (!isSupabaseConfigured || !supabase || !userId || !shgId) {
    const localList = readLocalProjects(shgId)
    const id = `studio-${Date.now()}`
    const project = {
      id,
      shgId,
      productId,
      title: title || 'Studio Product Image',
      operationType,
      stylePreset,
      originalImagePath: originalPreviewUrl || '',
      originalImageUrl: originalPreviewUrl || '',
      approvalStatus,
      generatedCopy,
      createdAt: new Date().toISOString(),
      assets: [
        {
          id: `asset-${Date.now()}`,
          role: assetRole,
          storagePath: processedDataUrl,
          publicUrl: processedDataUrl,
          width,
          height,
          isApproved: approvalStatus === 'approved',
          isAiGenerated: false,
          providerNote: 'Local Studio Canvas Edit',
        },
      ],
    }
    writeLocalProjects(shgId, [project, ...localList])
    return { ok: true, project, localFallback: true }
  }

  let origStoragePath = ''
  if (originalFile) {
    const upOrig = await uploadProductImage({ userId, file: originalFile })
    if (!upOrig.ok) return { ok: false, error: upOrig.error }
    origStoragePath = upOrig.storagePath
  }

  let genStoragePath = ''
  if (processedBlob) {
    const genFile = new File([processedBlob], `studio-${Date.now()}.png`, { type: 'image/png' })
    const upGen = await uploadProductImage({ userId, file: genFile })
    if (!upGen.ok) return { ok: false, error: upGen.error }
    genStoragePath = upGen.storagePath
  }

  const { data: projRow, error: projErr } = await supabase
    .from('instant_studio_projects')
    .insert({
      shg_id: shgId,
      product_id: productId || null,
      title: title || 'Studio Product Photo',
      operation_type: operationType,
      style_preset: stylePreset,
      original_image_path: origStoragePath,
      approval_status: approvalStatus,
      generated_copy_json: generatedCopy,
      created_by: userId,
    })
    .select('*')
    .single()

  if (projErr) {
    if (isSchemaMissing(projErr)) {
      const localList = readLocalProjects(shgId)
      const project = {
        id: `studio-${Date.now()}`,
        shgId,
        productId,
        title: title || 'Studio Product Image',
        operationType,
        stylePreset,
        originalImagePath: origStoragePath || originalPreviewUrl || '',
        originalImageUrl: resolvePublicStorageUrl(
          STORAGE_BUCKETS.PRODUCT_IMAGES,
          origStoragePath || originalPreviewUrl || ''
        ),
        approvalStatus,
        generatedCopy,
        createdAt: new Date().toISOString(),
        assets: [
          {
            id: `asset-${Date.now()}`,
            role: assetRole,
            storagePath: genStoragePath || processedDataUrl,
            publicUrl: genStoragePath
              ? resolvePublicStorageUrl(STORAGE_BUCKETS.PRODUCT_IMAGES, genStoragePath)
              : processedDataUrl,
            width,
            height,
            isApproved: approvalStatus === 'approved',
            isAiGenerated: false,
            providerNote: 'Uploaded to product-images bucket',
          },
        ],
      }
      writeLocalProjects(shgId, [project, ...localList])
      return { ok: true, project, localFallback: true }
    }
    return { ok: false, error: projErr.message }
  }

  const assetInserts = []
  if (origStoragePath) {
    assetInserts.push({
      project_id: projRow.id,
      shg_id: shgId,
      asset_role: 'original',
      storage_bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
      storage_path: origStoragePath,
      is_approved: true,
      is_ai_generated: false,
    })
  }
  if (genStoragePath) {
    assetInserts.push({
      project_id: projRow.id,
      shg_id: shgId,
      asset_role: assetRole,
      storage_bucket: STORAGE_BUCKETS.PRODUCT_IMAGES,
      storage_path: genStoragePath,
      width,
      height,
      mime_type: 'image/png',
      is_approved: approvalStatus === 'approved',
      is_ai_generated: false,
      provider_note: 'Studio Canvas Export',
    })
  }
  if (assetInserts.length > 0) {
    await supabase.from('instant_studio_assets').insert(assetInserts)
  }

  const projects = await fetchStudioProjectsForShg(shgId)
  return { ok: true, project: projects.find((p) => p.id === projRow.id) || projRow }
}

export async function attachStudioImageToProduct({ shgId, productId, storagePath, altText }) {
  if (!isSupabaseConfigured || !supabase || !shgId || !productId || !storagePath) {
    return { ok: false, error: 'Product and uploaded image path are required.' }
  }
  const { error: prodErr } = await supabase
    .from('products')
    .update({ primary_image_path: storagePath, updated_at: new Date().toISOString() })
    .eq('id', productId)
    .eq('shg_id', shgId)

  if (prodErr) return { ok: false, error: prodErr.message }

  await supabase.from('product_images').insert({
    product_id: productId,
    storage_path: storagePath,
    alt_text: altText || 'SHG Studio product image',
    is_primary: true,
    display_order: 0,
  })

  return { ok: true }
}

export async function deleteStudioAssetOrProject({ shgId, projectId, assetId }) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    const localList = readLocalProjects(shgId)
    const next = assetId
      ? localList.map((p) =>
          p.id === projectId ? { ...p, assets: p.assets.filter((a) => a.id !== assetId) } : p
        )
      : localList.filter((p) => p.id !== projectId)
    writeLocalProjects(shgId, next)
    return { ok: true }
  }

  if (assetId) {
    const { error } = await supabase
      .from('instant_studio_assets')
      .delete()
      .eq('id', assetId)
      .eq('shg_id', shgId)
    if (error) return { ok: false, error: error.message }
    return { ok: true }
  }

  const { error } = await supabase
    .from('instant_studio_projects')
    .delete()
    .eq('id', projectId)
    .eq('shg_id', shgId)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
