/**
 * Metadata, options, storage keys, and bilingual benefit highlights
 * for SHG Seller Onboarding (/seller/onboarding).
 */

export const ONBOARDING_DRAFT_STORAGE_KEY = 'udyamini_shg_onboarding_draft'
export const ONBOARDING_SUBMISSIONS_STORAGE_KEY = 'udyamini_shg_onboarding_submissions'

export const DEFAULT_ONBOARDING_DRAFT = {
  shgName: '',
  registrationNumber: '',
  establishedYear: '',
  memberCount: '',
  shgCategory: '',
  contactName: '',
  mobile: '',
  email: '',
  district: 'Puri',
  block: '',
  gramPanchayat: '',
  villageTown: '',
  fullAddress: '',
  pinCode: '',
  mainCategory: '',
  productsToSell: '',
  shortDescription: '',
  businessExperience: '',
  photoDocument: null,
  certificateDocument: null,
  declarationAccepted: false,
}

export const SHG_TYPE_OPTIONS = [
  { value: 'women-shg', label: 'Women Self-Help Group (Mission Shakti / NRLM)', labelOr: 'ମହିଳା ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ (ମିଶନ ଶକ୍ତି / NRLM)' },
  { value: 'producer-group', label: 'Women Producer Group (PG)', labelOr: 'ମହିଳା ଉତ୍ପାଦକ ଗୋଷ୍ଠୀ' },
  { value: 'handloom-collective', label: 'Handloom Weaver Collective', labelOr: 'ହସ୍ତତନ୍ତ ବୁଣାକାର ଗୋଷ୍ଠୀ' },
  { value: 'artisan-cluster', label: 'Handicraft & Artisan Cluster', labelOr: 'ହସ୍ତଶିଳ୍ପ ଓ କାରିଗର ଗୋଷ୍ଠୀ' },
  { value: 'organic-collective', label: 'Rural & Tribal Harvest Collective', labelOr: 'ଗ୍ରାମୀଣ ଓ ଆଦିବାସୀ ଜୈବିକ ଗୋଷ୍ଠୀ' },
]

export const ODISHA_ONBOARDING_DISTRICTS = [
  'Puri',
  'Khordha',
  'Cuttack',
  'Sambalpur',
  'Balasore',
  'Nayagarh',
  'Koraput',
  'Ganjam',
  'Mayurbhanj',
  'Keonjhar',
  'Sundargarh',
  'Bargarh',
  'Bhadrak',
  'Jajpur',
  'Kendrapara',
  'Kandhamal',
  'Rayagada',
  'Bolangir',
  'Kalahandi',
  'Dhenkanal',
]

export const MAIN_PRODUCT_CATEGORIES = [
  { value: 'pitha', label: 'Traditional Pitha', labelOr: 'ପାରମ୍ପରିକ ପିଠା' },
  { value: 'snacks', label: 'Homemade Snacks', labelOr: 'ଘରୋଇ ଜଳଖିଆ' },
  { value: 'pickles', label: 'Homemade Pickles', labelOr: 'ଘରୋଇ ଆଚାର' },
  { value: 'badi', label: 'Badi & Papad', labelOr: 'ବଡ଼ି ଓ ପାମ୍ପଡ଼' },
  { value: 'sweets', label: 'Traditional Sweets', labelOr: 'ପାରମ୍ପରିକ ମିଠା' },
  { value: 'organic', label: 'Organic Products', labelOr: 'ଜୈବିକ ସାମଗ୍ରୀ' },
  { value: 'handloom', label: 'Handloom & Sarees', labelOr: 'ହସ୍ତତନ୍ତ ଓ ଶାଢ଼ୀ' },
  { value: 'handicrafts', label: 'Handicrafts', labelOr: 'ହସ୍ତଶିଳ୍ପ' },
]

export const BUSINESS_EXPERIENCE_OPTIONS = [
  { value: '', label: 'Select experience (optional)', labelOr: 'ଅଭିଜ୍ଞତା ବାଛନ୍ତୁ (ଐଚ୍ଛିକ)' },
  { value: 'new', label: 'Just Starting (< 1 year)', labelOr: 'ନୂତନ ଆରମ୍ଭ (< ୧ ବର୍ଷ)' },
  { value: '1-3', label: '1 – 3 Years', labelOr: '୧ – ୩ ବର୍ଷ' },
  { value: '3-5', label: '3 – 5 Years', labelOr: '୩ – ୫ ବର୍ଷ' },
  { value: '5+', label: '5+ Years Collective Heritage', labelOr: '୫+ ବର୍ଷର ଅଭିଜ୍ଞତା' },
]

export const HERO_HIGHLIGHTS = [
  {
    id: 'reach',
    icon: 'Globe2',
    text: 'Reach customers across Odisha and beyond.',
    textOr: 'ଓଡ଼ିଶା ଏବଂ ବାହାରେ ଗ୍ରାହକଙ୍କ ନିକଟରେ ପହଞ୍ଚନ୍ତୁ।',
  },
  {
    id: 'showcase',
    icon: 'Sparkles',
    text: 'Showcase traditional homemade products.',
    textOr: 'ପାରମ୍ପରିକ ଘରୋଇ ସାମଗ୍ରୀ ପ୍ରଦର୍ଶନ କରନ୍ତୁ।',
  },
  {
    id: 'income',
    icon: 'TrendingUp',
    text: 'Grow your SHG income directly.',
    textOr: 'ଆପଣଙ୍କ SHG ଆୟ ସିଧାସଳଖ ବୃଦ୍ଧି କରନ୍ତୁ।',
  },
  {
    id: 'digital',
    icon: 'Smartphone',
    text: 'Manage your business digitally.',
    textOr: 'ଡିଜିଟାଲ୍ ଭାବେ ବ୍ୟବସାୟ ପରିଚାଳନା କରନ୍ତୁ।',
  },
]

export const ONBOARDING_BENEFITS = [
  {
    id: 'digital-storefront',
    icon: 'Store',
    tone: 'primary',
    title: 'Digital Storefront',
    titleOr: 'ଡିଜିଟାଲ୍ ଦୋକାନ',
    description:
      'Present your Self-Help Group name, district heritage, kitchen story, and full product catalog online.',
    descriptionOr:
      'ଆପଣଙ୍କ SHG ନାମ, ଜିଲ୍ଲା ପରିଚୟ, ରୋଷେଇଘର କାହାଣୀ ଓ ସାମଗ୍ରୀ ଅନଲାଇନରେ ପ୍ରଦର୍ଶନ କରନ୍ତୁ।',
  },
  {
    id: 'wider-reach',
    icon: 'Users',
    tone: 'secondary',
    title: 'Wider Customer Reach',
    titleOr: 'ବ୍ୟାପକ ଗ୍ରାହକ ପହଞ୍ଚ',
    description:
      'Connect beyond weekly local haats to families in Bhubaneswar, Cuttack, Puri, Rourkela, and across India.',
    descriptionOr:
      'ସାପ୍ତାହିକ ହାଟ ବାହାରେ ଭୁବନେଶ୍ୱର, କଟକ, ପୁରୀ ଓ ସାରା ଭାରତର ପରିବାରଙ୍କ ସହ ଯୋଡ଼ିହୁଅନ୍ତୁ।',
  },
  {
    id: 'simple-orders',
    icon: 'ClipboardCheck',
    tone: 'tertiary',
    title: 'Simple Order Management',
    titleOr: 'ସରଳ ଅର୍ଡର ପରିଚାଳନା',
    description:
      'Accept ready In-Stock orders or Made-to-Order fresh batches tailored to your group capacity.',
    descriptionOr:
      'ଆପଣଙ୍କ ଗୋଷ୍ଠୀର ସାମର୍ଥ୍ୟ ଅନୁଯାୟୀ ଷ୍ଟକ୍ କିମ୍ବା ଅର୍ଡର-ଆଧାରିତ ତାଜା ବ୍ୟାଚ୍ ଗ୍ରହଣ କରନ୍ତୁ।',
  },
  {
    id: 'business-growth',
    icon: 'TrendingUp',
    tone: 'primary',
    title: 'Business Growth Opportunities',
    titleOr: 'ବ୍ୟବସାୟ ବୃଦ୍ଧିର ସୁଯୋଗ',
    description:
      'Move past seasonal exhibition fairs with year-round direct demand, festival gifting, and repeat buyers.',
    descriptionOr:
      'କେବଳ ମେଳା ଓ ପ୍ରଦର୍ଶନୀରେ ସୀମିତ ନରହି ବର୍ଷସାରା ସିଧାସଳଖ ଗ୍ରାହକ ଓ ଉତ୍ସବ ଅର୍ଡର ପାଆନ୍ତୁ।',
  },
  {
    id: 'cultural-heritage',
    icon: 'Landmark',
    tone: 'secondary',
    title: 'Showcase Odisha’s Cultural Heritage',
    titleOr: 'ଓଡ଼ିଶାର ଐତିହ୍ୟ ପ୍ରଦର୍ଶନ',
    description:
      'Highlight authentic regional pithas, sun-cured badi, Sambalpuri weaves, and folk craft pride.',
    descriptionOr:
      'ଅସଲ ଓଡ଼ିଆ ପିଠା, ଫୁଲ ବଡ଼ି, ସମ୍ବଲପୁରୀ ବସ୍ତ୍ର ଓ ଲୋକଶିଳ୍ପର ଗୌରବ ବଜାୟ ରଖନ୍ତୁ।',
  },
  {
    id: 'transparent-earnings',
    icon: 'Wallet',
    tone: 'tertiary',
    title: 'Transparent Earnings Overview',
    titleOr: 'ସ୍ୱଚ୍ଛ ଆୟ ବିବରଣୀ',
    description:
      'Maintain fair direct pricing without layers of middlemen taking away artisan and kitchen margins.',
    descriptionOr:
      'ମଧ୍ୟସ୍ଥି ବିନା ସ୍ୱଚ୍ଛ ମୂଲ୍ୟ ନିର୍ଦ୍ଧାରଣ କରି ନିଜ ପରିଶ୍ରମର ସମ୍ପୂର୍ଣ୍ଣ ଲାଭ ପାଆନ୍ତୁ।',
  },
]
