const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzH8NoaWtCMVLLOX8rn8rVyVGoN6CqCxHqFL17PzPx7l05wTUcvs61jhfMkjloazJlUsw/exec';

async function sendToSheet(sheetName, data) {
  const url = `${GOOGLE_SCRIPT_URL}?sheet=${sheetName}`;
  
  console.log('Sending to Google Sheets:', { sheetName, data, url });
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      mode: 'no-cors', 
      cache: 'no-cache',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    console.log('Request sent, response status:', response.status);
    console.log('Data sent to Google Sheets successfully');
    return true; 
  } catch (error) {
    console.error('Error sending to Google Sheets:', error);
    console.error('URL:', url);
    console.error('Data:', data);
    return false;
  }
}

// =========================================
//  اختبار الاتصال بـ Google Sheets
// =========================================
async function testGoogleSheetsConnection() {
  console.log('Testing Google Sheets connection...');
  
  const testData = {
    'اسم_المريض': 'اختبار',
    'هاتف_المريض': '123456789',
    'تاريخ_التسجيل': new Date().toLocaleString('ar-DZ')
  };
  
  try {
    const result = await sendToSheet('Test', testData);
    console.log('Test result:', result);
    alert('نتيجة الاختبار: ' + (result ? 'نجح' : 'فشل'));
  } catch (error) {
    console.error('Test error:', error);
    alert('خطأ في الاختبار: ' + error.message);
  }
}

// =========================================
//  تأكيد الحجز
// =========================================
async function confirmBooking() {
  const doc = appState.doctor;
  if (!doc || !appState.selectedDate || !appState.selectedTime) {
    alert('⚠️ الرجاء إكمال جميع خطوات الحجز');
    return;
  }

  const dateStr = appState.selectedDate.toLocaleDateString('ar-DZ', { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  });

  // ── 1. بيانات الحجز ──────────────────────
  const code = 'BK' + Date.now().toString().slice(-6);
  const bookingData = {
    'رمز_التأكيد':   code,
    'اسم_المريض':   getValue('patientName'),
    'هاتف_المريض':  getValue('patientPhone'),
    'عمر_المريض':   getValue('patientAge'),
    'جنس_المريض':   getValue('patientGender'),
    'التخصص':       appState.specialty,
    'اسم_الطبيب':   doc.name,
    'عنوان_العيادة': doc.location,
    'تاريخ_الموعد': dateStr,
    'وقت_الموعد':   appState.selectedTime,
    'رقم_الدور':    doc.queue + 1,
    'وقت_الانتظار': (doc.queue * doc.duration) + ' دقيقة',
    'سبب_الزيارة':  getValue('patientReason'),
    'تاريخ_التسجيل': new Date().toLocaleString('ar-DZ'),
  };

  // ── 2. حفظ محلي في sessionStorage (احتياطي) ──
  const allBookings = JSON.parse(sessionStorage.getItem('bookings') || '[]');
  allBookings.push(bookingData);
  sessionStorage.setItem('bookings', JSON.stringify(allBookings));

  // ── 3. إرسال إلى Google Sheets ──────────────
  const success = await sendToSheet('Patients', bookingData);
  
  if (!success) {
    alert('⚠️ حدث خطأ أثناء حفظ الحجز. الرجاء المحاولة مرة أخرى.');
    return;
  }

  // ── 4. عرض شاشة النجاح ─────────────────────
  document.getElementById('confirmCode').textContent = code;
  document.getElementById('successDetails').innerHTML = [
    summaryRow('👨‍⚕️', 'الطبيب',  doc.name),
    summaryRow('📅', 'الموعد',  dateStr + ' الساعة ' + appState.selectedTime),
    summaryRow('📍', 'المكان',  doc.location),
    summaryRow('🔢', 'الدور',   `${doc.queue + 1} — انتظار ${doc.queue * doc.duration} دق`),
  ].join('');

  for (let i = 1; i <= 5; i++) document.getElementById('p' + i).classList.remove('active');
  document.getElementById('pSuccess').classList.add('active');
  document.getElementById('stepsBar').style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const SPECIALTIES = [
  { value: 'طب عام',                   icon: '🩺' },
  { value: 'طب الأسنان',               icon: '🦷' },
  { value: 'طب الأطفال',               icon: '👶' },
  { value: 'طب القلب',                 icon: '❤️' },
  { value: 'طب العيون',                icon: '👁️' },
  { value: 'الجراحة العامة',           icon: '🔬' },
  { value: 'طب النساء والتوليد',       icon: '🤱' },
  { value: 'طب الجلدية',               icon: '✨' },
  { value: 'طب العظام',               icon: '🦴' },
  { value: 'الأنف والأذن والحنجرة',   icon: '👂' },
  { value: 'طب الأعصاب',              icon: '🧠' },
  { value: 'طب التغذية',              icon: '🥗' },
];

const DOCTORS = {
  'طب عام': [
    { name: 'د. أحمد بن خليفة',    location: 'شارع الاستقلال، الشلف',       rating: 4.8, reviews: 124, duration: 15, queue: 4,  lat: 36.1647, lng: 1.3317 },
    { name: 'د. فاطمة الزهراء كريم', location: 'مستشفى بوضياف، الشلف',        rating: 4.6, reviews: 89,  duration: 20, queue: 11, lat: 36.1703, lng: 1.3368 },
    { name: 'د. مراد بلعيد',        location: 'عيادة حي السلام، الشلف',       rating: 4.7, reviews: 67,  duration: 15, queue: 2,  lat: 36.1582, lng: 1.3275 },
  ],
  'طب الأسنان': [
    { name: 'د. ليلى حمداوي',      location: 'عيادة أسنان المركز، الشلف',   rating: 4.9, reviews: 210, duration: 30, queue: 3,  lat: 36.1661, lng: 1.3350 },
    { name: 'د. يوسف بن مصطفى',   location: 'عيادة الابتسامة، أم الدروع',  rating: 4.5, reviews: 88,  duration: 25, queue: 8,  lat: 36.1530, lng: 1.3120 },
  ],
  'طب الأطفال': [
    { name: 'د. نجوى بوزيدي',      location: 'مستشفى الأطفال، الشلف',       rating: 4.9, reviews: 315, duration: 20, queue: 14, lat: 36.1720, lng: 1.3400 },
    { name: 'د. عبد الرزاق تيراب', location: 'عيادة الأمومة، حي النصر',     rating: 4.7, reviews: 142, duration: 15, queue: 5,  lat: 36.1600, lng: 1.3290 },
  ],
  'طب القلب': [
    { name: 'د. سعيد حمودة',       location: 'مركز القلب، الشلف',           rating: 4.8, reviews: 98,  duration: 40, queue: 6,  lat: 36.1680, lng: 1.3340 },
  ],
  'طب العيون': [
    { name: 'د. طارق بن سالم',     location: 'عيادة العيون المتخصصة، الشلف', rating: 4.7, reviews: 156, duration: 20, queue: 7,  lat: 36.1640, lng: 1.3310 },
    { name: 'د. سمية دريسي',       location: 'عيادة الرؤية، الشلف',          rating: 4.8, reviews: 201, duration: 25, queue: 3,  lat: 36.1655, lng: 1.3360 },
  ],
  'الجراحة العامة': [
    { name: 'د. رياض قادة',        location: 'مستشفى بوضياف، الشلف',        rating: 4.6, reviews: 63,  duration: 30, queue: 5,  lat: 36.1703, lng: 1.3368 },
  ],
  'طب النساء والتوليد': [
    { name: 'د. آمنة بن عمر',      location: 'عيادة الأمومة والطفولة، الشلف', rating: 4.9, reviews: 280, duration: 25, queue: 8, lat: 36.1625, lng: 1.3330 },
  ],
  'طب الجلدية': [
    { name: 'د. كمال بوغنيمة',     location: 'عيادة الجلدية، الشلف',        rating: 4.5, reviews: 74,  duration: 20, queue: 4,  lat: 36.1670, lng: 1.3380 },
  ],
  'طب العظام': [
    { name: 'د. نور الدين رحماني', location: 'مركز العظام والمفاصل، الشلف', rating: 4.7, reviews: 108, duration: 30, queue: 6,  lat: 36.1590, lng: 1.3260 },
  ],
  'الأنف والأذن والحنجرة': [
    { name: 'د. منى بلخير',        location: 'عيادة التخصصات، الشلف',       rating: 4.6, reviews: 55,  duration: 20, queue: 3,  lat: 36.1645, lng: 1.3300 },
  ],
  'طب الأعصاب': [
    { name: 'د. عمر سلطاني',       location: 'مستشفى الصحة النفسية، الشلف', rating: 4.5, reviews: 43,  duration: 45, queue: 2,  lat: 36.1560, lng: 1.3200 },
  ],
  'طب التغذية': [
    { name: 'د. إيمان حجاج',       location: 'عيادة التغذية والرشاقة، الشلف', rating: 4.8, reviews: 132, duration: 30, queue: 1, lat: 36.1635, lng: 1.3355 },
  ],
};

const TIME_SLOTS = [
  { time: '08:00', busy: false }, { time: '08:30', busy: true  },
  { time: '09:00', busy: false }, { time: '09:30', busy: false },
  { time: '10:00', busy: true  }, { time: '10:30', busy: false },
  { time: '11:00', busy: false }, { time: '11:30', busy: false },
  { time: '14:00', busy: false }, { time: '14:30', busy: false },
  { time: '15:00', busy: true  }, { time: '15:30', busy: false },
  { time: '16:00', busy: false }, { time: '16:30', busy: false },
];

const ARABIC_MONTHS = ['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const ARABIC_DAYS   = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DOC_ICONS     = ['👨‍⚕️', '👩‍⚕️', '🧑‍⚕️'];


// =========================================
//  الحالة العامة للتطبيق
// =========================================
let appState = {
  specialty:    null,
  doctor:       null,
  selectedDate: null,
  selectedTime: null,
  calYear:      new Date().getFullYear(),
  calMonth:     new Date().getMonth(),
  currentPanel: 1,
};

let leafletMap    = null;
let queueInterval = null;

// =========================================
//  التابات الرئيسية (مرضى / طبيب)
// =========================================
function switchMainTab(tab, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');

  const isDoctor = tab === 'doctor';
  document.getElementById('doctorCTA').style.display  = isDoctor ? 'block' : 'none';
  document.getElementById('stepsBar').style.display   = isDoctor ? 'none'  : '';

  ['p1','p2','p3','p4','p5','pSuccess'].forEach(id => {
    document.getElementById(id).style.display = isDoctor ? 'none' : '';
    if (!isDoctor && id === 'p' + appState.currentPanel) {
      document.getElementById(id).classList.add('active');
    }
  });
}

// =========================================
//  التنقل بين خطوات الحجز
// =========================================
function goToStep(step) {
  document.getElementById('p' + appState.currentPanel).classList.remove('active');
  document.getElementById('p' + step).classList.add('active');
  updateStepsBar(step);
  appState.currentPanel = step;
  if (step === 3) renderCalendar();
  if (step === 5) renderSummary();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateStepsBar(activeStep) {
  for (let i = 1; i <= 5; i++) {
    const el = document.getElementById('step' + i);
    el.classList.remove('active', 'done');
    if (i < activeStep)      el.classList.add('done');
    else if (i === activeStep) el.classList.add('active');
    if (i < 5) {
      document.getElementById('line' + i).classList.toggle('done', i < activeStep);
    }
  }
}

// =========================================
//  التخصصات
// =========================================
function renderSpecialties() {
  document.getElementById('specialtyGrid').innerHTML = SPECIALTIES.map(s =>
    `<div class="specialty-card" data-value="${s.value}" onclick="selectSpecialty(this)">
       <div class="specialty-icon">${s.icon}</div>
       <div class="specialty-name">${s.value}</div>
     </div>`
  ).join('');
}

function selectSpecialty(el) {
  document.querySelectorAll('.specialty-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  appState.specialty = el.dataset.value;
  appState.doctor = null;
  document.getElementById('btnStep1').disabled = false;
  renderDoctors();
}

// =========================================
//  الأطباء
// =========================================
function queueColor(q) { return q <= 3 ? 'color-green' : q <= 8 ? 'color-orange' : 'color-red'; }
function queueLabel(q) { return q <= 3 ? '✅ قليل' : q <= 8 ? '⚠️ متوسط' : '🔴 كثير'; }

function renderDoctors() {
  const list = DOCTORS[appState.specialty] || [];
  document.getElementById('doctorGrid').innerHTML = list.map((d, i) =>
    `<div class="doctor-card" onclick="selectDoctor(this, ${i})">
       <div class="doctor-card-top">
         <div class="doctor-avatar">${DOC_ICONS[i % DOC_ICONS.length]}</div>
         <div>
           <div class="doctor-name">${d.name}</div>
           <div class="doctor-spec">${appState.specialty}</div>
           <div class="doctor-location">📍 ${d.location}</div>
         </div>
       </div>
       <div class="doctor-footer">
         <div class="doc-stat"><b class="color-blue">${d.duration} دق</b>مدة الاستشارة</div>
         <div class="doc-stat"><b class="${queueColor(d.queue)}">${d.queue}</b>في الدور</div>
         <div class="doc-stat"><b>${d.queue * d.duration}</b>دق انتظار</div>
       </div>
     </div>`
  ).join('');
  document.getElementById('doctorMap').style.display = 'none';
}

function selectDoctor(el, index) {
  document.querySelectorAll('.doctor-card').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  appState.doctor = DOCTORS[appState.specialty][index];
  document.getElementById('btnStep2').disabled = false;
  showDoctorOnMap(appState.doctor);
}

// =========================================
//  الخريطة
// =========================================
function showDoctorOnMap(doc) {
  const mapEl = document.getElementById('doctorMap');
  mapEl.style.display = 'block';

  setTimeout(() => {
    if (leafletMap) { leafletMap.remove(); leafletMap = null; }
    leafletMap = L.map('doctorMap').setView([doc.lat, doc.lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(leafletMap);

    const icon = L.divIcon({
      html: `<div style="background:#0a6c4d;color:#fff;border-radius:50%;width:40px;height:40px;
                         display:flex;align-items:center;justify-content:center;font-size:20px;
                         border:3px solid #fff;box-shadow:0 3px 12px rgba(0,0,0,.3)">🏥</div>`,
      iconSize: [40, 40], iconAnchor: [20, 20], className: ''
    });

    L.marker([doc.lat, doc.lng], { icon })
      .addTo(leafletMap)
      .bindPopup(`<b>${doc.name}</b><br><small>${doc.location}</small>`)
      .openPopup();

    mapEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 100);
}

// =========================================
//  التقويم
// =========================================
function renderCalendar() {
  const { calYear: year, calMonth: month } = appState;
  document.getElementById('calendarTitle').textContent = `${ARABIC_MONTHS[month]} ${year}`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let html = ARABIC_DAYS.map(d => `<div class="cal-day-name">${d.slice(0, 3)}</div>`).join('');

  const firstDay = new Date(year, month, 1).getDay();
  for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;

  const totalDays = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= totalDays; day++) {
    const date   = new Date(year, month, day);
    const isPast = date < today;
    const isToday = date.getTime() === today.getTime();
    const isSelected = appState.selectedDate && appState.selectedDate.getTime() === date.getTime();

    let cls = 'cal-day';
    if (isPast)       cls += ' past';
    else if (isToday) cls += ' today';
    if (isSelected)   cls += ' selected';

    const click = isPast ? '' : `onclick="selectDate(${year}, ${month}, ${day})"`;
    html += `<div class="${cls}" ${click}>${day}</div>`;
  }

  document.getElementById('calendarGrid').innerHTML = html;
  renderTimeSlots();
}

function changeMonth(direction) {
  appState.calMonth += direction;
  if (appState.calMonth > 11) { appState.calMonth = 0; appState.calYear++; }
  if (appState.calMonth < 0)  { appState.calMonth = 11; appState.calYear--; }
  renderCalendar();
}

function selectDate(year, month, day) {
  appState.selectedDate = new Date(year, month, day);
  appState.selectedTime = null;
  document.getElementById('btnStep3').disabled = true;
  document.getElementById('queueTracker').style.display = 'none';
  renderCalendar();
}

// =========================================
//  أوقات المواعيد
// =========================================
function renderTimeSlots() {
  const container = document.getElementById('timeSlots');
  if (!appState.selectedDate) {
    container.innerHTML = '<p style="color:var(--muted);font-size:12px">اختر تاريخاً أولاً</p>';
    return;
  }
  container.innerHTML = TIME_SLOTS.map(slot => {
    const cls = 'time-slot' +
      (slot.busy ? ' busy' : '') +
      (appState.selectedTime === slot.time ? ' active' : '');
    const click = slot.busy ? '' : `onclick="selectTime('${slot.time}')"`;
    return `<div class="${cls}" ${click}>${slot.time}${slot.busy ? '<br><small>محجوز</small>' : ''}</div>`;
  }).join('');
}

function selectTime(time) {
  appState.selectedTime = time;
  document.getElementById('btnStep3').disabled = false;
  renderTimeSlots();
  showQueueTracker();
}

// =========================================
//  متابعة الدور
// =========================================
function showQueueTracker() {
  const doc = appState.doctor;
  if (!doc) return;

  const tracker = document.getElementById('queueTracker');
  tracker.style.display = 'block';

  const currentTurn = Math.max(1, Math.floor(Math.random() * Math.max(1, doc.queue - 1)));
  const myTurn = doc.queue + 1;
  const waitMinutes = (myTurn - currentTurn) * doc.duration;

  document.getElementById('queueCurrent').textContent = currentTurn;
  document.getElementById('queueMine').textContent    = myTurn;
  document.getElementById('queueWait').textContent    = waitMinutes + ' دق';

  // تحديث تلقائي كل 7 ثوانٍ
  if (queueInterval) clearInterval(queueInterval);
  let cur = currentTurn;
  queueInterval = setInterval(() => {
    if (cur < myTurn - 1) {
      cur++;
      const el = document.getElementById('queueCurrent');
      if (!el) { clearInterval(queueInterval); return; }
      el.textContent = cur;
      document.getElementById('queueWait').textContent = ((myTurn - cur) * doc.duration) + ' دق';
    }
  }, 7000);

  tracker.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// =========================================
//  نموذج البيانات الشخصية
// =========================================
function validatePatientForm() {
  const name  = getValue('patientName');
  const phone = getValue('patientPhone');
  const age   = getValue('patientAge');
  document.getElementById('btnStep4').disabled = !(name && phone && age);
}

// =========================================
//  ملخص الحجز
// =========================================
function renderSummary() {
  const doc = appState.doctor;
  const dateStr = appState.selectedDate
    ? appState.selectedDate.toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  const name   = getValue('patientName');
  const phone  = getValue('patientPhone');
  const age    = getValue('patientAge');
  const gender = getValue('patientGender');
  const reason = getValue('patientReason');

  document.getElementById('summaryBody').innerHTML = [
    summaryRow('🏥', 'التخصص',       appState.specialty),
    summaryRow('👨‍⚕️', 'الطبيب',       doc.name),
    summaryRow('📍', 'العيادة',       doc.location),
    summaryRow('📅', 'التاريخ',       dateStr),
    summaryRow('🕐', 'الوقت',        appState.selectedTime),
    summaryRow('⏱', 'مدة الاستشارة', doc.duration + ' دقيقة'),
    summaryRow('🔢', 'رقمك في الدور', `${doc.queue + 1} — انتظار ${doc.queue * doc.duration} دقيقة`),
    summaryRow('👤', 'المريض',        name + (gender ? ' — ' + gender : '') + (age ? ' — ' + age + ' سنة' : '')),
    summaryRow('📱', 'الهاتف',        phone),
    reason ? summaryRow('📝', 'سبب الزيارة', reason) : '',
  ].join('');
}

function summaryRow(icon, key, value) {
  return `<div class="summary-row">
    <div class="summary-icon">${icon}</div>
    <div><div class="summary-key">${key}</div><div class="summary-val">${value}</div></div>
  </div>`;
}

//  إعادة تعيين كل شيء
// =========================================
function resetApp() {
  if (queueInterval) clearInterval(queueInterval);
  if (leafletMap)    { leafletMap.remove(); leafletMap = null; }

  appState = {
    specialty: null, doctor: null,
    selectedDate: null, selectedTime: null,
    calYear: new Date().getFullYear(), calMonth: new Date().getMonth(),
    currentPanel: 1,
  };

  document.getElementById('pSuccess').classList.remove('active');
  document.getElementById('p1').classList.add('active');
  document.getElementById('stepsBar').style.display = '';
  document.querySelectorAll('.specialty-card').forEach(c => c.classList.remove('active'));
  document.getElementById('btnStep1').disabled = true;
  document.getElementById('queueTracker').style.display = 'none';
  document.getElementById('doctorMap').style.display    = 'none';
  ['patientName','patientPhone','patientAge','patientReason'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('patientGender').value = '';
  updateStepsBar(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =========================================
//  نافذة تسجيل الطبيب
// =========================================
let regCurrentStep = 1;

function openRegModal() {
  regCurrentStep = 1;
  showRegPanel(1);
  document.getElementById('regSuccess').style.display = 'none';
  document.getElementById('regModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeRegModal() {
  document.getElementById('regModal').classList.remove('open');
  document.body.style.overflow = '';
}

function closeRegModalOnBg(event) {
  if (event.target === document.getElementById('regModal')) closeRegModal();
}

function showRegPanel(step) {
  document.querySelectorAll('.reg-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('regPanel' + step).classList.add('active');
  regCurrentStep = step;
  updateRegSteps(step);
  document.querySelector('.modal').scrollTo({ top: 0, behavior: 'smooth' });
}

function updateRegSteps(activeStep) {
  const labels = ['١', '٢', '٣'];
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById('regStep' + i);
    el.classList.remove('active', 'done');
    if (i < activeStep)       el.classList.add('done');
    else if (i === activeStep) el.classList.add('active');
    el.querySelector('.reg-step-circle').textContent = i < activeStep ? '✓' : labels[i - 1];
  }
}

function regNext(step) {
  if (step === 1) {
    if (!getValue('rFirstName') || !getValue('rLastName') || !getValue('rGender') || !getValue('rPhone') || !getValue('rPassword')) {
      return alert('⚠️ الرجاء تعبئة جميع الحقول المطلوبة (*)');
    }
    if (getValue('rPassword').length < 8) return alert('⚠️ كلمة المرور يجب أن تكون ٨ أحرف على الأقل');
    if (getValue('rPassword') !== getValue('rPassword2')) return alert('⚠️ كلمتا المرور غير متطابقتين');
  }
  if (step === 2) {
    if (!getValue('rClinic') || !getValue('rSpec') || !getValue('rAddress')) {
      return alert('⚠️ الرجاء تعبئة اسم العيادة والتخصص والعنوان');
    }
  }
  showRegPanel(step + 1);
}

function regBack(step) { showRegPanel(step - 1); }

async function regSubmit() {
  const days = [...document.querySelectorAll('.day-input:checked')].map(c => c.value);
  if (!days.length) return alert('⚠️ يجب اختيار يوم عمل واحد على الأقل');

  // ── 1. بيانات الطبيب ──────────────────────
  const doctorData = {
    'اسم_الطبيب':    'د. ' + getValue('rFirstName') + ' ' + getValue('rLastName'),
    'الجنس':         getValue('rGender'),
    'الهاتف':        getValue('rPhone'),
    'البريد':        getValue('rEmail'),
    'التخصص':        getValue('rSpec'),
    'اسم_العيادة':   getValue('rClinic'),
    'العنوان':       getValue('rAddress'),
    'أيام_العمل':    days.join('، '),
    'ساعات_العمل':   getValue('rOpenTime') + ' — ' + getValue('rCloseTime'),
    'حالة_الطلب':   'قيد المراجعة',
    'تاريخ_التسجيل': new Date().toLocaleString('ar-DZ'),
  };

  // ── 2. إرسال إلى Google Sheets ──────────────
  const btn = document.querySelector('#regPanel3 .reg-btn-next');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ جاري الحفظ...'; }

  await sendToSheet('Doctors', doctorData);

  if (btn) { btn.disabled = false; btn.textContent = '✅ إرسال وتسجيل العيادة'; }

  // ── 3. عرض شاشة النجاح ─────────────────────
  document.getElementById('regSuccessBox').innerHTML = `
    <div><span>👨‍⚕️ الاسم</span><strong>${doctorData['اسم_الطبيب']}</strong></div>
    <div><span>🏥 العيادة</span><strong>${doctorData['اسم_العيادة']}</strong></div>
    <div><span>🩺 التخصص</span><strong>${doctorData['التخصص']}</strong></div>
    <div><span>📍 العنوان</span><strong>${doctorData['العنوان']}</strong></div>
    <div><span>📞 الهاتف</span><strong>${doctorData['الهاتف']}</strong></div>
    <div><span>📅 أيام العمل</span><strong>${doctorData['أيام_العمل']}</strong></div>
    <div><span>🕐 ساعات العمل</span><strong>${doctorData['ساعات_العمل']}</strong></div>
  `;

  document.querySelectorAll('.reg-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('regSuccess').style.display = 'block';
  for (let i = 1; i <= 3; i++) {
    document.getElementById('regStep' + i).classList.add('done');
    document.getElementById('regStep' + i).querySelector('.reg-step-circle').textContent = '✓';
  }
}

// =========================================
//  دوال مساعدة
// =========================================
function getValue(id) {
  return (document.getElementById(id) || {}).value?.trim() || '';
}

// =========================================
//  تهيئة التطبيق عند تحميل الصفحة
// =========================================
document.addEventListener('DOMContentLoaded', () => {
  renderSpecialties();
});