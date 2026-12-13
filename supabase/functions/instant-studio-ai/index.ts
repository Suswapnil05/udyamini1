import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: userData, error: userErr } = await supabase.auth.getUser()
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Verify caller owns an active SHG (never trust frontend-supplied shgId)
    const { data: shgRow } = await supabase
      .from('shgs')
      .select('id, name_en, district, verification_status, account_status')
      .eq('owner_user_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!shgRow?.id) {
      return new Response(JSON.stringify({ ok: false, error: 'Verified SHG ownership required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body = await req.json().catch(() => ({}))
    const operation = body?.operation || 'generate_copy'

    if (operation === 'process_image') {
      const imageProviderKey = Deno.env.get('IMAGE_GEN_API_KEY') || Deno.env.get('GEMINI_API_KEY')
      if (!imageProviderKey) {
        return new Response(
          JSON.stringify({
            ok: false,
            configured: false,
            reason:
              'AI image-generation provider secret (IMAGE_GEN_API_KEY / GEMINI_API_KEY) is not configured on this Edge Function. Use the built-in Studio Crop, Rotate, Brightness/Sharpness & Canvas Frame tools locally.',
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Provider configured: return clear instruction until specific image-editing endpoint is bound
      return new Response(
        JSON.stringify({
          ok: false,
          configured: false,
          reason:
            'Image-editing model endpoint is not bound for direct binary pixel transformation. Local Studio Canvas tools remain available.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (operation === 'generate_copy') {
      const geminiKey = Deno.env.get('GEMINI_API_KEY')
      if (!geminiKey) {
        return new Response(
          JSON.stringify({
            ok: false,
            configured: false,
            reason: 'GEMINI_API_KEY secret is not configured in Supabase Edge Function secrets.',
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const productHint = String(body?.productHint || '').trim()
      const categoryHint = String(body?.categoryHint || '').trim()
      const sellerIngredients = String(body?.sellerIngredients || '').trim()
      const packagingInput = String(body?.packagingInput || '').trim()

      const systemInstruction = `You are UDYAMINI Instant Studio AI assisting Odisha women SHG entrepreneurs (${shgRow.name_en}, ${shgRow.district}).
CRITICAL TRUTH RULES:
1. NEVER invent ingredients, origin districts beyond "${shgRow.district}", certifications (no fake FSSAI, GI tag, or organic claims), nutritional values, or material composition.
2. Only reference ingredients/materials explicitly provided by the seller: "${sellerIngredients || 'none provided'}".
3. Return strict JSON with keys: titleEn, titleOr, shortDesc, detailedDesc, highlights (array of 3 strings), suggestedCategory, tags (array of 4 strings), packagingDesc.`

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
      for (const model of modelCandidates) {
        resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            String(model)
          )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `${systemInstruction}\n\nProduct hint: ${productHint}\nCategory hint: ${categoryHint}\nPackaging hint: ${packagingInput}`,
                    },
                  ],
                },
              ],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        )
        if (resp.ok || resp.status !== 404) break
      }

      if (!resp || !resp.ok) {
        return new Response(
          JSON.stringify({ ok: false, configured: true, error: 'AI text provider returned an error' }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const json = await resp.json()
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
      const parsed = JSON.parse(rawText)

      return new Response(JSON.stringify({ ok: true, configured: true, copy: parsed }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ ok: false, error: 'Unsupported operation' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
