import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    let body: Record<string, unknown>
    try {
      body = await req.json()
    } catch {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const message = String(body?.message || '').trim()
    const language = body?.language === 'or' ? 'or' : 'en'
    const currentPath = String(body?.currentPath || '/')
    const history = Array.isArray(body?.history) ? body.history.slice(-8) : []

    if (!message) {
      return new Response(JSON.stringify({ ok: false, error: 'message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const authHeader = req.headers.get('Authorization') ?? ''

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: authHeader ? { Authorization: authHeader } : {} },
    })

    const [{ data: categoryRows }, { data: productRows }] = await Promise.all([
      supabase.from('categories').select('slug, name_en, name_or').eq('is_active', true).order('display_order'),
      supabase
        .from('products')
        .select(
          `
          id, slug, name_en, name_or, price, original_price, unit_en, unit_or,
          availability, fulfillment_type, stock_quantity, is_featured,
          categories (slug),
          shgs (name_en, name_or, district),
          product_images (storage_path, is_primary)
        `
        )
        .eq('is_published', true)
        .eq('moderation_status', 'approved')
        .order('featured_order', { ascending: true })
        .limit(40),
    ])

    const tokens = message
      .toLowerCase()
      .replace(/[^a-z0-9\u0B00-\u0B7F\s]/gi, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3)

    const mappedProducts = (Array.isArray(productRows) ? productRows : []).map((row) => {
      const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories
      const shg = Array.isArray(row.shgs) ? row.shgs[0] : row.shgs
      const imgs = Array.isArray(row.product_images) ? row.product_images : []
      const primaryImg = imgs.find((i) => i.is_primary) || imgs[0]
      return {
        id: row.id,
        slug: row.slug,
        nameEn: row.name_en,
        nameOr: row.name_or || row.name_en,
        price: Number(row.price) || 0,
        originalPrice: row.original_price ? Number(row.original_price) : null,
        unitEn: row.unit_en || 'pack',
        unitOr: row.unit_or || row.unit_en || 'ପ୍ୟାକ୍',
        availability: row.fulfillment_type === 'made_to_order' ? 'mto' : row.availability || 'instock',
        stockQuantity: Number(row.stock_quantity ?? 0),
        district: shg?.district || 'Odisha',
        shgName: shg?.name_en || 'UDYAMINI SHG',
        shgNameOr: shg?.name_or || shg?.name_en || 'ଉଦ୍ୟମିନୀ SHG',
        categorySlug: cat?.slug || '',
        imagePath: primaryImg?.storage_path || '/images/traditional-pitha-platter.jpg',
        isFeatured: Boolean(row.is_featured),
      }
    })

    const scored = mappedProducts
      .map((p) => {
        const hay = `${p.nameEn} ${p.nameOr} ${p.categorySlug} ${p.district} ${p.shgName}`.toLowerCase()
        let score = p.isFeatured ? 1 : 0
        for (const tok of tokens) {
          if (hay.includes(tok)) score += 3
        }
        return { p, score }
      })
      .sort((a, b) => b.score - a.score)

    const recommendedProducts = scored.slice(0, 4).map((x) => x.p)

    const geminiKey = Deno.env.get('GEMINI_API_KEY')
    if (!geminiKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          configured: false,
          reason: 'GEMINI_API_KEY not configured.',
          recommendedProducts,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const categoriesSummary = (Array.isArray(categoryRows) ? categoryRows : [])
      .map((c) => `${c.name_en} (/${c.slug})`)
      .join(', ')

    const catalogSnippet = recommendedProducts
      .map((p) => `- ${p.nameEn} (/products/${p.slug}): ₹${p.price}, ${p.shgName} (${p.district}), ${p.availability}`)
      .join('\n')

    const systemPrompt = `You are UDYAMINI AI Assistant for Odisha's women-led SHG digital marketplace.
Reply in ${language === 'or' ? 'Odia' : 'English'}.
Current route: ${currentPath}
Verified categories: ${categoriesSummary}
Verified platform routes you may reference verbatim: /explore, /odia-kitchen, /find-shgs, /cart, /account, /login, /register?type=seller, /seller/onboarding, /seller/support.
Verified pricing rules: Free delivery >= ₹1,500 (₹80 standard SHG shipping below ₹1,500). Bundle discount ₹150 for 2+ SHGs or >= ₹1,200. Coupon ODISHA100 gives ₹100 off on orders >= ₹300.
Live matching products:
${catalogSnippet}
Rules: Never invent products, prices, or policies. Return strict JSON: { "replyText": string, "suggestedFollowUps": string[], "needsSupportEscalation": boolean }.`

    const modelCandidates = Array.from(
      new Set(
        [
          Deno.env.get('GEMINI_MODEL'),
          'gemini-3.5-flash-lite',
          'gemini-2.5-flash-lite',
          'gemini-2.5-flash',
        ].filter(Boolean)
      )
    )

    let resp: Response | null = null
    let usedModel = ''
    for (const model of modelCandidates) {
      usedModel = String(model)
      resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          usedModel
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              ...history.map((m: Record<string, unknown>) => ({
                role: m.senderType === 'user' ? 'user' : 'model',
                parts: [{ text: String(m.content || '') }],
              })),
              { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser message: ${message}` }] },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      )
      if (resp.ok || resp.status !== 404) break
    }

    if (!resp || !resp.ok) {
      const errDetail = resp ? await resp.text() : 'No response from AI provider'
      return new Response(
        JSON.stringify({
          ok: false,
          configured: true,
          mode: 'ai_error',
          reason: `Gemini API returned HTTP ${resp?.status || 502}`,
          detail: errDetail.slice(0, 240),
          recommendedProducts,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const aiJson = await resp.json()
    const rawText = aiJson?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const parsed = JSON.parse(rawText)

    return new Response(
      JSON.stringify({
        ok: true,
        configured: true,
        mode: 'live_ai',
        model: usedModel,
        visitorRole: authHeader ? 'authenticated' : 'guest',
        replyText: String(parsed.replyText || ''),
        recommendedProducts,
        suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps) ? parsed.suggestedFollowUps.slice(0, 3) : [],
        needsSupportEscalation: Boolean(parsed.needsSupportEscalation),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
