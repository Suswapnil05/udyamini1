import { ODIA_KITCHEN_SPOTLIGHT } from './homeData'
import { EXPLORE_COLLECTIONS, TRADITIONAL_FOOD_CATEGORY_IDS } from './productsData'

const ODIA_KITCHEN_CATEGORY_SLUGS = TRADITIONAL_FOOD_CATEGORY_IDS

function buildSearchText(product) {
  return [
    product.slug,
    product.name,
    product.nameOr,
    product.subtitle,
    product.description,
    product.descriptionOr,
    product.categoryLabel,
    product.categoryLabelOr,
    product.heritageTag,
    product.shgName,
    product.district,
    ...(Array.isArray(product.ingredients) ? product.ingredients : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

/**
 * Collection registry mapping every "Our Odia Kitchen" card/tag and Curated Showcase
 * to bilingual editorial metadata and product-matching predicates over Supabase catalog items.
 */
export const MARKETPLACE_COLLECTIONS = {
  'odia-kitchen': {
    id: 'odia-kitchen',
    eyebrow: 'Our Odia Kitchen',
    eyebrowOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର',
    title: 'Our Odia Kitchen — Heirloom Pithas, Pickles & Sun-Dried Staples',
    titleOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର — ପାରମ୍ପରିକ ପିଠା, ଆଚାର ଓ ବଡ଼ି',
    description:
      'Authentic homemade Odia pithas, sun-cured pickles, phula badi, sweets, and forest organic staples prepared by Odisha women SHGs.',
    descriptionOr:
      'ଓଡ଼ିଶାର ମହିଳା SHG ଗୋଷ୍ଠୀ ଦ୍ୱାରା ପ୍ରସ୍ତୁତ ଘରୋଇ ପିଠା, ଆଚାର, ଫୁଲ ବଡ଼ି, ମିଠା ଏବଂ ଜୈବିକ ସାମଗ୍ରୀ।',
    badge: 'SHG Kitchens',
    badgeOr: 'SHG ରୋଷେଇଘର',
    matches: (product) => ODIA_KITCHEN_CATEGORY_SLUGS.has(product.category),
  },
  'traditional-odia-pithas': {
    id: 'traditional-odia-pithas',
    categorySlug: 'pitha',
    eyebrow: 'Our Odia Kitchen',
    eyebrowOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର',
    title: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.title,
    titleOr: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.titleOr,
    description: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.description,
    descriptionOr: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.descriptionOr,
    badge: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.badge,
    badgeOr: ODIA_KITCHEN_SPOTLIGHT.pithaPlatter.badgeOr,
    matches: (product) =>
      product.category === 'pitha' ||
      product.slug === 'kakara-pitha' ||
      String(product.name || '').toLowerCase().includes('pitha'),
  },
  'arisa-pitha': {
    id: 'arisa-pitha',
    eyebrow: 'Traditional Odia Pithas',
    eyebrowOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
    title: 'Arisa Pitha',
    titleOr: 'ଆରିସା ପିଠା',
    description:
      'Crisp golden rice-flour rounds sweetened with palm jaggery and finished with toasted white sesame seeds.',
    descriptionOr:
      'ଜୈବିକ ଅରୁଆ ଚାଉଳ ଚୂନା, ତାଳ ଗୁଡ଼ ଓ ଭଜା ରାଶିରେ ତିଆରି ମଚମଚ ଆରିସା ପିଠା।',
    badge: 'MTO • Fresh Batch',
    badgeOr: 'ତାଜା ଅର୍ଡର',
    matches: (product) => {
      const text = buildSearchText(product)
      return text.includes('arisa') && (product.category === 'pitha' || text.includes('pitha'))
    },
    rankScore: (product) => (String(product.slug || '').includes('arisa') ? 0 : 1),
  },
  'manda-pitha': {
    id: 'manda-pitha',
    eyebrow: 'Traditional Odia Pithas',
    eyebrowOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
    title: 'Manda Pitha',
    titleOr: 'ମଣ୍ଡା ପିଠା',
    description:
      'Soft steamed rice-flour dumplings filled with grated coconut, fresh chhena, jaggery, and cardamom.',
    descriptionOr:
      'ନଡ଼ିଆ, ଛେନା, ଗୁଡ଼ ଓ ଅଳେଇଚ ପୁର ଦିଆ ବାମ୍ଫରେ ସିଝା ପାରମ୍ପରିକ ମଣ୍ଡା ପିଠା।',
    badge: 'MTO • Fresh Batch',
    badgeOr: 'ତାଜା ଅର୍ଡର',
    matches: (product) => {
      const text = buildSearchText(product)
      return text.includes('manda') && (product.category === 'pitha' || text.includes('pitha'))
    },
    rankScore: (product) => (String(product.slug || '').includes('manda') ? 0 : 1),
  },
  'enduri-pitha': {
    id: 'enduri-pitha',
    eyebrow: 'Traditional Odia Pithas',
    eyebrowOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
    title: 'Enduri Pitha',
    titleOr: 'ଏଣ୍ଡୁରି ପିଠା',
    description:
      'Aromatic turmeric-leaf steamed pithas stuffed with sweet coconut, chhena, and jaggery.',
    descriptionOr:
      'ହଳଦୀ ପତ୍ରର ସୁଗନ୍ଧିତ ବାସ୍ନାରେ ବାମ୍ଫରେ ସିଝା ନଡ଼ିଆ ଓ ଛେନା ପୁର ଦିଆ ଏଣ୍ଡୁରି ପିଠା।',
    badge: 'MTO • Fresh Batch',
    badgeOr: 'ତାଜା ଅର୍ଡର',
    matches: (product) => {
      const text = buildSearchText(product)
      return text.includes('enduri') && (product.category === 'pitha' || text.includes('pitha'))
    },
    rankScore: (product) => (String(product.slug || '').includes('enduri') ? 0 : 1),
  },
  'kakara-pitha': {
    id: 'kakara-pitha',
    eyebrow: 'Traditional Odia Pithas',
    eyebrowOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
    title: 'Kakara Pitha',
    titleOr: 'କାକରା ପିଠା',
    description:
      'Golden fried semolina and rice pockets stuffed with spiced grated coconut, jaggery, and green cardamom.',
    descriptionOr:
      'ସୁଜି ଓ ଚାଉଳ ଚୂନାରେ ତିଆରି ନଡ଼ିଆ ଓ ଅଳେଇଚ ପୁର ଦିଆ ସୁନେଲି କାକରା ପିଠା।',
    badge: 'MTO • Fresh Batch',
    badgeOr: 'ତାଜା ଅର୍ଡର',
    matches: (product) => {
      const text = buildSearchText(product)
      return text.includes('kakara') && (product.category === 'pitha' || text.includes('pitha'))
    },
    rankScore: (product) => (String(product.slug || '').includes('kakara') ? 0 : 1),
  },
  'poda-pitha': {
    id: 'poda-pitha',
    eyebrow: 'Traditional Odia Pithas',
    eyebrowOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ପିଠା',
    title: 'Poda Pitha',
    titleOr: 'ପୋଡ଼ ପିଠା',
    description:
      'Slow-roasted festive Odia rice and black-gram cake layered with coconut, jaggery, and cardamom.',
    descriptionOr:
      'ଚାଉଳ, ବିରି, ନଡ଼ିଆ, ଗୁଡ଼ ଓ ଅଳେଇଚରେ ଧୀରେ ଧୀରେ ସେକା ପାରମ୍ପରିକ ପୋଡ଼ ପିଠା।',
    badge: 'MTO • Fresh Batch',
    badgeOr: 'ତାଜା ଅର୍ଡର',
    matches: (product) => {
      const text = buildSearchText(product)
      return text.includes('poda') && (product.category === 'pitha' || text.includes('pitha'))
    },
    rankScore: (product) => (String(product.slug || '').includes('poda-pitha') ? 0 : 1),
  },
  'phula-badi': {
    id: 'phula-badi',
    categorySlug: 'badi',
    eyebrow: 'Our Odia Kitchen',
    eyebrowOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର',
    title: 'Phula Badi & Masala Papad',
    titleOr: 'ଫୁଲ ବଡ଼ି ଓ ମସଲା ପାମ୍ପଡ଼',
    description:
      'Crisp sun-dried black-gram badi and hand-rolled lentil papads from Keonjhar & Balasore.',
    descriptionOr: 'କେନ୍ଦୁଝର ଓ ବାଲେଶ୍ୱରର ଖରାରେ ଶୁଖା ବିରି ବଡ଼ି ଏବଂ ହାତ ତିଆରି ପାମ୍ପଡ଼।',
    badge: 'In-Stock',
    badgeOr: 'ଷ୍ଟକରେ ଉପଲବ୍ଧ',
    matches: (product) => product.category === 'badi',
  },
  'heirloom-pickles': {
    id: 'heirloom-pickles',
    categorySlug: 'pickles',
    eyebrow: 'Our Odia Kitchen',
    eyebrowOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର',
    title: 'Heirloom Pickles & Ambula',
    titleOr: 'ଘରୋଇ ଆଚାର ଓ ଆମ୍ବୁଲ',
    description:
      'Mustard-oil mango kasundi, lemon, and bamboo-shoot pickles aged in ceramic jars.',
    descriptionOr: 'ସୋରିଷ ତେଲ ଆମ୍ବ କସୁନ୍ଦି, ଲେମ୍ବୁ ଏବଂ କରଡ଼ି ଆଚାର ମାଟି ହାଣ୍ଡିରେ ପ୍ରସ୍ତୁତ।',
    badge: 'In-Stock',
    badgeOr: 'ଷ୍ଟକରେ ଉପଲବ୍ଧ',
    matches: (product) => product.category === 'pickles',
  },
  'odia-sweets': {
    id: 'odia-sweets',
    categorySlug: 'sweets',
    eyebrow: 'Our Odia Kitchen',
    eyebrowOr: 'ଆମ ଓଡ଼ିଆ ରୋଷେଇଘର',
    title: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.title,
    titleOr: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.titleOr,
    description: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.description,
    descriptionOr: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.descriptionOr,
    badge: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.badge,
    badgeOr: ODIA_KITCHEN_SPOTLIGHT.sweetsBanner.badgeOr,
    matches: (product) => product.category === 'sweets',
  },
  'fresh-made-to-order': {
    id: 'fresh-made-to-order',
    eyebrow: 'Prepared Fresh After Order',
    eyebrowOr: 'ଅର୍ଡର ପରେ ତାଜା ପ୍ରସ୍ତୁତ',
    title: 'Fresh Made-to-Order',
    titleOr: 'ତାଜା ଅର୍ଡର ଅନୁଯାୟୀ ପ୍ରସ୍ତୁତ',
    description:
      'Authentic Odia pithas and traditional sweets crafted fresh by women SHGs only after receiving your order.',
    descriptionOr:
      'ଆପଣଙ୍କ ଅର୍ଡର ମିଳିବା ପରେ ମହିଳା SHG ଗୋଷ୍ଠୀ ଦ୍ୱାରା ତାଜା ପ୍ରସ୍ତୁତ ପାରମ୍ପରିକ ପିଠା ଓ ମିଠା।',
    badge: 'Made-to-Order',
    badgeOr: 'ଅର୍ଡର ଅନୁଯାୟୀ',
    matches: (product) =>
      product.fulfillmentType === 'made_to_order' || product.availability === 'mto',
  },
  'traditional-food': {
    id: 'traditional-food',
    categorySlug: 'traditional-food',
    eyebrow: 'Odisha Culinary Heritage',
    eyebrowOr: 'ଓଡ଼ିଆ ଖାଦ୍ୟ ପରମ୍ପରା',
    title: 'Traditional Food',
    titleOr: 'ପାରମ୍ପରିକ ଓଡ଼ିଆ ଖାଦ୍ୟ',
    description:
      'Pithas, homemade pickles & ambula, sun-dried badi & papad, traditional snacks, sweets, and organic harvests.',
    descriptionOr:
      'ପିଠା, ଘରୋଇ ଆଚାର ଓ ଆମ୍ବୁଲ, ବଡ଼ି ଓ ପାମ୍ପଡ଼, ଜଳଖିଆ, ମିଠା ଏବଂ ଜୈବିକ ସାମଗ୍ରୀ।',
    badge: 'Traditional Food',
    badgeOr: 'ଓଡ଼ିଆ ଖାଦ୍ୟ',
    matches: (product) => ODIA_KITCHEN_CATEGORY_SLUGS.has(product.category),
  },
}

// Register Curated Showcases from EXPLORE_COLLECTIONS so clicking any showcase also renders full context.
for (const showcase of EXPLORE_COLLECTIONS) {
  if (!MARKETPLACE_COLLECTIONS[showcase.id]) {
    MARKETPLACE_COLLECTIONS[showcase.id] = {
      id: showcase.id,
      categorySlug: showcase.category,
      eyebrow: showcase.eyebrow || 'Curated Showcase',
      eyebrowOr: showcase.eyebrowOr || 'ବିଶେଷ ସଂଗ୍ରହ',
      title: showcase.title,
      titleOr: showcase.titleOr,
      description: showcase.description,
      descriptionOr: showcase.descriptionOr,
      badge: showcase.cta,
      badgeOr: showcase.ctaOr,
      matches: (product) => {
        if (showcase.category === 'pattachitra') {
          return (
            product.category === 'pattachitra' ||
            String(product.slug || '').includes('palm-leaf-scroll')
          )
        }
        return product.category === showcase.category
      },
    }
  }
}

export function getCollectionBySlug(slug) {
  if (!slug) return null
  return MARKETPLACE_COLLECTIONS[slug] || null
}

/**
 * Token-aware search matcher so multi-word queries like "Enduri Pitha" or "Poda Pitha"
 * match products whose title/subtitle/ingredients contain all search terms.
 */
export function matchesSearchTokens(product, rawQuery) {
  const normalized = String(rawQuery || '').trim().toLowerCase()
  if (!normalized) return true
  const haystack = buildSearchText(product)
  if (haystack.includes(normalized)) return true
  const tokens = normalized.split(/\s+/).filter(Boolean)
  return tokens.length > 0 && tokens.every((token) => haystack.includes(token))
}
