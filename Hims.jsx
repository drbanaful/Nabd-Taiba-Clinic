import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Bell, Plus, Edit3, Trash2, Download, Users, CalendarCheck, Stethoscope,
  Bed, Pill, UserPlus, AlertCircle, CheckCircle2, X, RefreshCw
} from 'lucide-react';
import { supabase, getBookedSlots, bookAppointment } from './supabase';
import {
  tx, ymd, addDays, money, Chip, StatusChip, APPT_STATUS, Card, EmptyNote,
  Donut, HBars, AreaLine
} from './HimsUi';

// ============================================================================
// Data
// ============================================================================

export const EMPTY_HIMS = {
  ready: false,
  patients: [],
  wards: [],
  beds: [],
  invoices: [],
  inventory: [],
  labReports: []
};

export async function loadHimsData() {
  const get = (t, col, asc) => supabase.from(t).select('*').order(col, { ascending: asc });
  const [p, w, b, i, inv, l] = await Promise.all([
    get('patients', 'created_at', false),
    get('wards', 'name', true),
    get('beds', 'created_at', true),
    get('invoices', 'created_at', false),
    get('inventory_items', 'name', true),
    get('lab_reports', 'created_at', false)
  ]);
  const missing = [p, w, b, i, inv, l].some(
    (r) => r.error && /does not exist|schema cache|42P01/i.test(`${r.error.code} ${r.error.message}`)
  );
  return {
    ready: !missing,
    patients: p.data || [],
    wards: w.data || [],
    beds: b.data || [],
    invoices: i.data || [],
    inventory: inv.data || [],
    labReports: l.data || []
  };
}

const dbError = (err, isRtl) => {
  const msg = String((err && err.message) || err || '');
  if (/does not exist|schema cache|could not find the function/i.test(msg)) {
    return tx(isRtl, 'This module is not set up yet. Run hims.sql in Supabase first.', 'هذه الوحدة غير مفعّلة بعد. شغّل ملف hims.sql في Supabase.');
  }
  if (/not_allowed|row-level security|permission denied/i.test(msg)) {
    return tx(isRtl, 'Your HIMS role is not allowed to do this.', 'ليست لديك صلاحية لهذا الإجراء.');
  }
  if (/no_such_login/i.test(msg)) {
    return tx(isRtl, 'No login with this email. Create it first in Supabase > Authentication > Users.', 'لا يوجد حساب بهذا البريد. أنشئه أولاً من Supabase > Authentication > Users.');
  }
  if (/cannot_change_self/i.test(msg)) {
    return tx(isRtl, 'You cannot change or remove your own access.', 'لا يمكنك تغيير صلاحيتك أو حذفها بنفسك.');
  }
  return msg || tx(isRtl, 'Something went wrong', 'حدث خطأ');
};

export function SetupNotice({ isRtl }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex gap-3">
      <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
      <div>
        {tx(
          isRtl,
          'These modules need one more database step. Run hims.sql in Supabase > SQL Editor, then press Refresh Data.',
          'تحتاج هذه الوحدات إلى خطوة إضافية في قاعدة البيانات. شغّل ملف hims.sql في Supabase > SQL Editor ثم اضغط تحديث البيانات.'
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Generic list + add/edit/delete panel
// ============================================================================

const BED_STATUS = {
  available: { en: 'Available', ar: 'متاح', tone: 'green' },
  occupied: { en: 'Occupied', ar: 'مشغول', tone: 'blue' },
  maintenance: { en: 'Maintenance', ar: 'صيانة', tone: 'slate' }
};
const INVOICE_STATUS = {
  unpaid: { en: 'Unpaid', ar: 'غير مدفوع', tone: 'red' },
  partial: { en: 'Partly paid', ar: 'مدفوع جزئياً', tone: 'amber' },
  paid: { en: 'Paid', ar: 'مدفوع', tone: 'green' }
};
const LAB_STATUS = {
  ordered: { en: 'Ordered', ar: 'مطلوب', tone: 'amber' },
  in_progress: { en: 'In progress', ar: 'قيد التحليل', tone: 'blue' },
  ready: { en: 'Ready', ar: 'جاهز', tone: 'green' }
};
const statusOptions = (m) => Object.keys(m).map((v) => ({ v, en: m[v].en, ar: m[v].ar }));

const CFG = {
  patients: {
    table: 'patients',
    titleEn: 'Patients', titleAr: 'المرضى',
    addEn: 'Add patient', addAr: 'إضافة مريض',
    fields: [
      { k: 'name', en: 'Full name', ar: 'الاسم الكامل', req: true },
      { k: 'mobile', en: 'Mobile (+966...)', ar: 'الجوال', ltr: true },
      { k: 'age', en: 'Age', ar: 'العمر' },
      { k: 'gender', en: 'Gender', ar: 'الجنس', type: 'select', options: [{ v: 'Male', en: 'Male', ar: 'ذكر' }, { v: 'Female', en: 'Female', ar: 'أنثى' }] },
      { k: 'notes', en: 'Notes', ar: 'ملاحظات', type: 'textarea' }
    ],
    cols: [
      { k: 'name', en: 'Name', ar: 'الاسم' },
      { k: 'mobile', en: 'Mobile', ar: 'الجوال' },
      { k: 'age', en: 'Age', ar: 'العمر' },
      { k: 'gender', en: 'Gender', ar: 'الجنس' }
    ],
    search: ['name', 'mobile']
  },
  wards: {
    table: 'wards',
    titleEn: 'Wards', titleAr: 'الأجنحة',
    addEn: 'Add ward', addAr: 'إضافة جناح',
    fields: [
      { k: 'name', en: 'Ward name', ar: 'اسم الجناح', req: true },
      { k: 'kind', en: 'Type', ar: 'النوع' }
    ],
    cols: [
      { k: 'name', en: 'Ward', ar: 'الجناح' },
      { k: 'kind', en: 'Type', ar: 'النوع' }
    ],
    search: ['name', 'kind']
  },
  beds: {
    table: 'beds',
    titleEn: 'Beds', titleAr: 'الأسرّة',
    addEn: 'Add bed', addAr: 'إضافة سرير',
    fields: [
      { k: 'ward_id', en: 'Ward', ar: 'الجناح', type: 'ref', ref: 'wards', label: 'name', req: true },
      { k: 'label', en: 'Bed label (e.g. Bed 7)', ar: 'اسم السرير', req: true },
      { k: 'status', en: 'Status', ar: 'الحالة', type: 'select', options: statusOptions(BED_STATUS), def: 'available', req: true },
      { k: 'patient_name', en: 'Patient (if occupied)', ar: 'المريض (إن كان مشغولاً)' }
    ],
    cols: [
      { k: 'ward_id', en: 'Ward', ar: 'الجناح', kind: 'ref', ref: 'wards', label: 'name' },
      { k: 'label', en: 'Bed', ar: 'السرير' },
      { k: 'status', en: 'Status', ar: 'الحالة', kind: 'status', map: BED_STATUS },
      { k: 'patient_name', en: 'Patient', ar: 'المريض' }
    ],
    search: ['label', 'patient_name']
  },
  invoices: {
    table: 'invoices',
    titleEn: 'Invoices', titleAr: 'الفواتير',
    addEn: 'New invoice', addAr: 'فاتورة جديدة',
    fields: [
      { k: 'patient_name', en: 'Patient name', ar: 'اسم المريض', req: true },
      { k: 'mobile', en: 'Mobile', ar: 'الجوال', ltr: true },
      { k: 'description', en: 'What it is for', ar: 'البيان', type: 'textarea' },
      { k: 'amount', en: 'Amount (SAR)', ar: 'المبلغ (ريال)', type: 'number', req: true, def: 0 },
      { k: 'paid', en: 'Paid so far (SAR)', ar: 'المدفوع (ريال)', type: 'number', def: 0 },
      { k: 'method', en: 'Payment method', ar: 'طريقة الدفع', type: 'select', options: [{ v: 'Cash', en: 'Cash', ar: 'نقداً' }, { v: 'Card', en: 'Card', ar: 'بطاقة' }, { v: 'Transfer', en: 'Bank transfer', ar: 'تحويل بنكي' }, { v: 'Insurance', en: 'Insurance', ar: 'تأمين' }] },
      { k: 'issued_on', en: 'Date', ar: 'التاريخ', type: 'date' },
      { k: 'number', en: 'Invoice number (leave empty for automatic)', ar: 'رقم الفاتورة (اتركه فارغاً للتوليد التلقائي)', ltr: true }
    ],
    cols: [
      { k: 'number', en: 'No.', ar: 'الرقم' },
      { k: 'patient_name', en: 'Patient', ar: 'المريض' },
      { k: 'amount', en: 'Amount', ar: 'المبلغ', kind: 'money' },
      { k: 'paid', en: 'Paid', ar: 'المدفوع', kind: 'money' },
      { k: 'status', en: 'Status', ar: 'الحالة', kind: 'status', map: INVOICE_STATUS },
      { k: 'issued_on', en: 'Date', ar: 'التاريخ' }
    ],
    search: ['number', 'patient_name', 'mobile', 'description'],
    derive: (p) => {
      const amount = Number(p.amount) || 0;
      const paid = Number(p.paid) || 0;
      return {
        status: paid >= amount && amount > 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
        number: p.number || `INV-${ymd().replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
        issued_on: p.issued_on || ymd()
      };
    }
  },
  inventory: {
    table: 'inventory_items',
    titleEn: 'Items', titleAr: 'الأصناف',
    addEn: 'Add item', addAr: 'إضافة صنف',
    fields: [
      { k: 'name', en: 'Name', ar: 'الاسم', req: true },
      { k: 'unit', en: 'Unit (tablets, boxes...)', ar: 'الوحدة' },
      { k: 'stock', en: 'In stock', ar: 'الكمية الحالية', type: 'number', req: true, def: 0 },
      { k: 'reorder_level', en: 'Reorder when below', ar: 'حد إعادة الطلب', type: 'number', def: 0 },
      { k: 'price', en: 'Price (SAR)', ar: 'السعر (ريال)', type: 'number' },
      { k: 'expiry', en: 'Expiry date', ar: 'تاريخ الانتهاء', type: 'date' }
    ],
    cols: [
      { k: 'name', en: 'Name', ar: 'الاسم' },
      { k: 'stock', en: 'In stock', ar: 'الكمية' },
      { k: 'unit', en: 'Unit', ar: 'الوحدة' },
      { k: 'reorder_level', en: 'Reorder at', ar: 'حد الطلب' },
      { k: 'price', en: 'Price', ar: 'السعر', kind: 'money' },
      { k: 'expiry', en: 'Expiry', ar: 'الانتهاء' }
    ],
    search: ['name', 'unit']
  },
  lab: {
    table: 'lab_reports',
    titleEn: 'Lab reports', titleAr: 'تقارير المختبر',
    addEn: 'Add lab report', addAr: 'إضافة تقرير',
    fields: [
      { k: 'patient_name', en: 'Patient name', ar: 'اسم المريض', req: true },
      { k: 'mobile', en: 'Mobile', ar: 'الجوال', ltr: true },
      { k: 'test_name', en: 'Test', ar: 'الفحص', req: true },
      { k: 'result_summary', en: 'Result summary', ar: 'ملخص النتيجة', type: 'textarea' },
      { k: 'status', en: 'Status', ar: 'الحالة', type: 'select', options: statusOptions(LAB_STATUS), def: 'ordered', req: true },
      { k: 'ordered_on', en: 'Date ordered', ar: 'تاريخ الطلب', type: 'date' }
    ],
    cols: [
      { k: 'patient_name', en: 'Patient', ar: 'المريض' },
      { k: 'test_name', en: 'Test', ar: 'الفحص' },
      { k: 'status', en: 'Status', ar: 'الحالة', kind: 'status', map: LAB_STATUS },
      { k: 'ordered_on', en: 'Date', ar: 'التاريخ' }
    ],
    search: ['patient_name', 'mobile', 'test_name']
  }
};

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white';

function CrudPanel({ cfg, rows, refs = {}, isRtl, showToast, reload, hidden = {}, flag = null, top = null, note = null, extraButtons = null }) {
  const makeBlank = () => {
    const o = {};
    cfg.fields.forEach((f) => {
      o[f.k] = f.def !== undefined ? f.def : '';
    });
    return o;
  };
  const [form, setForm] = useState(makeBlank);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setForm(makeBlank());
    setEditingId(null);
    setShowForm(true);
  };
  const openEdit = (row) => {
    const o = {};
    cfg.fields.forEach((f) => {
      o[f.k] = row[f.k] === null || row[f.k] === undefined ? '' : row[f.k];
    });
    setForm(o);
    setEditingId(row.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const close = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    const payload = {};
    for (const f of cfg.fields) {
      let v = form[f.k];
      if (f.type === 'number') {
        v = v === '' || v === null || v === undefined ? (f.req ? 0 : null) : Number(v);
      } else if (typeof v === 'string') {
        v = v.trim();
        if (v === '') v = null;
      }
      if (f.req && (v === null || v === '')) {
        showToast(tx(isRtl, `Please fill in: ${f.en}`, `يرجى تعبئة: ${f.ar}`), 'error');
        return;
      }
      payload[f.k] = v;
    }
    if (cfg.derive) Object.assign(payload, cfg.derive(payload));

    setBusy(true);
    const res = editingId
      ? await supabase.from(cfg.table).update({ ...payload, is_sample: false }).eq('id', editingId)
      : await supabase.from(cfg.table).insert({ ...hidden, ...payload });
    setBusy(false);
    if (res.error) {
      showToast(dbError(res.error, isRtl), 'error');
      return;
    }
    await reload();
    showToast(tx(isRtl, 'Saved', 'تم الحفظ'));
    close();
  };

  const remove = async (row) => {
    if (!window.confirm(tx(isRtl, 'Delete this record?', 'حذف هذا السجل؟'))) return;
    const { error } = await supabase.from(cfg.table).delete().eq('id', row.id);
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return;
    }
    await reload();
    showToast(tx(isRtl, 'Deleted', 'تم الحذف'));
  };

  const filtered = rows.filter((r) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return (cfg.search || []).some((k) => String(r[k] ?? '').toLowerCase().includes(s));
  });

  const cell = (row, c) => {
    const v = row[c.k];
    if (c.kind === 'status') {
      const s = c.map[v];
      return s ? <Chip tone={s.tone}>{tx(isRtl, s.en, s.ar)}</Chip> : String(v ?? '—');
    }
    if (c.kind === 'money') return v === null || v === undefined ? '—' : money(v);
    if (c.kind === 'ref') {
      const r = (refs[c.ref] || []).find((x) => x.id === v);
      return r ? r[c.label] : '—';
    }
    return v === null || v === undefined || v === '' ? '—' : String(v);
  };

  return (
    <div className="space-y-5">
      {top}
      <Card
        title={tx(isRtl, cfg.titleEn, cfg.titleAr)}
        right={
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {extraButtons}
            <button
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>{tx(isRtl, cfg.addEn, cfg.addAr)}</span>
            </button>
          </div>
        }
      >
        {note && <p className="text-xs text-slate-500 mb-4">{note}</p>}

        {showForm && (
          <form onSubmit={save} className="mb-5 p-4 rounded-2xl bg-[#F5F9FA] border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[#123B50]">
                {editingId ? tx(isRtl, 'Edit record', 'تعديل السجل') : tx(isRtl, cfg.addEn, cfg.addAr)}
              </div>
              <button type="button" onClick={close} className="p-1 rounded-lg text-slate-500 hover:bg-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cfg.fields.map((f) => (
                <div key={f.k} className={f.type === 'textarea' ? 'sm:col-span-2' : ''}>
                  <label className="block text-xs font-semibold text-[#123B50] mb-1">
                    {tx(isRtl, f.en, f.ar)}{f.req ? ' *' : ''}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea rows={3} value={form[f.k]} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} className={inputCls} />
                  ) : f.type === 'select' ? (
                    <select value={form[f.k]} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} className={inputCls}>
                      <option value="">{tx(isRtl, '— choose —', '— اختر —')}</option>
                      {f.options.map((o) => (
                        <option key={o.v} value={o.v}>{tx(isRtl, o.en, o.ar)}</option>
                      ))}
                    </select>
                  ) : f.type === 'ref' ? (
                    <select value={form[f.k]} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} className={inputCls}>
                      <option value="">{tx(isRtl, '— choose —', '— اختر —')}</option>
                      {(refs[f.ref] || []).map((o) => (
                        <option key={o.id} value={o.id}>{o[f.label]}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                      step={f.type === 'number' ? 'any' : undefined}
                      dir={f.ltr || f.type === 'number' || f.type === 'date' ? 'ltr' : undefined}
                      value={form[f.k]}
                      onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}
                      className={inputCls}
                    />
                  )}
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-[#123B50] text-white text-xs font-semibold disabled:opacity-50"
            >
              {busy ? '...' : tx(isRtl, 'Save', 'حفظ')}
            </button>
          </form>
        )}

        <div className="mb-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tx(isRtl, 'Search this list...', 'ابحث في القائمة...')}
            className={`${inputCls} sm:max-w-xs`}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyNote text={tx(isRtl, 'Nothing here yet.', 'لا توجد سجلات بعد.')} />
        ) : (
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="text-xs text-slate-500 text-start">
                  {cfg.cols.map((c) => (
                    <th key={c.k} className="px-2 py-2 font-semibold text-start">{tx(isRtl, c.en, c.ar)}</th>
                  ))}
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100 align-middle">
                    {cfg.cols.map((c, i) => (
                      <td key={c.k} className="px-2 py-2.5 text-[#243746]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{cell(row, c)}</span>
                          {i === 0 && row.is_sample && <Chip tone="slate">{tx(isRtl, 'Demo', 'تجريبي')}</Chip>}
                          {i === 0 && flag && flag(row).map((f, j) => (
                            <Chip key={j} tone={f.tone}>{tx(isRtl, f.en, f.ar)}</Chip>
                          ))}
                        </div>
                      </td>
                    ))}
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(row)} className="p-2 rounded-lg text-[#087F8C] hover:bg-[#087F8C]/10" title={tx(isRtl, 'Edit', 'تعديل')}>
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => remove(row)} className="p-2 rounded-lg text-red-600 hover:bg-red-50" title={tx(isRtl, 'Delete', 'حذف')}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================================================
// Panels built on the generic list
// ============================================================================

export function PatientsPanel({ db, hims, isRtl, showToast, reloadHims }) {
  const [busy, setBusy] = useState(false);

  const importFromBookings = async () => {
    const have = new Set(hims.patients.map((p) => (p.mobile || '').replace(/\s/g, '')));
    const seen = new Set();
    const fresh = [];
    db.appointments.filter((a) => !a.isSample).forEach((a) => {
      const key = (a.mobile || '').replace(/\s/g, '');
      if (!key || have.has(key) || seen.has(key)) return;
      seen.add(key);
      fresh.push({ name: a.patientName, mobile: a.mobile, age: a.age || null });
    });
    if (fresh.length === 0) {
      showToast(tx(isRtl, 'All booked patients are already in the list.', 'جميع المرضى المحجوزين موجودون في القائمة.'));
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('patients').insert(fresh);
    setBusy(false);
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return;
    }
    await reloadHims();
    showToast(tx(isRtl, `${fresh.length} patients added from bookings`, `تمت إضافة ${fresh.length} مريض من الحجوزات`));
  };

  return (
    <CrudPanel
      cfg={CFG.patients}
      rows={hims.patients}
      isRtl={isRtl}
      showToast={showToast}
      reload={reloadHims}
      extraButtons={
        <button
          onClick={importFromBookings}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-[#123B50] disabled:opacity-50"
        >
          <Users className="w-4 h-4" />
          <span>{tx(isRtl, 'Import from bookings', 'استيراد من الحجوزات')}</span>
        </button>
      }
    />
  );
}

const BED_ORDER = ['available', 'occupied', 'maintenance'];

export function BedsPanel({ hims, isRtl, showToast, reloadHims }) {
  const total = hims.beds.length;
  const occupied = hims.beds.filter((b) => b.status === 'occupied').length;
  const available = hims.beds.filter((b) => b.status === 'available').length;
  const maint = total - occupied - available;
  const pct = total ? Math.round((occupied / total) * 100) : 0;

  const cycle = async (bed) => {
    const next = BED_ORDER[(BED_ORDER.indexOf(bed.status) + 1) % BED_ORDER.length];
    const { error } = await supabase
      .from('beds')
      .update({ status: next, patient_name: next === 'occupied' ? bed.patient_name : null, is_sample: false })
      .eq('id', bed.id);
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return;
    }
    await reloadHims();
  };

  const tone = { available: 'bg-emerald-100 text-emerald-800 border-emerald-200', occupied: 'bg-blue-100 text-blue-800 border-blue-200', maintenance: 'bg-slate-200 text-slate-600 border-slate-300' };

  const top = (
    <Card title={tx(isRtl, 'Bed map', 'خريطة الأسرّة')}>
      {total === 0 ? (
        <EmptyNote text={tx(isRtl, 'No beds yet. Add wards and beds below.', 'لا توجد أسرّة بعد. أضف الأجنحة والأسرّة أدناه.')} />
      ) : (
        <div className="space-y-5">
          <Donut
            center={`${pct}%`}
            sub={tx(isRtl, 'occupied', 'مشغول')}
            segments={[
              { label: tx(isRtl, 'Occupied', 'مشغول'), value: occupied, color: '#3B82F6' },
              { label: tx(isRtl, 'Available', 'متاح'), value: available, color: '#10B981' },
              { label: tx(isRtl, 'Maintenance', 'صيانة'), value: maint, color: '#94A3B8' }
            ]}
          />
          <p className="text-xs text-slate-500">
            {tx(isRtl, 'Tap a bed to change it: available, occupied, maintenance.', 'اضغط على السرير لتغيير حالته: متاح، مشغول، صيانة.')}
          </p>
          {hims.wards.map((w) => {
            const beds = hims.beds.filter((b) => b.ward_id === w.id);
            if (beds.length === 0) return null;
            const occ = beds.filter((b) => b.status === 'occupied').length;
            return (
              <div key={w.id}>
                <div className="text-sm font-bold text-[#123B50] mb-2">
                  {w.name} <span className="font-normal text-slate-500 text-xs">({occ}/{beds.length})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {beds.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => cycle(b)}
                      title={b.patient_name || ''}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${tone[b.status]}`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  return (
    <div className="space-y-6">
      <CrudPanel cfg={CFG.beds} rows={hims.beds} refs={{ wards: hims.wards }} isRtl={isRtl} showToast={showToast} reload={reloadHims} top={top} />
      <CrudPanel cfg={CFG.wards} rows={hims.wards} isRtl={isRtl} showToast={showToast} reload={reloadHims} />
    </div>
  );
}

export function BillingPanel({ hims, isRtl, showToast, reloadHims }) {
  const billed = hims.invoices.reduce((a, i) => a + Number(i.amount || 0), 0);
  const paid = hims.invoices.reduce((a, i) => a + Number(i.paid || 0), 0);
  const top = (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[
        { l: tx(isRtl, 'Total billed', 'إجمالي الفواتير'), v: money(billed), c: 'text-[#123B50]' },
        { l: tx(isRtl, 'Collected', 'المحصّل'), v: money(paid), c: 'text-emerald-600' },
        { l: tx(isRtl, 'Still to collect', 'المتبقي للتحصيل'), v: money(Math.max(0, billed - paid)), c: 'text-amber-600' }
      ].map((s, i) => (
        <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs text-slate-500">{s.l}</div>
          <div className={`text-2xl font-bold mt-1 ${s.c}`}>{s.v}</div>
        </div>
      ))}
    </div>
  );
  return (
    <CrudPanel
      cfg={CFG.invoices}
      rows={hims.invoices}
      isRtl={isRtl}
      showToast={showToast}
      reload={reloadHims}
      top={top}
      note={tx(
        isRtl,
        'These are internal receipts for tracking. Official tax invoices in Saudi Arabia have their own rules (ZATCA); check them with the clinic accountant.',
        'هذه إيصالات داخلية للمتابعة. للفواتير الضريبية الرسمية في السعودية قواعدها الخاصة (هيئة الزكاة والضريبة والجمارك)، راجعها مع محاسب العيادة.'
      )}
    />
  );
}

const stockFlags = (r) => {
  const out = [];
  if (Number(r.stock) <= Number(r.reorder_level || 0)) out.push({ tone: 'amber', en: 'Low stock', ar: 'مخزون منخفض' });
  if (r.expiry) {
    const days = Math.round((new Date(r.expiry) - new Date(ymd())) / 86400000);
    if (days < 0) out.push({ tone: 'red', en: 'Expired', ar: 'منتهي' });
    else if (days <= 90) out.push({ tone: 'red', en: 'Expires soon', ar: 'ينتهي قريباً' });
  }
  return out;
};

export function PharmacyPanel({ hims, isRtl, showToast, reloadHims }) {
  const cfg = { ...CFG.inventory, titleEn: 'Pharmacy stock', titleAr: 'مخزون الصيدلية', addEn: 'Add medicine', addAr: 'إضافة دواء' };
  return (
    <CrudPanel
      cfg={cfg}
      rows={hims.inventory.filter((r) => r.kind === 'medicine')}
      hidden={{ kind: 'medicine' }}
      flag={stockFlags}
      isRtl={isRtl}
      showToast={showToast}
      reload={reloadHims}
    />
  );
}

export function InventoryPanel({ hims, isRtl, showToast, reloadHims }) {
  const cfg = { ...CFG.inventory, titleEn: 'Clinic supplies', titleAr: 'مستلزمات العيادة', addEn: 'Add supply', addAr: 'إضافة مستلزم' };
  return (
    <CrudPanel
      cfg={cfg}
      rows={hims.inventory.filter((r) => r.kind === 'supply')}
      hidden={{ kind: 'supply' }}
      flag={stockFlags}
      isRtl={isRtl}
      showToast={showToast}
      reload={reloadHims}
    />
  );
}

export function LabPanel({ hims, isRtl, showToast, reloadHims }) {
  return (
    <CrudPanel
      cfg={CFG.lab}
      rows={hims.labReports}
      isRtl={isRtl}
      showToast={showToast}
      reload={reloadHims}
      note={tx(
        isRtl,
        'Short text summaries only, no files. Before storing real patient results here, check the Saudi PDPL rules for health data and where this database is hosted.',
        'ملخصات نصية قصيرة فقط بدون ملفات. قبل تخزين نتائج مرضى حقيقية هنا، تحقق من أحكام نظام حماية البيانات الشخصية السعودي للبيانات الصحية ومكان استضافة قاعدة البيانات.'
      )}
    />
  );
}

// ============================================================================
// Dashboard
// ============================================================================

export function HimsDashboard({ db, hims, isRtl, go, role, reloadAll, showToast }) {
  const today = ymd();
  const live = db.appointments.filter((a) => a.status !== 'cancelled');
  const todays = db.appointments.filter((a) => a.date === today);

  const patientKeys = new Set([
    ...hims.patients.map((p) => (p.mobile || p.name || '').replace(/\s/g, '')),
    ...db.appointments.map((a) => (a.mobile || a.patientName || '').replace(/\s/g, ''))
  ]);
  patientKeys.delete('');

  const bedsTotal = hims.beds.length;
  const bedsFree = hims.beds.filter((b) => b.status === 'available').length;
  const bedsOcc = hims.beds.filter((b) => b.status === 'occupied').length;
  const bedsMaint = bedsTotal - bedsFree - bedsOcc;

  const month = today.slice(0, 7);
  const collected = hims.invoices.filter((i) => (i.issued_on || '').startsWith(month)).reduce((a, i) => a + Number(i.paid || 0), 0);
  const lowStock = hims.inventory.filter((r) => Number(r.stock) <= Number(r.reorder_level || 0)).length;
  const pending = db.appointments.filter((a) => a.status === 'pending').length;
  const unread = db.messages.filter((m) => m.status === 'unread').length;

  const byService = {};
  live.forEach((a) => {
    byService[a.serviceId] = (byService[a.serviceId] || 0) + 1;
  });
  const deptRows = Object.keys(byService)
    .map((id) => {
      const s = db.services.find((x) => x.id === id);
      return { label: s ? tx(isRtl, s.titleEn, s.titleAr) : tx(isRtl, 'Other', 'أخرى'), value: byService[id] };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const trend = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const d = addDays(new Date(), -n);
    const key = ymd(d);
    return {
      label: d.toLocaleDateString(isRtl ? 'ar-SA' : 'en-US', { weekday: 'short' }),
      value: live.filter((a) => a.date === key).length
    };
  });

  const cnt = (list) => todays.filter((a) => list.includes(a.status)).length;
  const statusSegments = [
    { label: tx(isRtl, 'Completed', 'مكتمل'), value: cnt(['completed']), color: APPT_STATUS.completed.color },
    { label: tx(isRtl, 'Scheduled', 'مجدول'), value: cnt(['pending', 'confirmed']), color: APPT_STATUS.confirmed.color },
    { label: tx(isRtl, 'In Progress', 'قيد الكشف'), value: cnt(['in_progress']), color: APPT_STATUS.in_progress.color },
    { label: tx(isRtl, 'Cancelled', 'ملغي'), value: cnt(['cancelled']), color: APPT_STATUS.cancelled.color }
  ];

  const hasDemo =
    db.appointments.some((a) => a.isSample) ||
    [hims.patients, hims.wards, hims.beds, hims.invoices, hims.inventory, hims.labReports].some((l) => l.some((r) => r.is_sample));

  const clearDemo = async () => {
    if (!window.confirm(tx(isRtl, 'Remove all demo data (demo bookings, patients, beds, invoices, stock, lab reports)? Your own records stay.', 'حذف كل البيانات التجريبية (حجوزات ومرضى وأسرّة وفواتير ومخزون وتقارير تجريبية)؟ سجلاتك الخاصة تبقى.'))) return;
    const { error } = await supabase.rpc('clear_sample_data');
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return;
    }
    await reloadAll();
    showToast(tx(isRtl, 'Demo data removed', 'تم حذف البيانات التجريبية'));
  };

  const stat = (label, value, extra, color) => (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="flex items-end gap-2 mt-1">
        <div className={`text-3xl font-bold ${color}`}>{value}</div>
        {extra && <div className="text-sm text-slate-500 mb-1">{extra}</div>}
      </div>
    </div>
  );

  const quick = [
    { id: 'patients', icon: UserPlus, en: 'Add Patient', ar: 'إضافة مريض', cls: 'bg-violet-50 text-violet-700 border-violet-100' },
    { id: 'book', icon: CalendarCheck, en: 'Book Appointment', ar: 'حجز موعد', cls: 'bg-sky-50 text-sky-700 border-sky-100' },
    { id: 'beds', icon: Bed, en: 'Manage Beds', ar: 'إدارة الأسرّة', cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    { id: 'pharmacy', icon: Pill, en: 'Pharmacy Stock', ar: 'مخزون الصيدلية', cls: 'bg-pink-50 text-pink-700 border-pink-100' }
  ];

  return (
    <div className="space-y-6">
      {!hims.ready && <SetupNotice isRtl={isRtl} />}

      {hasDemo && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-700">
          <span>
            {tx(
              isRtl,
              'Some numbers on this dashboard come from demo data. Edit a demo record to make it yours, or remove all demo data when you are ready.',
              'بعض أرقام لوحة المعلومات من بيانات تجريبية. عدّل أي سجل تجريبي ليصبح سجلك، أو احذفها كلها عندما تكون جاهزاً.'
            )}
          </span>
          {role === 'super_admin' && (
            <button onClick={clearDemo} className="px-4 py-2 rounded-xl bg-white border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50">
              {tx(isRtl, 'Remove all demo data', 'حذف كل البيانات التجريبية')}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stat(tx(isRtl, 'Total Patients', 'إجمالي المرضى'), patientKeys.size, null, 'text-[#123B50]')}
        {stat(tx(isRtl, "Today's Appointments", 'مواعيد اليوم'), todays.length, null, 'text-[#087F8C]')}
        {stat(tx(isRtl, 'Active Doctors', 'الأطباء'), db.doctors.length, null, 'text-[#123B50]')}
        {stat(tx(isRtl, 'Available Beds', 'الأسرّة المتاحة'), bedsFree, `/ ${bedsTotal}`, 'text-emerald-600')}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stat(tx(isRtl, 'Pending Confirmation', 'بانتظار التأكيد'), pending, null, 'text-amber-600')}
        {stat(tx(isRtl, 'New Messages', 'رسائل جديدة'), unread, null, 'text-[#123B50]')}
        {stat(tx(isRtl, 'Collected This Month', 'المحصّل هذا الشهر'), money(collected), null, 'text-emerald-600')}
        {stat(tx(isRtl, 'Low-stock Items', 'أصناف منخفضة'), lowStock, null, lowStock ? 'text-red-600' : 'text-[#123B50]')}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={tx(isRtl, 'Bed Occupancy', 'إشغال الأسرّة')}>
          {bedsTotal === 0 ? (
            <EmptyNote text={tx(isRtl, 'No beds set up.', 'لم تُضف أسرّة بعد.')} />
          ) : (
            <Donut
              center={`${Math.round((bedsOcc / bedsTotal) * 100)}%`}
              segments={[
                { label: tx(isRtl, 'Occupied', 'مشغول'), value: bedsOcc, color: '#3B82F6' },
                { label: tx(isRtl, 'Available', 'متاح'), value: bedsFree, color: '#10B981' },
                { label: tx(isRtl, 'Maintenance', 'صيانة'), value: bedsMaint, color: '#94A3B8' }
              ]}
            />
          )}
        </Card>
        <Card title={tx(isRtl, 'Patients by Department', 'المرضى حسب القسم')}>
          {deptRows.length === 0 ? <EmptyNote text={tx(isRtl, 'No appointments yet.', 'لا توجد مواعيد بعد.')} /> : <HBars rows={deptRows} />}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={tx(isRtl, 'Appointments (Last 7 Days)', 'المواعيد (آخر ٧ أيام)')}>
          <AreaLine points={trend} />
        </Card>
        <Card title={tx(isRtl, 'Appointment Status', 'حالة المواعيد')}>
          <Donut center={todays.length} sub={tx(isRtl, 'Today', 'اليوم')} segments={statusSegments} />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title={tx(isRtl, "Today's Appointments", 'مواعيد اليوم')}
          right={
            <button onClick={() => go('appointments')} className="text-xs font-semibold text-[#087F8C] hover:underline">
              {tx(isRtl, 'View All →', 'عرض الكل ←')}
            </button>
          }
        >
          {todays.length === 0 ? (
            <EmptyNote text={tx(isRtl, 'No appointments today.', 'لا توجد مواعيد اليوم.')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="text-xs text-slate-500">
                    {[tx(isRtl, 'Patient', 'المريض'), tx(isRtl, 'Doctor', 'الطبيب'), tx(isRtl, 'Department', 'القسم'), tx(isRtl, 'Time', 'الوقت'), tx(isRtl, 'Status', 'الحالة')].map((h) => (
                      <th key={h} className="px-2 py-2 font-semibold text-start">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...todays].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot)).slice(0, 8).map((a) => {
                    const d = db.doctors.find((x) => x.id === a.doctorId);
                    const s = db.services.find((x) => x.id === a.serviceId);
                    return (
                      <tr key={a.id} className="border-t border-slate-100">
                        <td className="px-2 py-2.5 font-medium text-[#123B50]">{a.patientName}</td>
                        <td className="px-2 py-2.5">{d ? tx(isRtl, d.nameEn, d.nameAr) : '—'}</td>
                        <td className="px-2 py-2.5">{s ? tx(isRtl, s.titleEn, s.titleAr) : '—'}</td>
                        <td className="px-2 py-2.5" dir="ltr">{a.timeSlot}</td>
                        <td className="px-2 py-2.5"><StatusChip status={a.status} isRtl={isRtl} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={tx(isRtl, 'Quick Actions', 'إجراءات سريعة')}>
          <div className="grid grid-cols-2 gap-3">
            {quick.map((q) => {
              const Icon = q.icon;
              return (
                <button
                  key={q.id}
                  onClick={() => go(q.id)}
                  className={`rounded-2xl border p-4 flex flex-col items-center justify-center gap-2 text-center text-xs font-semibold hover:shadow-md transition ${q.cls}`}
                >
                  <Icon className="w-6 h-6" />
                  <span>{tx(isRtl, q.en, q.ar)}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// Top bar: search + notification bell
// ============================================================================

const SEEN_KEY = 'hims_last_seen';
const readSeen = () => {
  try {
    const v = window.localStorage.getItem(SEEN_KEY);
    if (v) return v;
  } catch (e) {
    /* storage can be blocked */
  }
  return new Date().toISOString();
};

export function HimsTopBar({ db, hims, isRtl, go }) {
  const [q, setQ] = useState('');
  const [openSearch, setOpenSearch] = useState(false);
  const [openBell, setOpenBell] = useState(false);
  const [seen, setSeen] = useState(readSeen);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(SEEN_KEY)) window.localStorage.setItem(SEEN_KEY, seen);
    } catch (e) {
      /* ignore */
    }
  }, []);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const has = (...vals) => vals.some((v) => String(v || '').toLowerCase().includes(s));
    const out = [];
    db.appointments.forEach((a) => {
      if (has(a.patientName, a.mobile, a.reference)) out.push({ tab: 'appointments', kind: tx(isRtl, 'Appointment', 'موعد'), title: a.patientName, sub: `${a.date} ${a.timeSlot} · ${a.reference}` });
    });
    hims.patients.forEach((p) => {
      if (has(p.name, p.mobile)) out.push({ tab: 'patients', kind: tx(isRtl, 'Patient', 'مريض'), title: p.name, sub: p.mobile || '' });
    });
    db.doctors.forEach((d) => {
      if (has(d.nameEn, d.nameAr)) out.push({ tab: 'doctors', kind: tx(isRtl, 'Doctor', 'طبيب'), title: tx(isRtl, d.nameEn, d.nameAr), sub: d.qualificationsEn || '' });
    });
    hims.invoices.forEach((i) => {
      if (has(i.number, i.patient_name)) out.push({ tab: 'billing', kind: tx(isRtl, 'Invoice', 'فاتورة'), title: i.patient_name, sub: i.number || '' });
    });
    hims.labReports.forEach((l) => {
      if (has(l.patient_name, l.test_name)) out.push({ tab: 'lab', kind: tx(isRtl, 'Lab', 'مختبر'), title: l.patient_name, sub: l.test_name });
    });
    return out.slice(0, 8);
  }, [q, db, hims, isRtl]);

  const fresh = useMemo(() => {
    const since = new Date(seen);
    const items = [];
    db.appointments.forEach((a) => {
      if (!a.isSample && new Date(a.createdAt) > since) items.push({ tab: 'appointments', at: a.createdAt, title: tx(isRtl, `New booking: ${a.patientName}`, `حجز جديد: ${a.patientName}`), sub: `${a.date} ${a.timeSlot}` });
    });
    db.messages.forEach((m) => {
      if (new Date(m.createdAt) > since) items.push({ tab: 'messages', at: m.createdAt, title: tx(isRtl, `New message: ${m.name}`, `رسالة جديدة: ${m.name}`), sub: m.subject });
    });
    return items.sort((a, b) => new Date(b.at) - new Date(a.at));
  }, [db, seen, isRtl]);

  const markSeen = () => {
    const now = new Date().toISOString();
    setSeen(now);
    try {
      window.localStorage.setItem(SEEN_KEY, now);
    } catch (e) {
      /* ignore */
    }
    setOpenBell(false);
  };

  return (
    <div className="flex items-center gap-3 relative z-20">
      <div className="relative flex-1">
        <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 text-slate-400" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpenSearch(true);
          }}
          onFocus={() => setOpenSearch(true)}
          onBlur={() => setTimeout(() => setOpenSearch(false), 150)}
          placeholder={tx(isRtl, 'Search patient, doctor, or appointment...', 'ابحث عن مريض أو طبيب أو موعد...')}
          className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
        />
        {openSearch && q.trim().length >= 2 && (
          <div className="absolute top-full mt-2 w-full bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
            {results.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">{tx(isRtl, 'No results.', 'لا توجد نتائج.')}</div>
            ) : (
              results.map((r, i) => (
                <button
                  key={i}
                  onMouseDown={() => {
                    go(r.tab);
                    setQ('');
                  }}
                  className="w-full text-start px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3 border-b border-slate-100 last:border-0"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-[#123B50] truncate">{r.title}</span>
                    <span className="block text-xs text-slate-500 truncate">{r.sub}</span>
                  </span>
                  <Chip tone="teal">{r.kind}</Chip>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="relative">
        <button
          onClick={() => setOpenBell(!openBell)}
          className="relative p-2.5 rounded-xl border border-slate-200 bg-white text-[#123B50] hover:bg-slate-50"
          title={tx(isRtl, 'Notifications', 'الإشعارات')}
        >
          <Bell className="w-5 h-5" />
          {fresh.length > 0 && (
            <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
              {fresh.length > 9 ? '9+' : fresh.length}
            </span>
          )}
        </button>
        {openBell && (
          <div className="absolute top-full mt-2 end-0 w-72 bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
            {fresh.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">{tx(isRtl, 'Nothing new.', 'لا جديد.')}</div>
            ) : (
              <>
                {fresh.slice(0, 6).map((n, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      go(n.tab);
                      setOpenBell(false);
                    }}
                    className="w-full text-start px-4 py-2.5 hover:bg-slate-50 border-b border-slate-100"
                  >
                    <span className="block text-sm font-semibold text-[#123B50] truncate">{n.title}</span>
                    <span className="block text-xs text-slate-500 truncate">{n.sub}</span>
                  </button>
                ))}
                <button onClick={markSeen} className="w-full px-4 py-2.5 text-xs font-semibold text-[#087F8C] hover:bg-slate-50">
                  {tx(isRtl, 'Mark all as seen', 'تحديد الكل كمقروء')}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Reception booking desk
// ============================================================================

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function BookingDesk({ db, hims, isRtl, showToast, reloadAll }) {
  const [serviceId, setServiceId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(ymd());
  const [slot, setSlot] = useState('');
  const [booked, setBooked] = useState([]);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [age, setAge] = useState('');
  const [reason, setReason] = useState('');
  const [lang, setLang] = useState('ar');
  const [consent, setConsent] = useState(false);
  const [confirmNow, setConfirmNow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');

  const doctors = db.doctors.filter((d) => d.specialtyId === serviceId);
  const doctor = db.doctors.find((d) => d.id === doctorId);
  const dayName = DAY[new Date(`${date}T00:00:00`).getDay()];
  const sits = doctor ? doctor.scheduleDays.includes(dayName) : false;

  useEffect(() => {
    let cancelled = false;
    if (!doctorId) {
      setBooked([]);
      return undefined;
    }
    getBookedSlots(doctorId, date).then((s) => {
      if (!cancelled) setBooked(s);
    });
    return () => { cancelled = true; };
  }, [doctorId, date, done]);

  useEffect(() => {
    setSlot('');
  }, [doctorId, date]);

  const reset = () => {
    setServiceId(''); setDoctorId(''); setSlot(''); setName(''); setMobile('');
    setAge(''); setReason(''); setConsent(false); setDone('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!doctor || !slot || name.trim().length < 2 || mobile.trim().length < 9) {
      showToast(tx(isRtl, 'Choose a doctor, a time, and enter the patient name and mobile.', 'اختر الطبيب والوقت وأدخل اسم المريض والجوال.'), 'error');
      return;
    }
    if (!consent) {
      showToast(tx(isRtl, 'Please confirm the patient agreed to the privacy terms.', 'يرجى تأكيد موافقة المريض على سياسة الخصوصية.'), 'error');
      return;
    }
    setBusy(true);
    try {
      const ref = await bookAppointment({
        serviceId, doctorId, date, timeSlot: slot,
        patientName: name.trim(), mobile: mobile.trim(), email: '', age: age.trim(),
        preferredLang: lang, reason: reason.trim(), consent: true
      });
      if (confirmNow) await supabase.from('appointments').update({ status: 'confirmed' }).eq('reference', ref);
      const key = mobile.replace(/\s/g, '');
      if (!hims.patients.some((p) => (p.mobile || '').replace(/\s/g, '') === key)) {
        await supabase.from('patients').insert({ name: name.trim(), mobile: mobile.trim(), age: age.trim() || null });
      }
      await reloadAll();
      setDone(ref);
      showToast(tx(isRtl, 'Appointment booked', 'تم حجز الموعد'));
    } catch (err) {
      const m = String((err && err.message) || '');
      showToast(
        m.includes('slot_taken')
          ? tx(isRtl, 'That time was just taken. Choose another.', 'تم حجز هذا الوقت للتو. اختر وقتاً آخر.')
          : dbError(err, isRtl),
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Card title={tx(isRtl, 'Booked', 'تم الحجز')}>
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            <span>{tx(isRtl, 'Appointment saved.', 'تم حفظ الموعد.')}</span>
          </div>
          <div className="text-sm">
            {tx(isRtl, 'Reference:', 'الرقم المرجعي:')} <span dir="ltr" className="font-mono font-bold">{done}</span>
          </div>
          <button onClick={reset} className="px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold">
            {tx(isRtl, 'Book another', 'حجز موعد آخر')}
          </button>
        </div>
      </Card>
    );
  }

  const slots = doctor && sits ? doctor.timeSlots : [];

  return (
    <Card title={tx(isRtl, 'Book an Appointment for a Patient', 'حجز موعد لمريض')}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Service', 'الخدمة')} *</label>
            <select value={serviceId} onChange={(e) => { setServiceId(e.target.value); setDoctorId(''); }} className={inputCls}>
              <option value="">{tx(isRtl, '— choose —', '— اختر —')}</option>
              {db.services.map((s) => <option key={s.id} value={s.id}>{tx(isRtl, s.titleEn, s.titleAr)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Doctor', 'الطبيب')} *</label>
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputCls} disabled={!serviceId}>
              <option value="">{tx(isRtl, '— choose —', '— اختر —')}</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{tx(isRtl, d.nameEn, d.nameAr)}</option>)}
            </select>
            {serviceId && doctors.length === 0 && (
              <p className="text-xs text-amber-700 mt-1">{tx(isRtl, 'No doctor is linked to this service yet.', 'لا يوجد طبيب مرتبط بهذه الخدمة بعد.')}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Date', 'التاريخ')} *</label>
            <input type="date" dir="ltr" min={ymd()} value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
        </div>

        {doctor && (
          <div>
            <div className="text-xs font-semibold text-[#123B50] mb-2">{tx(isRtl, 'Time', 'الوقت')} *</div>
            {!sits ? (
              <p className="text-xs text-amber-700">
                {tx(isRtl, `This doctor does not sit on ${dayName}. Sitting days: `, `هذا الطبيب لا يداوم يوم ${dayName}. أيام الدوام: `)}
                {doctor.scheduleDays.join(', ')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {slots.map((s) => {
                  const taken = booked.includes(s);
                  return (
                    <button
                      type="button"
                      key={s}
                      disabled={taken}
                      onClick={() => setSlot(s)}
                      dir="ltr"
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold ${
                        taken ? 'bg-slate-100 text-slate-400 line-through cursor-not-allowed'
                        : slot === s ? 'bg-[#087F8C] text-white border-[#087F8C]'
                        : 'bg-white text-[#123B50] border-slate-300 hover:border-[#087F8C]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Patient name', 'اسم المريض')} *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Mobile', 'الجوال')} *</label>
            <input dir="ltr" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+966..." className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Age', 'العمر')}</label>
            <input value={age} onChange={(e) => setAge(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Patient language', 'لغة المريض')}</label>
            <select value={lang} onChange={(e) => setLang(e.target.value)} className={inputCls}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Reason for visit', 'سبب الزيارة')}</label>
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm text-[#123B50]">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#087F8C]" />
          <span>{tx(isRtl, 'The patient agreed to the clinic privacy terms (PDPL) for this booking.', 'وافق المريض على سياسة الخصوصية للعيادة (PDPL) لهذا الحجز.')}</span>
        </label>
        <label className="flex items-center gap-2 text-sm text-[#123B50]">
          <input type="checkbox" checked={confirmNow} onChange={(e) => setConfirmNow(e.target.checked)} className="w-4 h-4 accent-[#087F8C]" />
          <span>{tx(isRtl, 'Mark as confirmed now', 'تأكيد الموعد الآن')}</span>
        </label>

        <button type="submit" disabled={busy} className="px-6 py-3 rounded-xl bg-[#087F8C] hover:bg-[#066873] text-white text-sm font-semibold disabled:opacity-50">
          {busy ? '...' : tx(isRtl, 'Book appointment', 'حجز الموعد')}
        </button>
      </form>
    </Card>
  );
}

// ============================================================================
// Staff management (super admin)
// ============================================================================

const ROLE_INFO = {
  super_admin: { en: 'Super Admin', ar: 'مدير عام', dEn: 'Everything', dAr: 'كل شيء' },
  receptionist: { en: 'Receptionist', ar: 'موظف استقبال', dEn: 'Bookings, patients, beds, billing, pharmacy, lab, messages', dAr: 'الحجوزات والمرضى والأسرّة والفواتير والصيدلية والمختبر والرسائل' },
  content_editor: { en: 'Content Editor', ar: 'محرر محتوى', dEn: 'Website content and photos only', dAr: 'محتوى الموقع والصور فقط' }
};

export function StaffPanel({ isRtl, showToast, myId }) {
  const [list, setList] = useState(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('receptionist');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await supabase.rpc('list_staff');
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      setList([]);
      return;
    }
    setList(data || []);
  };
  useEffect(() => { load(); }, []);

  const grant = async (e, mail, r) => {
    if (e) e.preventDefault();
    setBusy(true);
    const { error } = await supabase.rpc('grant_staff', { p_email: mail, p_role: r });
    setBusy(false);
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return false;
    }
    showToast(tx(isRtl, 'Saved', 'تم الحفظ'));
    await load();
    return true;
  };

  const add = async (e) => {
    const ok = await grant(e, email.trim(), role);
    if (ok) setEmail('');
  };

  const remove = async (row) => {
    if (!window.confirm(tx(isRtl, `Remove HIMS access for ${row.email}?`, `إزالة صلاحية ${row.email}؟`))) return;
    const { error } = await supabase.rpc('revoke_staff', { p_user: row.user_id });
    if (error) {
      showToast(dbError(error, isRtl), 'error');
      return;
    }
    showToast(tx(isRtl, 'Access removed', 'تمت إزالة الصلاحية'));
    await load();
  };

  return (
    <div className="space-y-6">
      <Card title={tx(isRtl, 'Give a person HIMS access', 'منح صلاحية دخول لشخص')}>
        <ol className="text-xs text-slate-600 space-y-1 mb-4 list-decimal ps-5">
          <li>{tx(isRtl, 'In Supabase, open Authentication > Users > Add user, and create the login (email and password, tick Auto Confirm User).', 'في Supabase افتح Authentication > Users > Add user وأنشئ الحساب (بريد وكلمة مرور، مع تفعيل Auto Confirm User).')}</li>
          <li>{tx(isRtl, 'Come back here, type the same email, choose a role and press Add.', 'ارجع هنا، اكتب نفس البريد، اختر الدور واضغط إضافة.')}</li>
        </ol>
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-[#123B50] mb-1">Email</label>
            <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'Role', 'الدور')}</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
              {Object.keys(ROLE_INFO).map((k) => <option key={k} value={k}>{tx(isRtl, ROLE_INFO[k].en, ROLE_INFO[k].ar)}</option>)}
            </select>
          </div>
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-[#087F8C] text-white text-xs font-semibold disabled:opacity-50">
            {tx(isRtl, 'Add', 'إضافة')}
          </button>
        </form>
      </Card>

      <Card title={tx(isRtl, 'Current staff', 'الموظفون الحاليون')}>
        {list === null ? (
          <EmptyNote text="..." />
        ) : list.length === 0 ? (
          <EmptyNote text={tx(isRtl, 'No staff found. If this looks wrong, run hims.sql in Supabase.', 'لا يوجد موظفون. إن بدا هذا خطأً فشغّل hims.sql في Supabase.')} />
        ) : (
          <div className="space-y-3">
            {list.map((s) => (
              <div key={s.user_id} className="p-3.5 rounded-xl bg-[#F5F9FA] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#123B50]" dir="ltr">
                    {s.email}{s.user_id === myId ? ` (${tx(isRtl, 'you', 'أنت')})` : ''}
                  </div>
                  <div className="text-xs text-slate-500">{tx(isRtl, ROLE_INFO[s.role]?.dEn, ROLE_INFO[s.role]?.dAr)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={s.role}
                    disabled={s.user_id === myId || busy}
                    onChange={(e) => grant(null, s.email, e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white disabled:opacity-50"
                  >
                    {Object.keys(ROLE_INFO).map((k) => <option key={k} value={k}>{tx(isRtl, ROLE_INFO[k].en, ROLE_INFO[k].ar)}</option>)}
                  </select>
                  {s.user_id !== myId && (
                    <button onClick={() => remove(s)} className="p-2 rounded-lg text-red-600 hover:bg-red-50" title={tx(isRtl, 'Remove access', 'إزالة الصلاحية')}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================================================
// Reports
// ============================================================================

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function ReportsPanel({ db, hims, isRtl }) {
  const [from, setFrom] = useState(ymd(addDays(new Date(), -29)));
  const [to, setTo] = useState(ymd());

  const apts = db.appointments.filter((a) => a.date >= from && a.date <= to);
  const invs = hims.invoices.filter((i) => (i.issued_on || '') >= from && (i.issued_on || '') <= to);
  const billed = invs.reduce((a, i) => a + Number(i.amount || 0), 0);
  const paid = invs.reduce((a, i) => a + Number(i.paid || 0), 0);

  const group = (keyFn, labelFn) => {
    const m = {};
    apts.filter((a) => a.status !== 'cancelled').forEach((a) => {
      const k = keyFn(a);
      m[k] = (m[k] || 0) + 1;
    });
    return Object.keys(m).map((k) => ({ label: labelFn(k), value: m[k] })).sort((a, b) => b.value - a.value);
  };
  const byService = group((a) => a.serviceId, (id) => { const s = db.services.find((x) => x.id === id); return s ? tx(isRtl, s.titleEn, s.titleAr) : '—'; });
  const byDoctor = group((a) => a.doctorId, (id) => { const d = db.doctors.find((x) => x.id === id); return d ? tx(isRtl, d.nameEn, d.nameAr) : '—'; });

  const download = () => {
    const head = ['Reference', 'Patient', 'Mobile', 'Service', 'Doctor', 'Date', 'Time', 'Status'];
    const lines = apts.map((a) => {
      const s = db.services.find((x) => x.id === a.serviceId);
      const d = db.doctors.find((x) => x.id === a.doctorId);
      return [a.reference, a.patientName, a.mobile, s ? s.titleEn : '', d ? d.nameEn : '', a.date, a.timeSlot, a.status].map(csvCell).join(',');
    });
    const csv = `﻿${[head.join(','), ...lines].join('\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `nabd-taiba-report-${from}-to-${to}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const c = (st) => apts.filter((a) => a.status === st).length;

  return (
    <div className="space-y-6">
      <Card
        title={tx(isRtl, 'Reports', 'التقارير')}
        right={
          <button onClick={download} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#123B50] text-white text-xs font-semibold">
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        }
      >
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'From', 'من')}</label>
            <input type="date" dir="ltr" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#123B50] mb-1">{tx(isRtl, 'To', 'إلى')}</label>
            <input type="date" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: tx(isRtl, 'Appointments', 'المواعيد'), v: apts.length },
          { l: tx(isRtl, 'Completed', 'المكتملة'), v: c('completed') },
          { l: tx(isRtl, 'Cancelled', 'الملغاة'), v: c('cancelled') },
          { l: tx(isRtl, 'Collected', 'المحصّل'), v: money(paid) }
        ].map((s, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="text-xs text-slate-500">{s.l}</div>
            <div className="text-2xl font-bold mt-1 text-[#123B50]">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={tx(isRtl, 'By service', 'حسب الخدمة')}>
          {byService.length === 0 ? <EmptyNote text={tx(isRtl, 'No data for these dates.', 'لا بيانات لهذه التواريخ.')} /> : <HBars rows={byService.slice(0, 8)} />}
        </Card>
        <Card title={tx(isRtl, 'By doctor', 'حسب الطبيب')}>
          {byDoctor.length === 0 ? <EmptyNote text={tx(isRtl, 'No data for these dates.', 'لا بيانات لهذه التواريخ.')} /> : <HBars rows={byDoctor.slice(0, 8)} />}
        </Card>
      </div>

      <Card title={tx(isRtl, 'Money', 'الإيرادات')}>
        <div className="text-sm text-slate-700 space-y-1">
          <div>{tx(isRtl, 'Billed:', 'المفوتر:')} <strong>{money(billed)}</strong></div>
          <div>{tx(isRtl, 'Collected:', 'المحصّل:')} <strong>{money(paid)}</strong></div>
          <div>{tx(isRtl, 'Still to collect:', 'المتبقي:')} <strong>{money(Math.max(0, billed - paid))}</strong></div>
        </div>
      </Card>
    </div>
  );
}
