import type { SupportedLanguage } from '@/types/report';

export interface UiCopy {
  navNewCheck: string;
  navCompare: string;
  navHistory: string;
  heroTitle: string;
  heroSubtitle: string;
  modeName: string;
  modeLink: string;
  modeBarcode: string;
  placeholderName: string;
  placeholderLink: string;
  placeholderBarcode: string;
  submitLabel: string;
  submittingLabel: string;
  hintExactModel: string;
  whatThisMeans: string;
  safetyFirstTitle: string;
  factSheetTitle: string;
  redFlagsTitle: string;
  claimReviewTitle: string;
  sourcesTitle: string;
  jargonTitle: string;
  compareAction: string;
  checkAnotherAction: string;
  notFound: string;
  couldNotVerify: string;
  stages: [string, string, string, string, string];
}

export const LANGUAGE_LABELS: Record<SupportedLanguage, { code: string; native: string }> = {
  en: { code: 'EN', native: 'English' },
  hi: { code: 'HI', native: 'हिन्दी' },
  gu: { code: 'GU', native: 'ગુજરાતી' },
};

export const UI_COPY: Record<SupportedLanguage, UiCopy> = {
  en: {
    navNewCheck: 'New check',
    navCompare: 'Compare',
    navHistory: 'History',
    heroTitle: 'Check a product',
    heroSubtitle: 'See the facts, claims and sources behind a product.',
    modeName: 'Product name',
    modeLink: 'Link',
    modeBarcode: 'Barcode',
    placeholderName: 'Boat Airdopes 141',
    placeholderLink: 'https://www.amazon.in/dp/...',
    placeholderBarcode: '8906080054121 (6–14 digits)',
    submitLabel: 'Check product',
    submittingLabel: 'Checking…',
    hintExactModel: 'Adding the exact model or variant improves matching.',
    whatThisMeans: 'What this means for you',
    safetyFirstTitle: 'Safety and regulatory checks',
    factSheetTitle: 'Fact sheet',
    redFlagsTitle: 'Red flags and conflicts',
    claimReviewTitle: 'Claim review',
    sourcesTitle: 'Sources',
    jargonTitle: 'Plain-language glossary',
    compareAction: 'Compare product',
    checkAnotherAction: 'Check another product',
    notFound: 'Not found',
    couldNotVerify: 'Could not verify',
    stages: [
      'Identify product',
      'Collect sources',
      'Extract facts',
      'Check claims',
      'Prepare report',
    ],
  },
  hi: {
    navNewCheck: 'नई जांच',
    navCompare: 'तुलना करें',
    navHistory: 'इतिहास',
    heroTitle: 'प्रोडक्ट जांचें',
    heroSubtitle: 'किसी भी प्रोडक्ट के तथ्य, दावे और स्रोत सीधे देखें।',
    modeName: 'प्रोडक्ट नाम',
    modeLink: 'लिंक',
    modeBarcode: 'बारकोड',
    placeholderName: 'Boat Airdopes 141',
    placeholderLink: 'https://www.amazon.in/dp/...',
    placeholderBarcode: '8906080054121 (6–14 अंक)',
    submitLabel: 'प्रोडक्ट जांचें',
    submittingLabel: 'जांच हो रही है…',
    hintExactModel: 'सटीक मॉडल या वेरिएंट लिखने से मिलान बेहतर होता है।',
    whatThisMeans: 'आपके लिए इसका क्या मतलब है',
    safetyFirstTitle: 'सुरक्षा और नियम संबंधी जांच',
    factSheetTitle: 'तथ्य सूची (Fact sheet)',
    redFlagsTitle: 'चेतावनियां और विरोधाभास',
    claimReviewTitle: 'दावों की जांच',
    sourcesTitle: 'स्रोत',
    jargonTitle: 'आसान शब्दों में मतलब',
    compareAction: 'तुलना में जोड़ें',
    checkAnotherAction: 'दूसरा प्रोडक्ट जांचें',
    notFound: 'नहीं मिला',
    couldNotVerify: 'सत्यापित नहीं हो सका',
    stages: [
      'प्रोडक्ट पहचानें',
      'स्रोत इकट्ठा करें',
      'तथ्य निकालें',
      'दावे जांचें',
      'रिपोर्ट तैयार करें',
    ],
  },
  gu: {
    navNewCheck: 'નવી તપાસ',
    navCompare: 'સરખામણી કરો',
    navHistory: 'ઇતિહાસ',
    heroTitle: 'પ્રોડક્ટ તપાસો',
    heroSubtitle: 'કોઈપણ પ્રોડક્ટની હકીકતો, દાવા અને સ્ત્રોતો એક જ જગ્યાએ જુઓ.',
    modeName: 'પ્રોડક્ટ નામ',
    modeLink: 'લિંક',
    modeBarcode: 'બારકોડ',
    placeholderName: 'Boat Airdopes 141',
    placeholderLink: 'https://www.amazon.in/dp/...',
    placeholderBarcode: '8906080054121 (6–14 અંકો)',
    submitLabel: 'પ્રોડક્ટ તપાસો',
    submittingLabel: 'તપાસ ચાલુ છે…',
    hintExactModel: 'ચોક્કસ મોડલ અથવા વેરિયન્ટ લખવાથી મેચિંગ વધુ સારું થાય છે.',
    whatThisMeans: 'તમારા માટે આનો અર્થ શું છે',
    safetyFirstTitle: 'સલામતી અને નિયમનકારી તપાસ',
    factSheetTitle: 'હકીકત પત્રક (Fact sheet)',
    redFlagsTitle: 'ચેતવણીઓ અને વિરોધાભાસ',
    claimReviewTitle: 'દાવાઓની સમીક્ષા',
    sourcesTitle: 'સ્ત્રોતો',
    jargonTitle: 'સરળ ભાષામાં શબ્દાર્થ',
    compareAction: 'સરખામણીમાં ઉમેરો',
    checkAnotherAction: 'બીજી પ્રોડક્ટ તપાસો',
    notFound: 'મળ્યું નથી',
    couldNotVerify: 'ચકાસણી થઈ શકી નથી',
    stages: [
      'પ્રોડક્ટ ઓળખો',
      'સ્ત્રોતો એકત્રિત કરો',
      'હકીકતો કાઢો',
      'દાવાઓ ચકાસો',
      'રિપોર્ટ તૈયાર કરો',
    ],
  },
};
