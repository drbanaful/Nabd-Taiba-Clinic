import React, { useState, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import {
  Stethoscope, Calendar, Clock, MapPin, Phone, Mail, Globe, Menu, X,
  ChevronRight, ChevronLeft, ShieldCheck, HeartHandshake, UserCheck,
  Building2, Sparkles, CheckCircle2, AlertCircle, Search, Filter,
  ArrowRight, ArrowLeft, Plus, Edit3, Trash2, Settings, Users,
  FileText, Package, MessageSquare, LayoutDashboard, Download,
  ExternalLink, Copy, Check, Eye, Lock, Database, Code2, RefreshCw,
  Info, Award, HeartPulse, Baby, Smile, Activity, Microscope,
  ShieldAlert, Languages, Send, CalendarCheck, XCircle, HelpCircle,
  Bone, Brain, Ear, Pill, Syringe, Thermometer, Heart, Droplets, Dna, FlaskConical, Ambulance, Scissors,
  Upload, Camera
} from 'lucide-react';
import {
  supabase, loadAllData, fetchStaffRole, bookAppointment, getBookedSlots, sendMessage,
  uploadSiteImage, removeSiteImage, moveSiteImage
} from './supabase';

const findLabServiceId = (db) =>
  (db.services.find((s) => /laborator|\blab\b/i.test(s.titleEn) || (s.titleAr || '').includes('المختبر')) || {}).id || '';

// ============================================================================
// 1. INITIAL DATA & STRICT ANTI-FABRICATION COMPLIANCE CONFIGURATION
// ============================================================================

const STORAGE_KEY = 'nabd_taiba_clinic_cms_v1';

const DEFAULT_SETTINGS = {
  clinicNameEn: 'Nabd Taiba Medical Clinic',
  clinicNameAr: 'عيادة نبض طيبة الطبية',
  altNameAr: 'عيادة نبد طيبة الطبية',
  addressEn: 'Prince Abdulmajeed Road, Al Mughaysilah, Madinah, Saudi Arabia',
  addressAr: 'طريق الأمير عبدالمجيد، المغيسلة، المدينة المنورة، المملكة العربية السعودية',
  phone: '', // Empty by default — zero fabricated phone numbers
  whatsapp: '', // Empty by default — configurable in Admin Settings
  email: '', // Empty by default — configurable in Admin Settings
  workingHoursEn: '', // Empty by default — configurable in Admin Settings
  workingHoursAr: '', // Empty by default — configurable in Admin Settings
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Prince+Abdulmajeed+Road+Al+Mughaysilah+Madinah+Saudi+Arabia',
  seoDescriptionEn: 'Nabd Taiba Medical Clinic in Al Mughaysilah, Madinah, Saudi Arabia. Patient-centered healthcare consultations, diagnostics, and preventive health packages.',
  seoDescriptionAr: 'عيادة نبض طيبة الطبية في حي المغيسلة بالمدينة المنورة، المملكة العربية السعودية. استشارات طبية متخصصة، فحوصات تشخيصية، وباقات صحية وقائية.'
};

// Clearly flagged as Sample Data / بيانات تجريبية for initial demonstration & HIMS editing
const INITIAL_SERVICES = [
  {
    id: 'srv-general',
    icon: 'Stethoscope',
    titleEn: 'General & Family Medicine',
    titleAr: 'الطب العام وطب الأسرة',
    shortDescEn: 'Comprehensive primary healthcare, routine checkups, and chronic condition management for individuals and families.',
    shortDescAr: 'رعاية صحية أولية شاملة، وفحوصات دورية، ومتابعة الحالات المزمنة للأفراد والعائلات.',
    fullDescEn: 'Our General & Family Medicine department serves as the first point of contact for acute illnesses, preventive screenings, wellness consultations, and ongoing management of conditions such as hypertension and diabetes.',
    fullDescAr: 'يُعد قسم الطب العام وطب الأسرة نقطة الاتصال الأولى لعلاج الحالات الحادة، والفحوصات الوقائية، والاستشارات الصحية، والمتابعة المستمرة للحالات المزمنة مثل ارتفاع ضغط الدم والسكري.',
    isSample: true
  },
  {
    id: 'srv-pediatrics',
    icon: 'Baby',
    titleEn: 'Pediatrics & Child Health',
    titleAr: 'طب الأطفال وصحة الطفل',
    shortDescEn: 'Dedicated medical care, growth monitoring, and developmental consultations for infants, children, and adolescents.',
    shortDescAr: 'رعاية طبية متخصصة، ومتابعة النمو، واستشارات التطور للرضع والأطفال والمراهقين.',
    fullDescEn: 'Providing compassionate, child-friendly consultations covering pediatric infections, nutritional guidance, growth milestones, and preventive child health assessments in a calm clinical setting.',
    fullDescAr: 'تقديم استشارات طبية تراعي راحة الطفل وتشمل علاج التهابات الأطفال، والإرشاد الغذائي، ومتابعة مراحل النمو، والتقييمات الصحية الوقائية في بيئة عيادية هادئة.',
    isSample: true
  },
  {
    id: 'srv-internal',
    icon: 'HeartPulse',
    titleEn: 'Internal Medicine',
    titleAr: 'الطب الباطني',
    shortDescEn: 'Diagnostic evaluation and evidence-based management of complex adult medical conditions.',
    shortDescAr: 'التقييم التشخيصي والإدارة الطبية المبنية على البراهين للحالات الباطنية لدى البالغين.',
    fullDescEn: 'Focused on adult internal health including metabolic disorders, gastrointestinal concerns, respiratory conditions, and personalized preventive health plans.',
    fullDescAr: 'يركز على صحة البالغين الباطنية بما في ذلك اضطرابات التمثيل الغذائي، ومشاكل الجهاز الهضمي، وأمراض الجهاز التنفسي، وخطط الوقاية الصحية الشخصية.',
    isSample: true
  },
  {
    id: 'srv-dental',
    icon: 'Smile',
    titleEn: 'Dental & Oral Care',
    titleAr: 'طب الأسنان والعناية بالفم',
    shortDescEn: 'Preventive dentistry, routine cleanings, restorative treatments, and family oral health education.',
    shortDescAr: 'طب الأسنان الوقائي، وتنظيف الأسنان الدوري، والعلاجات الترميمية، والتثقيف بصحة الفم.',
    fullDescEn: 'Modern dental care emphasizing hygiene, pain-minimized procedures, diagnostic dental imaging, and tailored oral hygiene plans for adults and children.',
    fullDescAr: 'رعاية أسنان حديثة تركز على التعقيم، والإجراءات المريحة، والتصوير التشخيصي للأسنان، وخطط العناية بصحة الفم للبالغين والأطفال.',
    isSample: true
  },
  {
    id: 'srv-derma',
    icon: 'Sparkles',
    titleEn: 'Dermatology & Skin Health',
    titleAr: 'الأمراض الجلدية وصحة البشرة',
    shortDescEn: 'Clinical evaluation and treatment of skin, hair, and nail conditions with personalized care protocols.',
    shortDescAr: 'التقييم السريري وعلاج حالات الجلد والشعر والأظافر وفق بروتوكولات علاجية مخصصة.',
    fullDescEn: 'Evidence-based dermatological consultations addressing eczema, acne, skin allergies, and clinical skin health maintenance.',
    fullDescAr: 'استشارات جلدية مبنية على الأسس العلمية لعلاج الأكزيما، وحب الشباب، وحساسية الجلد، والحفاظ على صحة البشرة.',
    isSample: true
  },
  {
    id: 'srv-lab',
    icon: 'Microscope',
    titleEn: 'Diagnostic Laboratory',
    titleAr: 'المختبر التشخيصي',
    shortDescEn: 'Accurate clinical laboratory testing, wellness panels, and rapid diagnostic blood work.',
    shortDescAr: 'فحوصات مخبرية سريرية دقيقة، وباقات الفحص الشامل، وتحاليل الدم التشخيصية السريعة.',
    fullDescEn: 'Supporting accurate clinical decisions through standardized specimen collection, routine hematology, biochemistry, vitamin profiling, and preventive screening panels.',
    fullDescAr: 'دعم القرارات السريرية الدقيقة من خلال سحب العينات وفق المعايير المعتمدة، وتحاليل الدم الروتينية، والكيمياء الحيوية، وقياس الفيتامينات، والفحوصات الوقائية.',
    isSample: true
  }
];

const INITIAL_DOCTORS = [
  {
    id: 'doc-1',
    nameEn: 'Dr. Sample Physician — Family Medicine',
    nameAr: 'د. طبيب نموذجي — طب الأسرة',
    designationEn: 'Family Medicine Specialist (Sample Profile)',
    designationAr: 'أخصائي طب الأسرة (ملف تجريبي)',
    specialtyId: 'srv-general',
    qualificationsEn: 'MBBS, Board Certified in Family Medicine (Placeholder)',
    qualificationsAr: 'بكالوريوس الطب والجراحة، زمالة طب الأسرة (بيانات تجريبية)',
    experienceEn: 'Clinical experience in primary care & chronic disease management',
    experienceAr: 'خبرة سريرية في الرعاية الأولية وإدارة الأمراض المزمنة',
    bioEn: 'Dedicated to comprehensive family healthcare, preventive screenings, and patient-centered consultations. Replace this sample profile with verified physician credentials in the Admin Dashboard.',
    bioAr: 'مكرس لتقديم الرعاية الصحية الشاملة للأسرة، والفحوصات الوقائية، والاستشارات التي تضع المريض في المقام الأول. يمكن استبدال هذا الملف التجريبي ببيانات الطبيب المعتمدة من لوحة التحكم.',
    languages: ['Arabic', 'English'],
    scheduleDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
    timeSlots: ['09:30', '10:30', '11:30', '17:00', '18:00', '19:30'],
    feeSar: null, // Null so no fabricated price is shown unless configured
    gender: 'male',
    isSample: true
  },
  {
    id: 'doc-2',
    nameEn: 'Dr. Sample Specialist — Pediatrics',
    nameAr: 'د. أخصائية نموذجية — طب الأطفال',
    designationEn: 'Pediatrics Specialist (Sample Profile)',
    designationAr: 'أخصائية طب الأطفال (ملف تجريبي)',
    specialtyId: 'srv-pediatrics',
    qualificationsEn: 'MBBS, Master in Pediatrics (Placeholder)',
    qualificationsAr: 'بكالوريوس الطب والجراحة، ماجستير طب الأطفال (بيانات تجريبية)',
    experienceEn: 'Focused on infant wellness, pediatric infections, and growth monitoring',
    experienceAr: 'تركيز سريري على صحة الرضع، والتهابات الأطفال، ومتابعة النمو',
    bioEn: 'Committed to gentle, thorough pediatric care for children in Madinah. Administrators can update this profile with real physician credentials via the HIMS.',
    bioAr: 'ملتزمة بتقديم رعاية لطيفة وشاملة للأطفال في المدينة المنورة. يمكن للإدارة تحديث هذا الملف ببيانات الطبيبة الفعلية عبر نظام إدارة المحتوى.',
    languages: ['Arabic', 'English'],
    scheduleDays: ['Sat', 'Sun', 'Tue', 'Wed', 'Thu'],
    timeSlots: ['10:00', '11:00', '12:00', '17:30', '18:30', '20:00'],
    feeSar: null,
    gender: 'female',
    isSample: true
  },
  {
    id: 'doc-3',
    nameEn: 'Dr. Sample Consultant — Internal Medicine',
    nameAr: 'د. استشاري نموذجي — الطب الباطني',
    designationEn: 'Internal Medicine Specialist (Sample Profile)',
    designationAr: 'أخصائي الطب الباطني (ملف تجريبي)',
    specialtyId: 'srv-internal',
    qualificationsEn: 'MBBS, Internal Medicine Specialization (Placeholder)',
    qualificationsAr: 'بكالوريوس الطب والجراحة، تخصص الطب الباطني (بيانات تجريبية)',
    experienceEn: 'Diagnostic internal medicine, diabetes & hypertension care',
    experienceAr: 'التشخيص الباطني، ورعاية مرضى السكري وارتفاع ضغط الدم',
    bioEn: 'Provides structured diagnostic evaluations and individualized care plans. Edit or replace this sample record in Doctor Management.',
    bioAr: 'يقدم تقييمات تشخيصية دقيقة وخطط رعاية فردية. يمكن تعديل أو استبدال هذا السجل التجريبي من قسم إدارة الأطباء.',
    languages: ['Arabic', 'English'],
    scheduleDays: ['Sun', 'Mon', 'Wed', 'Thu'],
    timeSlots: ['09:00', '10:00', '11:00', '16:30', '17:30', '19:00'],
    feeSar: null,
    gender: 'male',
    isSample: true
  },
  {
    id: 'doc-4',
    nameEn: 'Dr. Sample Dentist — Oral & Dental Care',
    nameAr: 'د. طبيبة أسنان نموذجية — طب الأسنان',
    designationEn: 'General & Restorative Dentist (Sample Profile)',
    designationAr: 'طبيبة أسنان عامة وترميمية (ملف تجريبي)',
    specialtyId: 'srv-dental',
    qualificationsEn: 'BDS, Dental Surgery (Placeholder)',
    qualificationsAr: 'بكالوريوس طب وجراحة الفم والأسنان (بيانات تجريبية)',
    experienceEn: 'Preventive oral hygiene, conservative restorations, and family dental care',
    experienceAr: 'العناية الوقائية بالفم، والحشوات الترميمية، وطب أسنان الأسرة',
    bioEn: 'Focuses on comfortable, patient-friendly dental visits and preventive oral health. Update details anytime via the Admin Panel.',
    bioAr: 'تركز على زيارات أسنان مريحة وصديقة للمريض وصحة الفم الوقائية. يمكن تحديث البيانات في أي وقت عبر لوحة الإدارة.',
    languages: ['Arabic', 'English'],
    scheduleDays: ['Sat', 'Mon', 'Tue', 'Thu'],
    timeSlots: ['10:30', '11:30', '12:30', '17:00', '18:30', '20:30'],
    feeSar: null,
    gender: 'female',
    isSample: true
  }
];

const INITIAL_PACKAGES = [
  {
    id: 'pkg-wellness',
    titleEn: 'Essential Preventive Health Checkup',
    titleAr: 'باقة الفحص الصحي الوقائي الأساسية',
    descEn: 'A foundational screening package designed to evaluate core metabolic, blood, and organ health markers.',
    descAr: 'باقة فحص تأسيسية مصممة لتقييم المؤشرات الأساسية للدم والتمثيل الغذائي ووظائف الجسم الحيوية.',
    itemsEn: [
      'General Physician Consultation',
      'Complete Blood Count (CBC)',
      'Fasting Blood Glucose',
      'Lipid Profile (Cholesterol & Triglycerides)',
      'Kidney & Liver Function Panel'
    ],
    itemsAr: [
      'استشارة طبيب عام',
      'صورة الدم الكاملة (CBC)',
      'فحص السكر الصائم',
      'ملف الدهون (الكوليسترول والدهون الثلاثية)',
      'فحص وظائف الكلى والكبد'
    ],
    priceSar: null, // Null avoids inventing prices; Admin sets official SAR price
    discountNoteEn: '',
    discountNoteAr: '',
    validityEn: 'Subject to clinic confirmation',
    validityAr: 'يخضع لتأكيد العيادة',
    active: true,
    isSample: true
  },
  {
    id: 'pkg-vitamins',
    titleEn: 'Vitamins & Vitality Screening Panel',
    titleAr: 'باقة فحص الفيتامينات والنشاط الحيوي',
    descEn: 'Targeted laboratory evaluation for common nutritional deficiencies affecting energy, immunity, and bone health.',
    descAr: 'تقييم مخبري موجه للكشف عن نقص الفيتامينات الشائع المؤثر على الطاقة والمناعة وصحة العظام.',
    itemsEn: [
      'Vitamin D (25-OH) Level',
      'Vitamin B12 Level',
      'Serum Ferritin & Iron Studies',
      'Thyroid Stimulating Hormone (TSH)',
      'Follow-up Result Review'
    ],
    itemsAr: [
      'قياس مستوى فيتامين د (25-OH)',
      'قياس مستوى فيتامين ب12',
      'مخزون الحديد وفحوصات الحديد',
      'هرمون الغدة الدرقية (TSH)',
      'جلسة مراجعة النتائج مع الطبيب'
    ],
    priceSar: null,
    discountNoteEn: '',
    discountNoteAr: '',
    validityEn: 'Subject to clinic confirmation',
    validityAr: 'يخضع لتأكيد العيادة',
    active: true,
    isSample: true
  },
  {
    id: 'pkg-diabetes',
    titleEn: 'Diabetes & Metabolic Care Package',
    titleAr: 'باقة متابعة السكري والتمثيل الغذائي',
    descEn: 'Structured monitoring panel for patients managing blood sugar levels or assessing metabolic risk.',
    descAr: 'باقة متابعة منظمة للمرضى الذين يتابعون مستويات السكر في الدم أو لتقييم مخاطر التمثيل الغذائي.',
    itemsEn: [
      'Internal Medicine / Family Doctor Consultation',
      'Glycated Hemoglobin (HbA1c)',
      'Fasting Blood Sugar',
      'Microalbuminuria Urine Test',
      'Lipid & Renal Profile'
    ],
    itemsAr: [
      'استشارة طب باطني / طب أسرة',
      'فحص السكر التراكمي (HbA1c)',
      'فحص السكر الصائم',
      'فحص الزلال الدقيق في البول',
      'فحص الدهون ووظائف الكلى'
    ],
    priceSar: null,
    discountNoteEn: '',
    discountNoteAr: '',
    validityEn: 'Subject to clinic confirmation',
    validityAr: 'يخضع لتأكيد العيادة',
    active: true,
    isSample: true
  }
];

const INITIAL_ARTICLES = [
  {
    id: 'art-1',
    titleEn: 'Preparing for Your Routine Preventive Health Checkup',
    titleAr: 'كيف تستعد لفحصك الصحي الوقائي الدوري؟',
    categoryEn: 'Preventive Care',
    categoryAr: 'الرعاية الوقائية',
    authorEn: 'Medical Editorial Team — Nabd Taiba',
    authorAr: 'الفريق التحريري الطبي — نبض طيبة',
    reviewerEn: 'Clinically Reviewed (Sample Content)',
    reviewerAr: 'مراجع سريرياً (محتوى تجريبي)',
    date: '2026-11-15',
    summaryEn: 'Simple practical steps—such as fasting guidelines, medication lists, and questions to ask your physician—to make the most of your clinic visit.',
    summaryAr: 'خطوات عملية بسيطة — مثل تعليمات الصيام، وقائمة الأدوية، والأسئلة المهمة لطبيبك — لتحقيق أقصى استفادة من زيارتك للعيادة.',
    contentEn: `Preventive health screenings play an essential role in identifying potential health concerns early, often before symptoms appear.\n\n1. Fasting Instructions: If your checkup includes fasting blood glucose or a lipid profile, avoid food and sweetened beverages for 8 to 12 hours prior to your appointment. Plain water is encouraged so you stay hydrated.\n\n2. Bring Your Medication List: Note down all prescription medications, over-the-counter supplements, and dosages you currently take.\n\n3. Prepare Your Questions: Write down any recent changes in sleep, energy, appetite, or blood pressure readings so your physician can address them thoroughly during your consultation.`,
    contentAr: `تلعب الفحوصات الصحية الوقائية دوراً أساسياً في الكشف المبكر عن المشكلات الصحية المحتملة، وغالباً قبل ظهور الأعراض.\n\n١. تعليمات الصيام: إذا كان فحصك يتضمن تحليل السكر الصائم أو ملف الدهون، تجنب الطعام والمشروبات المحلاة لمدة ٨ إلى ١٢ ساعة قبل موعدك. يُنصح بشرب الماء العادي للحفاظ على ترطيب الجسم.\n\n٢. أحضر قائمة أدويتك: دوّن جميع الأدوية الموصوفة والمكملات الغذائية والجرعات التي تتناولها حالياً.\n\n٣. جهّز أسئلتك: اكتب أي تغييرات لاحظتها مؤخراً في النوم أو النشاط أو الشهية أو قراءات ضغط الدم ليتمكن طبيبك من مناقشتها بدقة خلال الاستشارة.`,
    published: true,
    isSample: true
  },
  {
    id: 'art-2',
    titleEn: 'Staying Hydrated and Healthy in Madinah’s Warm Climate',
    titleAr: 'الحفاظ على الترطيب والصحة في أجواء المدينة المنورة الدافئة',
    categoryEn: 'Community Wellness',
    categoryAr: 'صحة المجتمع',
    authorEn: 'Medical Editorial Team — Nabd Taiba',
    authorAr: 'الفريق التحريري الطبي — نبض طيبة',
    reviewerEn: 'Clinically Reviewed (Sample Content)',
    reviewerAr: 'مراجع سريرياً (محتوى تجريبي)',
    date: '2026-11-20',
    summaryEn: 'Practical guidance for residents and visitors in Madinah on hydration, sun protection, and recognizing early signs of heat fatigue.',
    summaryAr: 'إرشادات عملية لسكان وزوار المدينة المنورة حول شرب السوائل، والوقاية من الشمس، والتعرف على العلامات المبكرة للإجهاد الحراري.',
    contentEn: `Living in or visiting Madinah involves warm temperatures throughout much of the year. Proper hydration supports cardiovascular stability, kidney function, and overall daily energy.\n\n• Drink water consistently throughout the day rather than waiting until you feel intense thirst.\n• Older adults, children, and individuals with chronic conditions such as diabetes or hypertension should take extra care during peak midday sun.\n• Seek medical evaluation promptly if you experience dizziness, persistent headache, rapid heartbeat, or unusual fatigue.`,
    contentAr: `تتميز الأجواء في المدينة المنورة بارتفاع درجات الحرارة خلال معظم أشهر السنة. ويساعد الترطيب الجيد على استقرار الدورة الدموية ووظائف الكلى والحفاظ على النشاط اليومي.\n\n• احرص على شرب الماء بانتظام طوال اليوم بدلاً من الانتظار حتى الشعور بالعطش الشديد.\n• ينبغي لكبار السن والأطفال والمصابين بأمراض مزمنة مثل السكري أو ارتفاع ضغط الدم توخي الحذر الإضافي خلال ساعات الذروة.\n• يُنصح بمراجعة الطبيب عند الشعور بالدوخة أو الصداع المستمر أو تسارع ضربات القلب أو الإرهاق غير المعتاد.`,
    published: true,
    isSample: true
  }
];

const INITIAL_APPOINTMENTS = [
  {
    id: 'apt-sample-1',
    reference: 'NTM-2026-1042',
    serviceId: 'srv-general',
    doctorId: 'doc-1',
    date: '2026-12-01',
    timeSlot: '10:30',
    patientName: 'Sample Booking Record',
    mobile: '+966500000000',
    email: '',
    age: '34',
    preferredLang: 'ar',
    reason: 'Routine checkup (Sample HIMS entry)',
    status: 'pending', // 'pending' | 'confirmed' | 'cancelled'
    createdAt: '2026-11-28T18:30:00Z',
    isSample: true
  }
];

const INITIAL_MESSAGES = [];

const INITIAL_TESTIMONIALS = []; // Empty by default — zero fabricated patient testimonials

// ============================================================================
// 2. BILINGUAL UI DICTIONARY (ENGLISH LTR & ARABIC RTL)
// ============================================================================

const UI_TEXT = {
  en: {
    dir: 'ltr',
    langName: 'العربية',
    nav: {
      home: 'Home',
      about: 'About Us',
      services: 'Medical Services',
      doctors: 'Our Doctors',
      packages: 'Health Packages',
      blog: 'Health Articles',
      contact: 'Contact Us',
      bookNow: 'Book Appointment',
      admin: 'HIMS'
    },
    badges: {
      sample: 'Sample Data — Editable in HIMS',
      singleLocation: 'Single Location • Al Mughaysilah, Madinah',
      pendingStatus: 'Appointment Request — Pending Clinic Confirmation',
      confirmedStatus: 'Confirmed by Clinic',
      cancelledStatus: 'Cancelled'
    },
    hero: {
      eyebrow: 'Trusted Healthcare in Madinah, Saudi Arabia',
      title: 'Compassionate, Modern Medical Care for You & Your Family',
      subtitle: 'Welcome to Nabd Taiba Medical Clinic on Prince Abdulmajeed Road, Al Mughaysilah. Dedicated to accessible consultations, clinical precision, and patient-first care.',
      ctaPrimary: 'Book an Appointment',
      ctaSecondary: 'Explore Medical Services',
      locationPill: 'Prince Abdulmajeed Road, Al Mughaysilah, Madinah'
    },
    quickAccess: {
      findDoctor: 'Find a Doctor',
      findDoctorDesc: 'Browse qualified specialists & schedules',
      services: 'Medical Services',
      servicesDesc: 'Explore clinical departments & care',
      appointment: 'Book Appointment',
      appointmentDesc: 'Simple online slot reservation',
      contact: 'Contact & Location',
      contactDesc: 'Directions to Al Mughaysilah clinic'
    },
    sections: {
      aboutTitle: 'About Nabd Taiba Medical Clinic',
      aboutSubtitle: 'Patient-Centered Healthcare in the Heart of Madinah',
      aboutBody: 'Nabd Taiba Medical Clinic is dedicated to delivering attentive, ethical, and accessible outpatient healthcare for residents and visitors in Madinah. Located conveniently on Prince Abdulmajeed Road in Al Mughaysilah, our clinic brings together qualified medical professionals, structured diagnostic workflows, and a calm, welcoming environment.',
      readMore: 'Learn More About Us',
      servicesTitle: 'Our Medical Services',
      servicesSubtitle: 'Comprehensive outpatient specialties tailored to individual and family health needs.',
      viewAllServices: 'View All Medical Services',
      doctorsTitle: 'Our Medical Team',
      doctorsSubtitle: 'Meet our dedicated clinicians committed to attentive, evidence-based care.',
      viewAllDoctors: 'View Doctor Directory',
      viewProfile: 'View Profile',
      bookDoctor: 'Book Appointment',
      whyTitle: 'Why Choose Nabd Taiba Medical Clinic',
      whySubtitle: 'Core pillars guiding every patient interaction at our Madinah clinic.',
      packagesTitle: 'Preventive Health Packages',
      packagesSubtitle: 'Structured clinical checkup panels designed for proactive wellness monitoring.',
      viewAllPackages: 'View All Packages',
      testimonialsTitle: 'Patient Feedback & Reviews',
      testimonialsSubtitle: 'We publish only verified patient feedback approved by clinic administration.',
      testimonialsEmptyTitle: 'Verified Patient Reviews Coming Soon',
      testimonialsEmptyDesc: 'To maintain complete authenticity and medical integrity, Nabd Taiba Medical Clinic never publishes unverified or fabricated reviews. Verified patient feedback will appear here once published by our administration.',
      locationTitle: 'Visit Our Clinic in Madinah',
      locationSubtitle: 'Conveniently situated on Prince Abdulmajeed Road, Al Mughaysilah.',
      getDirections: 'Open in Google Maps'
    },
    whyItems: [
      {
        title: 'Patient-Focused Care',
        desc: 'Every consultation is centered around listening carefully, explaining clearly, and respecting patient dignity.'
      },
      {
        title: 'Qualified Medical Professionals',
        desc: 'Care delivered by licensed physicians and clinical staff committed to ethical medical standards.'
      },
      {
        title: 'Convenient Appointments',
        desc: 'Streamlined online appointment requests designed to minimize waiting times and respect your schedule.'
      },
      {
        title: 'Professional Clinical Environment',
        desc: 'Clean, thoughtfully organized examination rooms and diagnostic facilities in Al Mughaysilah.'
      },
      {
        title: 'Bilingual Patient Support',
        desc: 'Seamless communication in both Arabic and English for Saudi residents and international visitors.'
      }
    ],
    booking: {
      title: 'Book an Appointment',
      subtitle: 'Complete the steps below to submit an appointment request at Nabd Taiba Medical Clinic.',
      steps: ['Service', 'Doctor', 'Date', 'Time Slot', 'Your Details', 'Confirmation'],
      selectService: 'Step 1: Select Medical Service',
      selectDoctor: 'Step 2: Select Preferred Doctor',
      anyDoctor: 'Any Available Physician in This Department',
      selectDate: 'Step 3: Select Appointment Date (Asia/Riyadh)',
      selectSlot: 'Step 4: Select Available Time Slot',
      slotBooked: 'Booked',
      slotAvailable: 'Available',
      patientForm: 'Step 5: Patient Information',
      fullName: 'Full Name *',
      mobile: 'Saudi Mobile Number (+966) *',
      mobilePlaceholder: '+966 5X XXX XXXX',
      email: 'Email Address (Optional)',
      age: 'Age or Date of Birth (Optional)',
      prefLang: 'Preferred Consultation Language',
      reason: 'Reason for Visit (Optional — avoid sensitive medical history)',
      consentLabel: 'I consent to Nabd Taiba Medical Clinic processing my contact details to schedule and manage this appointment in accordance with the Saudi Personal Data Protection Law (PDPL) and the clinic Privacy Policy.',
      submitBtn: 'Submit Appointment Request',
      back: 'Previous Step',
      next: 'Continue',
      successTitle: 'Appointment Request Received',
      successNote: 'Important: This is an appointment request. Our reception team will contact you to confirm your slot.',
      refLabel: 'Booking Reference Number',
      copyRef: 'Copy Reference',
      copied: 'Copied!',
      bookAnother: 'Book Another Appointment'
    },
    contact: {
      title: 'Contact & Location',
      subtitle: 'Reach out to Nabd Taiba Medical Clinic in Al Mughaysilah, Madinah.',
      addressLabel: 'Clinic Address',
      phoneLabel: 'Telephone',
      emailLabel: 'Email Address',
      hoursLabel: 'Working Hours',
      notConfigured: 'To be updated by clinic administration',
      formTitle: 'Send Us a Message',
      subject: 'Subject *',
      message: 'Your Message *',
      sendBtn: 'Send Inquiry',
      sentSuccess: 'Thank you. Your inquiry has been recorded and forwarded to our clinic administration.'
    },
    footer: {
      tagline: 'Dedicated to accessible, ethical, and compassionate outpatient medical care in Madinah, Saudi Arabia.',
      quickLinks: 'Quick Navigation',
      servicesLinks: 'Clinical Departments',
      contactInfo: 'Location & Contact',
      privacy: 'Privacy Policy (PDPL)',
      terms: 'Terms & Conditions',
      rights: '© 2026 Nabd Taiba Medical Clinic (عيادة نبض طيبة الطبية). All rights reserved.'
    }
  },
  ar: {
    dir: 'rtl',
    langName: 'English',
    nav: {
      home: 'الرئيسية',
      about: 'من نحن',
      services: 'الخدمات الطبية',
      doctors: 'أطباؤنا',
      packages: 'الباقات الصحية',
      blog: 'المقالات الصحية',
      contact: 'تواصل معنا',
      bookNow: 'احجز موعداً',
      admin: 'HIMS'
    },
    badges: {
      sample: 'بيانات تجريبية — قابلة للتعديل من لوحة الإدارة',
      singleLocation: 'موقع واحد فقط • حي المغيسلة، المدينة المنورة',
      pendingStatus: 'طلب موعد — بانتظار تأكيد العيادة',
      confirmedStatus: 'مؤكد من العيادة',
      cancelledStatus: 'ملغي'
    },
    hero: {
      eyebrow: 'رعاية صحية موثوقة في المدينة المنورة، المملكة العربية السعودية',
      title: 'رعاية طبية حديثة وإنسانية لك ولعائلتك',
      subtitle: 'مرحباً بكم في عيادة نبض طيبة الطبية على طريق الأمير عبدالمجيد، حي المغيسلة. نلتزم بتقديم استشارات طبية ميسرة، ودقة تشخيصية، ورعاية تضع المريض في المقام الأول.',
      ctaPrimary: 'احجز موعداً الآن',
      ctaSecondary: 'استكشف خدماتنا الطبية',
      locationPill: 'طريق الأمير عبدالمجيد، حي المغيسلة، المدينة المنورة'
    },
    quickAccess: {
      findDoctor: 'ابحث عن طبيب',
      findDoctorDesc: 'تصفح الأطباء المتخصصين ومواعيد العيادات',
      services: 'الخدمات الطبية',
      servicesDesc: 'استكشف الأقسام والتخصصات العلاجية',
      appointment: 'حجز موعد',
      appointmentDesc: 'طلب حجز إلكتروني سريع وميسر',
      contact: 'الموقع والتواصل',
      contactDesc: 'الاتجاهات إلى عيادتنا في المغيسلة'
    },
    sections: {
      aboutTitle: 'نبذة عن عيادة نبض طيبة الطبية',
      aboutSubtitle: 'رعاية صحية متمحورة حول المريض في قلب المدينة المنورة',
      aboutBody: 'تلتزم عيادة نبض طيبة الطبية بتقديم رعاية صحية خارجية أخلاقية وميسرة وعالية الجودة لسكان وزوار المدينة المنورة. تقع العيادة في موقع يسهل الوصول إليه على طريق الأمير عبدالمجيد في حي المغيسلة، وتجمع بين الكفاءات الطبية المؤهلة، والإجراءات التشخيصية المنظمة، والبيئة الهادئة والمرحبة.',
      readMore: 'اعرف المزيد عنا',
      servicesTitle: 'خدماتنا الطبية',
      servicesSubtitle: 'تخصصات طبية شاملة مصممة لتلبية احتياجات الفرد والأسرة.',
      viewAllServices: 'عرض جميع الخدمات الطبية',
      doctorsTitle: 'فريقنا الطبي',
      doctorsSubtitle: 'تعرّف على أطبائنا الملتزمين بتقديم رعاية طبية دقيقة مبنية على البراهين العلمية.',
      viewAllDoctors: 'عرض دليل الأطباء',
      viewProfile: 'الملف الشخصي',
      bookDoctor: 'احجز موعداً',
      whyTitle: 'لماذا تختار عيادة نبض طيبة الطبية؟',
      whySubtitle: 'ركائز أساسية توجه كل تعامل مع مرضانا في عيادتنا بالمدينة المنورة.',
      packagesTitle: 'الباقات الصحية الوقائية',
      packagesSubtitle: 'باقات فحوصات طبية منظمة صُممت لمتابعة صحتك بشكل استباقي.',
      viewAllPackages: 'عرض جميع الباقات',
      testimonialsTitle: 'آراء وتجارب المرضى',
      testimonialsSubtitle: 'ننشر فقط التقييمات الموثقة والمعتمدة من إدارة العيادة.',
      testimonialsEmptyTitle: 'ستظهر التقييمات الموثقة للمرضى قريباً',
      testimonialsEmptyDesc: 'حفاظاً على المصداقية التامة والنزاهة الطبية، لا تنشر عيادة نبض طيبة الطبية أي تقييمات غير موثقة أو مصطنعة. ستظهر آراء المرضى الحقيقية هنا فور اعتمادها من الإدارة.',
      locationTitle: 'تفضل بزيارة عيادتنا في المدينة المنورة',
      locationSubtitle: 'موقع متميز على طريق الأمير عبدالمجيد، حي المغيسلة.',
      getDirections: 'فتح الموقع في خرائط جوجل'
    },
    whyItems: [
      {
        title: 'رعاية تركز على المريض',
        desc: 'تتمحور كل استشارة طبية حول الاستماع الجيد، والشرح الواضح، واحترام خصوصية وكرامة المريض.'
      },
      {
        title: 'كفاءات طبية مؤهلة',
        desc: 'رعاية يقدمها أطباء مرخصون وطاقم سريري ملتزم بأعلى المعايير الأخلاقية والمهنية.'
      },
      {
        title: 'مواعيد مرنة وميسرة',
        desc: 'نظام إلكتروني لطلب المواعيد مصمم لتقليل فترات الانتظار واحترام وقتك.'
      },
      {
        title: 'بيئة عيادية احترافية',
        desc: 'غرف فحص مجهزة ومنظمة بعناية ومرافق تشخيصية في حي المغيسلة.'
      },
      {
        title: 'دعم ثنائي اللغة للمرضى',
        desc: 'تواصل سلس باللغتين العربية والإنجليزية لخدمة المواطنين والمقيمين والزوار.'
      }
    ],
    booking: {
      title: 'حجز موعد طبي',
      subtitle: 'أكمل الخطوات التالية لإرسال طلب حجز موعد في عيادة نبض طيبة الطبية.',
      steps: ['الخدمة', 'الطبيب', 'التاريخ', 'الوقت', 'بيانات المريض', 'التأكيد'],
      selectService: 'الخطوة ١: اختر الخدمة الطبية',
      selectDoctor: 'الخطوة ٢: اختر الطبيب المفضل',
      anyDoctor: 'أي طبيب متاح في هذا القسم',
      selectDate: 'الخطوة ٣: اختر تاريخ الموعد (توقيت الرياض)',
      selectSlot: 'الخطوة ٤: اختر الفترة الزمنية المتاحة',
      slotBooked: 'محجوز',
      slotAvailable: 'متاح',
      patientForm: 'الخطوة ٥: بيانات المريض',
      fullName: 'الاسم الكامل *',
      mobile: 'رقم الجوال السعودي (+966) *',
      mobilePlaceholder: '+966 5X XXX XXXX',
      email: 'البريد الإلكتروني (اختياري)',
      age: 'العمر أو تاريخ الميلاد (اختياري)',
      prefLang: 'لغة التواصل المفضلة',
      reason: 'سبب الزيارة (اختياري — يُرجى عدم إدخال تفاصيل طبية حساسة)',
      consentLabel: 'أوافق على قيام عيادة نبض طيبة الطبية بمعالجة بيانات التواصل الخاصة بي لتنسيق وإدارة هذا الموعد وفقاً لنظام حماية البيانات الشخصية السعودي (PDPL) وسياسة الخصوصية الخاصة بالعيادة.',
      submitBtn: 'إرسال طلب الموعد',
      back: 'الخطوة السابقة',
      next: 'متابعة',
      successTitle: 'تم استلام طلب الموعد بنجاح',
      successNote: 'ملاحظة هامة: هذا الطلب قيد المراجعة. سيتواصل معك فريق الاستقبال لتأكيد موعدك.',
      refLabel: 'رقم مرجع الحجز',
      copyRef: 'نسخ الرقم المرجعي',
      copied: 'تم النسخ!',
      bookAnother: 'حجز موعد آخر'
    },
    contact: {
      title: 'التواصل والموقع',
      subtitle: 'تواصل مع عيادة نبض طيبة الطبية في حي المغيسلة، المدينة المنورة.',
      addressLabel: 'عنوان العيادة',
      phoneLabel: 'رقم الهاتف',
      emailLabel: 'البريد الإلكتروني',
      hoursLabel: 'ساعات العمل',
      notConfigured: 'سيتم التحديث من قبل إدارة العيادة',
      formTitle: 'أرسل لنا رسالة',
      subject: 'الموضوع *',
      message: 'نص الرسالة *',
      sendBtn: 'إرسال الاستفسار',
      sentSuccess: 'شكراً لتواصلك معنا. تم تسجيل استفسارك وإحالته لإدارة العيادة.'
    },
    footer: {
      tagline: 'نلتزم بتقديم رعاية صحية خارجية أخلاقية وميسرة وإنسانية في المدينة المنورة، المملكة العربية السعودية.',
      quickLinks: 'روابط سريعة',
      servicesLinks: 'الأقسام الطبية',
      contactInfo: 'الموقع والتواصل',
      privacy: 'سياسة الخصوصية (PDPL)',
      terms: 'الشروط والأحكام',
      rights: '© ٢٠٢٦ عيادة نبض طيبة الطبية (Nabd Taiba Medical Clinic). جميع الحقوق محفوظة.'
    }
  }
};

// ============================================================================
// 3. HELPER COMPONENTS & ICONS
// ============================================================================

const SERVICE_ICONS = {
  Stethoscope, Baby, HeartPulse, Smile, Sparkles, Microscope, Activity,
  Bone, Brain, Ear, Eye, Pill, Syringe, Thermometer, Heart, Droplets, Dna,
  FlaskConical, Ambulance, Scissors
};

const SERVICE_ICON_LABELS = {
  Stethoscope: 'General / Family (Stethoscope)',
  Baby: 'Pediatrics (Baby)',
  HeartPulse: 'Internal Medicine / Cardiology (Heart pulse)',
  Heart: 'Heart',
  Smile: 'Dental (Smile)',
  Sparkles: 'Dermatology / Skin (Sparkles)',
  Microscope: 'Laboratory (Microscope)',
  FlaskConical: 'Laboratory (Flask)',
  Activity: 'Diagnostics (Activity)',
  Bone: 'Orthopedics / Bones',
  Brain: 'Neurology / Mental health (Brain)',
  Ear: 'ENT (Ear)',
  Eye: 'Eye care',
  Pill: 'Pharmacy (Pill)',
  Syringe: 'Vaccination / Injection (Syringe)',
  Thermometer: 'Fever / Urgent care (Thermometer)',
  Droplets: 'Blood / Diabetes (Droplets)',
  Dna: 'Genetics (DNA)',
  Ambulance: 'Emergency (Ambulance)',
  Scissors: 'Minor surgery (Scissors)'
};

// Picks a sensible icon from the English service name when none is chosen.
const guessServiceIcon = (title = '') => {
  const s = title.toLowerCase();
  const rules = [
    [/pediatric|child|baby|neonat/, 'Baby'],
    [/dental|dentist|oral|teeth|tooth/, 'Smile'],
    [/derma|skin|hair|cosmetic/, 'Sparkles'],
    [/lab|patholog|blood test/, 'Microscope'],
    [/cardio|heart/, 'HeartPulse'],
    [/internal/, 'HeartPulse'],
    [/ortho|bone|joint|physio/, 'Bone'],
    [/neuro|brain|psych|mental/, 'Brain'],
    [/\bent\b|ear|nose|throat/, 'Ear'],
    [/eye|ophthal|vision|optic/, 'Eye'],
    [/pharm|medicine supply/, 'Pill'],
    [/vaccin|immuni|injection/, 'Syringe'],
    [/diabet|endocrin/, 'Droplets'],
    [/emergen|urgent|ambul/, 'Ambulance'],
    [/surg/, 'Scissors'],
    [/radiolog|x-ray|ultrasound|scan|diagnos/, 'Activity']
  ];
  const hit = rules.find(([re]) => re.test(s));
  return hit ? hit[1] : 'Stethoscope';
};

const VALID_PAGES = ['home', 'about', 'services', 'doctors', 'booking', 'packages', 'blog', 'contact', 'admin'];
const pageFromHash = () => {
  const p = (window.location.hash || '').replace(/^#\/?/, '');
  return VALID_PAGES.includes(p) ? p : 'home';
};

const ServiceIcon = ({ name, className = 'w-6 h-6' }) => {
  const Icon = SERVICE_ICONS[name] || Stethoscope;
  return <Icon className={className} />;
};

const SampleBadge = ({ lang, compact = false }) => (
  <span
    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/80"
    title={lang === 'ar' ? 'هذا المحتوى تجريبي ويمكن تعديله من لوحة الإدارة' : 'Sample placeholder content editable in HIMS'}
  >
    <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
    {compact
      ? (lang === 'ar' ? 'نموذج تجريبي' : 'Sample')
      : (lang === 'ar' ? 'بيانات تجريبية • قابلة للتعديل' : 'Sample Data • Editable in HIMS')}
  </span>
);

const ClinicLogo = ({ settings, lang }) => (
  <div className="flex items-center gap-3 select-none">
    <Photo name="logo" alt="" className="w-11 h-11 rounded-xl object-contain shrink-0" fallback={
    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#087F8C] to-[#123B50] flex items-center justify-center text-white shadow-md shadow-[#087F8C]/20 shrink-0 relative overflow-hidden">
      <HeartPulse className="w-6 h-6 text-white relative z-10" />
      <div className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full bg-[#36A89B]/40" />
    </div>
    } />
    <div className="leading-tight">
      <div className="font-bold text-base sm:text-lg text-[#123B50] tracking-tight">
        {lang === 'ar' ? settings.clinicNameAr : settings.clinicNameEn}
      </div>
      <div className="text-xs font-medium text-[#087F8C]">
        {lang === 'ar' ? settings.clinicNameEn : settings.clinicNameAr}
      </div>
    </div>
  </div>
);

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Language State ('en' default per instructions, seamless switch to 'ar' RTL)
  const [lang, setLang] = useState('en');
  const t = UI_TEXT[lang];
  const isRtl = lang === 'ar';

  // Navigation & Modal State
  const [activePage, setActivePage] = useState(pageFromHash); // 'home' | 'about' | 'services' | 'doctors' | 'booking' | 'packages' | 'blog' | 'contact' | 'admin'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedServiceModal, setSelectedServiceModal] = useState(null);
  const [selectedDoctorModal, setSelectedDoctorModal] = useState(null);
  const [selectedArticleModal, setSelectedArticleModal] = useState(null);
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | null
  const [toast, setToast] = useState(null);

  // Pre-selected booking parameters when clicking "Book" from a Service, Doctor, or Package
  const [bookingPrefill, setBookingPrefill] = useState({ serviceId: '', doctorId: '', note: '' });

  // Clinic data lives in Supabase. Visitors read the public content;
  // signed-in staff also receive appointments and messages (Row Level Security).
  const [db, setDb] = useState({
    settings: DEFAULT_SETTINGS,
    services: [],
    doctors: [],
    packages: [],
    articles: [],
    appointments: [],
    messages: [],
    testimonials: []
  });
  const [loadError, setLoadError] = useState('');
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [staffRole, setStaffRole] = useState(null);

  const reloadData = async () => {
    try {
      const data = await loadAllData();
      setImageMap(data.images);
      setDb({
        ...data,
        settings: {
          ...DEFAULT_SETTINGS,
          ...data.settings,
          mapsUrl: data.settings.mapsUrl || DEFAULT_SETTINGS.mapsUrl
        }
      });
      setLoadError('');
    } catch (e) {
      console.error('Failed to load clinic data:', e);
      setLoadError('Could not load clinic data. Please check your connection and refresh. / تعذّر تحميل بيانات العيادة، يرجى تحديث الصفحة.');
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id || null;
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = userId ? await fetchStaffRole() : null;
      if (cancelled) return;
      setStaffRole(r);
      await reloadData();
    })();
    return () => { cancelled = true; };
  }, [userId]);

  // Inject Google Fonts ('Inter' & 'IBM Plex Sans Arabic') + update document dir/lang/title
  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.title = isRtl
      ? `${db.settings.clinicNameAr} | المدينة المنورة`
      : `${db.settings.clinicNameEn} | Madinah, Saudi Arabia`;
  }, [lang, isRtl, db.settings]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const navigateTo = (page) => {
    if (window.location.hash !== `#/${page}`) {
      window.history.pushState({ page }, '', `#/${page}`);
    }
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Browser Back / Forward: follow the address (#/services, #/doctors ...)
  useEffect(() => {
    const onPop = () => {
      const page = pageFromHash();
      setActivePage(page);
      setMobileMenuOpen(false);
      setSelectedServiceModal(null);
      setSelectedDoctorModal(null);
      setSelectedArticleModal(null);
      setLegalModal(null);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const startBooking = ({ serviceId = '', doctorId = '', note = '' } = {}) => {
    setBookingPrefill({ serviceId, doctorId, note });
    setSelectedServiceModal(null);
    setSelectedDoctorModal(null);
    navigateTo('booking');
  };

  const resetDemoDatabase = async () => {
    await reloadData();
    showToast(isRtl ? 'تم تحديث البيانات' : 'Data refreshed');
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="min-h-screen flex flex-col bg-[#F5F9FA] text-[#243746] antialiased selection:bg-[#087F8C] selection:text-white"
      style={{
        fontFamily: isRtl
          ? "'IBM Plex Sans Arabic', 'Tajawal', sans-serif"
          : "'Inter', system-ui, -apple-system, sans-serif"
      }}
    >
      {/* Load Google Fonts dynamically */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap');
      `}</style>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto sm:max-w-md z-50 animate-fade-in">
          <div className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-xl border ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-[#123B50] border-[#087F8C] text-white'
          }`}>
            {toast.type === 'error'
              ? <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              : <CheckCircle2 className="w-5 h-5 text-[#36A89B] shrink-0" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}

      {/* Top Info Bar */}
      <div className="bg-[#123B50] text-white/90 text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#36A89B] shrink-0" />
              <span>{isRtl ? db.settings.addressAr : db.settings.addressEn}</span>
            </span>
            {db.settings.phone && (
              <a href={`tel:${db.settings.phone}`} dir="ltr" className="inline-flex items-center gap-1.5 hover:text-[#36A89B] transition">
                <Phone className="w-3.5 h-3.5 text-[#36A89B]" />
                <span>{db.settings.phone}</span>
              </a>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigateTo('admin')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition ${
                activePage === 'admin'
                  ? 'bg-[#36A89B] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{t.nav.admin}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-3">
            {/* Brand Logo */}
            <button
              onClick={() => navigateTo('home')}
              className="text-start focus:outline-none focus:ring-2 focus:ring-[#087F8C] rounded-xl p-1"
            >
              <ClinicLogo settings={db.settings} lang={lang} />
            </button>

            {/* Desktop Navigation */}
            <nav className="hidden xl:flex items-center gap-1">
              {[
                { id: 'home', label: t.nav.home },
                { id: 'about', label: t.nav.about },
                { id: 'services', label: t.nav.services },
                { id: 'doctors', label: t.nav.doctors },
                { id: 'packages', label: t.nav.packages },
                { id: 'blog', label: t.nav.blog },
                { id: 'contact', label: t.nav.contact }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                    activePage === item.id
                      ? 'bg-[#087F8C]/10 text-[#087F8C] font-semibold'
                      : 'text-[#243746] hover:bg-slate-100 hover:text-[#087F8C]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Actions: Language Switcher + Book Appointment + Mobile Menu Button */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Prominent Bilingual Language Switcher */}
              <button
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                aria-label="Switch Language"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#087F8C]/10 hover:border-[#087F8C]/30 text-[#123B50] text-sm font-semibold transition"
              >
                <Globe className="w-4 h-4 text-[#087F8C]" />
                <span>{t.langName}</span>
              </button>

              {/* Primary Book Appointment CTA */}
              <button
                onClick={() => startBooking()}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold shadow-md shadow-[#087F8C]/20 transition transform active:scale-95"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>{t.nav.bookNow}</span>
              </button>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Menu"
                className="xl:hidden p-2.5 rounded-xl border border-slate-200 text-[#123B50] hover:bg-slate-100"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1.5 shadow-xl">
            {[
              { id: 'home', label: t.nav.home },
              { id: 'about', label: t.nav.about },
              { id: 'services', label: t.nav.services },
              { id: 'doctors', label: t.nav.doctors },
              { id: 'packages', label: t.nav.packages },
              { id: 'blog', label: t.nav.blog },
              { id: 'contact', label: t.nav.contact },
              { id: 'admin', label: t.nav.admin }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`w-full text-start px-4 py-3 rounded-xl text-sm font-medium flex items-center justify-between ${
                  activePage === item.id
                    ? 'bg-[#087F8C]/10 text-[#087F8C] font-semibold'
                    : 'text-[#243746] hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
                {isRtl ? <ChevronLeft className="w-4 h-4 opacity-50" /> : <ChevronRight className="w-4 h-4 opacity-50" />}
              </button>
            ))}
            <div className="pt-2">
              <button
                onClick={() => startBooking()}
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-[#087F8C] text-white font-semibold text-sm shadow-md"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>{t.nav.bookNow}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {loadError && (
        <div className="bg-red-50 border-b border-red-200 text-red-900 text-sm px-4 py-3 text-center">
          {loadError}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            navigateTo={navigateTo}
            startBooking={startBooking}
            setSelectedServiceModal={setSelectedServiceModal}
            setSelectedDoctorModal={setSelectedDoctorModal}
          />
        )}

        {activePage === 'about' && (
          <AboutPage lang={lang} isRtl={isRtl} t={t} db={db} startBooking={startBooking} />
        )}

        {activePage === 'services' && (
          <ServicesPage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            startBooking={startBooking}
            setSelectedServiceModal={setSelectedServiceModal}
          />
        )}

        {activePage === 'doctors' && (
          <DoctorsPage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            startBooking={startBooking}
            setSelectedDoctorModal={setSelectedDoctorModal}
          />
        )}

        {activePage === 'booking' && (
          <BookingPage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            setDb={setDb}
            prefill={bookingPrefill}
            showToast={showToast}
            openLegalModal={setLegalModal}
          />
        )}

        {activePage === 'packages' && (
          <PackagesPage lang={lang} isRtl={isRtl} t={t} db={db} startBooking={startBooking} />
        )}

        {activePage === 'blog' && (
          <BlogPage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            setSelectedArticleModal={setSelectedArticleModal}
          />
        )}

        {activePage === 'contact' && (
          <ContactPage
            lang={lang}
            isRtl={isRtl}
            t={t}
            db={db}
            setDb={setDb}
            showToast={showToast}
            openLegalModal={setLegalModal}
          />
        )}

        {activePage === 'admin' && (
          !authReady ? (
            <div className="py-24 text-center text-slate-500 text-sm">...</div>
          ) : !session ? (
            <AdminLogin isRtl={isRtl} showToast={showToast} />
          ) : !staffRole ? (
            <AdminNoAccess isRtl={isRtl} email={session.user.email} onLogout={() => supabase.auth.signOut()} />
          ) : (
            <AdminDashboard
              lang={lang}
              isRtl={isRtl}
              db={db}
              showToast={showToast}
              resetDemoDatabase={resetDemoDatabase}
              navigateTo={navigateTo}
              role={staffRole}
              onLogout={() => supabase.auth.signOut()}
              reloadData={reloadData}
            />
          )
        )}
      </main>

      {/* Footer (Hidden when inside full Admin HIMS to maximize workspace, visible on all public pages) */}
      {activePage !== 'admin' && (
        <footer className="relative overflow-hidden bg-[#123B50] text-white pt-16 pb-8 mt-16">
          {/* Watermark: footer-watermark.png if present, otherwise the logo */}
          <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
            <Photo
              name="footer-watermark"
              className="absolute inset-0 w-full h-full object-cover opacity-[0.18]"
              fallback={<Photo name="logo" className="max-h-[85%] max-w-[70%] object-contain opacity-[0.07]" />}
            />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
              {/* Brand Column */}
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Photo name="logo" alt="" className="w-10 h-10 rounded-xl object-contain bg-white p-1 shrink-0" fallback={
                    <div className="w-10 h-10 rounded-xl bg-[#087F8C] flex items-center justify-center text-white">
                      <HeartPulse className="w-6 h-6" />
                    </div>
                  } />
                  <div>
                    <div className="font-bold text-lg text-white">
                      {isRtl ? db.settings.clinicNameAr : db.settings.clinicNameEn}
                    </div>
                    <div className="text-xs text-[#36A89B]">
                      {isRtl ? db.settings.clinicNameEn : db.settings.clinicNameAr}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-white/75 leading-relaxed">
                  {t.footer.tagline}
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-[#36A89B]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.badges.singleLocation}</span>
                </div>
              </div>

              {/* Quick Navigation */}
              <div>
                <h3 className="font-semibold text-base text-white mb-4">{t.footer.quickLinks}</h3>
                <ul className="space-y-2.5 text-sm text-white/75">
                  {[
                    { id: 'home', label: t.nav.home },
                    { id: 'about', label: t.nav.about },
                    { id: 'services', label: t.nav.services },
                    { id: 'doctors', label: t.nav.doctors },
                    { id: 'packages', label: t.nav.packages },
                    { id: 'booking', label: t.nav.bookNow },
                    { id: 'blog', label: t.nav.blog },
                    { id: 'contact', label: t.nav.contact }
                  ].map((link) => (
                    <li key={link.id}>
                      <button
                        onClick={() => navigateTo(link.id)}
                        className="hover:text-[#36A89B] transition flex items-center gap-1.5"
                      >
                        {isRtl ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        <span>{link.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Medical Services */}
              <div>
                <h3 className="font-semibold text-base text-white mb-4">{t.footer.servicesLinks}</h3>
                <ul className="space-y-2.5 text-sm text-white/75">
                  {db.services.slice(0, 6).map((srv) => (
                    <li key={srv.id}>
                      <button
                        onClick={() => setSelectedServiceModal(srv)}
                        className="hover:text-[#36A89B] transition text-start"
                      >
                        {isRtl ? srv.titleAr : srv.titleEn}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Contact & Location */}
              <div className="space-y-3 text-sm text-white/80">
                <h3 className="font-semibold text-base text-white mb-4">{t.footer.contactInfo}</h3>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#36A89B] shrink-0 mt-1" />
                  <span>{isRtl ? db.settings.addressAr : db.settings.addressEn}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#36A89B] shrink-0" />
                  <span dir="ltr">
                    {db.settings.phone || (isRtl ? 'يُحدّث من لوحة الإدارة' : 'Configured in Admin Settings')}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#36A89B] shrink-0" />
                  <span>
                    {db.settings.email || (isRtl ? 'يُحدّث من لوحة الإدارة' : 'Configured in Admin Settings')}
                  </span>
                </div>
                <div className="pt-2">
                  <a
                    href={db.settings.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#087F8C] hover:bg-[#36A89B] text-white text-xs font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.sections.getDirections}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom Legal Row */}
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
              <p>{t.footer.rights}</p>
              <div className="flex items-center gap-5">
                <button onClick={() => setLegalModal('privacy')} className="hover:text-white transition">
                  {t.footer.privacy}
                </button>
                <button onClick={() => setLegalModal('terms')} className="hover:text-white transition">
                  {t.footer.terms}
                </button>
                <button onClick={() => navigateTo('admin')} className="hover:text-[#36A89B] transition">
                  {t.nav.admin}
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* ==================================================================== */}
      {/* MODALS: Service Detail, Doctor Profile, Article Reader, Legal/PDPL   */}
      {/* ==================================================================== */}

      {/* Service Detail Modal */}
      {selectedServiceModal && (
        <ModalWrapper onClose={() => setSelectedServiceModal(null)} isRtl={isRtl}>
          <div className="space-y-5">
            <Photo name={`services/${slugify(selectedServiceModal.titleEn)}`} className="w-full h-44 object-cover rounded-2xl mt-6" />
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center shrink-0">
                  <ServiceIcon name={selectedServiceModal.icon} className="w-6 h-6" />
                </div>
                <div>
                  {selectedServiceModal.isSample && <div className="mb-1"><SampleBadge lang={lang} compact /></div>}
                  <h3 className="text-xl font-bold text-[#123B50]">
                    {isRtl ? selectedServiceModal.titleAr : selectedServiceModal.titleEn}
                  </h3>
                </div>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#243746] leading-relaxed">
              {isRtl ? selectedServiceModal.fullDescAr : selectedServiceModal.fullDescEn}
            </p>

            {/* Related Doctors */}
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-[#123B50] mb-3">
                {isRtl ? 'الأطباء في هذا القسم' : 'Physicians in This Department'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {db.doctors
                  .filter((d) => d.specialtyId === selectedServiceModal.id)
                  .map((doc) => (
                    <div key={doc.id} className="p-3 rounded-xl bg-[#F5F9FA] border border-slate-200/70 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#123B50]">
                          {isRtl ? doc.nameAr : doc.nameEn}
                        </div>
                        <div className="text-xs text-slate-500">
                          {isRtl ? doc.designationAr : doc.designationEn}
                        </div>
                      </div>
                      <button
                        onClick={() => startBooking({ serviceId: selectedServiceModal.id, doctorId: doc.id })}
                        className="px-3 py-1.5 rounded-lg bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066873] shrink-0"
                      >
                        {t.sections.bookDoctor}
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedServiceModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
              <button
                onClick={() => startBooking({ serviceId: selectedServiceModal.id })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold shadow-sm"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>{t.nav.bookNow}</span>
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Doctor Profile Modal */}
      {selectedDoctorModal && (
        <ModalWrapper onClose={() => setSelectedDoctorModal(null)} isRtl={isRtl}>
          {(() => {
            const doc = selectedDoctorModal;
            const srv = db.services.find((s) => s.id === doc.specialtyId);
            return (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-slate-100">
                  <DoctorAvatar doc={doc} size="lg" />
                  <div className="space-y-1">
                    {doc.isSample && <SampleBadge lang={lang} compact />}
                    <h3 className="text-xl font-bold text-[#123B50]">
                      {isRtl ? doc.nameAr : doc.nameEn}
                    </h3>
                    <p className="text-sm font-medium text-[#087F8C]">
                      {isRtl ? doc.designationAr : doc.designationEn}
                    </p>
                    {srv && (
                      <span className="inline-block text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {isRtl ? srv.titleAr : srv.titleEn}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-semibold text-[#123B50] block mb-1">
                      {isRtl ? 'نبذة تعريفية' : 'Biography'}
                    </span>
                    <p className="text-slate-600 leading-relaxed">{isRtl ? doc.bioAr : doc.bioEn}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-[#F5F9FA]">
                      <span className="text-xs text-slate-500 block">{isRtl ? 'المؤهلات' : 'Qualifications'}</span>
                      <span className="font-medium text-[#123B50]">{isRtl ? doc.qualificationsAr : doc.qualificationsEn}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5F9FA]">
                      <span className="text-xs text-slate-500 block">{isRtl ? 'اللغات' : 'Languages Spoken'}</span>
                      <span className="font-medium text-[#123B50]">{doc.languages.join(' • ')}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5F9FA]">
                      <span className="text-xs text-slate-500 block">{isRtl ? 'أيام العيادة' : 'Schedule Days'}</span>
                      <span className="font-medium text-[#123B50]">{doc.scheduleDays.join(', ')}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5F9FA]">
                      <span className="text-xs text-slate-500 block">{isRtl ? 'رسوم الاستشارة' : 'Consultation Fee'}</span>
                      <span className="font-medium text-[#123B50]">
                        {doc.feeSar ? `${doc.feeSar} SAR` : (isRtl ? 'تُحدد عند تأكيد العيادة' : 'Confirmed upon clinic contact')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedDoctorModal(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
                  >
                    {isRtl ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    onClick={() => startBooking({ serviceId: doc.specialtyId, doctorId: doc.id })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>{t.sections.bookDoctor}</span>
                  </button>
                </div>
              </div>
            );
          })()}
        </ModalWrapper>
      )}

      {/* Article Reader Modal */}
      {selectedArticleModal && (
        <ModalWrapper onClose={() => setSelectedArticleModal(null)} isRtl={isRtl}>
          <article className="space-y-4">
            <Photo name={`articles/${slugify(selectedArticleModal.titleEn)}`} className="w-full h-44 object-cover rounded-2xl mt-6" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#087F8C]/10 text-[#087F8C]">
                {isRtl ? selectedArticleModal.categoryAr : selectedArticleModal.categoryEn}
              </span>
              {selectedArticleModal.isSample && <SampleBadge lang={lang} compact />}
              <span className="text-xs text-slate-400">{selectedArticleModal.date}</span>
            </div>
            <h2 className="text-2xl font-bold text-[#123B50]">
              {isRtl ? selectedArticleModal.titleAr : selectedArticleModal.titleEn}
            </h2>
            <div className="text-xs text-slate-500 flex flex-wrap gap-4 pb-3 border-b border-slate-100">
              <span>{isRtl ? selectedArticleModal.authorAr : selectedArticleModal.authorEn}</span>
              <span>•</span>
              <span className="text-[#087F8C] font-medium">
                {isRtl ? selectedArticleModal.reviewerAr : selectedArticleModal.reviewerEn}
              </span>
            </div>
            <div className="text-sm sm:text-base text-[#243746] leading-relaxed whitespace-pre-line">
              {isRtl ? selectedArticleModal.contentAr : selectedArticleModal.contentEn}
            </div>
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedArticleModal(null)}
                className="px-5 py-2 rounded-xl bg-[#123B50] text-white text-sm font-semibold"
              >
                {isRtl ? 'إغلاق المقال' : 'Close Article'}
              </button>
            </div>
          </article>
        </ModalWrapper>
      )}

      {/* Legal & Saudi PDPL Privacy Policy Modal */}
      {legalModal && (
        <ModalWrapper onClose={() => setLegalModal(null)} isRtl={isRtl}>
          <div className="space-y-4 text-sm leading-relaxed text-[#243746]">
            <div className="flex items-center gap-2.5 text-[#123B50]">
              <ShieldCheck className="w-6 h-6 text-[#087F8C]" />
              <h3 className="text-xl font-bold">
                {legalModal === 'privacy'
                  ? (isRtl ? 'سياسة الخصوصية وحماية البيانات الشخصية (PDPL)' : 'Privacy Policy & Saudi PDPL Compliance')
                  : (isRtl ? 'الشروط والأحكام' : 'Terms & Conditions')}
              </h3>
            </div>
            {legalModal === 'privacy' ? (
              <div className="space-y-3">
                <p>
                  {isRtl
                    ? 'تلتزم عيادة نبض طيبة الطبية (المدينة المنورة، المملكة العربية السعودية) بحماية خصوصية بيانات المرضى والزوار وفقاً لنظام حماية البيانات الشخصية (PDPL) المعمول به في المملكة العربية السعودية.'
                    : 'Nabd Taiba Medical Clinic (Madinah, Saudi Arabia) is committed to safeguarding patient and visitor personal data in compliance with the Kingdom of Saudi Arabia Personal Data Protection Law (PDPL).'}
                </p>
                <p className="font-semibold text-[#123B50]">
                  {isRtl ? '١. مبدأ الحد الأدنى من جمع البيانات:' : '1. Data Minimization:'}
                </p>
                <p>
                  {isRtl
                    ? 'نجمع فقط البيانات الأساسية اللازمة لتنسيق المواعيد الطبية والرد على استفساراتكم (الاسم، رقم الجوال، الخدمة المطلوبة). يُرجى عدم إرسال تقارير طبية حساسة عبر النماذج العامة.'
                    : 'We collect only the minimum information required to coordinate appointments and respond to inquiries (name, contact number, requested service). Please avoid submitting sensitive medical histories through public web forms.'}
                </p>
                <p className="font-semibold text-[#123B50]">
                  {isRtl ? '٢. الغرض والموافقة الصريحة:' : '2. Purpose & Explicit Consent:'}
                </p>
                <p>
                  {isRtl
                    ? 'تُستخدم بياناتكم حصرياً للتواصل بشأن المواعيد والرعاية الصحية في فرعنا الوحيد بحي المغيسلة بالمدينة المنورة، ولا تُشارك مع أي طرف ثالث لأغراض تسويقية.'
                    : 'Your details are used exclusively for appointment coordination at our single location in Al Mughaysilah, Madinah, and are never shared with third parties for marketing.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p>
                  {isRtl
                    ? '١. طلبات الحجز عبر الموقع الإلكتروني تُعد طلبات مبدئية تخضع لتأكيد فريق الاستقبال في عيادة نبض طيبة الطبية.'
                    : '1. Online appointment submissions constitute booking requests and remain subject to confirmation by Nabd Taiba Medical Clinic reception.'}
                </p>
                <p>
                  {isRtl
                    ? '٢. المعلومات الصحية المنشورة في قسم المقالات مخصصة للتثقيف الصحي العام ولا تُغني عن الاستشارة الطبية المباشرة مع الطبيب المختص.'
                    : '2. Educational articles on this website are provided for general health awareness and do not substitute direct medical evaluation by a licensed physician.'}
                </p>
                <p>
                  {isRtl
                    ? '٣. في الحالات الطبية الطارئة، يُرجى التوجه فوراً إلى أقرب قسم طوارئ مستشفى أو الاتصال بالهلال الأحمر السعودي (997).'
                    : '3. In case of a medical emergency, please proceed immediately to the nearest hospital emergency department or call Saudi Red Crescent (997).'}
                </p>
              </div>
            )}
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setLegalModal(null)}
                className="px-5 py-2 rounded-xl bg-[#087F8C] text-white font-semibold"
              >
                {isRtl ? 'موافق' : 'Understood'}
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}

// Reusable Modal Shell
function ModalWrapper({ children, onClose, isRtl }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#123B50]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className={`absolute top-5 ${isRtl ? 'left-5' : 'right-5'} p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition`}
        >
          <X className="w-5 h-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

// ============================================================================
// 5. HOMEPAGE COMPONENT
// ============================================================================

function HomePage({
  lang, isRtl, t, db, navigateTo, startBooking, setSelectedServiceModal, setSelectedDoctorModal
}) {
  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F5F9FA] to-[#F5F9FA] pt-10 pb-16 lg:pt-16 lg:pb-24">
        {/* Subtle decorative background accents */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#087F8C]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#36A89B]/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Text */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#087F8C]/10 text-[#087F8C] text-xs sm:text-sm font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{t.hero.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#123B50] leading-tight">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-[#243746]/85 leading-relaxed max-w-2xl">
                {t.hero.subtitle}
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => startBooking()}
                  className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-[#087F8C] hover:bg-[#066873] text-white font-semibold text-base shadow-lg shadow-[#087F8C]/25 transition transform hover:-translate-y-0.5"
                >
                  <CalendarCheck className="w-5 h-5" />
                  <span>{t.hero.ctaPrimary}</span>
                </button>

                <button
                  onClick={() => navigateTo('services')}
                  className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-white hover:bg-slate-50 text-[#123B50] border border-slate-200 font-semibold text-base shadow-sm transition"
                >
                  <span>{t.hero.ctaSecondary}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4 text-[#087F8C]" /> : <ArrowRight className="w-4 h-4 text-[#087F8C]" />}
                </button>
              </div>

              {/* Verified Location Pill */}
              <div className="pt-2 flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-[#087F8C] shrink-0" />
                <span>{t.hero.locationPill}</span>
              </div>
            </div>

            {/* Hero Architectural Medical Card / Graphic */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#123B50]/5 border border-slate-100 relative">
                <Photo name="home-hero" className="w-full h-56 sm:h-64 object-cover rounded-2xl mb-5" />
                <div className="rounded-2xl bg-gradient-to-br from-[#123B50] via-[#087F8C] to-[#36A89B] p-6 sm:p-8 text-white space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center">
                      <HeartPulse className="w-8 h-8 text-white" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-medium">
                      {isRtl ? 'المدينة المنورة' : 'Madinah, KSA'}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold">
                      {isRtl ? db.settings.clinicNameAr : db.settings.clinicNameEn}
                    </h2>
                    <p className="text-sm text-white/80 mt-1">
                      {isRtl ? db.settings.clinicNameEn : db.settings.clinicNameAr}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-xs">
                      <div className="text-xs text-white/75">{isRtl ? 'الموقع' : 'Location'}</div>
                      <div className="text-sm font-semibold mt-0.5">{isRtl ? 'حي المغيسلة' : 'Al Mughaysilah'}</div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-xs">
                      <div className="text-xs text-white/75">{isRtl ? 'اللغات' : 'Languages'}</div>
                      <div className="text-sm font-semibold mt-0.5">{isRtl ? 'العربية • English' : 'English • العربية'}</div>
                    </div>
                  </div>
                </div>

                {/* Honest clinic commitment footer inside hero card */}
                <div className="mt-5 flex items-center justify-between gap-3 px-2 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5 font-medium text-[#123B50]">
                    <ShieldCheck className="w-4 h-4 text-[#087F8C]" />
                    {isRtl ? 'رعاية طبية خارجية متكاملة' : 'Outpatient Clinical Consultations'}
                  </span>
                  <button
                    onClick={() => navigateTo('contact')}
                    className="text-[#087F8C] font-semibold hover:underline"
                  >
                    {isRtl ? 'الخريطة ←' : 'View Map →'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. QUICK ACCESS BAR */}
          <div className="mt-12 lg:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: UserCheck,
                title: t.quickAccess.findDoctor,
                desc: t.quickAccess.findDoctorDesc,
                action: () => navigateTo('doctors')
              },
              {
                icon: Stethoscope,
                title: t.quickAccess.services,
                desc: t.quickAccess.servicesDesc,
                action: () => navigateTo('services')
              },
              {
                icon: CalendarCheck,
                title: t.quickAccess.appointment,
                desc: t.quickAccess.appointmentDesc,
                action: () => startBooking(),
                highlight: true
              },
              {
                icon: MapPin,
                title: t.quickAccess.contact,
                desc: t.quickAccess.contactDesc,
                action: () => navigateTo('contact')
              }
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={idx}
                  onClick={item.action}
                  className={`text-start p-5 rounded-2xl border transition-all flex items-start gap-4 group ${
                    item.highlight
                      ? 'bg-[#087F8C] text-white border-[#087F8C] shadow-lg shadow-[#087F8C]/20 hover:bg-[#066873]'
                      : 'bg-white text-[#123B50] border-slate-200/80 shadow-sm hover:border-[#087F8C]/40 hover:shadow-md'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    item.highlight ? 'bg-white/15 text-white' : 'bg-[#087F8C]/10 text-[#087F8C] group-hover:bg-[#087F8C] group-hover:text-white transition'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-base">{item.title}</div>
                    <div className={`text-xs mt-1 ${item.highlight ? 'text-white/85' : 'text-slate-500'}`}>
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. ABOUT CLINIC PREVIEW */}
      <section className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <Photo name="home-about" className="w-full h-56 object-cover rounded-2xl" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#087F8C]">
                {t.sections.aboutSubtitle}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">
                {t.sections.aboutTitle}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {t.sections.aboutBody}
              </p>
              <div className="pt-2">
                <button
                  onClick={() => navigateTo('about')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#123B50] hover:bg-[#087F8C] text-white text-sm font-semibold transition"
                >
                  <span>{t.sections.readMore}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-[#F5F9FA] border border-slate-200/60 space-y-2.5">
                <Building2 className="w-7 h-7 text-[#087F8C]" />
                <h3 className="font-bold text-[#123B50]">
                  {isRtl ? 'موقع واحد مخصص لخدمتكم' : 'Dedicated Single Location'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRtl
                    ? 'نركز كامل اهتمامنا وجودة خدماتنا في عيادتنا بطريق الأمير عبدالمجيد، حي المغيسلة بالمدينة المنورة.'
                    : 'Focused clinical attention at our dedicated facility on Prince Abdulmajeed Road, Al Mughaysilah, Madinah.'}
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#F5F9FA] border border-slate-200/60 space-y-2.5">
                <HeartHandshake className="w-7 h-7 text-[#36A89B]" />
                <h3 className="font-bold text-[#123B50]">
                  {isRtl ? 'أخلاقيات طبية وشفافية' : 'Ethical & Transparent Care'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRtl
                    ? 'تواصل واضح مع المريض حول خطة الفحص والعلاج دون أي ادعاءات غير موثقة.'
                    : 'Clear communication regarding diagnostic steps and care plans with complete clinical integrity.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MEDICAL SERVICES SECTION */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">{t.sections.servicesTitle}</h2>
              <p className="text-slate-600 mt-2 max-w-2xl">{t.sections.servicesSubtitle}</p>
            </div>
            <button
              onClick={() => navigateTo('services')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F8C] hover:underline shrink-0"
            >
              <span>{t.sections.viewAllServices}</span>
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {db.services.slice(0, 6).map((srv) => (
              <div
                key={srv.id}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#087F8C]/40 transition flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <Photo name={`services/${slugify(srv.titleEn)}`} className="w-full h-40 object-cover rounded-xl" />
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center">
                      <ServiceIcon name={srv.icon} className="w-6 h-6" />
                    </div>
                    {srv.isSample && <SampleBadge lang={lang} compact />}
                  </div>
                  <h3 className="text-lg font-bold text-[#123B50]">
                    {isRtl ? srv.titleAr : srv.titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {isRtl ? srv.shortDescAr : srv.shortDescEn}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    onClick={() => setSelectedServiceModal(srv)}
                    className="text-xs font-semibold text-[#123B50] hover:text-[#087F8C] transition"
                  >
                    {isRtl ? 'تفاصيل الخدمة' : 'Service Details'}
                  </button>
                  <button
                    onClick={() => startBooking({ serviceId: srv.id })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#087F8C]/10 hover:bg-[#087F8C] text-[#087F8C] hover:text-white text-xs font-semibold transition"
                  >
                    <span>{t.nav.bookNow}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. OUR DOCTORS PREVIEW */}
      <section className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">{t.sections.doctorsTitle}</h2>
              <p className="text-slate-600 mt-2 max-w-2xl">{t.sections.doctorsSubtitle}</p>
            </div>
            <button
              onClick={() => navigateTo('doctors')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F8C] hover:underline shrink-0"
            >
              <span>{t.sections.viewAllDoctors}</span>
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {db.doctors.slice(0, 4).map((doc) => {
              const srv = db.services.find((s) => s.id === doc.specialtyId);
              return (
                <div
                  key={doc.id}
                  className="bg-[#F5F9FA] rounded-2xl p-5 border border-slate-200/80 flex flex-col justify-between hover:shadow-md transition"
                >
                  <div className="space-y-3">
                    <div className="relative">
                      <DoctorAvatar doc={doc} size="card" />
                      {doc.isSample && (
                        <div className="absolute top-2 end-2">
                          <SampleBadge lang={lang} compact />
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-base text-[#123B50]">
                        {isRtl ? doc.nameAr : doc.nameEn}
                      </h3>
                      <p className="text-xs font-medium text-[#087F8C] mt-0.5 leading-snug">
                        {doctorSubtitle(doc, isRtl)}
                      </p>
                    </div>

                    {srv && (
                      <div className="text-xs text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/60">
                        {isRtl ? srv.titleAr : srv.titleEn}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-200/70 flex items-center gap-2">
                    <button
                      onClick={() => setSelectedDoctorModal(doc)}
                      className="flex-1 py-2 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#123B50] hover:bg-slate-50"
                    >
                      {t.sections.viewProfile}
                    </button>
                    <button
                      onClick={() => startBooking({ serviceId: doc.specialtyId, doctorId: doc.id })}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066873]"
                    >
                      {t.sections.bookDoctor}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. WHY CHOOSE US */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">{t.sections.whyTitle}</h2>
            <p className="text-slate-600 mt-2">{t.sections.whySubtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {t.whyItems.map((item, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#36A89B]/15 text-[#087F8C] flex items-center justify-center font-bold">
                  {i + 1}
                </div>
                <h3 className="font-bold text-sm text-[#123B50]">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. HEALTH PACKAGES PREVIEW */}
      <section className="py-16 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">{t.sections.packagesTitle}</h2>
              <p className="text-slate-600 mt-2 max-w-2xl">{t.sections.packagesSubtitle}</p>
            </div>
            <button
              onClick={() => navigateTo('packages')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F8C] hover:underline shrink-0"
            >
              <span>{t.sections.viewAllPackages}</span>
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {db.packages.filter((p) => p.active).slice(0, 3).map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-2xl bg-[#F5F9FA] border border-slate-200/80 p-6 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <Photo name={`packages/${slugify(pkg.titleEn)}`} className="w-full h-40 object-cover rounded-xl" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#087F8C]/10 text-[#087F8C] text-xs font-semibold">
                      {isRtl ? 'باقة وقائية' : 'Preventive Panel'}
                    </span>
                    {pkg.isSample && <SampleBadge lang={lang} compact />}
                  </div>

                  <h3 className="text-lg font-bold text-[#123B50]">
                    {isRtl ? pkg.titleAr : pkg.titleEn}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isRtl ? pkg.descAr : pkg.descEn}
                  </p>

                  <ul className="space-y-2 pt-2">
                    {(isRtl ? pkg.itemsAr : pkg.itemsEn).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#243746]">
                        <CheckCircle2 className="w-4 h-4 text-[#36A89B] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{isRtl ? 'التكلفة:' : 'Package Fee:'}</span>
                    <span className="font-bold text-sm text-[#123B50]">
                      {pkg.priceSar ? `${pkg.priceSar} SAR` : (isRtl ? 'تُحدد من العيادة' : 'Upon Clinic Confirmation')}
                    </span>
                  </div>
                  <button
                    onClick={() => startBooking({ serviceId: findLabServiceId(db), note: isRtl ? pkg.titleAr : pkg.titleEn })}
                    className="w-full py-2.5 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-xs font-semibold transition"
                  >
                    {t.nav.bookNow}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. VERIFIED PATIENT TESTIMONIALS (ZERO FABRICATED REVIEWS) */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#123B50]">{t.sections.testimonialsTitle}</h2>
            <p className="text-slate-600 mt-2">{t.sections.testimonialsSubtitle}</p>
          </div>

          {db.testimonials.length === 0 ? (
            <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 border border-slate-200/80 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-[#123B50]">{t.sections.testimonialsEmptyTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl mx-auto">
                {t.sections.testimonialsEmptyDesc}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {db.testimonials.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
                  <p className="text-sm text-slate-700 leading-relaxed">"{rev.text}"</p>
                  <div className="text-xs font-bold text-[#123B50]">{rev.patientName}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Gallery prefix="home-gallery" count={6} />

      {/* 9. CONTACT & LOCATION CARD */}
      <section className="pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#123B50] rounded-3xl p-8 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xl">
            <div className="lg:col-span-7 space-y-4">
              <Photo name="home-location" className="w-full h-44 object-cover rounded-2xl" />
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#36A89B] text-xs font-semibold">
                {t.badges.singleLocation}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold">{t.sections.locationTitle}</h2>
              <p className="text-white/80 text-sm sm:text-base">{t.sections.locationSubtitle}</p>

              <div className="space-y-2.5 pt-2 text-sm text-white/90">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-5 h-5 text-[#36A89B] shrink-0 mt-0.5" />
                  <span>{isRtl ? db.settings.addressAr : db.settings.addressEn}</span>
                </div>
                {db.settings.workingHoursEn && (
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-[#36A89B] shrink-0" />
                    <span>{isRtl ? db.settings.workingHoursAr : db.settings.workingHoursEn}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
              <a
                href={db.settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#36A89B] hover:bg-[#2d9185] text-white font-semibold text-sm shadow-lg transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{t.sections.getDirections}</span>
              </a>
              <button
                onClick={() => navigateTo('contact')}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.nav.contact}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 6. ABOUT US PAGE (ZERO INVENTED DATES / AWARDS / ACCREDITATIONS)
// ============================================================================

function AboutPage({ lang, isRtl, t, db, startBooking }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <Photo name="about-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-sm space-y-6">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#087F8C]/10 text-[#087F8C] text-xs font-semibold">
          <Building2 className="w-4 h-4" />
          <span>{t.badges.singleLocation}</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#123B50]">
          {isRtl ? db.settings.clinicNameAr : db.settings.clinicNameEn}
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
          {t.sections.aboutBody}
        </p>
      </div>

      {/* Mission, Vision, Patient Care Philosophy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center">
            <HeartPulse className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#123B50]">
            {isRtl ? 'رسالتنا' : 'Our Mission'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isRtl
              ? 'تقديم رعاية طبية خارجية آمنة وميسرة ومبنية على الأسس العلمية الحديثة، مع الالتزام التام باحترام المريض وخصوصيته في المدينة المنورة.'
              : 'To deliver safe, accessible, evidence-based outpatient healthcare while upholding patient dignity, clarity, and privacy in Madinah.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#36A89B]/15 text-[#087F8C] flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#123B50]">
            {isRtl ? 'رؤيتنا' : 'Our Vision'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isRtl
              ? 'أن نكون وجهة الرعاية الصحية الأولية الموثوقة للأفراد والعائلات في حي المغيسلة والمدينة المنورة من خلال الجودة السريرية والخدمة الإنسانية.'
              : 'To serve as a trusted primary and specialty outpatient clinic for individuals and families in Al Mughaysilah and across Madinah.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#123B50]/10 text-[#123B50] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#123B50]">
            {isRtl ? 'قيمنا وفلسفة الرعاية' : 'Core Values & Philosophy'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isRtl
              ? 'النزاهة الطبية، التواصل الصادق مع المريض، الوقاية الصحية، وسهولة الوصول إلى الاستشارة الطبية دون تعقيد.'
              : 'Clinical honesty, clear bilingual communication, preventive wellness, and respectful, unhurried patient consultations.'}
          </p>
        </div>
      </div>

      {/* Clinical Environment & Facilities */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="text-2xl font-bold text-[#123B50]">
            {isRtl ? 'البيئة العيادية والمرافق' : 'Clinical Environment & Facilities'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isRtl
              ? 'تضم العيادة في طريق الأمير عبدالمجيد بحي المغيسلة غرف استشارات طبية مجهزة، ومنطقة استقبال مريحة للعائلات، ووحدة سحب عينات مخبرية وفق معايير السلامة ومكافحة العدوى.'
              : 'Our facility on Prince Abdulmajeed Road in Al Mughaysilah features organized consultation suites, family-friendly waiting areas, and diagnostic specimen collection adhering to infection-control standards.'}
          </p>
        </div>
        <button
          onClick={() => startBooking()}
          className="px-6 py-3.5 rounded-2xl bg-[#087F8C] hover:bg-[#066873] text-white font-semibold text-sm shrink-0 shadow-md"
        >
          {t.nav.bookNow}
        </button>
      </div>
      <Gallery prefix="about" count={6} inner />
    </div>
  );
}

// ============================================================================
// 7. MEDICAL SERVICES DIRECTORY PAGE
// ============================================================================

function ServicesPage({ lang, isRtl, t, db, startBooking, setSelectedServiceModal }) {
  const [search, setSearch] = useState('');

  const filtered = db.services.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.titleEn.toLowerCase().includes(q) ||
      s.titleAr.includes(search) ||
      s.shortDescEn.toLowerCase().includes(q) ||
      s.shortDescAr.includes(search)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Photo name="services-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#123B50]">{t.sections.servicesTitle}</h1>
          <p className="text-slate-600 mt-1">{t.sections.servicesSubtitle}</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className={`w-4 h-4 text-slate-400 absolute top-3.5 ${isRtl ? 'right-3.5' : 'left-3.5'}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isRtl ? 'ابحث عن خدمة طبية...' : 'Search medical services...'}
            className={`w-full py-2.5 ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-[#087F8C]`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((srv) => {
          const docCount = db.doctors.filter((d) => d.specialtyId === srv.id).length;
          return (
            <div
              key={srv.id}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-4">
                <Photo name={`services/${slugify(srv.titleEn)}`} className="w-full h-44 object-cover rounded-xl" />
                <div className="flex items-start justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center">
                    <ServiceIcon name={srv.icon} className="w-6 h-6" />
                  </div>
                  {srv.isSample && <SampleBadge lang={lang} compact />}
                </div>
                <h2 className="text-xl font-bold text-[#123B50]">
                  {isRtl ? srv.titleAr : srv.titleEn}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isRtl ? srv.shortDescAr : srv.shortDescEn}
                </p>
                <div className="text-xs text-slate-500">
                  {isRtl ? `عدد الأطباء المدرجين: ${docCount}` : `Listed Physicians: ${docCount}`}
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100 flex items-center gap-3">
                <button
                  onClick={() => setSelectedServiceModal(srv)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#123B50] hover:bg-slate-50"
                >
                  {isRtl ? 'التفاصيل الكاملة' : 'Full Details'}
                </button>
                <button
                  onClick={() => startBooking({ serviceId: srv.id })}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-xs font-semibold"
                >
                  {t.nav.bookNow}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 8. DOCTORS DIRECTORY PAGE
// ============================================================================

function DoctorsPage({ lang, isRtl, t, db, startBooking, setSelectedDoctorModal }) {
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');

  const filteredDoctors = db.doctors.filter((doc) => {
    const matchesSpec = specialtyFilter === 'all' || doc.specialtyId === specialtyFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      doc.nameEn.toLowerCase().includes(q) ||
      doc.nameAr.includes(search) ||
      doc.designationEn.toLowerCase().includes(q) ||
      doc.designationAr.includes(search);
    return matchesSpec && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Photo name="doctors-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div>
        <h1 className="text-3xl font-bold text-[#123B50]">{t.sections.doctorsTitle}</h1>
        <p className="text-slate-600 mt-1">{t.sections.doctorsSubtitle}</p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className={`w-4 h-4 text-slate-400 absolute top-3.5 ${isRtl ? 'right-3.5' : 'left-3.5'}`} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isRtl ? 'ابحث باسم الطبيب أو التخصص...' : 'Search by doctor name or designation...'}
            className={`w-full py-2.5 ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} rounded-xl bg-[#F5F9FA] border border-slate-200 text-sm focus:outline-none focus:border-[#087F8C]`}
          />
        </div>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#F5F9FA] border border-slate-200 text-sm font-medium text-[#123B50] focus:outline-none focus:border-[#087F8C]"
        >
          <option value="all">{isRtl ? 'جميع التخصصات الطبية' : 'All Medical Specialties'}</option>
          {db.services.map((s) => (
            <option key={s.id} value={s.id}>
              {isRtl ? s.titleAr : s.titleEn}
            </option>
          ))}
        </select>
      </div>

      {/* Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDoctors.map((doc) => {
          const srv = db.services.find((s) => s.id === doc.specialtyId);
          return (
            <div
              key={doc.id}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="relative">
                  <DoctorAvatar doc={doc} size="card" />
                  {doc.isSample && (
                    <div className="absolute top-2 end-2">
                      <SampleBadge lang={lang} compact />
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#123B50]">
                    {isRtl ? doc.nameAr : doc.nameEn}
                  </h2>
                  <p className="text-xs font-semibold text-[#087F8C] mt-0.5 leading-snug">
                    {doctorSubtitle(doc, isRtl)}
                  </p>
                </div>

                {srv && (
                  <div className="inline-block px-3 py-1 rounded-lg bg-[#F5F9FA] text-xs font-medium text-[#123B50]">
                    {isRtl ? srv.titleAr : srv.titleEn}
                  </div>
                )}

                <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                  <div>
                    <span className="font-semibold text-[#123B50]">{isRtl ? 'اللغات: ' : 'Languages: '}</span>
                    {doc.languages.join(', ')}
                  </div>
                  <div>
                    <span className="font-semibold text-[#123B50]">{isRtl ? 'الأيام: ' : 'Days: '}</span>
                    {doc.scheduleDays.join(', ')}
                  </div>
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100 flex items-center gap-2.5">
                <button
                  onClick={() => setSelectedDoctorModal(doc)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#123B50] hover:bg-slate-50"
                >
                  {t.sections.viewProfile}
                </button>
                <button
                  onClick={() => startBooking({ serviceId: doc.specialtyId, doctorId: doc.id })}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-xs font-semibold"
                >
                  {t.sections.bookDoctor}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 9. MULTI-STEP APPOINTMENT BOOKING PAGE (DATABASE SLOT LOCKING & PDPL)
// ============================================================================

function BookingPage({ lang, isRtl, t, db, setDb, prefill, showToast, openLegalModal }) {
  const [step, setStepState] = useState(prefill.serviceId ? (prefill.doctorId ? 3 : 2) : 1);

  // Each booking step is a history entry, so the browser Back button goes
  // to the previous step instead of leaving the booking page.
  const setStep = (n) => {
    setStepState(n);
    if (n === 6) {
      window.history.replaceState({ page: 'booking', step: 6 }, '', '#/booking');
    } else {
      window.history.pushState({ page: 'booking', step: n }, '', '#/booking');
    }
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    window.history.replaceState({ page: 'booking', step: prefill.serviceId ? (prefill.doctorId ? 3 : 2) : 1 }, '', '#/booking');
    const onPop = (e) => {
      const s = e.state && e.state.page === 'booking' && e.state.step;
      if (s && s < 6) setStepState(s);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [serviceId, setServiceId] = useState(prefill.serviceId || '');
  const [doctorId, setDoctorId] = useState(prefill.doctorId || '');
  const [date, setDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState('');
  const [patientName, setPatientName] = useState('');
  const [mobile, setMobile] = useState('+966');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [preferredLang, setPreferredLang] = useState(lang);
  const [reason, setReason] = useState(prefill.note || '');
  const [consent, setConsent] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookedSlots, setBookedSlots] = useState([]);

  const selectedService = db.services.find((s) => s.id === serviceId);
  const availableDoctors = db.doctors.filter((d) => !serviceId || d.specialtyId === serviceId);
  const selectedDoctor = db.doctors.find((d) => d.id === doctorId) || availableDoctors[0];

  // Default slots if doctor has custom slots
  const candidateSlots = selectedDoctor?.timeSlots || ['09:30', '10:30', '11:30', '17:00', '18:00', '19:30'];

  // Booked slots come from the server. Visitors never see other patients' details.
  useEffect(() => {
    let cancelled = false;
    if (!selectedDoctor?.id) {
      setBookedSlots([]);
      return undefined;
    }
    getBookedSlots(selectedDoctor.id, date).then((s) => {
      if (!cancelled) setBookedSlots(s);
    });
    return () => { cancelled = true; };
  }, [selectedDoctor?.id, date, step]);

  const isSlotBooked = (slot) => bookedSlots.includes(slot);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!patientName.trim() || mobile.trim().length < 9) {
      showToast(isRtl ? 'يرجى إدخال الاسم ورقم الجوال بشكل صحيح' : 'Please enter full name and valid +966 mobile number', 'error');
      return;
    }
    if (!consent) {
      showToast(isRtl ? 'يرجى الموافقة على سياسة الخصوصية (PDPL)' : 'Please accept the PDPL privacy consent checkbox', 'error');
      return;
    }
    if (!selectedDoctor) {
      showToast(isRtl ? 'يرجى اختيار الطبيب أولاً' : 'Please choose a doctor first', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const reference = await bookAppointment({
        serviceId,
        doctorId: selectedDoctor.id,
        date,
        timeSlot,
        patientName: patientName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        age: age.trim(),
        preferredLang,
        reason: reason.trim(),
        consent
      });
      setConfirmedBooking({ reference, patientName: patientName.trim(), date, timeSlot });
      setStep(6);
      showToast(isRtl ? 'تم إرسال طلب الموعد بنجاح' : 'Appointment request submitted successfully');
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.includes('slot_taken')) {
        showToast(isRtl ? 'عذراً، تم حجز هذا الوقت للتو. اختر وقتاً آخر.' : 'This slot was just booked. Please select another time.', 'error');
        setTimeSlot('');
        setBookedSlots(await getBookedSlots(selectedDoctor.id, date));
        setStep(4);
      } else {
        showToast(isRtl ? 'تعذّر إرسال الطلب. يرجى المحاولة مرة أخرى.' : 'Could not submit the request. Please try again.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyReference = () => {
    if (!confirmedBooking) return;
    navigator.clipboard?.writeText(confirmedBooking.reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Photo name="booking-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-[#123B50]">{t.booking.title}</h1>
        <p className="text-slate-600 text-sm sm:text-base">{t.booking.subtitle}</p>
      </div>

      {/* Stepper Indicator */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between min-w-[520px]">
          {t.booking.steps.map((label, idx) => {
            const stepNum = idx + 1;
            const active = step === stepNum;
            const done = step > stepNum;
            return (
              <div key={idx} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                    done
                      ? 'bg-[#36A89B] text-white'
                      : active
                      ? 'bg-[#087F8C] text-white ring-4 ring-[#087F8C]/15'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : stepNum}
                </div>
                <span className={`text-xs font-semibold ${active ? 'text-[#123B50]' : 'text-slate-400'}`}>
                  {label}
                </span>
                {idx < 5 && <div className="w-6 h-px bg-slate-200 mx-1" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
        {/* STEP 1: SELECT SERVICE */}
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#123B50]">{t.booking.selectService}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {db.services.map((srv) => (
                <button
                  key={srv.id}
                  onClick={() => {
                    setServiceId(srv.id);
                    setDoctorId('');
                    setStep(2);
                  }}
                  className={`text-start p-4 rounded-2xl border transition flex items-start gap-3.5 ${
                    serviceId === srv.id
                      ? 'border-[#087F8C] bg-[#087F8C]/5 ring-2 ring-[#087F8C]/20'
                      : 'border-slate-200 hover:border-[#087F8C]/50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center shrink-0">
                    <ServiceIcon name={srv.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#123B50]">
                      {isRtl ? srv.titleAr : srv.titleEn}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {isRtl ? srv.shortDescAr : srv.shortDescEn}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: SELECT DOCTOR */}
        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#123B50]">{t.booking.selectDoctor}</h2>
            {availableDoctors.length === 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                <p className="text-sm text-amber-900">
                  {isRtl
                    ? 'لا يوجد أطباء متاحون للحجز الإلكتروني في هذه الخدمة حالياً. يرجى التواصل مع العيادة لتحديد الموعد.'
                    : 'No doctors are open for online booking in this service right now. Please contact the clinic to arrange your visit.'}
                </p>
                <div className="flex flex-wrap gap-3 text-sm">
                  {db.settings.phone && (
                    <a href={`tel:${db.settings.phone}`} dir="ltr" className="px-4 py-2 rounded-xl bg-[#087F8C] text-white font-semibold">
                      {db.settings.phone}
                    </a>
                  )}
                  {db.settings.whatsapp && (
                    <a
                      href={`https://wa.me/${db.settings.whatsapp.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-[#25D366] text-white font-semibold"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableDoctors.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setDoctorId(doc.id);
                    setStep(3);
                  }}
                  className={`text-start p-4 rounded-2xl border transition flex items-start gap-3.5 ${
                    doctorId === doc.id
                      ? 'border-[#087F8C] bg-[#087F8C]/5 ring-2 ring-[#087F8C]/20'
                      : 'border-slate-200 hover:border-[#087F8C]/50'
                  }`}
                >
                  <DoctorAvatar doc={doc} size="sm" />
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-[#123B50]">
                      {isRtl ? doc.nameAr : doc.nameEn}
                    </div>
                    <div className="text-xs text-[#087F8C]">
                      {doctorSubtitle(doc, isRtl)}
                    </div>
                    <div className="text-xs text-slate-500">
                      {doc.languages.join(' • ')}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                {t.booking.back}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SELECT DATE */}
        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#123B50]">{t.booking.selectDate}</h2>
            <div className="max-w-sm space-y-2">
              <label className="text-xs font-semibold text-slate-600 block">
                {isRtl ? 'التاريخ المفضل (توقيت المملكة العربية السعودية)' : 'Preferred Date (Asia/Riyadh Timezone)'}
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTimeSlot('');
                }}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-[#123B50] focus:outline-none focus:border-[#087F8C]"
              />
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                {t.booking.back}
              </button>
              <button
                onClick={() => setStep(4)}
                disabled={!date}
                className="px-6 py-2.5 rounded-xl bg-[#087F8C] text-white text-sm font-semibold disabled:opacity-40"
              >
                {t.booking.next}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: SELECT TIME SLOT */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#123B50]">{t.booking.selectSlot}</h2>
              <p className="text-xs text-slate-500 mt-1">
                {selectedDoctor ? (isRtl ? selectedDoctor.nameAr : selectedDoctor.nameEn) : ''} • {date}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {candidateSlots.map((slot) => {
                const booked = isSlotBooked(slot);
                const selected = timeSlot === slot;
                return (
                  <button
                    key={slot}
                    disabled={booked}
                    onClick={() => setTimeSlot(slot)}
                    className={`p-3.5 rounded-xl border text-center transition ${
                      booked
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through'
                        : selected
                        ? 'bg-[#087F8C] border-[#087F8C] text-white font-bold shadow-md'
                        : 'bg-[#F5F9FA] border-slate-200 hover:border-[#087F8C] text-[#123B50] font-semibold'
                    }`}
                  >
                    <div dir="ltr" className="text-sm">{slot}</div>
                    <div className="text-[11px] mt-0.5 opacity-80">
                      {booked ? t.booking.slotBooked : t.booking.slotAvailable}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(3)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                {t.booking.back}
              </button>
              <button
                onClick={() => setStep(5)}
                disabled={!timeSlot}
                className="px-6 py-2.5 rounded-xl bg-[#087F8C] text-white text-sm font-semibold disabled:opacity-40"
              >
                {t.booking.next}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: PATIENT INFORMATION & PDPL CONSENT */}
        {step === 5 && (
          <form onSubmit={handleConfirmBooking} className="space-y-5">
            <h2 className="text-xl font-bold text-[#123B50]">{t.booking.patientForm}</h2>

            {/* Summary Banner */}
            <div className="p-4 rounded-2xl bg-[#F5F9FA] border border-slate-200/80 text-xs sm:text-sm flex flex-wrap gap-4 justify-between">
              <div>
                <span className="text-slate-500">{isRtl ? 'الخدمة: ' : 'Service: '}</span>
                <strong className="text-[#123B50]">{selectedService ? (isRtl ? selectedService.titleAr : selectedService.titleEn) : ''}</strong>
              </div>
              <div>
                <span className="text-slate-500">{isRtl ? 'الطبيب: ' : 'Doctor: '}</span>
                <strong className="text-[#123B50]">{selectedDoctor ? (isRtl ? selectedDoctor.nameAr : selectedDoctor.nameEn) : ''}</strong>
              </div>
              <div>
                <span className="text-slate-500">{isRtl ? 'الموعد: ' : 'Date & Time: '}</span>
                <strong dir="ltr" className="text-[#087F8C]">{date} • {timeSlot}</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.fullName}</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.mobile}</label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder={t.booking.mobilePlaceholder}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.email}</label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.age}</label>
                <input
                  type="text"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.prefLang}</label>
                <div className="flex gap-3">
                  {[
                    { val: 'ar', label: 'العربية' },
                    { val: 'en', label: 'English' }
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.val}
                      onClick={() => setPreferredLang(opt.val)}
                      className={`px-4 py-2 rounded-xl border text-xs font-semibold ${
                        preferredLang === opt.val
                          ? 'bg-[#087F8C] text-white border-[#087F8C]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.reason}</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>
            </div>

            {/* PDPL Consent Checkbox */}
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#F5F9FA] border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#087F8C] rounded"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                {t.booking.consentLabel}{' '}
                <button
                  type="button"
                  onClick={() => openLegalModal('privacy')}
                  className="text-[#087F8C] font-semibold underline"
                >
                  {t.footer.privacy}
                </button>
              </span>
            </label>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
              >
                {t.booking.back}
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold shadow-md"
              >
                {t.booking.submitBtn}
              </button>
            </div>
          </form>
        )}

        {/* STEP 6: BOOKING CONFIRMATION */}
        {step === 6 && confirmedBooking && (
          <div className="text-center space-y-6 py-4">
            <div className="w-16 h-16 rounded-full bg-[#36A89B]/15 text-[#087F8C] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                {t.badges.pendingStatus}
              </span>
              <h2 className="text-2xl font-bold text-[#123B50]">{t.booking.successTitle}</h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">{t.booking.successNote}</p>
            </div>

            <div className="max-w-md mx-auto p-5 rounded-2xl bg-[#F5F9FA] border border-slate-200 space-y-3">
              <div className="text-xs text-slate-500">{t.booking.refLabel}</div>
              <div className="flex items-center justify-center gap-3">
                <span dir="ltr" className="text-2xl font-mono font-bold text-[#123B50]">
                  {confirmedBooking.reference}
                </span>
                <button
                  onClick={copyReference}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#087F8C] hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.booking.copied : t.booking.copyRef}</span>
                </button>
              </div>
              <div className="text-xs text-slate-600 pt-2 border-t border-slate-200/70">
                {confirmedBooking.patientName} • <span dir="ltr">{confirmedBooking.date} ({confirmedBooking.timeSlot})</span>
              </div>
            </div>

            {/* Optional WhatsApp Confirmation Button ONLY if Clinic WhatsApp is configured */}
            {db.settings.whatsapp && (
              <div>
                <a
                  href={`https://wa.me/${db.settings.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                    `Hello Nabd Taiba Medical Clinic, I submitted appointment request ${confirmedBooking.reference} for ${confirmedBooking.date} at ${confirmedBooking.timeSlot}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] text-white text-sm font-semibold shadow-sm"
                >
                  <span>{isRtl ? 'إرسال المرجع عبر واتساب العيادة' : 'Send Reference via Clinic WhatsApp'}</span>
                </a>
              </div>
            )}

            <div className="pt-2">
              <button
                onClick={() => {
                  setConfirmedBooking(null);
                  setTimeSlot('');
                  setStep(1);
                }}
                className="px-6 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#123B50] hover:bg-slate-50"
              >
                {t.booking.bookAnother}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 10. HEALTH PACKAGES PAGE
// ============================================================================

function PackagesPage({ lang, isRtl, t, db, startBooking }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Photo name="packages-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div>
        <h1 className="text-3xl font-bold text-[#123B50]">{t.sections.packagesTitle}</h1>
        <p className="text-slate-600 mt-1">{t.sections.packagesSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {db.packages.filter((p) => p.active).map((pkg) => (
          <div
            key={pkg.id}
            className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm flex flex-col justify-between"
          >
            <div className="space-y-4">
              <Photo name={`packages/${slugify(pkg.titleEn)}`} className="w-full h-44 object-cover rounded-2xl" />
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#087F8C]/10 text-[#087F8C] text-xs font-semibold">
                  {isRtl ? 'باقة فحوصات' : 'Health Checkup'}
                </span>
                {pkg.isSample && <SampleBadge lang={lang} compact />}
              </div>

              <h2 className="text-xl font-bold text-[#123B50]">
                {isRtl ? pkg.titleAr : pkg.titleEn}
              </h2>

              <p className="text-sm text-slate-600 leading-relaxed">
                {isRtl ? pkg.descAr : pkg.descEn}
              </p>

              <div className="pt-2">
                <div className="text-xs font-bold text-[#123B50] mb-2">
                  {isRtl ? 'الفحوصات والخدمات المشمولة:' : 'Included Tests & Services:'}
                </div>
                <ul className="space-y-2">
                  {(isRtl ? pkg.itemsAr : pkg.itemsEn).map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-[#36A89B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">{isRtl ? 'السعر:' : 'Price:'}</span>
                <span className="font-bold text-[#123B50]">
                  {pkg.priceSar ? `${pkg.priceSar} SAR` : (isRtl ? 'يُحدد من إدارة العيادة' : 'Upon clinic confirmation')}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{isRtl ? 'الصلاحية:' : 'Validity:'}</span>
                <span>{isRtl ? pkg.validityAr : pkg.validityEn}</span>
              </div>
              <button
                onClick={() => startBooking({ serviceId: findLabServiceId(db), note: isRtl ? pkg.titleAr : pkg.titleEn })}
                className="w-full py-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold transition"
              >
                {t.nav.bookNow}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 11. BLOG / HEALTH ARTICLES PAGE
// ============================================================================

function BlogPage({ lang, isRtl, t, db, setSelectedArticleModal }) {
  const publishedArticles = db.articles.filter((a) => a.published);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Photo name="blog-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div>
        <h1 className="text-3xl font-bold text-[#123B50]">{t.nav.blog}</h1>
        <p className="text-slate-600 mt-1">
          {isRtl
            ? 'مقالات تثقيفية صحية مراجعة طبياً لخدمة المجتمع في المدينة المنورة.'
            : 'Medically reviewed health education articles for patients and families in Madinah.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {publishedArticles.map((art) => (
          <article
            key={art.id}
            className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <Photo name={`articles/${slugify(art.titleEn)}`} className="w-full h-44 object-cover rounded-2xl" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#087F8C]/10 text-[#087F8C] text-xs font-semibold">
                  {isRtl ? art.categoryAr : art.categoryEn}
                </span>
                {art.isSample && <SampleBadge lang={lang} compact />}
                <span className="text-xs text-slate-400">{art.date}</span>
              </div>

              <h2 className="text-xl font-bold text-[#123B50]">
                {isRtl ? art.titleAr : art.titleEn}
              </h2>

              <p className="text-sm text-slate-600 leading-relaxed">
                {isRtl ? art.summaryAr : art.summaryEn}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                {isRtl ? art.reviewerAr : art.reviewerEn}
              </div>
              <button
                onClick={() => setSelectedArticleModal(art)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123B50] hover:bg-[#087F8C] text-white text-xs font-semibold transition"
              >
                <span>{isRtl ? 'قراءة المقال' : 'Read Article'}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 12. CONTACT US PAGE
// ============================================================================

function ContactPage({ lang, isRtl, t, db, setDb, showToast, openLegalModal }) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('+966');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!consent) {
      showToast(isRtl ? 'يرجى الموافقة على سياسة الخصوصية' : 'Please accept the privacy consent checkbox', 'error');
      return;
    }

    const { error } = await sendMessage({
      name: name.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim()
    });
    if (error) {
      showToast(isRtl ? 'تعذّر إرسال الرسالة. يرجى المحاولة مرة أخرى.' : 'Could not send your message. Please try again.', 'error');
      return;
    }

    setSubmitted(true);
    setName('');
    setMobile('+966');
    setEmail('');
    setSubject('');
    setMessage('');
    showToast(t.contact.sentSuccess);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <Photo name="contact-banner" className="w-full h-48 sm:h-64 object-cover rounded-3xl" />
      <div>
        <h1 className="text-3xl font-bold text-[#123B50]">{t.contact.title}</h1>
        <p className="text-slate-600 mt-1">{t.contact.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Clinic Details & Google Maps Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-7 border border-slate-200/80 shadow-sm space-y-5">
            <Photo name="contact-building" className="w-full h-44 object-cover rounded-2xl" />
            <div>
              <h2 className="text-xl font-bold text-[#123B50]">
                {isRtl ? db.settings.clinicNameAr : db.settings.clinicNameEn}
              </h2>
              <p className="text-xs text-[#087F8C] font-medium mt-0.5">
                {isRtl ? db.settings.clinicNameEn : db.settings.clinicNameAr}
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#087F8C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#123B50]">{t.contact.addressLabel}</div>
                  <div className="text-slate-600">{isRtl ? db.settings.addressAr : db.settings.addressEn}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#087F8C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#123B50]">{t.contact.phoneLabel}</div>
                  <div dir="ltr" className="text-slate-600">
                    {db.settings.phone || t.contact.notConfigured}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#087F8C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#123B50]">{t.contact.emailLabel}</div>
                  <div className="text-slate-600">
                    {db.settings.email || t.contact.notConfigured}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#087F8C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#123B50]">{t.contact.hoursLabel}</div>
                  <div className="text-slate-600">
                    {(isRtl ? db.settings.workingHoursAr : db.settings.workingHoursEn) || t.contact.notConfigured}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <a
                href={db.settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#123B50] hover:bg-[#087F8C] text-white text-sm font-semibold transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{t.sections.getDirections}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right: Contact Inquiry Form */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-7 sm:p-8 border border-slate-200/80 shadow-sm">
          <h2 className="text-xl font-bold text-[#123B50] mb-5">{t.contact.formTitle}</h2>

          {submitted && (
            <div className="mb-6 p-4 rounded-2xl bg-[#36A89B]/10 border border-[#36A89B]/30 text-[#123B50] text-sm flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#087F8C] shrink-0" />
              <span>{t.contact.sentSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.fullName}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.mobile}</label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.booking.email}</label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.contact.subject}</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{t.contact.message}</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5F9FA] border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#087F8C]"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                {t.booking.consentLabel}{' '}
                <button
                  type="button"
                  onClick={() => openLegalModal('privacy')}
                  className="text-[#087F8C] font-semibold underline"
                >
                  {t.footer.privacy}
                </button>
              </span>
            </label>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>{t.contact.sendBtn}</span>
            </button>
          </form>
        </div>
      </div>
      <Gallery prefix="contact-gallery" count={3} inner />
    </div>
  );
}

// ============================================================================
// 13. INTEGRATED ADMIN DASHBOARD / HIMS WITH ROLE-BASED ACCESS CONTROL (RBAC)
// ============================================================================

function AdminDashboard({ lang, isRtl, db, showToast, resetDemoDatabase, navigateTo, role, onLogout, reloadData }) {
  const [adminTab, setAdminTab] = useState('overview'); // 'overview' | 'appointments' | 'doctors' | 'services' | 'packages' | 'blog' | 'messages' | 'settings' | 'schema'

  // Role Permission Matrix
  const canAccess = (tab) => {
    if (role === 'super_admin') return true;
    if (role === 'receptionist') return ['overview', 'appointments', 'messages'].includes(tab);
    if (role === 'content_editor') return ['overview', 'doctors', 'services', 'packages', 'blog', 'images'].includes(tab);
    return false;
  };

  // Appointment filters
  const [aptFilterStatus, setAptFilterStatus] = useState('all');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(db.settings);

  // Quick Add Service state
  const [newSrvEn, setNewSrvEn] = useState('');
  const [newSrvFile, setNewSrvFile] = useState(null);
  const [newDocFile, setNewDocFile] = useState(null);
  const [newPkgFile, setNewPkgFile] = useState(null);
  const [newSrvIcon, setNewSrvIcon] = useState('');
  const [newSrvAr, setNewSrvAr] = useState('');
  const [newSrvDescEn, setNewSrvDescEn] = useState('');
  const [newSrvDescAr, setNewSrvDescAr] = useState('');

  // Quick Add Doctor state
  const [newDocEn, setNewDocEn] = useState('');
  const [newDocAr, setNewDocAr] = useState('');
  const [newDocSpec, setNewDocSpec] = useState(db.services[0]?.id || '');
  const [newDocQualEn, setNewDocQualEn] = useState('');
  const [newDocQualAr, setNewDocQualAr] = useState('');

  // Quick Add Package state
  const [newPkgEn, setNewPkgEn] = useState('');
  const [newPkgAr, setNewPkgAr] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState('');

  const uploadAfterAdd = async (key, file) => {
    if (!file) return;
    try {
      await uploadSiteImage(key, file);
      await reloadData();
    } catch (err) {
      showToast(friendlyError(err, isRtl), 'error');
    }
  };

  const dbCall = async (promise, msgAr, msgEn) => {
    const { error } = await promise;
    if (error) {
      showToast(error.message, 'error');
      return false;
    }
    await reloadData();
    showToast(isRtl ? msgAr : msgEn);
    return true;
  };

  // Services, doctors and packages are hidden (active = false), not erased,
  // so old appointments keep pointing at a real record.
  const removeItem = async (table, id, msgAr, msgEn, imageKey) => {
    const ok = await dbCall(supabase.from(table).update({ active: false }).eq('id', id), msgAr, msgEn);
    if (ok && imageKey && imageMap[imageKey]) {
      try {
        await removeSiteImage(imageKey, imageMap[imageKey].path);
        await reloadData();
      } catch (e) {
        /* the item is already hidden, a leftover photo is harmless */
      }
    }
  };

  const updateAppointmentStatus = (id, status) =>
    dbCall(
      supabase.from('appointments').update({ status }).eq('id', id),
      'تم تحديث حالة الموعد',
      `Appointment marked as ${status}`
    );

  const exportAppointmentsCSV = () => {
    const headers = ['Reference', 'Patient Name', 'Mobile', 'Date', 'Time', 'Status', 'Preferred Lang'];
    const rows = db.appointments.map((a) => [
      a.reference,
      `"${a.patientName}"`,
      a.mobile,
      a.date,
      a.timeSlot,
      a.status,
      a.preferredLang
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nabd-taiba-appointments-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(isRtl ? 'تم تصدير ملف CSV بنجاح' : 'Appointments exported to CSV');
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    return dbCall(
      supabase.from('clinic_settings').update({
        phone: settingsForm.phone.trim() || null,
        whatsapp: settingsForm.whatsapp.trim() || null,
        email: settingsForm.email.trim() || null,
        maps_url: settingsForm.mapsUrl.trim() || null,
        working_hours_en: settingsForm.workingHoursEn.trim() || null,
        working_hours_ar: settingsForm.workingHoursAr.trim() || null,
        updated_at: new Date().toISOString()
      }).eq('id', 1),
      'تم حفظ إعدادات العيادة وتحديث الموقع',
      'Clinic settings saved & published live'
    );
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newSrvEn.trim() || !newSrvAr.trim()) return;
    const descEn = newSrvDescEn.trim() || 'Clinical consultation and diagnostic care.';
    const descAr = newSrvDescAr.trim() || 'استشارة طبية ورعاية تشخيصية متخصصة.';
    const ok = await dbCall(
      supabase.from('services').insert({
        icon: newSrvIcon || guessServiceIcon(newSrvEn),
        title_en: newSrvEn.trim(),
        title_ar: newSrvAr.trim(),
        short_desc_en: descEn,
        short_desc_ar: descAr,
        full_desc_en: descEn,
        full_desc_ar: descAr
      }),
      'تمت إضافة الخدمة الطبية',
      'Medical service added'
    );
    if (ok) {
      await uploadAfterAdd(`services/${slugify(newSrvEn)}`, newSrvFile);
      setNewSrvFile(null);
      setNewSrvEn('');
      setNewSrvAr('');
      setNewSrvDescEn('');
      setNewSrvDescAr('');
      setNewSrvIcon('');
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    if (!newDocEn.trim() || !newDocAr.trim()) return;
    const ok = await dbCall(
      supabase.from('doctors').insert({
        service_id: newDocSpec || db.services[0]?.id || null,
        name_en: newDocEn.trim(),
        name_ar: newDocAr.trim(),
        designation_en: 'Medical Specialist',
        designation_ar: 'أخصائي طبي',
        qualifications_en: newDocQualEn.trim() || 'Licensed Physician',
        qualifications_ar: newDocQualAr.trim() || 'طبيب مرخص',
        bio_en: 'Verified physician profile added via Nabd Taiba HIMS.',
        bio_ar: 'ملف طبيب معتمد تمت إضافته عبر نظام إدارة المحتوى.',
        schedule_days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'],
        time_slots: ['10:00', '11:00', '17:00', '18:00', '19:00']
      }),
      'تمت إضافة ملف الطبيب',
      'Doctor profile added'
    );
    if (ok) {
      await uploadAfterAdd(`doctors/${slugify(newDocEn)}`, newDocFile);
      setNewDocFile(null);
      setNewDocEn('');
      setNewDocAr('');
      setNewDocQualEn('');
      setNewDocQualAr('');
    }
  };

  const handleAddPackage = async (e) => {
    e.preventDefault();
    if (!newPkgEn.trim() || !newPkgAr.trim()) return;
    const ok = await dbCall(
      supabase.from('packages').insert({
        title_en: newPkgEn.trim(),
        title_ar: newPkgAr.trim(),
        desc_en: 'Preventive health screening package configured by clinic administration.',
        desc_ar: 'باقة فحوصات صحية وقائية معتمدة من إدارة العيادة.',
        items_en: ['Physician Consultation', 'Diagnostic Lab Panel'],
        items_ar: ['استشارة طبية', 'فحوصات مخبرية تشخيصية'],
        price_sar: newPkgPrice ? Number(newPkgPrice) : null,
        validity_en: 'Valid at Al Mughaysilah clinic',
        validity_ar: 'سارية في فرع المغيسلة'
      }),
      'تمت إضافة الباقة الصحية',
      'Health package added'
    );
    if (ok) {
      await uploadAfterAdd(`packages/${slugify(newPkgEn)}`, newPkgFile);
      setNewPkgFile(null);
      setNewPkgEn('');
      setNewPkgAr('');
      setNewPkgPrice('');
    }
  };

  const navItems = [
    { id: 'overview', icon: LayoutDashboard, labelEn: 'Dashboard Overview', labelAr: 'نظرة عامة' },
    { id: 'appointments', icon: CalendarCheck, labelEn: 'Appointments', labelAr: 'إدارة المواعيد' },
    { id: 'doctors', icon: UserCheck, labelEn: 'Doctors', labelAr: 'إدارة الأطباء' },
    { id: 'services', icon: Stethoscope, labelEn: 'Services', labelAr: 'إدارة الخدمات' },
    { id: 'packages', icon: Package, labelEn: 'Health Packages', labelAr: 'الباقات الصحية' },
    { id: 'blog', icon: FileText, labelEn: 'Health Articles', labelAr: 'المقالات الطبية' },
    { id: 'images', icon: Camera, labelEn: 'Website Images', labelAr: 'صور الموقع' },
    { id: 'messages', icon: MessageSquare, labelEn: 'Contact Inquiries', labelAr: 'رسائل الزوار' },
    { id: 'settings', icon: Settings, labelEn: 'Website Settings', labelAr: 'إعدادات الموقع' },
    { id: 'schema', icon: Database, labelEn: 'Supabase & SEO Blueprint', labelAr: 'قاعدة البيانات و SEO' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Admin Control Header */}
      <div className="bg-[#123B50] text-white rounded-3xl p-6 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#36A89B] font-semibold">
            <Lock className="w-4 h-4" />
            <span>{isRtl ? 'نظام إدارة معلومات المستشفى (HIMS)' : 'Hospital Information Management System (HIMS)'}</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">
            {isRtl ? 'نظام HIMS — عيادة نبض طيبة الطبية' : 'Nabd Taiba Medical Clinic — HIMS'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Signed-in role */}
          <div className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-xl border border-white/15">
            <Users className="w-4 h-4 text-[#36A89B]" />
            <span className="text-xs text-white/80">{isRtl ? 'الدور:' : 'Role:'}</span>
            <span className="text-xs font-bold text-white">
              {role === 'super_admin' ? 'Super Admin' : role === 'receptionist' ? 'Receptionist' : 'Content Editor'}
            </span>
          </div>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
          >
            <span>{isRtl ? 'تسجيل الخروج' : 'Log out'}</span>
          </button>

          <button
            onClick={resetDemoDatabase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تحديث البيانات' : 'Refresh Data'}</span>
          </button>

          <button
            onClick={() => navigateTo('home')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#087F8C] hover:bg-[#36A89B] text-xs font-semibold transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isRtl ? 'معاينة الموقع العام' : 'View Public Site'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const allowed = canAccess(item.id);
            return (
              <button
                key={item.id}
                disabled={!allowed}
                onClick={() => setAdminTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition ${
                  !allowed
                    ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400'
                    : adminTab === item.id
                    ? 'bg-[#087F8C] text-white font-semibold shadow-sm'
                    : 'bg-white text-[#243746] hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{isRtl ? item.labelAr : item.labelEn}</span>
                </span>
                {!allowed && <Lock className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </aside>

        {/* Main HIMS Panel Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* 1. OVERVIEW */}
          {adminTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: isRtl ? 'إجمالي المواعيد' : 'Total Appointments', val: db.appointments.length, color: 'text-[#123B50]' },
                  { label: isRtl ? 'مواعيد بانتظار التأكيد' : 'Pending Confirmation', val: db.appointments.filter((a) => a.status === 'pending').length, color: 'text-amber-600' },
                  { label: isRtl ? 'مواعيد مؤكدة' : 'Confirmed Bookings', val: db.appointments.filter((a) => a.status === 'confirmed').length, color: 'text-[#087F8C]' },
                  { label: isRtl ? 'الأطباء المدرجون' : 'Listed Doctors', val: db.doctors.length, color: 'text-[#123B50]' },
                  { label: isRtl ? 'الخدمات الطبية' : 'Medical Services', val: db.services.length, color: 'text-[#36A89B]' },
                  { label: isRtl ? 'رسائل الزوار' : 'Contact Inquiries', val: db.messages.length, color: 'text-[#123B50]' }
                ].map((stat, i) => (
                  <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                    <div className="text-xs text-slate-500">{stat.label}</div>
                    <div className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.val}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                <h3 className="font-bold text-base text-[#123B50]">
                  {isRtl ? 'حالة جاهزية المحتوى والامتثال' : 'Content Verification & PDPL Readiness Checklist'}
                </h3>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#36A89B]" />
                    <span>{isRtl ? 'موقع العيادة الوحيد مضبوط: طريق الأمير عبدالمجيد، حي المغيسلة، المدينة المنورة.' : 'Single location verified: Prince Abdulmajeed Road, Al Mughaysilah, Madinah.'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#36A89B]" />
                    <span>{isRtl ? 'حماية البيانات الشخصية (PDPL): موافقة صريحة مفعلة في نماذج الحجز والتواصل.' : 'Saudi PDPL Compliance: Explicit consent enforced on booking and contact forms.'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    <span>{isRtl ? 'استبدل السجلات التجريبية (الأطباء، الخدمات، الهاتف، ساعات العمل) بالبيانات الرسمية المعتمدة من إدارة العيادة.' : 'Replace sample records (doctors, services, official phone, working hours) with verified clinic data before production launch.'}</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* 2. APPOINTMENTS MANAGEMENT */}
          {adminTab === 'appointments' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#123B50]">
                  {isRtl ? 'إدارة طلبات المواعيد' : 'Appointment Management'}
                </h2>
                <div className="flex items-center gap-2">
                  <select
                    value={aptFilterStatus}
                    onChange={(e) => setAptFilterStatus(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                  >
                    <option value="all">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
                    <option value="pending">{isRtl ? 'قيد الانتظار' : 'Pending'}</option>
                    <option value="confirmed">{isRtl ? 'مؤكد' : 'Confirmed'}</option>
                    <option value="cancelled">{isRtl ? 'ملغي' : 'Cancelled'}</option>
                  </select>
                  <button
                    onClick={exportAppointmentsCSV}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123B50] text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {db.appointments
                  .filter((a) => aptFilterStatus === 'all' || a.status === aptFilterStatus)
                  .map((apt) => {
                    const srv = db.services.find((s) => s.id === apt.serviceId);
                    const doc = db.doctors.find((d) => d.id === apt.doctorId);
                    return (
                      <div key={apt.id} className="p-4 rounded-2xl bg-[#F5F9FA] border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span dir="ltr" className="font-mono font-bold text-xs px-2.5 py-0.5 rounded bg-white border border-slate-200 text-[#123B50]">
                              {apt.reference}
                            </span>
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              apt.status === 'confirmed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : apt.status === 'cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {apt.status.toUpperCase()}
                            </span>
                            {apt.isSample && <SampleBadge lang={lang} compact />}
                          </div>
                          <div className="font-bold text-sm text-[#123B50]">
                            {apt.patientName} • <span dir="ltr" className="text-[#087F8C]">{apt.mobile}</span>
                          </div>
                          <div className="text-xs text-slate-600">
                            {srv ? (isRtl ? srv.titleAr : srv.titleEn) : ''} • {doc ? (isRtl ? doc.nameAr : doc.nameEn) : ''} • <strong dir="ltr">{apt.date} ({apt.timeSlot})</strong>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {apt.status !== 'confirmed' && (
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                              className="px-3 py-1.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold hover:bg-[#066873]"
                            >
                              {isRtl ? 'تأكيد' : 'Confirm'}
                            </button>
                          )}
                          {apt.status !== 'cancelled' && (
                            <button
                              onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                              className="px-3 py-1.5 rounded-xl bg-white border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                            >
                              {isRtl ? 'إلغاء' : 'Cancel'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* 3. DOCTORS HIMS */}
          {adminTab === 'doctors' && (
            <div className="space-y-6">
              <form onSubmit={handleAddDoctor} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'إضافة طبيب جديد' : 'Add Verified Doctor Profile'}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Doctor Full Name (English)"
                    value={newDocEn}
                    onChange={(e) => setNewDocEn(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="اسم الطبيب الكامل (بالعربية)"
                    value={newDocAr}
                    onChange={(e) => setNewDocAr(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <select
                    value={newDocSpec}
                    onChange={(e) => setNewDocSpec(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  >
                    {db.services.map((s) => (
                      <option key={s.id} value={s.id}>{isRtl ? s.titleAr : s.titleEn}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Qualifications (EN / AR)"
                    value={newDocQualEn}
                    onChange={(e) => {
                      setNewDocQualEn(e.target.value);
                      setNewDocQualAr(e.target.value);
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <PhotoPicker file={newDocFile} onChange={setNewDocFile} isRtl={isRtl} label={isRtl ? 'اختيار صورة' : 'Choose doctor photo'} />
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold">
                  <Plus className="w-4 h-4" />
                  <span>{isRtl ? 'إضافة الطبيب' : 'Add Doctor'}</span>
                </button>
              </form>

              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
                <h3 className="font-bold text-base text-[#123B50]">{isRtl ? 'قائمة الأطباء الحالية' : 'Current Doctor Directory'}</h3>
                {db.doctors.map((doc) => (
                  <div key={doc.id} className="p-3.5 rounded-xl bg-[#F5F9FA] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-[#123B50] flex items-center gap-2">
                        <span>{isRtl ? doc.nameAr : doc.nameEn}</span>
                        {doc.isSample && <SampleBadge lang={lang} compact />}
                      </div>
                      <div className="text-xs text-slate-500">{isRtl ? doc.qualificationsAr : doc.qualificationsEn}</div>
                      <div className="mt-2">
                        <ImageUploadButton imageKey={`doctors/${slugify(doc.nameEn)}`} isRtl={isRtl} showToast={showToast} reloadData={reloadData} size="sm" />
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem('doctors', doc.id, 'تم حذف سجل الطبيب', 'Doctor removed', `doctors/${slugify(doc.nameEn)}`)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. SERVICES HIMS */}
          {adminTab === 'services' && (
            <div className="space-y-6">
              <form onSubmit={handleAddService} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'إضافة خدمة طبية' : 'Add Medical Service'}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Service Name (English)"
                    value={newSrvEn}
                    onChange={(e) => setNewSrvEn(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="اسم الخدمة الطبية (بالعربية)"
                    value={newSrvAr}
                    onChange={(e) => setNewSrvAr(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Short Description (English)"
                    value={newSrvDescEn}
                    onChange={(e) => setNewSrvDescEn(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="وصف مختصر (بالعربية)"
                    value={newSrvDescAr}
                    onChange={(e) => setNewSrvDescAr(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <div className="sm:col-span-2 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center shrink-0">
                      <ServiceIcon name={newSrvIcon || guessServiceIcon(newSrvEn)} className="w-5 h-5" />
                    </div>
                    <select
                      value={newSrvIcon}
                      onChange={(e) => setNewSrvIcon(e.target.value)}
                      dir="ltr"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="">{isRtl ? 'اختيار تلقائي حسب الاسم' : 'Icon: pick automatically from the name'}</option>
                      {Object.keys(SERVICE_ICON_LABELS).map((k) => (
                        <option key={k} value={k}>{SERVICE_ICON_LABELS[k]}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <PhotoPicker file={newSrvFile} onChange={setNewSrvFile} isRtl={isRtl} label={isRtl ? 'اختيار صورة' : 'Choose service photo'} />
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold">
                  <Plus className="w-4 h-4" />
                  <span>{isRtl ? 'إضافة الخدمة' : 'Add Service'}</span>
                </button>
              </form>

              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
                {db.services.map((srv) => (
                  <div key={srv.id} className="p-3.5 rounded-xl bg-[#F5F9FA] flex items-center justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#087F8C]/10 text-[#087F8C] flex items-center justify-center shrink-0">
                      <ServiceIcon name={srv.icon} className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-sm text-[#123B50] flex items-center gap-2">
                        <span>{isRtl ? srv.titleAr : srv.titleEn}</span>
                        {srv.isSample && <SampleBadge lang={lang} compact />}
                      </div>
                      <div className="text-xs text-slate-500">{isRtl ? srv.shortDescAr : srv.shortDescEn}</div>
                      <div className="mt-2">
                        <ImageUploadButton imageKey={`services/${slugify(srv.titleEn)}`} isRtl={isRtl} showToast={showToast} reloadData={reloadData} size="sm" />
                      </div>
                    </div>
                    <select
                      value={SERVICE_ICON_LABELS[srv.icon] ? srv.icon : 'Stethoscope'}
                      onChange={(e) =>
                        dbCall(
                          supabase.from('services').update({ icon: e.target.value }).eq('id', srv.id),
                          'تم تغيير الأيقونة',
                          'Icon changed'
                        )
                      }
                      dir="ltr"
                      className="hidden sm:block max-w-[190px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      {Object.keys(SERVICE_ICON_LABELS).map((k) => (
                        <option key={k} value={k}>{SERVICE_ICON_LABELS[k]}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => removeItem('services', srv.id, 'تم حذف الخدمة', 'Service removed', `services/${slugify(srv.titleEn)}`)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. HEALTH PACKAGES HIMS */}
          {adminTab === 'packages' && (
            <div className="space-y-6">
              <form onSubmit={handleAddPackage} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'إضافة باقة صحية' : 'Add Health Package'}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Package Name (English)"
                    value={newPkgEn}
                    onChange={(e) => setNewPkgEn(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="اسم الباقة (بالعربية)"
                    value={newPkgAr}
                    onChange={(e) => setNewPkgAr(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Price in SAR (optional)"
                    value={newPkgPrice}
                    onChange={(e) => setNewPkgPrice(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <PhotoPicker file={newPkgFile} onChange={setNewPkgFile} isRtl={isRtl} label={isRtl ? 'اختيار صورة' : 'Choose package photo'} />
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold">
                  <Plus className="w-4 h-4" />
                  <span>{isRtl ? 'إضافة الباقة' : 'Add Package'}</span>
                </button>
              </form>

              <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
                {db.packages.map((pkg) => (
                  <div key={pkg.id} className="p-3.5 rounded-xl bg-[#F5F9FA] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-[#123B50] flex items-center gap-2">
                        <span>{isRtl ? pkg.titleAr : pkg.titleEn}</span>
                        {pkg.isSample && <SampleBadge lang={lang} compact />}
                      </div>
                      <div className="text-xs text-slate-500">
                        {pkg.priceSar ? `${pkg.priceSar} SAR` : (isRtl ? 'السعر غير محدد بعد' : 'Price not yet configured')}
                      </div>
                      <div className="mt-2">
                        <ImageUploadButton imageKey={`packages/${slugify(pkg.titleEn)}`} isRtl={isRtl} showToast={showToast} reloadData={reloadData} size="sm" />
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem('packages', pkg.id, 'تم حذف الباقة', 'Package removed', `packages/${slugify(pkg.titleEn)}`)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. HEALTH ARTICLES */}
          {adminTab === 'blog' && (
            <ArticlesAdmin
              db={db}
              lang={lang}
              isRtl={isRtl}
              showToast={showToast}
              reloadData={reloadData}
              dbCall={dbCall}
            />
          )}

          {/* 6b. WEBSITE IMAGES */}
          {adminTab === 'images' && (
            <WebsiteImagesAdmin isRtl={isRtl} showToast={showToast} reloadData={reloadData} />
          )}

          {/* 7. CONTACT MESSAGES */}
          {adminTab === 'messages' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'رسائل واستفسارات الزوار' : 'Submitted Contact Inquiries'}</h2>
              {db.messages.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  {isRtl ? 'لا توجد رسائل واردة حالياً.' : 'No visitor inquiries submitted yet.'}
                </p>
              ) : (
                db.messages.map((m) => (
                  <div key={m.id} className="p-4 rounded-2xl bg-[#F5F9FA] border border-slate-200/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#123B50]">{m.name} • <span dir="ltr">{m.mobile}</span></span>
                      <span className="text-xs text-slate-400">{new Date(m.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#087F8C]">{m.subject}</div>
                    <p className="text-xs text-slate-700">{m.message}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 8. WEBSITE SETTINGS (LIVE UPDATE TO PUBLIC SITE) */}
          {adminTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'إعدادات العيادة الرسمية' : 'Official Clinic Settings'}</h2>
              <p className="text-xs text-slate-500">
                {isRtl
                  ? 'أي بيانات تُدخل هنا (رقم الهاتف، واتساب، البريد، ساعات العمل) ستظهر مباشرة في الموقع العام.'
                  : 'Verified contact details entered here immediately update across the public website header, footer, and contact page.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">Official Phone (+966)</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="+966 14 XXX XXXX"
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">Official WhatsApp (+966)</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="+966 5X XXX XXXX"
                    value={settingsForm.whatsapp}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">Official Email</label>
                  <input
                    type="email"
                    dir="ltr"
                    placeholder="info@nabdtaiba.sa"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">Google Maps URL</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={settingsForm.mapsUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, mapsUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">Working Hours (English)</label>
                  <input
                    type="text"
                    placeholder="Sat - Thu: 9:00 AM - 10:00 PM"
                    value={settingsForm.workingHoursEn}
                    onChange={(e) => setSettingsForm({ ...settingsForm, workingHoursEn: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">ساعات العمل (بالعربية)</label>
                  <input
                    type="text"
                    placeholder="السبت - الخميس: ٩:٠٠ صباحاً - ١٠:٠٠ مساءً"
                    value={settingsForm.workingHoursAr}
                    onChange={(e) => setSettingsForm({ ...settingsForm, workingHoursAr: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <button type="submit" className="px-6 py-3 rounded-xl bg-[#087F8C] text-white text-sm font-semibold">
                {isRtl ? 'حفظ ونشر الإعدادات' : 'Save & Publish Settings'}
              </button>
            </form>
          )}

          {/* 9. PRODUCTION ARCHITECTURE, SUPABASE POSTGRESQL & SCHEMA.ORG BLUEPRINT */}
          {adminTab === 'schema' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-[#123B50]">
                <Code2 className="w-5 h-5 text-[#087F8C]" />
                <h2 className="text-lg font-bold">
                  {isRtl ? 'مخطط قاعدة بيانات Supabase و RLS و Schema.org' : 'Production Supabase PostgreSQL Schema, RLS & Schema.org'}
                </h2>
              </div>
              <pre dir="ltr" className="p-4 rounded-2xl bg-[#123B50] text-emerald-300 text-xs overflow-x-auto leading-relaxed">
{`-- Nabd Taiba Medical Clinic (Madinah, KSA) — PostgreSQL + RLS Schema
CREATE TABLE clinic_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_name_en TEXT NOT NULL DEFAULT 'Nabd Taiba Medical Clinic',
  clinic_name_ar TEXT NOT NULL DEFAULT 'عيادة نبض طيبة الطبية',
  address_en TEXT NOT NULL DEFAULT 'Prince Abdulmajeed Road, Al Mughaysilah, Madinah, Saudi Arabia',
  address_ar TEXT NOT NULL DEFAULT 'طريق الأمير عبدالمجيد، المغيسلة، المدينة المنورة، المملكة العربية السعودية',
  phone TEXT, whatsapp TEXT, email TEXT, working_hours_en TEXT, working_hours_ar TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref TEXT UNIQUE NOT NULL,
  service_id UUID REFERENCES medical_services(id),
  doctor_id UUID REFERENCES doctors(id),
  appointment_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  mobile_sa TEXT NOT NULL,
  preferred_lang TEXT CHECK (preferred_lang IN ('en', 'ar')),
  pdpl_consent BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (doctor_id, appointment_date, time_slot) -- Prevents double-booking at DB level
);

-- Enable Row Level Security (PDPL Compliance)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can insert appointment requests" ON appointments FOR INSERT WITH CHECK (pdpl_consent = true);
CREATE POLICY "Only authenticated clinic staff can view/manage" ON appointments FOR SELECT USING (auth.role() = 'authenticated');`}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 14. ADMIN LOGIN (Supabase Auth)
// ============================================================================

function AdminLogin({ isRtl, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      showToast(isRtl ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : 'Incorrect email or password', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={handleLogin} className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 text-[#123B50]">
          <Lock className="w-5 h-5 text-[#087F8C]" />
          <h1 className="text-xl font-bold">{isRtl ? 'دخول نظام HIMS' : 'HIMS Login — Clinic Staff'}</h1>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
          <input
            type="email"
            required
            dir="ltr"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#123B50] mb-1.5">{isRtl ? 'كلمة المرور' : 'Password'}</label>
          <input
            type="password"
            required
            dir="ltr"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#087F8C]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold disabled:opacity-50"
        >
          {busy ? '...' : (isRtl ? 'تسجيل الدخول' : 'Sign in')}
        </button>
      </form>
    </div>
  );
}

function AdminNoAccess({ isRtl, email, onLogout }) {
  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-4 text-center">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h1 className="text-lg font-bold text-[#123B50]">
          {isRtl ? 'هذا الحساب غير مضاف إلى فريق العيادة' : 'This account is not set up as clinic staff'}
        </h1>
        <p className="text-sm text-slate-600" dir="ltr">{email}</p>
        <button onClick={onLogout} className="px-5 py-2.5 rounded-xl bg-[#123B50] text-white text-sm font-semibold">
          {isRtl ? 'تسجيل الخروج' : 'Log out'}
        </button>
      </div>
    </div>
  );
}


// ============================================================================
// 15. PHOTOS (files live in public/images; see public/images/README.txt)
// ============================================================================

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const PHOTO_EXTS = ['jpg', 'png', 'webp', 'jpeg'];

// Photos uploaded from HIMS are kept in a small shared store so every
// <Photo> on the page updates as soon as a new image is uploaded.
let imageMap = {};
const imageListeners = new Set();
const setImageMap = (m) => {
  imageMap = m || {};
  imageListeners.forEach((l) => l());
};
const subscribeImages = (cb) => {
  imageListeners.add(cb);
  return () => imageListeners.delete(cb);
};
const useImageMap = () => useSyncExternalStore(subscribeImages, () => imageMap);

// Shows the photo uploaded in HIMS under this name. If none was uploaded it
// looks for /images/<name>.jpg (or .png, .webp, .jpeg), and if there is no
// file either it shows the fallback, or nothing, so a missing photo never
// leaves a gap.
function Photo({ name, alt = '', className = '', fallback = null }) {
  const images = useImageMap();
  const uploaded = name ? images[name] : null;
  const [extIndex, setExtIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);

  useEffect(() => {
    setExtIndex(0);
    setLoaded(false);
    setUploadFailed(false);
  }, [name, uploaded && uploaded.url]);

  if (!name) return fallback;

  if (uploaded && !uploadFailed) {
    return (
      <img
        src={uploaded.url}
        alt={alt}
        className={className}
        loading="lazy"
        onError={() => setUploadFailed(true)}
      />
    );
  }

  if (extIndex >= PHOTO_EXTS.length) return fallback;

  return (
    <img
      src={`/images/${name}.${PHOTO_EXTS[extIndex]}`}
      alt={alt}
      className={className}
      style={loaded ? undefined : { position: 'absolute', width: 0, height: 0, opacity: 0 }}
      onLoad={() => setLoaded(true)}
      onError={() => setExtIndex((i) => i + 1)}
    />
  );
}

function Gallery({ prefix, count = 6, inner = false }) {
  return (
    <div
      className={`${inner ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'} w-full my-8 grid grid-cols-2 sm:grid-cols-3 gap-3 empty:hidden`}
    >
      {Array.from({ length: count }, (_, i) => (
        <Photo
          key={i}
          name={`${prefix}-${i + 1}`}
          className="w-full h-40 sm:h-52 object-cover rounded-2xl"
        />
      ))}
    </div>
  );
}

// Line under the doctor's name on cards: qualifications first, job title if none.
const doctorSubtitle = (doc, isRtl) =>
  (isRtl ? doc.qualificationsAr : doc.qualificationsEn) ||
  (isRtl ? doc.designationAr : doc.designationEn) ||
  '';

function DoctorAvatar({ doc, size = 'md' }) {
  const dims =
    size === 'card' ? 'w-full h-60 rounded-2xl'
    : size === 'lg' ? 'w-28 h-28 rounded-2xl'
    : size === 'sm' ? 'w-11 h-11 rounded-xl'
    : 'w-14 h-14 rounded-2xl';
  const icon = size === 'card' ? 'w-14 h-14' : size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';
  return (
    <Photo
      name={`doctors/${slugify(doc.nameEn)}`}
      alt={doc.nameEn}
      className={`${dims} object-cover object-top shrink-0`}
      fallback={
        <div className={`${dims} bg-gradient-to-br from-[#087F8C] to-[#123B50] text-white flex items-center justify-center shrink-0`}>
          <UserCheck className={icon} />
        </div>
      }
    />
  );
}


// ============================================================================
// 16. HIMS: PHOTO UPLOAD HELPERS, ARTICLES FORM, WEBSITE IMAGES
// ============================================================================

const friendlyError = (err, isRtl) => {
  const msg = String((err && err.message) || err || '');
  if (/bucket not found|site_images|schema cache|relation .* does not exist/i.test(msg)) {
    return isRtl
      ? 'تخزين الصور غير مفعّل بعد. شغّل ملف images.sql في Supabase.'
      : 'Image storage is not set up yet. Run images.sql in Supabase first.';
  }
  if (/row-level security|violates row|permission denied|not authorized|unauthorized/i.test(msg)) {
    return isRtl ? 'ليست لديك صلاحية لهذا الإجراء.' : 'Your HIMS role is not allowed to do this.';
  }
  return msg || (isRtl ? 'حدث خطأ' : 'Something went wrong');
};

// Upload / change / remove one photo, right next to the item it belongs to.
function ImageUploadButton({ imageKey, isRtl, showToast, reloadData, keepAlpha = false, size = 'md' }) {
  const images = useImageMap();
  const current = images[imageKey];
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const box = size === 'sm' ? 'w-12 h-12' : 'w-16 h-16';

  const onPick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await uploadSiteImage(imageKey, file, { keepAlpha, oldPath: current && current.path });
      await reloadData();
      showToast(isRtl ? 'تم رفع الصورة' : 'Photo uploaded');
    } catch (err) {
      showToast(friendlyError(err, isRtl), 'error');
    } finally {
      setBusy(false);
    }
  };

  const onRemove = async () => {
    if (!window.confirm(isRtl ? 'حذف هذه الصورة؟' : 'Remove this photo?')) return;
    setBusy(true);
    try {
      await removeSiteImage(imageKey, current && current.path);
      await reloadData();
      showToast(isRtl ? 'تم حذف الصورة' : 'Photo removed');
    } catch (err) {
      showToast(friendlyError(err, isRtl), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className={`${box} rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0`}>
        <Photo
          name={imageKey}
          className="w-full h-full object-cover"
          fallback={<Camera className="w-5 h-5 text-slate-400" />}
        />
      </div>
      <div className="flex flex-col items-start gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current && inputRef.current.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#087F8C] text-xs font-semibold text-[#123B50] disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>
            {busy
              ? (isRtl ? 'جارٍ الرفع...' : 'Working...')
              : current
              ? (isRtl ? 'تغيير الصورة' : 'Change photo')
              : (isRtl ? 'رفع صورة' : 'Upload photo')}
          </span>
        </button>
        {current && !busy && (
          <button type="button" onClick={onRemove} className="text-[11px] text-red-600 hover:underline">
            {isRtl ? 'حذف الصورة' : 'Remove photo'}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
    </div>
  );
}

// Choose a photo inside an "Add ..." form. It is uploaded when the form is saved.
function PhotoPicker({ file, onChange, isRtl, label }) {
  const [preview, setPreview] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  return (
    <div className="flex items-center gap-3">
      <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
        {preview ? (
          <img src={preview} alt="" className="w-full h-full object-cover" />
        ) : (
          <Camera className="w-5 h-5 text-slate-400" />
        )}
      </div>
      <button
        type="button"
        onClick={() => ref.current && ref.current.click()}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:border-[#087F8C] text-xs font-semibold text-[#123B50]"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>{file ? (isRtl ? 'تغيير الصورة' : 'Change photo') : label}</span>
      </button>
      {file && (
        <button type="button" onClick={() => onChange(null)} className="text-xs text-red-600 hover:underline">
          {isRtl ? 'إزالة' : 'Remove'}
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = '';
          if (f) onChange(f);
        }}
      />
    </div>
  );
}

const EMPTY_ARTICLE = {
  id: null,
  titleEn: '', titleAr: '',
  categoryEn: '', categoryAr: '',
  authorEn: '', authorAr: '',
  reviewerEn: '', reviewerAr: '',
  summaryEn: '', summaryAr: '',
  contentEn: '', contentAr: '',
  published: false,
  date: ''
};

function ArticlesAdmin({ db, lang, isRtl, showToast, reloadData, dbCall }) {
  const images = useImageMap();
  const [form, setForm] = useState(EMPTY_ARTICLE);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [originalSlug, setOriginalSlug] = useState('');

  const today = () => new Date().toISOString().slice(0, 10);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const reset = () => {
    setForm(EMPTY_ARTICLE);
    setFile(null);
    setOriginalSlug('');
  };

  const startEdit = (a) => {
    setForm({ ...EMPTY_ARTICLE, ...a, date: a.date || today() });
    setOriginalSlug(slugify(a.titleEn));
    setFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const row = {
        title_en: form.titleEn.trim(),
        title_ar: form.titleAr.trim(),
        category_en: form.categoryEn.trim() || null,
        category_ar: form.categoryAr.trim() || null,
        author_en: form.authorEn.trim() || null,
        author_ar: form.authorAr.trim() || null,
        reviewer_en: form.reviewerEn.trim() || null,
        reviewer_ar: form.reviewerAr.trim() || null,
        summary_en: form.summaryEn.trim() || null,
        summary_ar: form.summaryAr.trim() || null,
        content_en: form.contentEn.trim() || null,
        content_ar: form.contentAr.trim() || null,
        published: !!form.published,
        published_on: form.date || today()
      };
      const newSlug = slugify(form.titleEn);
      const key = `articles/${newSlug}`;
      const oldKey = `articles/${originalSlug}`;

      const res = form.id
        ? await supabase.from('articles').update(row).eq('id', form.id)
        : await supabase.from('articles').insert(row);
      if (res.error) throw res.error;

      // The photo follows the article when its English title changes.
      const renamed = form.id && originalSlug && originalSlug !== newSlug;
      if (renamed) await moveSiteImage(oldKey, key, images[oldKey]);
      if (file) {
        const existing = images[key] || (renamed ? images[oldKey] : null);
        await uploadSiteImage(key, file, { oldPath: existing && existing.path });
      }

      await reloadData();
      showToast(
        isRtl ? 'تم حفظ المقال' : form.id ? 'Article updated' : 'Article added'
      );
      reset();
    } catch (err) {
      showToast(friendlyError(err, isRtl), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a) => {
    if (!window.confirm(isRtl ? 'حذف هذا المقال نهائياً؟' : 'Delete this article permanently?')) return;
    const key = `articles/${slugify(a.titleEn)}`;
    const { error } = await supabase.from('articles').delete().eq('id', a.id);
    if (error) {
      showToast(friendlyError(error, isRtl), 'error');
      return;
    }
    try {
      if (images[key]) await removeSiteImage(key, images[key].path);
    } catch (e) {
      /* the article is already gone, a leftover photo is harmless */
    }
    await reloadData();
    showToast(isRtl ? 'تم حذف المقال' : 'Article deleted');
    if (form.id === a.id) reset();
  };

  const input = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm';
  const label = 'block text-xs font-semibold text-[#123B50] mb-1';

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#123B50]">
            {form.id
              ? (isRtl ? 'تعديل المقال' : 'Edit Article')
              : (isRtl ? 'إضافة مقال صحي جديد' : 'Add New Health Article')}
          </h2>
          {form.id && (
            <button type="button" onClick={reset} className="text-xs text-slate-500 hover:underline">
              {isRtl ? 'إلغاء التعديل' : 'Cancel editing'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={label}>Title (English) *</label>
            <input required value={form.titleEn} onChange={set('titleEn')} className={input} />
          </div>
          <div>
            <label className={label}>العنوان (بالعربية) *</label>
            <input required dir="rtl" value={form.titleAr} onChange={set('titleAr')} className={input} />
          </div>
          <div>
            <label className={label}>Category (English)</label>
            <input value={form.categoryEn} onChange={set('categoryEn')} placeholder="e.g. Preventive Health" className={input} />
          </div>
          <div>
            <label className={label}>التصنيف (بالعربية)</label>
            <input dir="rtl" value={form.categoryAr} onChange={set('categoryAr')} className={input} />
          </div>
          <div>
            <label className={label}>Author (English)</label>
            <input value={form.authorEn} onChange={set('authorEn')} className={input} />
          </div>
          <div>
            <label className={label}>الكاتب (بالعربية)</label>
            <input dir="rtl" value={form.authorAr} onChange={set('authorAr')} className={input} />
          </div>
          <div>
            <label className={label}>Medically reviewed by (English)</label>
            <input value={form.reviewerEn} onChange={set('reviewerEn')} placeholder="Name of the licensed physician" className={input} />
          </div>
          <div>
            <label className={label}>راجعه طبياً (بالعربية)</label>
            <input dir="rtl" value={form.reviewerAr} onChange={set('reviewerAr')} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Short summary (English)</label>
            <textarea rows={2} value={form.summaryEn} onChange={set('summaryEn')} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>ملخص قصير (بالعربية)</label>
            <textarea rows={2} dir="rtl" value={form.summaryAr} onChange={set('summaryAr')} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>Full article (English)</label>
            <textarea rows={10} value={form.contentEn} onChange={set('contentEn')} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className={label}>المقال الكامل (بالعربية)</label>
            <textarea rows={10} dir="rtl" value={form.contentAr} onChange={set('contentAr')} className={input} />
            <p className="text-[11px] text-slate-500 mt-1">
              {isRtl ? 'اترك سطراً فارغاً بين الفقرات.' : 'Leave one blank line between paragraphs.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <PhotoPicker
            file={file}
            onChange={setFile}
            isRtl={isRtl}
            label={isRtl ? 'اختيار صورة للمقال' : 'Choose article photo'}
          />
          <div>
            <label className={label}>{isRtl ? 'تاريخ النشر' : 'Publish date'}</label>
            <input
              type="date"
              dir="ltr"
              value={form.date || ''}
              onChange={set('date')}
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-[#123B50] font-medium">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="w-4 h-4 accent-[#087F8C]"
            />
            {isRtl ? 'نشر على الموقع الآن' : 'Publish on the website now'}
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>
            {saving
              ? (isRtl ? 'جارٍ الحفظ...' : 'Saving...')
              : form.id
              ? (isRtl ? 'حفظ التعديلات' : 'Save Changes')
              : (isRtl ? 'إضافة المقال' : 'Add Article')}
          </span>
        </button>
      </form>

      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
        <h3 className="font-bold text-base text-[#123B50]">
          {isRtl ? 'المقالات الحالية' : 'Current Articles'}
        </h3>
        {db.articles.length === 0 && (
          <p className="text-sm text-slate-500">{isRtl ? 'لا توجد مقالات بعد.' : 'No articles yet.'}</p>
        )}
        {db.articles.map((art) => (
          <div key={art.id} className="p-4 rounded-xl bg-[#F5F9FA] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#123B50] flex items-center gap-2 flex-wrap">
                  <span>{isRtl ? art.titleAr : art.titleEn}</span>
                  {art.isSample && <SampleBadge lang={lang} compact />}
                </div>
                <div className="text-xs text-slate-500">
                  {art.date} • {isRtl ? art.reviewerAr : art.reviewerEn}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() =>
                    dbCall(
                      supabase.from('articles').update({ published: !art.published }).eq('id', art.id),
                      'تم تحديث حالة النشر',
                      'Publication status toggled'
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    art.published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {art.published ? (isRtl ? 'منشور' : 'Published') : (isRtl ? 'مسودة' : 'Draft')}
                </button>
                <button
                  onClick={() => startEdit(art)}
                  className="p-2 rounded-lg text-[#087F8C] hover:bg-[#087F8C]/10"
                  title={isRtl ? 'تعديل' : 'Edit'}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(art)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                  title={isRtl ? 'حذف' : 'Delete'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <ImageUploadButton
              imageKey={`articles/${slugify(art.titleEn)}`}
              isRtl={isRtl}
              showToast={showToast}
              reloadData={reloadData}
              size="sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const WEBSITE_IMAGE_GROUPS = [
  {
    titleEn: 'Brand', titleAr: 'الهوية',
    slots: [
      { key: 'logo', en: 'Clinic logo (header and footer)', ar: 'شعار العيادة (الرأس والتذييل)', alpha: true },
      { key: 'footer-watermark', en: 'Footer background photo (e.g. building at night)', ar: 'صورة خلفية التذييل (مثل المبنى ليلاً)' }
    ]
  },
  {
    titleEn: 'Home page', titleAr: 'الصفحة الرئيسية',
    slots: [
      { key: 'home-hero', en: 'Top photo', ar: 'الصورة العلوية' },
      { key: 'home-about', en: 'About section photo', ar: 'صورة قسم من نحن' },
      { key: 'home-location', en: 'Location section photo', ar: 'صورة قسم الموقع' },
      ...[1, 2, 3, 4, 5, 6].map((n) => ({ key: `home-gallery-${n}`, en: `Gallery photo ${n}`, ar: `صورة المعرض ${n}` }))
    ]
  },
  {
    titleEn: 'About Us page', titleAr: 'صفحة من نحن',
    slots: [
      { key: 'about-banner', en: 'Top photo', ar: 'الصورة العلوية' },
      ...[1, 2, 3, 4, 5, 6].map((n) => ({ key: `about-${n}`, en: `Gallery photo ${n}`, ar: `صورة المعرض ${n}` }))
    ]
  },
  {
    titleEn: 'Page top photos', titleAr: 'صور أعلى الصفحات',
    slots: [
      { key: 'services-banner', en: 'Services page', ar: 'صفحة الخدمات' },
      { key: 'doctors-banner', en: 'Doctors page', ar: 'صفحة الأطباء' },
      { key: 'packages-banner', en: 'Health Packages page', ar: 'صفحة الباقات الصحية' },
      { key: 'blog-banner', en: 'Health Articles page', ar: 'صفحة المقالات' },
      { key: 'booking-banner', en: 'Book Appointment page', ar: 'صفحة حجز موعد' }
    ]
  },
  {
    titleEn: 'Contact page', titleAr: 'صفحة التواصل',
    slots: [
      { key: 'contact-banner', en: 'Top photo', ar: 'الصورة العلوية' },
      { key: 'contact-building', en: 'Clinic entrance photo', ar: 'صورة مدخل العيادة' },
      ...[1, 2, 3].map((n) => ({ key: `contact-gallery-${n}`, en: `Gallery photo ${n}`, ar: `صورة المعرض ${n}` }))
    ]
  }
];

function WebsiteImagesAdmin({ isRtl, showToast, reloadData }) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-2">
        <h2 className="text-lg font-bold text-[#123B50]">{isRtl ? 'صور الموقع' : 'Website Images'}</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          {isRtl
            ? 'ارفع صورة لكل موضع. تُصغَّر الصورة تلقائياً ثم تظهر في الموقع فوراً. صور الأطباء والخدمات والباقات والمقالات ترفعها من تبويباتها.'
            : 'Upload a photo for each place on the website. Photos are resized automatically and appear on the site right away. Photos of doctors, services, packages and articles are uploaded from their own tabs.'}
        </p>
        <p className="text-xs text-slate-500">
          {isRtl
            ? 'لا ترفع صور مرضى بدون إذن كتابي منهم.'
            : 'Do not upload photos that show patients without their written permission.'}
        </p>
      </div>

      {WEBSITE_IMAGE_GROUPS.map((g) => (
        <div key={g.titleEn} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
          <h3 className="font-bold text-base text-[#123B50]">{isRtl ? g.titleAr : g.titleEn}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {g.slots.map((s) => (
              <div key={s.key} className="p-3.5 rounded-xl bg-[#F5F9FA] space-y-2">
                <div className="text-xs font-semibold text-[#123B50]">{isRtl ? s.ar : s.en}</div>
                <ImageUploadButton
                  imageKey={s.key}
                  isRtl={isRtl}
                  showToast={showToast}
                  reloadData={reloadData}
                  keepAlpha={!!s.alpha}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
