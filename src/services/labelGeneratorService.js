import { LABEL_TEMPLATES } from '../data/labelTemplatesData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const LABELS_LOCAL_KEY = 'udyamini_saved_labels_v1'

function isSchemaMissing(err) {
  const msg = String(err?.message || '').toLowerCase()
  return (
    err?.code === '42P01' ||
    err?.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  )
}

export async function fetchLabelTemplates() {
  if (!isSupabaseConfigured || !supabase) return LABEL_TEMPLATES
  const { data, error } = await supabase.from('product_label_templates').select('*')
  if (error || !Array.isArray(data) || data.length === 0) return LABEL_TEMPLATES
  return data.map((row) => ({
    slug: row.slug,
    nameEn: row.name_en,
    nameOr: row.name_or || row.name_en,
    isFoodTemplate: Boolean(row.is_food_template),
    defaultWidthMm: Number(row.default_width_mm) || 85,
    defaultHeightMm: Number(row.default_height_mm) || 55,
    applicableFields: Array.isArray(row.applicable_fields) ? row.applicable_fields : [],
  }))
}

export async function fetchSavedLabelsForShg(shgId) {
  if (!isSupabaseConfigured || !supabase || !shgId) {
    try {
      const raw = window.localStorage.getItem(`${LABELS_LOCAL_KEY}__${shgId || 'local'}`)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  const { data, error } = await supabase
    .from('product_labels')
    .select('*, product_nutrition (*)')
    .eq('shg_id', shgId)
    .order('created_at', { ascending: false })

  if (error) {
    if (isSchemaMissing(error)) {
      try {
        const raw = window.localStorage.getItem(`${LABELS_LOCAL_KEY}__${shgId}`)
        return raw ? JSON.parse(raw) : []
      } catch {
        return []
      }
    }
    return []
  }

  return Array.isArray(data) ? data : []
}

export async function saveProductLabelRecord({
  userId,
  shgId,
  productId,
  label,
  nutrition,
  isFoodTemplate,
}) {
  const saveLocal = () => {
    try {
      const key = `${LABELS_LOCAL_KEY}__${shgId || 'local'}`
      const existing = JSON.parse(window.localStorage.getItem(key) || '[]')
      const record = {
        id: `lbl-${Date.now()}`,
        ...label,
        nutrition: isFoodTemplate ? nutrition : null,
        createdAt: new Date().toISOString(),
      }
      window.localStorage.setItem(key, JSON.stringify([record, ...existing]))
      return { ok: true, label: record, localFallback: true }
    } catch (err) {
      return { ok: false, error: err?.message || 'Unable to save label locally.' }
    }
  }

  if (!isSupabaseConfigured || !supabase || !shgId || !userId) {
    return saveLocal()
  }

  let nutritionId = null
  if (isFoodTemplate && nutrition && nutrition.energyKcal !== '') {
    const { data: nutRow, error: nutErr } = await supabase
      .from('product_nutrition')
      .insert({
        shg_id: shgId,
        product_id: productId || null,
        serving_size: nutrition.servingSize || '100 g',
        energy_kcal: nutrition.energyKcal !== '' ? Number(nutrition.energyKcal) : null,
        protein_g: nutrition.proteinG !== '' ? Number(nutrition.proteinG) : null,
        carbohydrates_g: nutrition.carbohydratesG !== '' ? Number(nutrition.carbohydratesG) : null,
        total_sugars_g: nutrition.totalSugarsG !== '' ? Number(nutrition.totalSugarsG) : null,
        added_sugars_g: nutrition.addedSugarsG !== '' ? Number(nutrition.addedSugarsG) : null,
        total_fat_g: nutrition.totalFatG !== '' ? Number(nutrition.totalFatG) : null,
        saturated_fat_g: nutrition.saturatedFatG !== '' ? Number(nutrition.saturatedFatG) : null,
        trans_fat_g: nutrition.transFatG !== '' ? Number(nutrition.transFatG) : null,
        sodium_mg: nutrition.sodiumMg !== '' ? Number(nutrition.sodiumMg) : null,
        data_source: nutrition.dataSource || 'seller_verified',
        is_seller_verified: Boolean(nutrition.isSellerVerified),
      })
      .select('id')
      .single()

    if (nutErr) {
      if (isSchemaMissing(nutErr)) return saveLocal()
      return { ok: false, error: nutErr.message }
    }
    nutritionId = nutRow?.id || null
  }

  const { data: lblRow, error: lblErr } = await supabase
    .from('product_labels')
    .insert({
      shg_id: shgId,
      product_id: productId || null,
      template_slug: label.templateSlug,
      size_preset: label.sizePreset,
      width_mm: Number(label.widthMm),
      height_mm: Number(label.heightMm),
      product_name_en: label.productNameEn,
      product_name_or: label.productNameOr || '',
      shg_name: label.shgName,
      net_quantity: label.netQuantity || '',
      mrp: label.mrp !== '' ? Number(label.mrp) : null,
      mfg_date: label.mfgDate || null,
      best_before_date: label.bestBeforeDate || null,
      expiry_date: label.expiryDate || null,
      batch_number: label.batchNumber || '',
      ingredients: label.ingredients || '',
      allergen_declarations: label.allergenDeclarations || '',
      storage_instructions: label.storageInstructions || '',
      packer_details: label.packerDetails || '',
      support_contact: label.supportContact || '',
      qr_url: label.qrUrl || '',
      nutrition_id: nutritionId,
      fssai_declaration_verified: Boolean(label.fssaiDeclarationVerified),
      created_by: userId,
    })
    .select('*')
    .single()

  if (lblErr) {
    if (isSchemaMissing(lblErr)) return saveLocal()
    return { ok: false, error: lblErr.message }
  }

  return { ok: true, label: lblRow }
}
