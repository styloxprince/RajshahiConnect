export type ServiceCategory = 'all' | 'essential' | 'daily' | 'city';

export type ServiceIconName =
  | 'droplets'
  | 'bike'
  | 'store'
  | 'utensils'
  | 'building'
  | 'briefcase'
  | 'graduation'
  | 'stethoscope'
  | 'wrench'
  | 'home'
  | 'users'
  | 'calendar'
  | 'newspaper'
  | 'grid'
  | 'heart-handshake';

export interface ServiceItem {
  id: string;
  titleBn: string;
  titleEn: string;
  shortDesc: string;
  description: string;
  category: Exclude<ServiceCategory, 'all'>;
  icon: ServiceIconName;
  priority?: boolean;
  availability: string;
  highlights: string[];
  areas: string;
  tagline?: string;
  actionLabel?: string;
  href?: string;
}

export interface HeroShortcut {
  id: string;
  serviceId: string;
  title: string;
  subtitle: string;
  icon: ServiceIconName;
}

export interface PopularServiceItem {
  id: string;
  serviceId: string;
  kicker: string;
  title: string;
  description: string;
  actionLabel: string;
  icon: ServiceIconName;
  featured?: boolean;
  metaNote: string;
}

export interface NewsItem {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  location: string;
  featured?: boolean;
}

export interface EventItem {
  id: string;
  title: string;
  day: string;
  month: string;
  dateRange: string;
  time: string;
  venue: string;
  category: string;
  description: string;
  image?: string;
  featured?: boolean;
}

export interface CommunityUpdate {
  id: string;
  title: string;
  summary: string;
  group: string;
  area: string;
  date: string;
  type: 'উদ্যোগ' | 'সচেতনতা' | 'সহায়তা' | 'স্বেচ্ছাসেবা';
}

export const MEDIA_ASSETS = {
  heroHeritage: '/src/assets/images/rajshahi_hero_heritage_1798064067545.jpg',
  padmaSunset: '/src/assets/images/rajshahi_padma_sunset_1798064069092.jpg',
  universityCampus: '/src/assets/images/rajshahi_university_campus_1798064069161.jpg',
  silkCraft: '/src/assets/images/rajshahi_silk_craft_1798064069156.jpg',
  bookFair: '/src/assets/images/rajshahi_book_fair_1798064069187.jpg',
  cityEvening: '/src/assets/images/rajshahi_city_evening_1798064069780.jpg',
} as const;

export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'সকল সেবা' },
  { id: 'essential', label: 'জরুরি ও স্বাস্থ্য' },
  { id: 'daily', label: 'দৈনন্দিন জীবন' },
  { id: 'city', label: 'শহর ও কমিউনিটি' },
];

export const HERO_SHORTCUTS: HeroShortcut[] = [
  {
    id: 'hs-blood',
    serviceId: 'blood-donation',
    title: 'রক্তদাতা খুঁজুন',
    subtitle: 'জরুরি সেবা',
    icon: 'droplets',
  },
  {
    id: 'hs-ride',
    serviceId: 'ride-sharing',
    title: 'রাইড বুকিং',
    subtitle: 'সহজ ভ্রমণ',
    icon: 'bike',
  },
  {
    id: 'hs-connect',
    serviceId: 'rc-connect',
    title: 'Connect People',
    subtitle: 'অচেনা থেকে আপন।',
    icon: 'heart-handshake',
  },
  {
    id: 'hs-market',
    serviceId: 'local-marketplace',
    title: 'লোকাল মার্কেট',
    subtitle: 'ঘরে বসেই কিনুন',
    icon: 'store',
  },
];

export const ALL_SERVICES: ServiceItem[] = [
  {
    id: 'blood-donation',
    titleBn: 'রক্তদান',
    titleEn: 'Blood Donation',
    shortDesc: 'জরুরি রক্তদাতা ও ব্লাড ব্যাংক',
    description:
      'রাজশাহী মেডিকেল কলেজ এলাকা ও শহরের প্রতিটি ওয়ার্ডে যাচাইকৃত রক্তদাতাদের সাথে দ্রুত যোগাযোগের ব্যবস্থা।',
    category: 'essential',
    icon: 'droplets',
    priority: true,
    availability: 'জরুরি',
    highlights: [
      'গ্রুপ অনুযায়ী এলাকাভিত্তিক রক্তদাতার তালিকা',
      'জরুরি অনুরোধে দ্রুত নোটিফিকেশন ব্যবস্থা',
      'রাজশাহীর ব্লাড ব্যাংক ও ডোনার ক্লাব ডিরেক্টরি',
    ],
    areas: 'রাজপাড়া, বোয়ালিয়া, মতিহার ও সমগ্র রাজশাহী',
  },
  {
    id: 'rc-connect',
    titleBn: 'Connect People',
    titleEn: 'Connect People',
    shortDesc: 'অচেনা থেকে আপন।',
    tagline: 'অচেনা থেকে আপন।',
    description:
      'নতুন মানুষের সঙ্গে পরিচিত হোন, বন্ধুত্ব গড়ুন এবং সুন্দর সম্পর্কের সূচনা করুন।',
    href: '/connect',
    category: 'city',
    icon: 'heart-handshake',
    availability: 'চালু',
    highlights: [
      'ইমেইল ও পাসওয়ার্ডে নিরাপদ অ্যাকাউন্ট',
      'আশেপাশের মানুষের সাথে পরিচিত হওয়ার সুযোগ',
      'পারস্পরিক সম্মতিতে ব্যক্তিগত চ্যাট',
    ],
    areas: 'রাজশাহী ও সমগ্র বাংলাদেশ',
  },
  {
    id: 'ride-sharing',
    titleBn: 'রাইড শেয়ারিং',
    titleEn: 'Ride Sharing',
    shortDesc: 'বাইক ও ইজিবাইক বুকিং',
    description:
      'সাহেব বাজার, তালাইমারী, রেলগেট, কাজলা ও ক্যাম্পাস রুটে নিরাপদ ও স্বচ্ছ ভাড়ায় চলাচলের পরিকল্পনা।',
    category: 'daily',
    icon: 'bike',
    availability: 'শীঘ্রই',
    highlights: [
      'জনপ্রিয় রুটে আনুমানিক ভাড়ার তালিকা',
      'ক্যাম্পাস ও অফিস সময়ের শেয়ারড রাইড',
      'নিবন্ধিত চালকদের প্রোফাইল তথ্য',
    ],
    areas: 'শহরের সকল প্রধান মোড় ও উপশহর',
  },
  {
    id: 'local-marketplace',
    titleBn: 'লোকাল মার্কেট',
    titleEn: 'Local Marketplace',
    shortDesc: 'সিল্ক, আম ও স্থানীয় পণ্য',
    description:
      'রাজশাহীর ঐতিহ্যবাহী সিল্ক, মৌসুমি আম, হস্তশিল্প ও নিত্যপ্রয়োজনীয় পণ্যের বিশ্বস্ত স্থানীয় বাজার।',
    category: 'daily',
    icon: 'store',
    availability: 'শীঘ্রই',
    highlights: [
      'স্থানীয় কারিগর ও ব্যবসায়ীদের সরাসরি পণ্য',
      'মৌসুমি আম ও খাঁটি কৃষিপণ্যের তালিকা',
      'এলাকাভিত্তিক বিশ্বস্ত কেনাবেচার নির্দেশিকা',
    ],
    areas: 'সাহেব বাজার, আরডিএ মার্কেট, বিসিক ও সপুরা',
  },
  {
    id: 'food-delivery',
    titleBn: 'ফুড ডেলিভারি',
    titleEn: 'Food Delivery',
    shortDesc: 'রেস্টুরেন্ট ও ঘরোয়া খাবার',
    description:
      'রাজশাহীর জনপ্রিয় রেস্টুরেন্ট, কালাই রুটি ও ঘরোয়া কিচেনের খাবার দ্রুত খুঁজে পাওয়ার প্ল্যাটফর্ম।',
    category: 'daily',
    icon: 'utensils',
    availability: 'শীঘ্রই',
    highlights: [
      'শহরের জনপ্রিয় খাবারের দোকান ও মেনু',
      'বিশ্ববিদ্যালয় এলাকার বাজেট-বান্ধব খাবার',
      'স্থানীয় ঘরোয়া কিচেন পরিচিতি',
    ],
    areas: 'অলোকার মোড়, পদ্মা গার্ডেন, লক্ষ্মীপুর ও কাজলা',
  },
  {
    id: 'business-directory',
    titleBn: 'ব্যবসা ডিরেক্টরি',
    titleEn: 'Business Directory',
    shortDesc: 'দোকান, অফিস ও প্রতিষ্ঠান',
    description:
      'রাজশাহীর ক্ষুদ্র ও মাঝারি ব্যবসা, ফার্মেসি, শোরুম এবং পেশাদার প্রতিষ্ঠানের যাচাইকৃত ঠিকানা ও সময়সূচি।',
    category: 'city',
    icon: 'building',
    availability: 'প্রিভিউ',
    highlights: [
      'ক্যাটাগরি ও এলাকাভিত্তিক সার্চ সুবিধা',
      'খোলার সময়, ঠিকানা ও যোগাযোগের তথ্য',
      'স্থানীয় উদ্যোক্তাদের জন্য ডিজিটাল প্রোফাইল',
    ],
    areas: 'সমগ্র রাজশাহী সিটি কর্পোরেশন এলাকা',
  },
  {
    id: 'jobs',
    titleBn: 'চাকরি ও ক্যারিয়ার',
    titleEn: 'Jobs & Career',
    shortDesc: 'স্থানীয় চাকরি ও ইন্টার্নশিপ',
    description:
      'রাজশাহীর প্রতিষ্ঠান, কোচিং সেন্টার, আইটি ফার্ম ও ব্যবসা প্রতিষ্ঠানে চাকরির এবং শিক্ষার্থীদের পার্ট-টাইম সুযোগ।',
    category: 'city',
    icon: 'briefcase',
    availability: 'প্রিভিউ',
    highlights: [
      'ফুল-টাইম ও শিক্ষার্থীদের পার্ট-টাইম বিজ্ঞপ্তি',
      'আইটি, ফ্রিল্যান্সিং ও স্থানীয় অফিসের সুযোগ',
      'নিয়োগকর্তাদের সরাসরি বিজ্ঞপ্তি প্রকাশের সুবিধা',
    ],
    areas: 'হাই-টেক পার্ক, উপশহর ও বাণিজ্যিক এলাকা',
  },
  {
    id: 'education',
    titleBn: 'শিক্ষা ও কোচিং',
    titleEn: 'Education',
    shortDesc: 'কলেজ, টিউটর ও ভর্তি তথ্য',
    description:
      'শিক্ষানগরী রাজশাহীর স্কুল, কলেজ, বিশ্ববিদ্যালয় ভর্তি প্রস্তুতি, লাইব্রেরি ও বিশ্বস্ত হোম টিউটরের তথ্যভান্ডার।',
    category: 'city',
    icon: 'graduation',
    availability: 'প্রিভিউ',
    highlights: [
      'ভর্তি পরীক্ষার সময়সূচি ও প্রয়োজনীয় নোটিশ',
      'বিশ্বস্ত কোচিং ও স্কিল ডেভেলপমেন্ট সেন্টার',
      'শিক্ষার্থীদের জন্য টিউটর ও নোটস কর্নার',
    ],
    areas: 'কাজলা, তালাইমারী, হেতেমখাঁ ও নিউ মার্কেট',
  },
  {
    id: 'health-services',
    titleBn: 'স্বাস্থ্য সেবা',
    titleEn: 'Health Services',
    shortDesc: 'ডাক্তার ও অ্যাম্বুলেন্স',
    description:
      'লক্ষ্মীপুরসহ শহরের বিশেষজ্ঞ চিকিৎসক, ডায়াগনস্টিক সেন্টার, ২৪ ঘণ্টার ফার্মেসি ও জরুরি অ্যাম্বুলেন্স তথ্য।',
    category: 'essential',
    icon: 'stethoscope',
    priority: true,
    availability: 'জরুরি',
    highlights: [
      'বিভাগ অনুযায়ী বিশেষজ্ঞ চিকিৎসকের চেম্বার তালিকা',
      'জরুরি অ্যাম্বুলেন্স ও ২৪ ঘণ্টার ফার্মেসি',
      'হাসপাতাল ও ডায়াগনস্টিক সেন্টারের সময়সূচি',
    ],
    areas: 'লক্ষ্মীপুর, সিঅ্যান্ডবি মোড় ও মেডিকেল এলাকা',
  },
  {
    id: 'home-repair',
    titleBn: 'হোম সার্ভিস',
    titleEn: 'Home Services',
    shortDesc: 'ইলেকট্রিশিয়ান ও প্লাম্বার',
    description:
      'বাসাবাড়ি ও অফিসের দৈনন্দিন মেরামতের জন্য দক্ষ ইলেকট্রিশিয়ান, প্লাম্বার, এসি ও ফ্রিজ টেকনিশিয়ানের তথ্য।',
    category: 'daily',
    icon: 'wrench',
    availability: 'শীঘ্রই',
    highlights: [
      'ইলেকট্রিক্যাল, প্লাম্বিং ও কার্পেন্ট্রি সেবা',
      'এসি, ফ্রিজ ও ওয়াশিং মেশিন সার্ভিসিং',
      'স্থানীয় যাচাইকৃত টেকনিশিয়ান পরিচিতি',
    ],
    areas: 'উপশহর, পদ্মা আবাসিক, শিরোইল ও সপুরা',
  },
  {
    id: 'property',
    titleBn: 'প্রপার্টি ও ভাড়া',
    titleEn: 'Property',
    shortDesc: 'বাসা ভাড়া, মেস ও ফ্ল্যাট',
    description:
      'পরিবার, চাকরিজীবী ও শিক্ষার্থীদের জন্য রাজশাহীতে নিরাপদ ফ্ল্যাট, বাসা ভাড়া, মেস সিট ও কমার্শিয়াল স্পেস।',
    category: 'daily',
    icon: 'home',
    availability: 'প্রিভিউ',
    highlights: [
      'এলাকা ও বাজেট অনুযায়ী বাসা ও ফ্ল্যাট খোঁজা',
      'শিক্ষার্থীদের জন্য মেস ও হোস্টেল তালিকা',
      'দোকান ও অফিস স্পেস ভাড়ার তথ্য',
    ],
    areas: 'পদ্মা আবাসিক, তালাইমারী, রাণীনগর ও কাদিরগঞ্জ',
  },
  {
    id: 'community',
    titleBn: 'কমিউনিটি',
    titleEn: 'Community',
    shortDesc: 'নাগরিক উদ্যোগ ও স্বেচ্ছাসেবা',
    description:
      'রাজশাহীর সামাজিক সংগঠন, স্বেচ্ছাসেবী গ্রুপ, পাঠচক্র ও স্থানীয় নাগরিক উদ্যোগে যুক্ত হওয়ার নির্ভরযোগ্য মাধ্যম।',
    category: 'city',
    icon: 'users',
    availability: 'প্রিভিউ',
    highlights: [
      'স্বেচ্ছাসেবী ও সামাজিক সংগঠনের পরিচিতি',
      'স্থানীয় সমস্যা ও নাগরিক পরামর্শ বিনিময়',
      'ক্যাম্পাস ও এলাকার ক্লাব কার্যক্রম',
    ],
    areas: 'সকল ওয়ার্ড ও শিক্ষা প্রতিষ্ঠান',
  },
  {
    id: 'news',
    titleBn: 'সংবাদ',
    titleEn: 'News',
    shortDesc: 'রাজশাহীর স্থানীয় খবর',
    description:
      'শহরের উন্নয়ন, শিক্ষা, অর্থনীতি, খেলাধুলা, আবহাওয়া ও জরুরি নাগরিক বিজ্ঞপ্তির নির্ভরযোগ্য স্থানীয় সংবাদ।',
    category: 'city',
    icon: 'newspaper',
    availability: 'প্রিভিউ',
    highlights: [
      'রাজশাহী শহর ও জেলার দৈনন্দিন সংবাদ',
      'ট্রাফিক, আবহাওয়া ও নাগরিক জরুরি নোটিশ',
      'শিক্ষা, ব্যবসা ও সংস্কৃতি বিষয়ক প্রতিবেদন',
    ],
    areas: 'রাজশাহী মহানগর ও উপজেলাসমূহ',
  },
  {
    id: 'events',
    titleBn: 'ইভেন্ট',
    titleEn: 'Events',
    shortDesc: 'মেলা ও সাংস্কৃতিক অনুষ্ঠান',
    description:
      'বইমেলা, রেশম উৎসব, প্রযুক্তি বিষয়ক সেমিনার, সাংস্কৃতিক সন্ধ্যা ও শহরের সকল আসন্ন আয়োজনের সময়সূচি।',
    category: 'city',
    icon: 'calendar',
    availability: 'প্রিভিউ',
    highlights: [
      'তারিখ ও স্থান অনুযায়ী আসন্ন আয়োজনের ক্যালেন্ডার',
      'ক্যাম্পাস ফেস্ট ও ওপেন সেমিনার তথ্য',
      'পারিবারিক ও সাংস্কৃতিক মেলার আপডেট',
    ],
    areas: 'কালেক্টরেট মাঠ, পদ্মা গার্ডেন ও বিশ্ববিদ্যালয় ক্যাম্পাস',
  },
  {
    id: 'more',
    titleBn: 'আরও সেবা',
    titleEn: 'More',
    shortDesc: 'হটলাইন ও পর্যটন তথ্য',
    description:
      'ঐতিহাসিক দর্শনীয় স্থান, জরুরি হেল্পলাইন, লন্ড্রি, কুরিয়ার, পার্সেল ও রাজশাহীর অন্যান্য প্রয়োজনীয় তথ্য।',
    category: 'essential',
    icon: 'grid',
    availability: 'শীঘ্রই',
    highlights: [
      'জরুরি পুলিশ, ফায়ার সার্ভিস ও ইউটিলিটি নম্বর',
      'পুঠিয়া রাজবাড়ী, বরেন্দ্র জাদুঘর ও ভ্রমণ নির্দেশিকা',
      'কুরিয়ার পয়েন্ট ও অন্যান্য স্থানীয় ইউটিলিটি',
    ],
    areas: 'সমগ্র রাজশাহী বিভাগ',
  },
];

export const POPULAR_SERVICES: PopularServiceItem[] = [
  {
    id: 'pop-blood',
    serviceId: 'blood-donation',
    kicker: 'জরুরি সেবা',
    title: 'জরুরি রক্তদাতা খুঁজুন কয়েক সেকেন্ডে',
    description:
      'রাজশাহীর সকল ওয়ার্ড, হাসপাতাল ও বিশ্ববিদ্যালয়ভিত্তিক স্বেচ্ছাসেবী রক্তদাতা নেটওয়ার্কের সাথে দ্রুত সংযোগের প্রস্তুতি চলছে।',
    actionLabel: 'বিস্তারিত দেখুন',
    icon: 'droplets',
    featured: true,
    metaNote: 'রামেক, লক্ষ্মীপুর ও সমগ্র শহর',
  },
  {
    id: 'pop-health',
    serviceId: 'health-services',
    kicker: 'স্বাস্থ্য ও চিকিৎসা',
    title: 'ডাক্তার ও অ্যাম্বুলেন্স ডিরেক্টরি',
    description:
      'লক্ষ্মীপুর ও শহরের বিশেষজ্ঞ চিকিৎসকের চেম্বার সময়সূচি এবং জরুরি পরিবহন নম্বর এক জায়গায়।',
    actionLabel: 'তালিকা দেখুন',
    icon: 'stethoscope',
    metaNote: '২৪ ঘণ্টার জরুরি তথ্যসহ',
  },
  {
    id: 'pop-market',
    serviceId: 'local-marketplace',
    kicker: 'ব্যবসা ও কেনাকাটা',
    title: 'রাজশাহীর সিল্ক ও লোকাল মার্কেট',
    description:
      'স্থানীয় তাঁতি, আমবাগান মালিক ও বিশ্বস্ত দোকানদারদের পণ্য সরাসরি শহরের ক্রেতাদের কাছে।',
    actionLabel: 'মার্কেট পরিচিতি',
    icon: 'store',
    metaNote: 'সপুরা বিসিক ও সাহেব বাজার',
  },
  {
    id: 'pop-ride',
    serviceId: 'ride-sharing',
    kicker: 'সহজ যাতায়াত',
    title: 'রাইড শেয়ারিং ও শহরভিত্তিক রুট',
    description:
      'প্রতিদিনের অফিস, কলেজ ও ক্যাম্পাস যাতায়াতের জন্য নির্ভরযোগ্য বাইক ও ইজিবাইক গাইড।',
    actionLabel: 'রুট সম্পর্কে জানুন',
    icon: 'bike',
    metaNote: 'রেলগেট · তালাইমারী · কাজলা',
  },
];

export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'news-padma',
    title: 'পদ্মা তীরের সৌন্দর্যবর্ধন ও নাগরিক হাঁটার পথ সম্প্রসারণের নতুন উদ্যোগ',
    excerpt:
      'সন্ধ্যায় পরিবার ও ভ্রমণপিপাসুদের নিরাপদ ও পরিচ্ছন্ন বিনোদনের জন্য টি-বাঁধ থেকে লালন শাহ মুক্তমঞ্চ পর্যন্ত নতুন আলোকসজ্জা ও বসার ব্যবস্থার কাজ চলছে।',
    category: 'শহর উন্নয়ন',
    date: '২২ ডিসেম্বর ২০২৬',
    readTime: '৪ মিনিট পাঠ',
    image: MEDIA_ASSETS.padmaSunset,
    location: 'পদ্মা গার্ডেন, রাজশাহী',
    featured: true,
  },
  {
    id: 'news-ru',
    title: 'রাজশাহী বিশ্ববিদ্যালয়ে শীতকালীন সেমিনার ও গবেষণা মেলার সূচি প্রকাশ',
    excerpt:
      'আগামী জানুয়ারিতে প্যারিস রোড সংলগ্ন মিলনায়তনে তিন দিনব্যাপী আন্তর্জাতিক গবেষণা প্রদর্শনী অনুষ্ঠিত হবে।',
    category: 'শিক্ষা',
    date: '২১ ডিসেম্বর ২০২৬',
    readTime: '৩ মিনিট পাঠ',
    image: MEDIA_ASSETS.universityCampus,
    location: 'মতিহার ক্যাম্পাস',
  },
  {
    id: 'news-traffic',
    title: 'সাহেব বাজার ও আলুপট্টি মোড়ে যানজট নিরসনে নতুন ট্রাফিক নির্দেশনা',
    excerpt:
      'ব্যস্ত সময়ে রিকশা ও অটোরিকশার নির্ধারিত লেন চালু করায় প্রধান সড়কে চলাচলের সময় উল্লেখযোগ্যভাবে কমেছে।',
    category: 'নাগরিক সেবা',
    date: '২০ ডিসেম্বর ২০২৬',
    readTime: '২ মিনিট পাঠ',
    image: MEDIA_ASSETS.cityEvening,
    location: 'সাহেব বাজার',
  },
  {
    id: 'news-silk',
    title: 'রাজশাহী রেশম শিল্পে নতুন ডিজাইন ও তরুণ উদ্যোক্তাদের অংশগ্রহণ বাড়ছে',
    excerpt:
      'সপুরা বিসিক এলাকার কারখানাগুলোতে ঐতিহ্যবাহী বুননের পাশাপাশি আধুনিক দেশীয় নকশার চাহিদা তৈরি হয়েছে।',
    category: 'ব্যবসা ও শিল্প',
    date: '১৯ ডিসেম্বর ২০২৬',
    readTime: '৩ মিনিট পাঠ',
    image: MEDIA_ASSETS.silkCraft,
    location: 'সপুরা বিসিক',
  },
];

export const UPCOMING_EVENTS: EventItem[] = [
  {
    id: 'event-book-fair',
    title: 'রাজশাহী বিভাগীয় বইমেলা ২০২৬',
    day: '২৬',
    month: 'ডিসে',
    dateRange: '২৬ ডিসেম্বর – ১০ জানুয়ারি',
    time: 'বিকাল ৩:০০ – রাত ৯:০০',
    venue: 'কালেক্টরেট মাঠ, রাজশাহী',
    category: 'সাহিত্য ও সংস্কৃতি',
    description:
      'স্থানীয় ও জাতীয় প্রকাশনীর অংশগ্রহণে বই প্রদর্শনী, লেখক আড্ডা, কবিতা পাঠ এবং শিশু-কিশোরদের জন্য সৃজনশীল আয়োজন।',
    image: MEDIA_ASSETS.bookFair,
    featured: true,
  },
  {
    id: 'event-tech-summit',
    title: 'রাজশাহী ডেভেলপার ও স্টার্টআপ মিটআপ',
    day: '০৩',
    month: 'জানু',
    dateRange: '৩ জানুয়ারি ২০২৭',
    time: 'সকাল ১০:০০ – বিকাল ৪:০০',
    venue: 'বঙ্গবন্ধু শেখ মুজিব হাই-টেক পার্ক',
    category: 'প্রযুক্তি',
    description:
      'সফটওয়্যার প্রকৌশলী, ডিজাইনার ও তরুণ উদ্যোক্তাদের নিয়ে স্থানীয় প্রযুক্তি ইকোসিস্টেম বিষয়ে মতবিনিময়।',
  },
  {
    id: 'event-silk-expo',
    title: 'শীতকালীন রেশম ও হস্তশিল্প প্রদর্শনী',
    day: '০৯',
    month: 'জানু',
    dateRange: '৯ – ১১ জানুয়ারি ২০২৭',
    time: 'সকাল ১১:০০ – রাত ৮:৩০',
    venue: 'সপুরা রেশম উন্নয়ন প্রাঙ্গণ',
    category: 'বাণিজ্য ও ঐতিহ্য',
    description:
      'খাঁটি রাজশাহী সিল্ক, মৃৎশিল্প ও স্থানীয় কারুশিল্পীদের তৈরি পণ্যের তিন দিনব্যাপী সরাসরি প্রদর্শনী।',
  },
  {
    id: 'event-padma-clean',
    title: 'সবুজ রাজশাহী ও পদ্মা তীর পরিচ্ছন্নতা অভিযান',
    day: '১৫',
    month: 'জানু',
    dateRange: '১৫ জানুয়ারি ২০২৭',
    time: 'সকাল ৭:০০ – সকাল ৯:৩০',
    venue: 'টি-বাঁধ প্রাঙ্গণ',
    category: 'স্বেচ্ছাসেবা',
    description:
      'শহরের স্বেচ্ছাসেবী সংগঠন ও শিক্ষার্থীদের সম্মিলিত উদ্যোগে নদীর পাড় পরিষ্কার ও সচেতনতামূলক কর্মসূচি।',
  },
];

export const COMMUNITY_UPDATES: CommunityUpdate[] = [
  {
    id: 'comm-1',
    title: 'শীতবস্ত্র সংগ্রহ ও বিতরণ কর্মসূচি — উপশহর ও রেলস্টেশন এলাকা',
    summary:
      'আগামী শুক্রবারের মধ্যে নতুন ও পরিষ্কার শীতবস্ত্র সংগ্রহ করা হচ্ছে। স্থানীয় স্বেচ্ছাসেবী দল তা শহরের শীতার্ত পরিবারের মাঝে পৌঁছে দেবে।',
    group: 'রাজশাহী নাগরিক মঞ্চ',
    area: 'উপশহর',
    date: '২২ ডিসেম্বর ২০২৬',
    type: 'সহায়তা',
  },
  {
    id: 'comm-2',
    title: 'স্বেচ্ছায় রক্তদান শিবির — কাজলা ও তালাইমারী যুব সংঘ',
    summary:
      'বিনামূল্যে রক্তের গ্রুপ নির্ণয় ও জরুরি ডোনার রেজিস্ট্রেশন কার্যক্রম অনুষ্ঠিত হবে আগামী শনিবার সকাল ৯টা থেকে বিকাল ৩টা পর্যন্ত।',
    group: 'তালাইমারী ব্লাড ক্লাব',
    area: 'কাজলা',
    date: '২১ ডিসেম্বর ২০২৬',
    type: 'স্বেচ্ছাসেবা',
  },
  {
    id: 'comm-3',
    title: 'শীতকালীন মশক নিধন ও ড্রেনেজ পরিষ্কারের ওয়ার্ডভিত্তিক সময়সূচি',
    summary:
      'রাজশাহী সিটি কর্পোরেশনের আওতাধীন সকল ওয়ার্ডে আগামী সপ্তাহের পরিচ্ছন্নতা কার্যক্রমের হালনাগাদ সূচি প্রকাশ করা হয়েছে।',
    group: 'শহর সেবা ডেস্ক',
    area: 'সকল ওয়ার্ড',
    date: '২০ ডিসেম্বর ২০২৬',
    type: 'সচেতনতা',
  },
  {
    id: 'comm-4',
    title: 'তরুণদের জন্য ফ্রি ডিজিটাল লিটারেসি ও কারিগরি কর্মশালা',
    summary:
      'কলেজ ও বিশ্ববিদ্যালয় শিক্ষার্থীদের জন্য বেসিক গ্রাফিক্স, কন্টেন্ট রাইটিং ও নিরাপদ ইন্টারনেট ব্যবহারের ওপর সাপ্তাহিক সেশন শুরু হচ্ছে।',
    group: 'রাজশাহী ইয়ুথ নেটওয়ার্ক',
    area: 'কাদিরগঞ্জ',
    date: '১৯ ডিসেম্বর ২০২৬',
    type: 'উদ্যোগ',
  },
];

export const RAJSHAHI_AREAS = [
  'সাহেব বাজার',
  'লক্ষ্মীপুর',
  'তালাইমারী',
  'কাজলা',
  'উপশহর',
  'পদ্মা আবাসিক',
  'রাজপাড়া',
];
