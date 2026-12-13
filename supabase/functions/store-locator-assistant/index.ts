const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const KNOWN_DISTRICTS = [
  'bhubaneswar',
  'cuttack',
  'puri',
  'pipili',
  'raghurajpur',
  'sambalpur',
  'balasore',
  'koraput',
  'nayagarh',
  'khordha',
  'berhampur',
  'kandhamal',
]

const CATEGORY_PATTERNS = [
  { slug: 'pitha', re: /pitha|arisa|manda|enduri|kakara|poda|ପିଠା/i },
  { slug: 'pickles', re: /pickle|ambula|kasundi|achaar|ଆଚାର|ଆମ୍ବୁଲ/i },
  { slug: 'badi', re: /badi|papad|ବଡ଼ି|ପାମ୍ପଡ଼/i },
  { slug: 'sweets', re: /sweet|chhena|rasabali|khaja|ମିଠା/i },
  { slug: 'pattachitra', re: /pattachitra|talapatra|palm.?leaf|ପଟ୍ଟଚିତ୍ର/i },
  { slug: 'artifacts', re: /artifact|dhokra|brass|wood|କଳାକୃତି/i },
  { slug: 'handicrafts', re: /handicraft|applique|applique|pipili|bamboo|terracotta|cane|ହସ୍ତଶିଳ୍ପ/i },
  { slug: 'handloom', re: /handloom|sambalpuri|ikat|saree|textile|stole|ହସ୍ତତନ୍ତ/i },
  { slug: 'organic', re: /organic|turmeric|honey|millet|ragi|ଜୈବିକ/i },
  { slug: 'traditional-food', re: /food|kitchen|snack|ଖାଦ୍ୟ/i },
]

function parseQueryDeterministically(query) {
  const q = String(query || '').trim()
  const lower = q.toLowerCase()
  const pinMatch = q.match(/\b7[567]\d{4}\b/)
  const matchedDistrict = KNOWN_DISTRICTS.find((d) => lower.includes(d)) || ''
  const matchedCategory = CATEGORY_PATTERNS.find((c) => c.re.test(lower))?.slug || 'all'
  const nearbyRequested = /\bnear\b|\bnearby\b|\bclosest\b|\baround me\b|ନିକଟସ୍ଥ/.test(lower)

  return {
    district: matchedDistrict,
    pinCode: pinMatch ? pinMatch[0] : '',
    category: matchedCategory,
    nearbyRequested,
    searchText: matchedDistrict || matchedCategory !== 'all' || pinMatch ? '' : q,
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.json().catch(() => ({}))
    const query = String(body?.query || '').trim()
    if (!query) {
      return new Response(JSON.stringify({ ok: false, error: 'query is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const fallbackFilters = parseQueryDeterministically(query)
    const geminiKey = Deno.env.get('GEMINI_API_KEY')
    if (!geminiKey) {
      return new Response(
        JSON.stringify({ ok: true, mode: 'deterministic_parser', filters: fallbackFilters }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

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
                    text: `Translate this Odisha SHG store search query into strict JSON filters ONLY (never invent store names). Allowed category values: all, traditional-food, pitha, pickles, badi, sweets, organic, pattachitra, artifacts, handicrafts, handloom. Keys: district (string), pinCode (string), category (string), nearbyRequested (boolean), searchText (string). Query: "${query}"`,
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
        JSON.stringify({ ok: true, mode: 'deterministic_fallback', filters: fallbackFilters }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const json = await resp.json()
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const parsed = JSON.parse(rawText)
    return new Response(
      JSON.stringify({ ok: true, mode: 'ai_structured_filters', filters: { ...fallbackFilters, ...parsed } }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Unable to parse search query' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
