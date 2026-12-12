/**
 * Illustrative SHG entrepreneur stories and community impact data for the SHG Stories page (/stories).
 * All photographs use locally hosted assets in /public/images/.
 * Community impact numbers are clearly flagged as illustrative sample figures for demonstration.
 */

export const STORY_DISTRICTS = [
  {
    slug: 'all',
    name: 'All Districts',
    nameOr: 'ସମସ୍ତ ଜିଲ୍ଲା',
    shgCount: 140,
  },
  {
    slug: 'puri',
    name: 'Puri',
    nameOr: 'ପୁରୀ',
    shgCount: 28,
    specialty: 'Pitha, Pickles & Pattachitra',
    specialtyOr: 'ପିଠା, ଆଚାର ଓ ପଟ୍ଟଚିତ୍ର',
  },
  {
    slug: 'sambalpur',
    name: 'Sambalpur',
    nameOr: 'ସମ୍ବଲପୁର',
    shgCount: 19,
    specialty: 'Sambalpuri Ikat & Bandha Weaves',
    specialtyOr: 'ସମ୍ବଲପୁରୀ ଇକତ୍ ଓ ବାନ୍ଧ ବସ୍ତ୍ର',
  },
  {
    slug: 'koraput',
    name: 'Koraput',
    nameOr: 'କୋରାପୁଟ',
    shgCount: 14,
    specialty: 'Millets, Forest Honey & Turmeric',
    specialtyOr: 'ମାଣ୍ଡିଆ, ଜଙ୍ଗଲ ମହୁ ଓ ହଳଦୀ',
  },
  {
    slug: 'cuttack',
    name: 'Cuttack',
    nameOr: 'କଟକ',
    shgCount: 24,
    specialty: 'Kakara Pitha & Coastal Preserves',
    specialtyOr: 'କାକରା ପିଠା ଓ ଆମ୍ବୁଲ ଆଚାର',
  },
  {
    slug: 'balasore',
    name: 'Balasore',
    nameOr: 'ବାଲେଶ୍ୱର',
    shgCount: 16,
    specialty: 'Sun-Cured Phula Badi & Papad',
    specialtyOr: 'ଫୁଲ ବଡ଼ି ଓ ବିରି ପାମ୍ପଡ଼',
  },
  {
    slug: 'nayagarh',
    name: 'Nayagarh',
    nameOr: 'ନୟାଗଡ଼',
    shgCount: 12,
    specialty: 'Sal-Leaf Chhena Poda & Sweets',
    specialtyOr: 'ଶାଳପତ୍ର ଛେନାପୋଡ଼ ଓ ମିଠା',
  },
  {
    slug: 'bhubaneswar',
    name: 'Bhubaneswar',
    nameOr: 'ଭୁବନେଶ୍ୱର',
    shgCount: 32,
    specialty: 'Festive Pitha Assortment Boxes',
    specialtyOr: 'ଉତ୍ସବ ପିଠା ଥାଳି ଓ ଜଳଖିଆ',
  },
  {
    slug: 'khordha',
    name: 'Khordha',
    nameOr: 'ଖୋର୍ଦ୍ଧା',
    shgCount: 18,
    specialty: 'Palm-Leaf Craft & Village Snacks',
    specialtyOr: 'ତାଳପତ୍ର କଳା ଓ ଜଳଖିଆ',
  },
]

export const SHG_STORIES = [
  {
    id: 'story-pratima-devi',
    featuredDefault: true,
    name: 'Pratima Devi',
    nameOr: 'ପ୍ରତିମା ଦେବୀ',
    role: 'Founder & Kitchen Lead',
    roleOr: 'ପ୍ରତିଷ୍ଠାତା ଓ ରୋଷେଇ ନେତ୍ରୀ',
    shgName: 'Maa Tarini SHG',
    shgNameOr: 'ମା ତାରିଣୀ ସ୍ୱୟଂ ସହାୟକ ଗୋଷ୍ଠୀ',
    district: 'Puri',
    districtOr: 'ପୁରୀ',
    districtSlug: 'puri',
    village: 'Pipili Village, Puri District',
    villageOr: 'ପିପିଲି ଗ୍ରାମ, ପୁରୀ ଜିଲ୍ଲା',
    foundedYear: 2019,
    membersCount: 12,
    image: '/images/shg-pratima-devi.jpg',
    fallbackImage: '/images/hero-women-entrepreneurs.jpg',
    isPortrait: true,
    headline: 'Turning heirloom pitha & sun-cured kasundi into village livelihoods',
    headlineOr: 'ପାରମ୍ପରିକ ପିଠା ଓ ଖରାରେ ଶୁଖା ଆଚାରରୁ ଗ୍ରାମୀଣ ସ୍ୱାବଲମ୍ବନ',
    shortStory:
      'Pratima brought twelve neighbourhood homemakers together in Pipili to preserve traditional Arisa Pitha and raw mango kasundi recipes, creating steady household income year-round.',
    shortStoryOr:
      'ପ୍ରତିମା ପିପିଲିର ୧୨ ଜଣ ଗୃହିଣୀଙ୍କୁ ଏକାଠି କରି ଆରିସା ପିଠା ଓ କଞ୍ଚା ଆମ୍ବ ଆଚାର ପ୍ରସ୍ତୁତି ମାଧ୍ୟମରେ ବର୍ଷସାରା ରୋଜଗାର ସୃଷ୍ଟି କରିଛନ୍ତି।',
    background:
      'Growing up watching her grandmother slow-cook jaggery-sesame Arisa Pitha during Raja and Kumar Purnima, Pratima always believed village kitchens held real economic value. In 2019, she united twelve women in Pipili to start Maa Tarini SHG with pooled brass cookware and small savings.',
    backgroundOr:
      'ପିଲାଦିନୁ ରଜ ଓ କୁମାର ପୂର୍ଣ୍ଣିମାରେ ଜେଜେମାଙ୍କ ହାତ ତିଆରି ରାଶି ଆରିସା ପିଠା ଦେଖି ବଢ଼ିଥିବା ପ୍ରତିମା ୨୦୧୯ରେ ପିପିଲିର ୧୨ ଜଣ ମହିଳାଙ୍କୁ ନେଇ ମା ତାରିଣୀ SHG ଆରମ୍ଭ କରିଥିଲେ।',
    challenges:
      'Before joining a collective, seasonal demand meant earnings dried up right after festivals, and local middlemen paid low wholesale rates while delaying payments for months.',
    challengesOr:
      'ପୂର୍ବରୁ କେବଳ ପର୍ବପର୍ବାଣି ସମୟରେ ହିଁ କାମ ମିଳୁଥିଲା ଏବଂ ମଧ୍ୟସ୍ଥିମାନେ କମ୍ ମୂଲ୍ୟ ଦେବା ସହ ଟଙ୍କା ଦେବାରେ ବିଳମ୍ବ କରୁଥିଲେ।',
    shgHelp:
      'Through SHG micro-credit and UDYAMINI’s direct digital storefront, the group standardized food-grade glass-jar packaging, FSSAI-aligned hygiene practices, and direct pre-orders from Bhubaneswar, Cuttack, and Puri.',
    shgHelpOr:
      'SHG ଋଣ ଓ ଉଦ୍ୟମିନୀ ପ୍ଲାଟଫର୍ମ ମାଧ୍ୟମରେ ଗୋଷ୍ଠୀଟି ସ୍ୱଚ୍ଛ କାଚ ଜାର୍ ପ୍ୟାକେଜିଂ ଓ ସିଧାସଳଖ ଗ୍ରାହକ ଅର୍ଡର ବ୍ୟବସ୍ଥା ଆରମ୍ଭ କଲା।',
    achievements:
      'Today, all twelve women earn dependable monthly incomes, fund college tuition for their children, and mentor two younger women-led kitchens in neighbouring blocks.',
    achievementsOr:
      'ଆଜି ସମସ୍ତ ୧୨ ଜଣ ମହିଳା ନିୟମିତ ମାସିକ ରୋଜଗାର କରୁଛନ୍ତି, ପିଲାଙ୍କ ଉଚ୍ଚଶିକ୍ଷା ଖର୍ଚ୍ଚ ବହନ କରୁଛନ୍ତି ଏବଂ ନିକଟସ୍ଥ ଅନ୍ୟ ମହିଳା ଗୋଷ୍ଠୀଙ୍କୁ ପ୍ରଶିକ୍ଷଣ ଦେଉଛନ୍ତି।',
    productsMade: ['Sesame Arisa Pitha', 'Homemade Mango Pickle', 'Festive Pitha Batches'],
    productsMadeOr: ['ରାଶି ଆରିସା ପିଠା', 'ଘରୋଇ ଆମ୍ବ କସୁନ୍ଦି', 'ଉତ୍ସବ ପିଠା'],
    productSlugs: ['arisa-pitha', 'sun-dried-mango-kasundi'],
    isIllustrative: true,
  },
  {
    id: 'story-sulochana-meher',
    featuredDefault: false,
    name: 'Sulochana Meher',
    nameOr: 'ସୁଲୋଚନା ମେହେର',
    role: 'Master Ikat Weaver',
    roleOr: 'ମୁଖ୍ୟ ଇକତ୍ ବୁଣାକାର',
    shgName: 'Subhadra Weavers',
    shgNameOr: 'ସୁଭଦ୍ରା ବୁଣାକାର SHG',
    district: 'Sambalpur',
    districtOr: 'ସମ୍ବଲପୁର',
    districtSlug: 'sambalpur',
    village: 'Bargarh-Sambalpur Cluster',
    villageOr: 'ବରଗଡ଼-ସମ୍ବଲପୁର ବୁଣାକାର ଅଞ୍ଚଳ',
    foundedYear: 2017,
    membersCount: 18,
    image: '/images/sambalpuri-saree.jpg',
    fallbackImage: '/images/hero-women-entrepreneurs.jpg',
    isPortrait: false,
    headline: 'Fair loom wages for natural-dyed Sambalpuri Bandha weaves',
    headlineOr: 'ପ୍ରାକୃତିକ ରଙ୍ଗର ସମ୍ବଲପୁରୀ ବାନ୍ଧ ଶାଢ଼ୀ ପାଇଁ ଉଚିତ ପାରିଶ୍ରମିକ',
    shortStory:
      'Leading eighteen women artisans on pit looms, Sulochana turned ancestral tie-and-dye yarn craft into direct customer commissions for Pasapalli sarees and dining runners.',
    shortStoryOr:
      '୧୮ ଜଣ ମହିଳା ବୁଣାକାରଙ୍କୁ ନେଇ ସୁଲୋଚନା ପାରମ୍ପରିକ ପାସପାଲି ଶାଢ଼ୀ ଓ ଟେବୁଲ୍ ରନରକୁ ସିଧାସଳଖ ଗ୍ରାହକଙ୍କ ପାଖରେ ପହଞ୍ଚାଉଛନ୍ତି।',
    background:
      'Born into a Meher weaving family, Sulochana spent years tying delicate warp threads for trader-supplied designs without ever seeing the final buyer or setting the selling price.',
    backgroundOr:
      'ଏକ ବୁଣାକାର ପରିବାରରେ ଜନ୍ମିତ ସୁଲୋଚନା ବର୍ଷ ବର୍ଷ ଧରି ବ୍ୟବସାୟୀଙ୍କ ପାଇଁ ସୂତା ବାନ୍ଧିବା କାମ କରୁଥିଲେ, କିନ୍ତୁ ବିକ୍ରି ମୂଲ୍ୟ ଉପରେ ତାଙ୍କର କୌଣସି ଅଧିକାର ନଥିଲା।',
    challenges:
      'Natural vegetable dyes and double-ikat Pasapalli patterns require weeks of skilled labour, yet intermediary commissions stripped away most of the artisan margin.',
    challengesOr:
      'ପ୍ରାକୃତିକ ରଙ୍ଗ ଓ ଡବଲ୍ ଇକତ୍ ପାସପାଲି ବୁଣିବାରେ ସପ୍ତାହ ସପ୍ତାହ ସମୟ ଲାଗୁଥିବା ସତ୍ତ୍ୱେ ମଧ୍ୟସ୍ଥିମାନେ ଅଧିକାଂଶ ଲାଭ ନେଇଯାଉଥିଲେ।',
    shgHelp:
      'Forming Subhadra Weavers allowed the women to purchase combed mercerised cotton yarn collectively and list authentic GI-heritage textiles directly on UDYAMINI.',
    shgHelpOr:
      'ସୁଭଦ୍ରା ବୁଣାକାର SHG ଗଠନ କରି ମହିଳାମାନେ ଏକାଠି ଉନ୍ନତ ସୂତା କିଣିଲେ ଏବଂ ଉଦ୍ୟମିନୀ ମାଧ୍ୟମରେ ସିଧାସଳଖ ବିକ୍ରି ଆରମ୍ଭ କଲେ।',
    achievements:
      'Average artisan earnings rose steadily across all eighteen looms, enabling weavers to invest in better daylight work-sheds and pass Bandha skills to daughters.',
    achievementsOr:
      'ସମସ୍ତ ୧୮ଟି ତନ୍ତରେ ଆୟ ବୃଦ୍ଧି ପାଇଛି ଏବଂ ମହିଳାମାନେ ଉନ୍ନତ କାର୍ଯ୍ୟଶାଳା ନିର୍ମାଣ କରିପାରିଛନ୍ତି।',
    productsMade: ['Sambalpuri Ikat Saree', 'Sambalpuri Ikat Table Runner'],
    productsMadeOr: ['ସମ୍ବଲପୁରୀ ଇକତ୍ ଶାଢ଼ୀ', 'ସମ୍ବଲପୁରୀ ଟେବୁଲ୍ ରନର୍'],
    productSlugs: ['sambalpuri-ikat-saree', 'sambalpuri-ikat-runner'],
    isIllustrative: true,
  },
  {
    id: 'story-mamata-majhi',
    featuredDefault: false,
    name: 'Mamata Majhi',
    nameOr: 'ମମତା ମାଝୀ',
    role: 'Collective Coordinator',
    roleOr: 'ଗୋଷ୍ଠୀ ସଂଯୋଜିକା',
    shgName: 'Dongria Harvest SHG',
    shgNameOr: 'ଡୋଙ୍ଗରିଆ ହାର୍ଭେଷ୍ଟ SHG',
    district: 'Koraput',
    districtOr: 'କୋରାପୁଟ',
    districtSlug: 'koraput',
    village: 'Semiliguda Block, Koraput District',
    villageOr: 'ସେମିଳିଗୁଡ଼ା ବ୍ଲକ୍, କୋରାପୁଟ ଜିଲ୍ଲା',
    foundedYear: 2020,
    membersCount: 15,
    image: '/images/shg-mamata-majhi.jpg',
    fallbackImage: '/images/organic-products.jpg',
    isPortrait: true,
    headline: 'Bringing Koraput ragi, raw forest honey & turmeric straight from harvest hills',
    headlineOr: 'କୋରାପୁଟ ପାହାଡ଼ରୁ ଶୁଦ୍ଧ ମାଣ୍ଡିଆ, ଜଙ୍ଗଲ ମହୁ ଓ ହଳଦୀ ସିଧା ଘରକୁ',
    shortStory:
      'Mamata organized fifteen tribal and rural women farmers in Semiliguda to grade, sun-dry, stone-mill, and ethically bottle Eastern Ghats millets, turmeric, and forest honey.',
    shortStoryOr:
      'ମମତା ସେମିଳିଗୁଡ଼ାର ୧୫ ଜଣ ମହିଳା ଚାଷୀଙ୍କୁ ଏକଜୁଟ କରି ମାଣ୍ଡିଆ, ହଳଦୀ ଓ ଜଙ୍ଗଲ ମହୁର ଉନ୍ନତ ପ୍ରକ୍ରିୟାକରଣ ଆରମ୍ଭ କରିଛନ୍ତି।',
    background:
      'For generations, women in Koraput’s hills harvested heirloom finger millets and high-curcumin turmeric, selling raw crops in weekly haats at distress rates.',
    backgroundOr:
      'ପୁରୁଷାନୁକ୍ରମେ କୋରାପୁଟର ମହିଳାମାନେ ଦେଶୀ ମାଣ୍ଡିଆ ଓ ହଳଦୀ ଚାଷ କରୁଥିଲେ ମଧ୍ୟ ସାପ୍ତାହିକ ହାଟରେ ଅତି କମ୍ ଦରରେ ବିକିବାକୁ ବାଧ୍ୟ ହେଉଥିଲେ।',
    challenges:
      'Without solar drying mats, stone-milling access, or moisture-proof jars, nutrient-rich forest produce could not reach urban wellness buyers directly.',
    challengesOr:
      'ଶୁଖାଇବା ବ୍ୟବସ୍ଥା, ଚक्की ଓ ସୁରକ୍ଷିତ ପ୍ୟାକେଜିଂ ଅଭାବରୁ ଶୁଦ୍ଧ ଜଙ୍ଗଲଜାତ ଦ୍ରବ୍ୟ ସହରର ଗ୍ରାହକଙ୍କ ପାଖରେ ପହଞ୍ଚିପାରୁନଥିଲା।',
    shgHelp:
      'Pooling SHG savings with district Mission Shakti support funded clean grading tables, batch labelling, and UDYAMINI catalog listings connecting Semiliguda directly to city households.',
    shgHelpOr:
      'SHG ସଞ୍ଚୟ ଓ ମିଶନ ଶକ୍ତି ସହାୟତାରେ ସ୍ୱଚ୍ଛ ପ୍ୟାକେଜିଂ ୟୁନିଟ୍ ସ୍ଥାପନ ହେଲା ଏବଂ ଉଦ୍ୟମିନୀ ମାଧ୍ୟମରେ ସିଧା ସହରୀ ଗ୍ରାହକ ଯୋଡ଼ିହେଲେ।',
    achievements:
      'The 15-member collective now ships organic combo packs across Odisha while keeping organic seed preservation firmly in women farmers’ hands.',
    achievementsOr:
      'ଏହି ୧୫ ଜଣିଆ ଗୋଷ୍ଠୀ ଏବେ ଓଡ଼ିଶା ସାରା ଜୈବିକ ସାମଗ୍ରୀ ପଠାଉଛି ଏବଂ ଦେଶୀ ବିହନ ସଂରକ୍ଷଣ କରୁଛି।',
    productsMade: ['Turmeric, Millets & Honey', 'Koraput Ragi & Heirloom Rice'],
    productsMadeOr: ['ହଳଦୀ, ମାଣ୍ଡିଆ ଓ ମହୁ', 'କୋରାପୁଟ ମାଣ୍ଡିଆ ଓ ଚାଉଳ'],
    productSlugs: ['kandhamal-turmeric-wild-honey', 'koraput-ragi-turmeric-bundle'],
    isIllustrative: true,
  },
  {
    id: 'story-smita-maharana',
    featuredDefault: false,
    name: 'Smita Maharana',
    nameOr: 'ସ୍ମିତା ମହାରଣା',
    role: 'Heritage Chitrakar Artist',
    roleOr: 'ପଟ୍ଟଚିତ୍ର ଶିଳ୍ପୀ',
    shgName: 'Raghurajpur Shilpi',
    shgNameOr: 'ରଘୁରାଜପୁର ଶିଳ୍ପୀ SHG',
    district: 'Puri',
    districtOr: 'ପୁରୀ',
    districtSlug: 'puri',
    village: 'Raghurajpur Heritage Village, Puri',
    villageOr: 'ରଘୁରାଜପୁର ଐତିହ୍ୟ ଗ୍ରାମ, ପୁରୀ',
    foundedYear: 2015,
    membersCount: 10,
    image: '/images/pattachitra-art.jpg',
    fallbackImage: '/images/sambalpuri-saree.jpg',
    isPortrait: false,
    headline: 'Keeping mineral-pigment Pattachitra & Talapatra art thriving with women artists',
    headlineOr: 'ପ୍ରାକୃତିକ ରଙ୍ଗର ପଟ୍ଟଚିତ୍ର ଓ ତାଳପତ୍ର କଳାକୁ ନୂଆ ପରିଚୟ ଦେଉଥିବା ମହିଳା ଶିଳ୍ପୀ',
    shortStory:
      'Smita leads ten women painters in Raghurajpur crafting hand-painted terracotta vases and etched palm-leaf scrolls using conch-shell white, lampblack, and stone pigments.',
    shortStoryOr:
      'ସ୍ମିତା ରଘୁରାଜପୁରର ୧୦ ଜଣ ମହିଳା ଚିତ୍ରକରଙ୍କ ସହ ମିଶି ଶଙ୍ଖ, କଳା ଓ ପଥର ରଙ୍ଗରେ ମାଟି ଫୁଲଦାନୀ ଓ ତାଳପତ୍ର ପଟ୍ଟଚିତ୍ର ଗଢ଼ୁଛନ୍ତି।',
    background:
      'Women in artisan households traditionally prepared tamarind-seed glue and ground stone colours behind the scenes while artwork went out unsigned.',
    backgroundOr:
      'ଶିଳ୍ପୀ ପରିବାରର ମହିଳାମାନେ ପାରମ୍ପରିକ ଭାବେ ରଙ୍ଗ ଓ ଅଠା ପ୍ରସ୍ତୁତ କରୁଥିଲେ ମଧ୍ୟ ସେମାନଙ୍କ ନିଜ ନାମରେ କଳାକୃତି ବିକ୍ରି ହେଉନଥିଲା।',
    challenges:
      'Low footfall during off-season months left artists dependent on tourist buses and souvenir brokers.',
    challengesOr:
      'ପର୍ଯ୍ୟଟନ ଋତୁ ସରିଗଲେ ଶିଳ୍ପୀମାନଙ୍କୁ କାମ ମିଳିବା କଷ୍ଟକର ହେଉଥିଲା ଏବଂ ଦଲାଲଙ୍କ ଉପରେ ନିର୍ଭର କରିବାକୁ ପଡ଼ୁଥିଲା।',
    shgHelp:
      'Raghurajpur Shilpi registered as an all-women craft SHG, creating protective bubble-wrapped parcel standards so fragile terracotta and palm-leaf scrolls travel safely.',
    shgHelpOr:
      'ରଘୁରାଜପୁର ଶିଳ୍ପୀ SHG ମାଟିପାତ୍ର ଓ ତାଳପତ୍ର କଳା ପାଇଁ ସୁରକ୍ଷିତ ପ୍ୟାକିଂ ବ୍ୟବସ୍ଥା କରି ଉଦ୍ୟମିନୀରେ ସିଧା ବିକ୍ରି କରୁଛି।',
    achievements:
      'Every painted piece carries the SHG maker’s attribution card, securing steady year-round orders for corporate and festival gifting.',
    achievementsOr:
      'ପ୍ରତିଟି କଳାକୃତିରେ ଶିଳ୍ପୀଙ୍କ ନାମ ରହୁଛି ଏବଂ ଉତ୍ସବ ଓ ଉପହାର ପାଇଁ ବର୍ଷସାରା ଅର୍ଡର ମିଳୁଛି।',
    productsMade: ['Pattachitra Terracotta Vase', 'Pattachitra Palm-Leaf Scroll'],
    productsMadeOr: ['ପଟ୍ଟଚିତ୍ର ମାଟି ଫୁଲଦାନୀ', 'ତାଳପତ୍ର ପଟ୍ଟଚିତ୍ର'],
    productSlugs: ['pattachitra-clay-vase', 'pattachitra-palm-leaf-scroll'],
    isIllustrative: true,
  },
  {
    id: 'story-annapurna-swain',
    featuredDefault: false,
    name: 'Annapurna Swain',
    nameOr: 'ଅନ୍ନପୂର୍ଣ୍ଣା ସ୍ୱାଇଁ',
    role: 'Sweet-Maker & Entrepreneur',
    roleOr: 'ମିଠା ନିର୍ମାତା ଓ ଉଦ୍ୟୋଗୀ',
    shgName: 'Kalinga Kitchen SHG',
    shgNameOr: 'କଳିଙ୍ଗ କିଚେନ୍ SHG',
    district: 'Nayagarh',
    districtOr: 'ନୟାଗଡ଼',
    districtSlug: 'nayagarh',
    village: 'Daspalla Road, Nayagarh',
    villageOr: 'ଦଶପଲ୍ଲା ରୋଡ୍, ନୟାଗଡ଼',
    foundedYear: 2018,
    membersCount: 11,
    image: '/images/chhena-poda.jpg',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
    isPortrait: false,
    headline: 'Slow-roasting authentic sal-leaf Chhena Poda the Nayagarh way',
    headlineOr: 'ନୟାଗଡ଼ର ଅସଲ ଶାଳପତ୍ର ପୋଡ଼ା ଛେନାପୋଡ଼ ପରମ୍ପରାକୁ ବଞ୍ଚାଇ ରଖିଛନ୍ତି ଅନ୍ନପୂର୍ଣ୍ଣା',
    shortStory:
      'In Nayagarh—the birthplace of Chhena Poda—Annapurna and ten SHG partners bake smoky, caramelized cottage-cheese cakes wrapped in fresh forest sal leaves.',
    shortStoryOr:
      'ଛେନାପୋଡ଼ର ଜନ୍ମଭୂମି ନୟାଗଡ଼ରେ ଅନ୍ନପୂର୍ଣ୍ଣା ଓ ୧୦ ଜଣ SHG ସାଥୀ ଶାଳପତ୍ରରେ ଧୀରେ ଧୀରେ ସେକି ଅସଲ ଛେନାପୋଡ଼ ପ୍ରସ୍ତୁତ କରନ୍ତି।',
    background:
      'Local dairy surplus in rural Nayagarh often went underpriced before Annapurna’s SHG began turning morning cow milk into fresh chhena.',
    backgroundOr:
      'ଗ୍ରାମାଞ୍ଚଳରେ କ୍ଷୀରର ସଠିକ୍ ମୂଲ୍ୟ ନମିଳିବାରୁ ଅନ୍ନପୂର୍ଣ୍ଣାଙ୍କ SHG ସକାଳର ଶୁଦ୍ଧ କ୍ଷୀରରୁ ଛେନା ପ୍ରସ୍ତୁତ କରି ଛେନାପୋଡ଼ ତିଆରି ଆରମ୍ଭ କଲା।',
    challenges:
      'Fresh chhena sweets have short shelf lives and needed vacuum-sealed food boxes and same-day dispatch planning to stay intact.',
    challengesOr:
      'ତାଜା ଛେନାପୋଡ଼ ଶୀଘ୍ର ଖରାପ ହେବାର ସମ୍ଭାବନା ଥିବାରୁ ସଠିକ୍ ପ୍ୟାକିଂ ଓ ଶୀଘ୍ର ପ୍ରେରଣ ବ୍ୟବସ୍ଥା ବଡ଼ ଆହ୍ୱାନ ଥିଲା।',
    shgHelp:
      'Using UDYAMINI’s Made-to-Order batch workflow, the kitchen only bakes against confirmed orders, eliminating food waste and guaranteeing warm, smoky flavour.',
    shgHelpOr:
      'ଉଦ୍ୟମିନୀର ଅର୍ଡର-ଆଧାରିତ ବ୍ୟବସ୍ଥା ଯୋଗୁଁ ନିଶ୍ଚିତ ଅର୍ଡର ପାଇବା ପରେ ହିଁ ତାଜା ଛେନାପୋଡ଼ ସେକାଯାଏ।',
    achievements:
      'Partnering with 18 small dairy households, Kalinga Kitchen SHG supports both milk producers and eleven women confectioners.',
    achievementsOr:
      '୧୮ଟି ଦୁଗ୍ଧ ଚାଷୀ ପରିବାର ସହ ଯୋଡ଼ିହୋଇ ଏହି SHG ଏବେ ଅନେକ ମହିଳାଙ୍କୁ ଆତ୍ମନିର୍ଭର କରିଛି।',
    productsMade: ['Sal-Leaf Chhena Poda'],
    productsMadeOr: ['ଶାଳପତ୍ର ଛେନାପୋଡ଼'],
    productSlugs: ['sal-leaf-chhena-poda'],
    isIllustrative: true,
  },
  {
    id: 'story-basanti-behera',
    featuredDefault: false,
    name: 'Basanti Behera',
    nameOr: 'ବାସନ୍ତୀ ବେହେରା',
    role: 'Sun-Craft Pantry Lead',
    roleOr: 'ବଡ଼ି ଓ ପାମ୍ପଡ଼ ନେତ୍ରୀ',
    shgName: 'Subhadra Badi SHG',
    shgNameOr: 'ସୁଭଦ୍ରା ବଡ଼ି SHG',
    district: 'Balasore',
    districtOr: 'ବାଲେଶ୍ୱର',
    districtSlug: 'balasore',
    village: 'Soro Block, Balasore District',
    villageOr: 'ସୋରୋ ବ୍ଲକ୍, ବାଲେଶ୍ୱର ଜିଲ୍ଲା',
    foundedYear: 2019,
    membersCount: 14,
    image: '/images/odia-badi.jpg',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
    isPortrait: false,
    headline: 'Hand-whipped Phula Badi sun-cured cleanly on raised courtyard racks',
    headlineOr: 'ପରିଷ୍କାର ଉଚ୍ଚ ମଞ୍ଚାରେ ଖରାରେ ଶୁଖାଯାଉଥିବା ହାତ ତିଆରି ଫୁଲ ବଡ଼ି',
    shortStory:
      'Basanti modernized traditional black-gram Phula Badi and urad papad drying with elevated mesh racks, turning coastal sunshine into crisp, long-keeping pantry staples.',
    shortStoryOr:
      'ବାସନ୍ତୀ ସ୍ୱଚ୍ଛ ଜାଲି ମଞ୍ଚା ବ୍ୟବହାର କରି ବିରି ଫୁଲ ବଡ଼ି ଓ ପାମ୍ପଡ଼ ପ୍ରସ୍ତୁତିକୁ ଆଧୁନିକ ଓ ସ୍ୱାସ୍ଥ୍ୟକର ରୂପ ଦେଇଛନ୍ତି।',
    background:
      'In coastal Balasore, whipping soaked urad dal batter until airy enough to float in water is a cherished morning skill passed down by mothers.',
    backgroundOr:
      'ବାଲେଶ୍ୱରରେ ଭୋର ସକାଳୁ ବିରି ବାଟି ପାଣିରେ ଭାସିବା ଯାଏଁ ଫେଣ୍ଟି ଫୁଲ ବଡ଼ି ଦେବା ମାଆମାନଙ୍କ ଏକ ପ୍ରିୟ ପାରମ୍ପରିକ କଳା।',
    challenges:
      'Dusty courtyard drying and unbranded polythene bags made city shoppers hesitant to buy homemade badi online.',
    challengesOr:
      'ଧୂଳି ଓ ସାଧାରଣ ପ୍ୟାକେଟ୍ ଯୋଗୁଁ ସହରର ଗ୍ରାହକମାନେ ଘରୋଇ ବଡ଼ି ଅନଲାଇନରେ କିଣିବାକୁ ସଙ୍କୋଚ କରୁଥିଲେ।',
    shgHelp:
      'With elevated food-grade drying nets and moisture-lock kraft pouches introduced via their SHG, crispness lasts six months cleanly without preservatives.',
    shgHelpOr:
      'ଉଚ୍ଚ ଜାଲି ମଞ୍ଚା ଓ ଏୟାର-ଟାଇଟ୍ ପାଉଚ୍ ବ୍ୟବହାର ଫଳରେ ବିନା କୌଣସି ପ୍ରିଜର୍ଭେଟିଭରେ ବଡ଼ି ୬ ମାସ ପର୍ଯ୍ୟନ୍ତ ମସମସିଆ ରହେ।',
    achievements:
      'Fourteen women share morning prep shifts flexibly around school hours, sustaining household incomes every winter and summer.',
    achievementsOr:
      '୧୪ ଜଣ ମହିଳା ସକାଳର ସୁବିଧାଜନକ ସମୟରେ ଏକାଠି କାମ କରି ପରିବାରର ଆର୍ଥିକ ସ୍ଥିତି ମଜବୁତ କରିଛନ୍ତି।',
    productsMade: ['Keonjhar Phula Badi & Papad'],
    productsMadeOr: ['ଫୁଲ ବଡ଼ି ଓ ମସଲା ପାମ୍ପଡ଼'],
    productSlugs: ['odisha-phula-badi'],
    isIllustrative: true,
  },
  {
    id: 'story-manjulata-panda',
    featuredDefault: false,
    name: 'Manjulata Panda',
    nameOr: 'ମଞ୍ଜୁଲତା ପଣ୍ଡା',
    role: 'Culinary Collective Head',
    roleOr: 'ରୋଷେଇ ଗୋଷ୍ଠୀ ମୁଖ୍ୟ',
    shgName: 'Subhadra Kitchen SHG',
    shgNameOr: 'ସୁଭଦ୍ରା କିଚେନ୍ SHG',
    district: 'Cuttack',
    districtOr: 'କଟକ',
    districtSlug: 'cuttack',
    village: 'Salipur Cluster, Cuttack District',
    villageOr: 'ସାଲେପୁର, କଟକ ଜିଲ୍ଲା',
    foundedYear: 2020,
    membersCount: 16,
    image: '/images/kakara-pitha.jpg',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
    isPortrait: false,
    headline: 'Fresh golden Kakara Pitha & coastal Ambula pickles for busy Odia families',
    headlineOr: 'ବ୍ୟସ୍ତ ଓଡ଼ିଆ ପରିବାର ପାଇଁ ତାଜା ସୁନେଲି କାକରା ପିଠା ଓ ଆମ୍ବୁଲ ଆଚାର',
    shortStory:
      'Manjulata coordinates sixteen women in Cuttack preparing cardamom-scented coconut Kakara Pitha and tangy Ambula preserves for working families and diaspora celebrations.',
    shortStoryOr:
      'ମଞ୍ଜୁଲତା କଟକର ୧୬ ଜଣ ମହିଳାଙ୍କ ସହ ଅଳେଇଚ-ନଡ଼ିଆ ପୁର ଦିଆ କାକରା ପିଠା ଓ ଆମ୍ବୁଲ ଆଚାର ପ୍ରସ୍ତୁତ କରୁଛନ୍ତି।',
    background:
      'Working families in Cuttack and Bhubaneswar longed for authentic homemade Kakara Pitha outside festival days, inspiring Manjulata to build a micro-kitchen collective.',
    backgroundOr:
      'କଟକ ଓ ଭୁବନେଶ୍ୱରର ଚାକିରିଆ ପରିବାରଗୁଡ଼ିକ ଘରୋଇ କାକରା ପିଠା ଖୋଜୁଥିବା ଦେଖି ମଞ୍ଜୁଲତା ଏହି ଗୋଷ୍ଠୀ ରୋଷେଇଘର ଆରମ୍ଭ କରିଥିଲେ।',
    challenges:
      'Scaling fried semolina pithas while maintaining uniform size, crisp golden crust, and clean cold-pressed oil standards required structured kitchen workflows.',
    challengesOr:
      'ସମାନ ଆକାର, ସୁନେଲି ରଙ୍ଗ ଏବଂ ଶୁଦ୍ଧ ତେଲର ମାନ ବଜାୟ ରଖି ବଡ଼ ପରିମାଣରେ ପିଠା ତିଆରି କରିବା ଏକ ବଡ଼ ଆହ୍ୱାନ ଥିଲା।',
    shgHelp:
      'Shared stainless-steel worktables and standardized batch weights helped the SHG dispatch fresh snack boxes within 24 hours of booking.',
    shgHelpOr:
      'ଆଧୁନିକ ରୋଷେଇ ଉପକରଣ ଓ ସଠିକ୍ ଓଜନ ପଦ୍ଧତି ଯୋଗୁଁ ଅର୍ଡରର ୨୪ ଘଣ୍ଟା ମଧ୍ୟରେ ତାଜା ଜଳଖିଆ ପଠାଯାଇପାରୁଛି।',
    achievements:
      'Repeated weekend family orders now generate steady earnings for all sixteen members across Salipur and Cuttack.',
    achievementsOr:
      'ସାପ୍ତାହିକ ପରିବାର ଅର୍ଡର ଯୋଗୁଁ ସାଲେପୁରର ସମସ୍ତ ୧୬ ଜଣ ସଦସ୍ୟାଙ୍କୁ ନିୟମିତ ରୋଜଗାର ମିଳୁଛି।',
    productsMade: ['Golden Kakara Pitha', 'Ambula & Bamboo Shoot Pickle'],
    productsMadeOr: ['ସୁନେଲି କାକରା ପିଠା', 'ଆମ୍ବୁଲ ଓ କରଡ଼ି ଆଚାର'],
    productSlugs: ['kakara-pitha', 'ambula-bamboo-shoot-pickle'],
    isIllustrative: true,
  },
  {
    id: 'story-kalpana-sahoo',
    featuredDefault: false,
    name: 'Kalpana Sahoo',
    nameOr: 'କଳ୍ପନା ସାହୁ',
    role: 'Festival Assortment Lead',
    roleOr: 'ଉତ୍ସବ ପିଠା ସଂଯୋଜିକା',
    shgName: 'Utkal Gruha SHG',
    shgNameOr: 'ଉତ୍କଳ ଗୃହ SHG',
    district: 'Bhubaneswar',
    districtOr: 'ଭୁବନେଶ୍ୱର',
    districtSlug: 'bhubaneswar',
    village: 'Old Town & Khandagiri, Bhubaneswar',
    villageOr: 'ପୁରୁଣା ଭୁବନେଶ୍ୱର ଓ ଖଣ୍ଡଗିରି',
    foundedYear: 2021,
    membersCount: 13,
    image: '/images/traditional-pitha-platter.jpg',
    fallbackImage: '/images/arisa-pitha.jpg',
    isPortrait: false,
    headline: 'Curating complete five-pitha Raja & Prathamastami celebration boxes',
    headlineOr: 'ରଜ ଓ ପ୍ରଥମାଷ୍ଟମୀ ପାଇଁ ପାଞ୍ଚ ପ୍ରକାର ପିଠାର ସମ୍ପୂର୍ଣ୍ଣ ଉତ୍ସବ ବାକ୍ସ',
    shortStory:
      'Kalpana’s thirteen-member urban-periurban collective brings Arisa, Manda, Enduri, Kakara, and Poda Pitha together in eco-friendly banana-leaf lined gift boxes.',
    shortStoryOr:
      'କଳ୍ପନାଙ୍କ ୧୩ ଜଣିଆ ଗୋଷ୍ଠୀ କଦଳୀ ପତ୍ର ଦିଆ ପରିବେଶ-ଅନୁକୂଳ ବାକ୍ସରେ ପାଞ୍ଚ ପ୍ରକାର ଓଡ଼ିଆ ପିଠା ପହଞ୍ଚାଉଛନ୍ତି।',
    background:
      'Starting as a small neighbourhood tiffin support circle in Old Town Bhubaneswar during 2021, Kalpana noticed festival platters were impossible to source cleanly in one box.',
    backgroundOr:
      '୨୦୨୧ରେ ପୁରୁଣା ଭୁବନେଶ୍ୱରରେ ଏକ ଛୋଟ ଗୋଷ୍ଠୀ ଭାବେ ଆରମ୍ଭ ହୋଇ, ପର୍ବପର୍ବାଣିରେ ସମସ୍ତ ପିଠା ଗୋଟିଏ ବାକ୍ସରେ ଯୋଗାଇବାର ସ୍ୱପ୍ନ ଦେଖିଥିଲେ କଳ୍ପନା।',
    challenges:
      'Each pitha requires a different cooking medium—steaming turmeric leaves for Enduri, slow baking for Poda, deep frying for Arisa and Kakara.',
    challengesOr:
      'ଏଣ୍ଡୁରି, ପୋଡ଼ପିଠା, ଆରିସା ଓ କାକରା—ପ୍ରତିଟି ପିଠାର ପ୍ରସ୍ତୁତି ପ୍ରଣାଳୀ ଅଲଗା ହୋଇଥିବାରୁ ଏକାଠି ତାଜା ରଖିବା କଷ୍ଟକର ଥିଲା।',
    shgHelp:
      'Dividing specialty stations across women experts within Utkal Gruha SHG let the group prepare full five-pitha platters fresh each morning.',
    shgHelpOr:
      'ଗୋଷ୍ଠୀର ମହିଳାମାନେ ଭିନ୍ନ ଭିନ୍ନ ପିଠାର ଦାୟିତ୍ୱ ବାଣ୍ଟିନେବାରୁ ପ୍ରତିଦିନ ସକାଳେ ତାଜା ପିଠା ଥାଳି ପ୍ରସ୍ତୁତ ହୋଇପାରୁଛି।',
    achievements:
      'Their Raja & Prathamastami festive boxes became a signature Bhubaneswar favourite, helping women entrepreneurs expand into institutional catering.',
    achievementsOr:
      'ସେମାନଙ୍କ ରଜ ଓ ପ୍ରଥମାଷ୍ଟମୀ ପିଠା ବାକ୍ସ ଭୁବନେଶ୍ୱରରେ ଖୁବ୍ ଲୋକପ୍ରିୟ ହୋଇଛି ଏବଂ ମହିଳାମାନଙ୍କୁ ବଡ଼ ଅର୍ଡର ମିଳୁଛି।',
    productsMade: ['Festive Odia Pitha Assortment', 'Traditional Tea-Time Snacks Pack'],
    productsMadeOr: ['ଉତ୍ସବ ଓଡ଼ିଆ ପିଠା ଥାଳି', 'ଓଡ଼ିଆ ଜଳଖିଆ ପ୍ୟାକ୍'],
    productSlugs: ['festive-odia-pitha-platter', 'odia-mudki-nimki-kakara-pack'],
    isIllustrative: true,
  },
  {
    id: 'story-laxmipriya-nayak',
    featuredDefault: false,
    name: 'Laxmipriya Nayak',
    nameOr: 'ଲକ୍ଷ୍ମୀପ୍ରିୟା ନାୟକ',
    role: 'Village Snacks & Pitha Coordinator',
    roleOr: 'ଜଳଖିଆ ଓ ପିଠା ସଂଯୋଜିକା',
    shgName: 'Khordha Mahila SHG',
    shgNameOr: 'ଖୋର୍ଦ୍ଧା ମହିଳା SHG',
    district: 'Khordha',
    districtOr: 'ଖୋର୍ଦ୍ଧା',
    districtSlug: 'khordha',
    village: 'Jatni-Khordha Block, Khordha',
    villageOr: 'ଜଟଣୀ-ଖୋର୍ଦ୍ଧା ବ୍ଲକ୍, ଖୋର୍ଦ୍ଧା',
    foundedYear: 2020,
    membersCount: 15,
    image: '/images/manda-pitha.jpg',
    fallbackImage: '/images/traditional-pitha-platter.jpg',
    isPortrait: false,
    headline: 'Handmade steamed Manda Pitha & crisp village mudki crafted fresh every dawn',
    headlineOr: 'ପ୍ରତି ସକାଳେ ତାଜା ମଣ୍ଡା ପିଠା ଓ ମସମସିଆ ମୁଡ଼କି-ନିମକି ତିଆରି କରୁଛନ୍ତି ଖୋର୍ଦ୍ଧା ମହିଳା SHG',
    shortStory:
      'Laxmipriya leads fifteen women in Khordha crafting freshly steamed chhena-stuffed Manda Pitha and festive mudki-nimki snack packs for commuters and families.',
    shortStoryOr:
      'ଲକ୍ଷ୍ମୀପ୍ରିୟା ଖୋର୍ଦ୍ଧାର ୧୫ ଜଣ ମହିଳାଙ୍କ ସହ ମିଶି ଛେନା-ନଡ଼ିଆ ପୁର ଦିଆ ମଣ୍ଡା ପିଠା ଓ ଘରୋଇ ମୁଡ଼କି-ନିମକି ପ୍ୟାକ୍ ପ୍ରସ୍ତୁତ କରନ୍ତି।',
    background:
      'Starting with weekly neighbourhood tea-snack batches near Jatni, Laxmipriya’s circle realized busy families craved preservative-free pithas and mudki-nimki.',
    backgroundOr:
      'ଜଟଣୀ ନିକଟରେ ଛୋଟ ଜଳଖିଆ ବ୍ୟାଚ୍‌ରୁ ଆରମ୍ଭ କରି ଲକ୍ଷ୍ମୀପ୍ରିୟା ଦେଖିଲେ ଯେ ପରିବାରଗୁଡ଼ିକ ବିନା ରାସାୟନିକ ଦ୍ରବ୍ୟରେ ଘରୋଇ ପିଠା ଓ ନିମକି ଖୋଜୁଛନ୍ତି।',
    challenges:
      'Balancing delicate rice-flour steaming for Manda Pitha alongside airtight crispy snack packing took months of shared trial and kitchen discipline.',
    challengesOr:
      'ମଣ୍ଡା ପିଠାକୁ ନରମ ରଖିବା ସହ ମୁଡ଼କି-ନିମକିକୁ ମସମସିଆ ରଖିବା ପାଇଁ ଉନ୍ନତ ପ୍ୟାକେଜିଂ ଓ ରୋଷେଇ ସମନ୍ୱୟ ଆବଶ୍ୟକ ଥିଲା।',
    shgHelp:
      'Collectively investing in large bamboo-lined steamers and kraft-sealed pouches through their SHG boosted repeat monthly orders across Khordha and Bhubaneswar.',
    shgHelpOr:
      'SHG ସଞ୍ଚୟରୁ ବଡ଼ ଷ୍ଟିମର୍ ଓ ସୁରକ୍ଷିତ ପାଉଚ୍ କିଣିବା ପରେ ଖୋର୍ଦ୍ଧା ଓ ଭୁବନେଶ୍ୱରରେ ନିୟମିତ ମାସିକ ଅର୍ଡର ବଢ଼ିଛି।',
    achievements:
      'Fifteen rural women now earn reliable weekly payouts while keeping homemade chhena-pitha and mudki traditions thriving.',
    achievementsOr:
      '୧୫ ଜଣ ଗ୍ରାମୀଣ ମହିଳା ଏବେ ପ୍ରତି ସପ୍ତାହରେ ନିୟମିତ ରୋଜଗାର ପାଉଛନ୍ତି ଏବଂ ପାରମ୍ପରିକ ପିଠା କଳାକୁ ଆଗକୁ ନେଉଛନ୍ତି।',
    productsMade: ['Traditional Tea-Time Snacks Pack', 'Steamed Manda Pitha'],
    productsMadeOr: ['ଓଡ଼ିଆ ଜଳଖିଆ ପ୍ୟାକ୍', 'ମଣ୍ଡା ପିଠା'],
    productSlugs: ['odia-mudki-nimki-kakara-pack', 'manda-pitha'],
    isIllustrative: true,
  },
]

export const STORY_IMPACT_STATS = [
  {
    id: 'women',
    value: '1,850+',
    label: 'Women Entrepreneurs Supported',
    labelOr: 'ମହିଳା ଉଦ୍ୟୋଗୀ ସଶକ୍ତ',
  },
  {
    id: 'shgs',
    value: '140+',
    label: 'Women-Led SHGs Empowered',
    labelOr: 'ମହିଳା SHG ଗୋଷ୍ଠୀ',
  },
  {
    id: 'districts',
    value: '24',
    label: 'Odisha Districts Connected',
    labelOr: 'ଓଡ଼ିଶା ଜିଲ୍ଲା ସଂଯୁକ୍ତ',
  },
  {
    id: 'products',
    value: '620+',
    label: 'Handmade Heritage Products',
    labelOr: 'ହସ୍ତନିର୍ମିତ ସାମଗ୍ରୀ',
  },
]
