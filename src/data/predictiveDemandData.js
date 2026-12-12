export const DEMAND_STORAGE_KEYS = {
  FESTIVALS: 'udyamini_demand_festivals_v1',
  RECIPES: 'udyamini_demand_recipes_v1',
  INVENTORY: 'udyamini_demand_inventory_v1',
  PRICE_HISTORY: 'udyamini_demand_price_history_v1',
  FESTIVAL_LINKS: 'udyamini_demand_festival_links_v1',
  PROCUREMENT: 'udyamini_demand_procurement_v1',
  PROCUREMENT_RECORDS: 'udyamini_demand_proc_records_v1',
  FORECASTS: 'udyamini_demand_forecasts_v1',
}

export const MEASUREMENT_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'pack']

export const DEFAULT_CONFIGURABLE_FESTIVALS = [
  {
    id: 'fest-raja-parba-2027',
    slug: 'raja-parba',
    nameEn: 'Raja Parba',
    nameOr: 'ରଜ ପର୍ବ',
    festivalDate: '2027-06-14',
    year: 2027,
    regionDistricts: ['Puri', 'Cuttack', 'Khordha', 'Bhubaneswar', 'Balasore', 'Nayagarh'],
    prepWindowDays: 21,
    demandWindowDays: 10,
    priorityCategorySlugs: ['pitha', 'sweets'],
    isVerified: true,
    notesEn:
      'Three-day Odisha agrarian festival prioritizing Arisa, Manda, Enduri, Kakara, Poda Pitha, and Chhena Poda.',
    notesOr:
      'ଓଡ଼ିଶାର ପ୍ରସିଦ୍ଧ ରଜ ପର୍ବ — ଆରିସା, ମଣ୍ଡା, ଏଣ୍ଡୁରି, କାକରା, ପୋଡ଼ ପିଠା ଓ ଛେନାପୋଡ଼ର ଅଧିକ ଚାହିଦା।',
  },
  {
    id: 'fest-rath-yatra-2027',
    slug: 'rath-yatra',
    nameEn: 'Rath Yatra',
    nameOr: 'ରଥଯାତ୍ରା',
    festivalDate: '2027-07-05',
    year: 2027,
    regionDistricts: ['Puri', 'Khordha', 'Cuttack', 'Bhubaneswar', 'All Odisha'],
    prepWindowDays: 21,
    demandWindowDays: 12,
    priorityCategorySlugs: ['sweets', 'snacks', 'pattachitra', 'artifacts', 'handicrafts'],
    isVerified: true,
    notesEn:
      'Puri Rath Yatra season prioritizing Khaja, Rasabali, traditional snacks, Pattachitra art, and cultural souvenirs.',
    notesOr:
      'ପୁରୀ ରଥଯାତ୍ରା ସମୟ — ଖଜା, ରସାବଳି, ଜଳଖିଆ, ପଟ୍ଟଚିତ୍ର ଓ ସାଂସ୍କୃତିକ କଳାକୃତିର ଚାହିଦା।',
  },
  {
    id: 'fest-nuakhai-2027',
    slug: 'nuakhai',
    nameEn: 'Nuakhai',
    nameOr: 'ନୂଆଖାଇ',
    festivalDate: '2027-09-05',
    year: 2027,
    regionDistricts: ['Sambalpur', 'Koraput', 'Balasore', 'All Odisha'],
    prepWindowDays: 21,
    demandWindowDays: 10,
    priorityCategorySlugs: ['pitha', 'organic', 'handloom'],
    isVerified: true,
    notesEn:
      'Western Odisha harvest festival prioritizing rice-based pithas, heirloom rice, millets, organic staples, and Sambalpuri handloom.',
    notesOr:
      'ପଶ୍ଚିମ ଓଡ଼ିଶାର ନୂଆଖାଇ କୃଷି ପର୍ବ — ଚାଉଳ ପିଠା, ଦେଶୀ ଚାଉଳ, ମାଣ୍ଡିଆ ଓ ସମ୍ବଲପୁରୀ ବସ୍ତ୍ର।',
  },
]

export const STARTER_RECIPE_TEMPLATES = {
  arisa: [
    { ingredientName: 'Rice flour', ingredientNameOr: 'ଅରୁଆ ଚାଉଳ ଚୂନା', quantityPerUnit: 0.3, unit: 'kg', wastagePercent: 3 },
    { ingredientName: 'Palm jaggery', ingredientNameOr: 'ତାଳ ଗୁଡ଼', quantityPerUnit: 0.2, unit: 'kg', wastagePercent: 2 },
    { ingredientName: 'Sesame seeds', ingredientNameOr: 'ଧଳା ରାଶି', quantityPerUnit: 0.03, unit: 'kg', wastagePercent: 2 },
    { ingredientName: 'Cooking oil', ingredientNameOr: 'ରନ୍ଧନ ତେଲ', quantityPerUnit: 0.12, unit: 'L', wastagePercent: 5 },
  ],
  manda: [
    { ingredientName: 'Rice flour', ingredientNameOr: 'ଅରୁଆ ଚାଉଳ ଚୂନା', quantityPerUnit: 0.25, unit: 'kg', wastagePercent: 3 },
    { ingredientName: 'Fresh coconut', ingredientNameOr: 'ତାଜା ନଡ଼ିଆ', quantityPerUnit: 1, unit: 'pcs', wastagePercent: 5 },
    { ingredientName: 'Palm jaggery', ingredientNameOr: 'ତାଳ ଗୁଡ଼', quantityPerUnit: 0.15, unit: 'kg', wastagePercent: 2 },
    { ingredientName: 'Green cardamom', ingredientNameOr: 'ଅଳେଇଚ', quantityPerUnit: 5, unit: 'g', wastagePercent: 2 },
  ],
}
