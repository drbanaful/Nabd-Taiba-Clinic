import { createClient } from '@supabase/supabase-js';

// These two values are public by design. Security comes from the
// Row Level Security rules in schema.sql, not from hiding them.
const SUPABASE_URL = 'https://qrciaixyamaiuwplsybf.supabase.co';
const SUPABASE_KEY = 'sb_publishable__nd5Nf3PBceO7CL7h7l7oQ_EtHorGJI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- Row mappers (database snake_case -> app camelCase) ----------

const mapSettings = (r) =>
  r
    ? {
        clinicNameEn: r.clinic_name_en,
        clinicNameAr: r.clinic_name_ar,
        addressEn: r.address_en,
        addressAr: r.address_ar,
        phone: r.phone || '',
        whatsapp: r.whatsapp || '',
        email: r.email || '',
        workingHoursEn: r.working_hours_en || '',
        workingHoursAr: r.working_hours_ar || '',
        mapsUrl: r.maps_url || '',
      }
    : {};

const mapService = (r) => ({
  id: r.id,
  icon: r.icon || 'Stethoscope',
  titleEn: r.title_en,
  titleAr: r.title_ar,
  shortDescEn: r.short_desc_en || '',
  shortDescAr: r.short_desc_ar || '',
  fullDescEn: r.full_desc_en || r.short_desc_en || '',
  fullDescAr: r.full_desc_ar || r.short_desc_ar || '',
  active: r.active !== false,
  isSample: !!r.is_sample,
});

const mapDoctor = (r) => ({
  id: r.id,
  specialtyId: r.service_id,
  nameEn: r.name_en,
  nameAr: r.name_ar,
  designationEn: r.designation_en || '',
  designationAr: r.designation_ar || '',
  qualificationsEn: r.qualifications_en || '',
  qualificationsAr: r.qualifications_ar || '',
  bioEn: r.bio_en || '',
  bioAr: r.bio_ar || '',
  languages: r.languages || ['Arabic', 'English'],
  scheduleDays: r.schedule_days || [],
  timeSlots: r.time_slots || [],
  feeSar: r.fee_sar,
  active: r.active !== false,
  isSample: !!r.is_sample,
});

const mapPackage = (r) => ({
  id: r.id,
  titleEn: r.title_en,
  titleAr: r.title_ar,
  descEn: r.desc_en || '',
  descAr: r.desc_ar || '',
  itemsEn: r.items_en || [],
  itemsAr: r.items_ar || [],
  priceSar: r.price_sar,
  validityEn: r.validity_en || '',
  validityAr: r.validity_ar || '',
  active: r.active !== false,
  isSample: !!r.is_sample,
});

const mapArticle = (r) => ({
  id: r.id,
  titleEn: r.title_en,
  titleAr: r.title_ar,
  categoryEn: r.category_en || '',
  categoryAr: r.category_ar || '',
  authorEn: r.author_en || '',
  authorAr: r.author_ar || '',
  reviewerEn: r.reviewer_en || '',
  reviewerAr: r.reviewer_ar || '',
  summaryEn: r.summary_en || '',
  summaryAr: r.summary_ar || '',
  contentEn: r.content_en || '',
  contentAr: r.content_ar || '',
  date: r.published_on || '',
  published: !!r.published,
  isSample: !!r.is_sample,
});

const mapAppointment = (r) => ({
  id: r.id,
  reference: r.reference,
  serviceId: r.service_id,
  doctorId: r.doctor_id,
  date: r.appointment_date,
  timeSlot: r.time_slot,
  patientName: r.patient_name,
  mobile: r.mobile,
  email: r.email || '',
  age: r.age || '',
  preferredLang: r.preferred_lang,
  reason: r.reason || '',
  status: r.status,
  createdAt: r.created_at,
  isSample: false,
});

const mapMessage = (r) => ({
  id: r.id,
  name: r.name,
  mobile: r.mobile || '',
  email: r.email || '',
  subject: r.subject,
  message: r.message,
  status: r.status,
  createdAt: r.created_at,
});

// ---------- Loading ----------

export async function loadAllData() {
  const [settings, services, doctors, packages, articles, testimonials, appointments, messages] =
    await Promise.all([
      supabase.from('clinic_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('services').select('*').order('sort_order').order('title_en'),
      supabase.from('doctors').select('*').order('name_en'),
      supabase.from('packages').select('*').order('title_en'),
      supabase.from('articles').select('*').order('published_on', { ascending: false }),
      supabase.from('testimonials').select('*'),
      // Visitors get an empty list here because of Row Level Security.
      supabase.from('appointments').select('*').order('created_at', { ascending: false }),
      supabase.from('messages').select('*').order('created_at', { ascending: false }),
    ]);

  for (const r of [settings, services, doctors, packages, articles, testimonials]) {
    if (r.error) throw r.error;
  }

  return {
    settings: mapSettings(settings.data),
    services: (services.data || []).map(mapService).filter((x) => x.active),
    doctors: (doctors.data || []).map(mapDoctor).filter((x) => x.active),
    packages: (packages.data || []).map(mapPackage).filter((x) => x.active),
    articles: (articles.data || []).map(mapArticle),
    testimonials: (testimonials.data || [])
      .filter((t) => t.approved)
      .map((t) => ({ id: t.id, patientName: t.patient_name, text: t.body })),
    appointments: (appointments.data || []).map(mapAppointment),
    messages: (messages.data || []).map(mapMessage),
  };
}

// ---------- Auth ----------

export async function fetchStaffRole() {
  const { data } = await supabase.from('staff').select('role').maybeSingle();
  return data?.role || null;
}

// ---------- Public actions ----------

export async function getBookedSlots(doctorId, date) {
  const { data, error } = await supabase.rpc('get_booked_slots', {
    p_doctor: doctorId,
    p_date: date,
  });
  if (error) return [];
  return (data || []).map((r) => r.time_slot);
}

export async function bookAppointment(a) {
  const { data, error } = await supabase.rpc('book_appointment', {
    p_service: a.serviceId || null,
    p_doctor: a.doctorId,
    p_date: a.date,
    p_slot: a.timeSlot,
    p_name: a.patientName,
    p_mobile: a.mobile,
    p_email: a.email || '',
    p_age: a.age || '',
    p_lang: a.preferredLang,
    p_reason: a.reason || '',
    p_consent: a.consent,
  });
  if (error) throw error;
  return data;
}

export async function sendMessage(m) {
  return supabase.from('messages').insert({
    name: m.name,
    mobile: m.mobile,
    email: m.email,
    subject: m.subject,
    message: m.message,
    pdpl_consent: true,
  });
}
