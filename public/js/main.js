// ─── API HELPERS ─────────────────────────────────────────────
const api = async (method, path, body) => {
  const r = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
};
const GET    = p       => api('GET',    p);
const POST   = (p, b)  => api('POST',   p, b);
const PUT    = (p, b)  => api('PUT',    p, b);
const PATCH  = (p, b)  => api('PATCH',  p, b);
const DELETE = p       => api('DELETE', p);

// ─── HELPERS ─────────────────────────────────────────────────
const $  = id => document.getElementById(id);
const fmt = n  => (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const age = d  => d ? Math.floor((Date.now() - new Date(d)) / 31557600000) + ' yrs' : '—';
const today = () => new Date().toISOString().split('T')[0];

const statusBadge = s => {
  const m = {
    Active:'bg', Confirmed:'bg', Completed:'bg', Available:'bg', 'On Duty':'bg', Paid:'bg', Stable:'bg',
    Pending:'ba', Processing:'ba', 'In Consultation':'ba', 'Partially Paid':'ba', Scheduled:'ba', 'On Route':'ba',
    Admitted:'bb', 'On Leave':'bb', Serious:'bb',
    Cancelled:'br', Discharged:'bgr', 'Off Duty':'bgr', Critical:'br', Maintenance:'br', 'No Show':'br'
  };
  return `<span class="badge ${m[s] || 'bgr'}">${s}</span>`;
};

const av = (name, bg = 'var(--adim)', color = 'var(--accent)', size = 30) => {
  const init = (name || '?').trim().split(' ').filter(Boolean).map(w => w[0].toUpperCase()).slice(0, 2).join('');
  return `<div class="iav" style="width:${size}px;height:${size}px;min-width:${size}px;background:${bg};color:${color};font-size:${Math.round(size * .38)}px">${init}</div>`;
};

let toastTimer;
const toast = (msg, err = false) => {
  const t = $('toast'); t.textContent = msg;
  t.className = 'toast' + (err ? ' err' : ''); t.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = 'none', 3200);
};

const loading = () => `<div class="loading"><div class="spinner"></div>Loading…</div>`;

// ─── MODAL ───────────────────────────────────────────────────
function openModal(title, bodyHtml, onSave, wide = false) {
  document.querySelectorAll('.ov').forEach(e => e.remove());
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = `
    <div class="modal${wide ? ' wide' : ''}">
      <div class="mh"><span class="mt">${title}</span><button class="mx" onclick="this.closest('.ov').remove()">×</button></div>
      <div>${bodyHtml}</div>
      <div class="mf">
        <button class="btn btn-o" onclick="this.closest('.ov').remove()">Cancel</button>
        <button class="btn btn-p" id="msave">Save</button>
      </div>
    </div>`;
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  ov.querySelector('#msave').onclick = async () => {
    try { if (await onSave(ov) !== false) ov.remove(); }
    catch (e) { toast(e.message, true); }
  };
}

function confirmDel(msg, cb) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="modal" style="width:360px">
    <div class="mh"><span class="mt">Confirm Delete</span><button class="mx" onclick="this.closest('.ov').remove()">×</button></div>
    <p style="color:var(--t2);font-size:13px;margin-bottom:18px">${msg}</p>
    <div class="mf"><button class="btn btn-o" onclick="this.closest('.ov').remove()">Cancel</button><button class="btn btn-d" id="cdbtn">Delete</button></div>
  </div>`;
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
  ov.querySelector('#cdbtn').onclick = () => { cb(); ov.remove(); };
}

// ─── NAV ─────────────────────────────────────────────────────
const NAV_GROUPS = [
  { g: 'Core', items: [
    { id: 'dashboard',  label: 'Dashboard',         icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>' },
    { id: 'patients',   label: 'Patients',           icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
    { id: 'doctors',    label: 'Doctors',            icon: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>' },
    { id: 'appointments', label: 'Appointments',     icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { id: 'departments', label: 'Departments',       icon: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
  ]},
  { g: 'Ward', items: [
    { id: 'rooms',      label: 'Rooms',              icon: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>' },
    { id: 'admissions', label: 'Admissions',         icon: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>' },
    { id: 'critical',   label: 'Critical Patients',  icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>' },
    { id: 'online',     label: 'Online Consult',     icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>' },
  ]},
  { g: 'Clinical', items: [
    { id: 'lab',        label: 'Laboratory',         icon: '<path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v11l-4 4a2 2 0 0 0 2.83 2.83L12 17l4.17 4.17A2 2 0 0 0 19 19l-4-4V3"/>' },
    { id: 'prescriptions', label: 'Prescriptions',  icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>' },
    { id: 'inventory',  label: 'Inventory',          icon: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>' },
    { id: 'blood',      label: 'Blood Bank',         icon: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>' },
    { id: 'staff',      label: 'Staff',              icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>' },
  ]},
  { g: 'Finance', items: [
    { id: 'billing',    label: 'Billing',            icon: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>' },
    { id: 'payments',   label: 'Payments',           icon: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
  ]},
  { g: 'Services', items: [
    { id: 'ambulance',  label: 'Ambulance',          icon: '<rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>' },
    { id: 'helpline',   label: 'Helpline',           icon: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 11.23a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.47h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l1.8-1.8a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>' },
    { id: 'reports',    label: 'Reports',            icon: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
  ]},
];

let curPage = 'dashboard';

function renderNav(stats = {}) {
  const badges = {
    appointments: stats.pendingAppts > 0 ? `<span class="nbadge">${stats.pendingAppts}</span>` : '',
    critical:     stats.criticalCount > 0 ? `<span class="nbadge r">${stats.criticalCount}</span>` : '',
    inventory:    stats.lowStock > 0 ? `<span class="nbadge r">${stats.lowStock}</span>` : '',
    online:       stats.onlineScheduled > 0 ? `<span class="nbadge a">${stats.onlineScheduled}</span>` : '',
    lab:          stats.labPending > 0 ? `<span class="nbadge">${stats.labPending}</span>` : '',
  };
  $('nav').innerHTML = NAV_GROUPS.map(g => `
    <div class="nav-g">
      <div class="nav-gl">${g.g}</div>
      ${g.items.map(it => `
        <button class="nav-btn${curPage === it.id ? ' on' : ''}" onclick="goto('${it.id}')">
          <svg viewBox="0 0 24 24">${it.icon}</svg>${it.label}${badges[it.id] || ''}
        </button>`).join('')}
    </div>`).join('');
}

function goto(p) {
  curPage = p;
  $('pg-title').textContent = NAV_GROUPS.flatMap(g => g.items).find(i => i.id === p)?.label || p;
  $('search-in').value = '';
  renderNav();
  render();
}

// ─── RENDER DISPATCHER ───────────────────────────────────────
function render() {
  const pages = {
    dashboard, patients, doctors, appointments, departments,
    rooms, admissions, critical, online, lab, prescriptions,
    inventory, blood, staff, billing, payments, ambulance, helpline, reports
  };
  (pages[curPage] || dashboard)();
}

// ─── DASHBOARD ───────────────────────────────────────────────
async function dashboard() {
  $('content').innerHTML = loading();
  const s = await GET('/stats');
  renderNav(s);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const rev = [42,58,51,67,72,88,76,95,84,110,98,125];
  const mx = Math.max(...rev);
  $('content').innerHTML = `
    <div class="pghead">
      <div><div class="pgtitle">Command Centre</div><div class="pgsub">${new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div></div>
    </div>
    ${s.criticalCount > 0 ? `<div class="alert-banner"><div class="alert-dot"></div><span style="color:var(--red);font-weight:600">${s.criticalCount} Critical Patient${s.criticalCount > 1 ? 's' : ''}</span><span style="color:var(--t2);font-size:13px">requiring immediate attention</span><button class="btn btn-d btn-sm" style="margin-left:auto" onclick="goto('critical')">View ICU</button></div>` : ''}
    <div class="statrow">
      ${[
        {l:'Total Patients',v:s.patients,s:s.admitted+' admitted',c:'g'},
        {l:'Today\'s Appts',v:s.todayAppts,s:s.pendingAppts+' pending',c:'b'},
        {l:'Available Rooms',v:s.availableRooms+'/'+s.totalRooms,s:'Across all wards',c:'p'},
        {l:'Critical Patients',v:s.criticalCount,s:'In ICU/High dependency',c:'r'},
      ].map(x=>`<div class="sc ${x.c}"><div class="sl">${x.l}</div><div class="sv">${x.v}</div><div class="ss">${x.s}</div></div>`).join('')}
    </div>
    <div class="statrow">
      ${[
        {l:'Revenue Collected',v:'₹'+Math.round(s.totalCollected/1000)+'K',s:'All time',c:'g'},
        {l:'Pending Bills',v:'₹'+Math.round(s.pendingBills/1000)+'K',s:'Awaiting payment',c:'a'},
        {l:'Online Consults',v:s.onlineScheduled,s:'Scheduled',c:'b'},
        {l:'Blood Units',v:s.bloodUnits,s:'Total in bank',c:'r'},
      ].map(x=>`<div class="sc ${x.c}"><div class="sl">${x.l}</div><div class="sv">${x.v}</div><div class="ss">${x.s}</div></div>`).join('')}
    </div>
    <div class="two-col" style="margin-bottom:14px">
      <div class="card">
        <div class="card-head"><span class="card-title">Monthly Revenue (₹000s)</span><span class="badge bg">2024</span></div>
        <div class="bars">${rev.map((v,i)=>`<div class="bar-col">
          <div class="bar-bg" style="height:80px"><div class="bar-fill" style="height:${Math.round(v/mx*100)}%"></div></div>
          <div class="bar-lbl">${months[i]}</div></div>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Quick Status</span></div>
        ${[
          {l:'Ambulances Available',v:s.ambulanceAvail,c:'var(--accent)'},
          {l:'Lab Tests Pending',v:s.labPending,c:'var(--amber)'},
          {l:'Low Stock Items',v:s.lowStock,c:'var(--red)'},
          {l:'Online Consults Scheduled',v:s.onlineScheduled,c:'var(--blue)'},
          {l:'Total Doctors',v:s.doctors,c:'var(--purple)'},
        ].map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
          <span style="font-size:13px;color:var(--t2)">${x.l}</span>
          <span style="font-size:15px;font-weight:700;color:${x.c}">${x.v}</span></div>`).join('')}
      </div>
    </div>`;
}

// ─── PATIENTS ────────────────────────────────────────────────
async function patients() {
  $('content').innerHTML = loading();
  const data = await GET('/patients');
  $('content').innerHTML = `
    <div class="pghead">
      <div><div class="pgtitle">Patient Registry</div><div class="pgsub">${data.length} patients</div></div>
      <button class="btn btn-p" onclick="addPatient()">+ Register Patient</button>
    </div>
    <div class="tw"><table>
      <thead><tr>${['#','Patient','Age/Gender','Blood','Phone','Status','Registered','Actions'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length ? data.map(p=>`<tr>
        <td style="color:var(--t3);font-size:11px">#${p.patient_id}</td>
        <td><div style="display:flex;align-items:center;gap:9px">${av(p.first_name+' '+p.last_name)}
          <div><div style="font-weight:500">${p.first_name} ${p.last_name}</div><div style="font-size:11px;color:var(--t3)">${p.email||'—'}</div></div></div></td>
        <td>${age(p.dob)} · ${p.gender}</td>
        <td><span class="badge bb">${p.blood_group}</span></td>
        <td>${p.phone}</td><td>${statusBadge(p.status)}</td><td>${p.registered_date}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-o btn-sm" onclick="editPatient(${p.patient_id})">Edit</button>
          <button class="btn btn-d btn-sm" onclick="delPatient(${p.patient_id})">Del</button>
        </div></td></tr>`).join('') : '<tr><td colspan="8" class="empty">No patients found</td></tr>'}</tbody>
    </table></div>`;
}

function patientForm(p={}) {
  return `<div class="fgrid">
    <div class="fg"><label>First Name *</label><input id="f_fn" value="${p.first_name||''}"/></div>
    <div class="fg"><label>Last Name</label><input id="f_ln" value="${p.last_name||''}"/></div>
    <div class="fg"><label>Gender *</label><select id="f_g"><option value="">—</option>${['Male','Female','Other'].map(o=>`<option${p.gender===o?' selected':''}>${o}</option>`).join('')}</select></div>
    <div class="fg"><label>Date of Birth *</label><input type="date" id="f_dob" value="${p.dob||''}"/></div>
    <div class="fg"><label>Phone *</label><input id="f_ph" value="${p.phone||''}"/></div>
    <div class="fg"><label>Email</label><input id="f_em" value="${p.email||''}"/></div>
    <div class="fg"><label>Blood Group *</label><select id="f_bl"><option value="">—</option>${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(o=>`<option${p.blood_group===o?' selected':''}>${o}</option>`).join('')}</select></div>
    <div class="fg"><label>Status</label><select id="f_st">${['Active','Admitted','Discharged'].map(o=>`<option${p.status===o?' selected':''}>${o}</option>`).join('')}</select></div>
    <div class="fg full"><label>Address</label><input id="f_addr" value="${p.address||''}"/></div>
    <div class="fg"><label>Emergency Contact Name</label><input id="f_ecn" value="${p.emergency_contact_name||''}"/></div>
    <div class="fg"><label>Emergency Contact Phone</label><input id="f_ecp" value="${p.emergency_contact_phone||''}"/></div>
    <div class="fg"><label>Insurance ID</label><input id="f_ins" value="${p.insurance_id||''}"/></div>
    <div class="fg full"><label>Notes</label><textarea id="f_notes">${p.notes||''}</textarea></div>
  </div>`;
}

async function addPatient() {
  openModal('Register Patient', patientForm(), async ov => {
    const fn=ov.querySelector('#f_fn').value.trim(), ph=ov.querySelector('#f_ph').value.trim(), bl=ov.querySelector('#f_bl').value, g=ov.querySelector('#f_g').value;
    if(!fn||!ph||!bl||!g){toast('Fill all required fields','err');return false;}
    await POST('/patients',{first_name:fn,last_name:ov.querySelector('#f_ln').value.trim(),gender:g,dob:ov.querySelector('#f_dob').value,phone:ph,email:ov.querySelector('#f_em').value.trim(),blood_group:bl,status:ov.querySelector('#f_st').value,address:ov.querySelector('#f_addr').value,emergency_contact_name:ov.querySelector('#f_ecn').value,emergency_contact_phone:ov.querySelector('#f_ecp').value,insurance_id:ov.querySelector('#f_ins').value,notes:ov.querySelector('#f_notes').value});
    toast('Patient registered'); patients();
  }, true);
}

async function editPatient(id) {
  const p = await GET('/patients/'+id);
  openModal('Edit Patient', patientForm(p), async ov => {
    await PUT('/patients/'+id,{first_name:ov.querySelector('#f_fn').value.trim(),last_name:ov.querySelector('#f_ln').value.trim(),gender:ov.querySelector('#f_g').value,dob:ov.querySelector('#f_dob').value,phone:ov.querySelector('#f_ph').value.trim(),email:ov.querySelector('#f_em').value.trim(),blood_group:ov.querySelector('#f_bl').value,status:ov.querySelector('#f_st').value,address:ov.querySelector('#f_addr').value,emergency_contact_name:ov.querySelector('#f_ecn').value,emergency_contact_phone:ov.querySelector('#f_ecp').value,insurance_id:ov.querySelector('#f_ins').value,notes:ov.querySelector('#f_notes').value});
    toast('Patient updated'); patients();
  }, true);
}

function delPatient(id) { confirmDel('Delete this patient record?', async () => { await DELETE('/patients/'+id); toast('Deleted'); patients(); }); }

// ─── DOCTORS ─────────────────────────────────────────────────
async function doctors() {
  $('content').innerHTML = loading();
  const [data, depts] = await Promise.all([GET('/doctors'), GET('/departments')]);
  $('content').innerHTML = `
    <div class="pghead">
      <div><div class="pgtitle">Medical Staff</div><div class="pgsub">${data.length} doctors · ${data.filter(d=>d.available_online).length} available online</div></div>
      <button class="btn btn-p" onclick="addDoctor()">+ Add Doctor</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px">
      ${data.map(d=>{
        const bc=d.status==='Available'?'var(--accent)':d.status==='In Consultation'?'var(--blue)':'var(--border)';
        return `<div class="card" style="border-top:2px solid ${bc}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
            <div style="display:flex;gap:10px;align-items:center">${av(d.first_name+' '+d.last_name,'var(--bdim)','var(--blue)',42)}
              <div><div style="font-weight:600;font-size:13.5px">Dr. ${d.first_name} ${d.last_name}</div>
                   <div style="font-size:11.5px;color:var(--t3)">${d.specialty}</div></div></div>
            ${statusBadge(d.status)}</div>
          <div class="sep" style="margin:10px 0"></div>
          ${[['Dept',d.dept_name||'—'],['Exp',d.experience+' yrs'],['Schedule',d.schedule||'—'],['Fee','₹'+d.consultation_fee]].map(([l,v])=>`
            <div style="display:flex;justify-content:space-between;margin-bottom:5px">
              <span style="font-size:11.5px;color:var(--t3)">${l}</span>
              <span style="font-size:11.5px;font-weight:500">${v}</span></div>`).join('')}
          ${d.available_online?'<div style="margin-top:8px"><span class="badge bg">Online Available</span></div>':''}
          <div style="display:flex;gap:6px;margin-top:12px">
            <button class="btn btn-o btn-sm" onclick="editDoctor(${d.doctor_id})">Edit</button>
            <button class="btn btn-d btn-sm" onclick="delDoctor(${d.doctor_id})">Delete</button>
          </div></div>`;
      }).join('')}
    </div>`;
  window._depts = depts;
}

function doctorForm(d={}) {
  const depts = window._depts || [];
  return `<div class="fgrid">
    <div class="fg"><label>First Name *</label><input id="d_fn" value="${d.first_name||''}"/></div>
    <div class="fg"><label>Last Name *</label><input id="d_ln" value="${d.last_name||''}"/></div>
    <div class="fg"><label>Specialty *</label><input id="d_sp" value="${d.specialty||''}"/></div>
    <div class="fg"><label>Department</label><select id="d_dep"><option value="">— None —</option>${depts.map(x=>`<option value="${x.dept_id}"${d.dept_id==x.dept_id?' selected':''}>${x.dept_name}</option>`).join('')}</select></div>
    <div class="fg"><label>Phone *</label><input id="d_ph" value="${d.phone||''}"/></div>
    <div class="fg"><label>Email</label><input id="d_em" value="${d.email||''}"/></div>
    <div class="fg"><label>Experience (years)</label><input type="number" id="d_ex" value="${d.experience||0}" min="0"/></div>
    <div class="fg"><label>License No.</label><input id="d_lic" value="${d.license_no||''}"/></div>
    <div class="fg"><label>Qualification</label><input id="d_q" value="${d.qualification||''}"/></div>
    <div class="fg"><label>Schedule</label><input id="d_sc" value="${d.schedule||'Mon-Fri'}"/></div>
    <div class="fg"><label>Consult Fee (₹)</label><input type="number" id="d_fee" value="${d.consultation_fee||500}" min="0"/></div>
    <div class="fg"><label>Status</label><select id="d_st">${['Available','In Consultation','On Leave','Off Duty'].map(o=>`<option${d.status===o?' selected':''}>${o}</option>`).join('')}</select></div>
    <div class="check-row full"><input type="checkbox" id="d_onl"${d.available_online?' checked':''}><label for="d_onl">Available for Online Consultation</label></div>
  </div>`;
}

async function addDoctor() { openModal('Add Doctor', doctorForm(), async ov => { const fn=ov.querySelector('#d_fn').value.trim(), ph=ov.querySelector('#d_ph').value.trim(); if(!fn||!ph){toast('Fill required fields','err');return false;} await POST('/doctors',{first_name:fn,last_name:ov.querySelector('#d_ln').value.trim(),specialty:ov.querySelector('#d_sp').value,dept_id:ov.querySelector('#d_dep').value||null,phone:ph,email:ov.querySelector('#d_em').value,experience:ov.querySelector('#d_ex').value,license_no:ov.querySelector('#d_lic').value,qualification:ov.querySelector('#d_q').value,schedule:ov.querySelector('#d_sc').value,status:ov.querySelector('#d_st').value,consultation_fee:ov.querySelector('#d_fee').value,available_online:ov.querySelector('#d_onl').checked}); toast('Doctor added'); doctors(); }, true); }
async function editDoctor(id) { const d=await GET('/doctors').then(l=>l.find(x=>x.doctor_id===id)); openModal('Edit Doctor', doctorForm(d), async ov => { await PUT('/doctors/'+id,{first_name:ov.querySelector('#d_fn').value.trim(),last_name:ov.querySelector('#d_ln').value.trim(),specialty:ov.querySelector('#d_sp').value,dept_id:ov.querySelector('#d_dep').value||null,phone:ov.querySelector('#d_ph').value,email:ov.querySelector('#d_em').value,experience:ov.querySelector('#d_ex').value,license_no:ov.querySelector('#d_lic').value,qualification:ov.querySelector('#d_q').value,schedule:ov.querySelector('#d_sc').value,status:ov.querySelector('#d_st').value,consultation_fee:ov.querySelector('#d_fee').value,available_online:ov.querySelector('#d_onl').checked}); toast('Updated'); doctors(); }, true); }
function delDoctor(id) { confirmDel('Delete this doctor?', async () => { await DELETE('/doctors/'+id); toast('Deleted'); doctors(); }); }

// ─── APPOINTMENTS ────────────────────────────────────────────
async function appointments() {
  $('content').innerHTML = loading();
  const [data, pts, docs, depts] = await Promise.all([GET('/appointments'), GET('/patients'), GET('/doctors'), GET('/departments')]);
  window._pts = pts; window._docs = docs; window._depts = depts;
  $('content').innerHTML = `
    <div class="pghead">
      <div><div class="pgtitle">Appointments</div><div class="pgsub">${data.length} total</div></div>
      <button class="btn btn-p" onclick="addAppt()">+ Book Appointment</button>
    </div>
    <div class="ftabs">${['All','Pending','Confirmed','Completed','Cancelled'].map(s=>`<button class="ftab${s==='All'?' on':''}" onclick="filterAppts('${s}',this)">${s}</button>`).join('')}</div>
    <div id="appt-table">${apptRows(data)}</div>`;
}

function apptRows(data) {
  return `<div class="tw"><table>
    <thead><tr>${['#','Patient','Doctor','Dept','Date','Time','Type','Status','Fee','Actions'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${data.length ? data.map(a=>`<tr>
      <td style="color:var(--t3);font-size:11px">#${a.appointment_id}</td>
      <td style="font-weight:500">${a.patient_name||'—'}</td><td>${a.doctor_name||'—'}</td><td>${a.dept_name||'—'}</td>
      <td>${a.date}</td><td>${a.time}</td><td><span class="badge bgr">${a.type}</span></td>
      <td>${statusBadge(a.status)}</td><td>₹${fmt(a.fee)}</td>
      <td><div style="display:flex;gap:4px">
        ${a.status==='Pending'?`<button class="btn btn-o btn-sm" onclick="apptStatus(${a.appointment_id},'Confirmed')">Confirm</button>`:''}
        ${a.status==='Confirmed'?`<button class="btn btn-o btn-sm" onclick="apptStatus(${a.appointment_id},'Completed')">Complete</button>`:''}
        ${(a.status==='Pending'||a.status==='Confirmed')?`<button class="btn btn-d btn-sm" onclick="apptStatus(${a.appointment_id},'Cancelled')">Cancel</button>`:''}
      </div></td></tr>`).join('') : '<tr><td colspan="10" class="empty">No appointments</td></tr>'}</tbody>
  </table></div>`;
}

async function filterAppts(status, btn) {
  document.querySelectorAll('.ftab').forEach(b=>b.classList.remove('on')); btn.classList.add('on');
  const data = await GET('/appointments'+(status!=='All'?'?status='+status:''));
  $('appt-table').innerHTML = apptRows(data);
}

async function apptStatus(id, status) { await PATCH('/appointments/'+id+'/status',{status}); toast('Status updated'); appointments(); }

function apptForm(a={}) {
  const pts=window._pts||[], docs=window._docs||[], depts=window._depts||[];
  return `<div class="fgrid">
    <div class="fg"><label>Patient *</label><select id="a_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}"${a.patient_id==p.patient_id?' selected':''}>${p.first_name} ${p.last_name}</option>`).join('')}</select></div>
    <div class="fg"><label>Doctor *</label><select id="a_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}"${a.doctor_id==d.doctor_id?' selected':''}>Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div>
    <div class="fg"><label>Department</label><select id="a_dep"><option value="">—</option>${depts.map(d=>`<option value="${d.dept_id}"${a.dept_id==d.dept_id?' selected':''}>${d.dept_name}</option>`).join('')}</select></div>
    <div class="fg"><label>Type</label><select id="a_t">${['Consultation','Follow-up','Emergency','Routine Checkup','Surgery'].map(o=>`<option${a.type===o?' selected':''}>${o}</option>`).join('')}</select></div>
    <div class="fg"><label>Date *</label><input type="date" id="a_dt" value="${a.date||today()}"/></div>
    <div class="fg"><label>Time</label><input type="time" id="a_ti" value="${a.time||'09:00'}"/></div>
    <div class="fg full"><label>Reason</label><input id="a_r" value="${a.reason||''}"/></div>
    <div class="fg"><label>Fee (₹)</label><input type="number" id="a_f" value="${a.fee||500}"/></div>
    <div class="fg"><label>Status</label><select id="a_s">${['Pending','Confirmed'].map(o=>`<option${a.status===o?' selected':''}>${o}</option>`).join('')}</select></div>
  </div>`;
}

async function addAppt() { openModal('Book Appointment', apptForm(), async ov => { const pid=ov.querySelector('#a_p').value, did=ov.querySelector('#a_d').value, dt=ov.querySelector('#a_dt').value; if(!pid||!did||!dt){toast('Fill required fields','err');return false;} await POST('/appointments',{patient_id:+pid,doctor_id:+did,dept_id:+ov.querySelector('#a_dep').value||null,date:dt,time:ov.querySelector('#a_ti').value,reason:ov.querySelector('#a_r').value,type:ov.querySelector('#a_t').value,status:ov.querySelector('#a_s').value,fee:+ov.querySelector('#a_f').value}); toast('Appointment booked'); appointments(); }, true); }

// ─── DEPARTMENTS ─────────────────────────────────────────────
async function departments() {
  $('content').innerHTML = loading();
  const data = await GET('/departments');
  const colors = ['var(--red)','var(--accent)','var(--amber)','var(--blue)','var(--purple)','var(--red)','var(--t3)','var(--blue)','var(--accent)','var(--amber)','var(--red)','var(--purple)'];
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Departments</div><div class="pgsub">${data.length} departments</div></div>
    <button class="btn btn-p" onclick="addDept()">+ Add Department</button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:13px">
      ${data.map((d,i)=>`<div class="card" style="border-left:3px solid ${colors[i%colors.length]}">
        <div style="font-family:var(--fh);font-size:14px;font-weight:700;margin-bottom:3px">${d.dept_name}</div>
        <div style="font-size:12px;color:var(--t3);margin-bottom:11px">${d.location||'—'} ${d.phone_ext?'· Ext: '+d.phone_ext:''}</div>
        ${d.total_beds>0?`<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--t2);margin-bottom:4px"><span>Beds</span><span style="color:var(--text)">${d.occupied_beds}/${d.total_beds}</span></div>
        <div class="prog"><div class="pf" style="width:${Math.round(d.occupied_beds/d.total_beds*100)}%;background:${colors[i%colors.length]}"></div></div>`:'<div style="font-size:12px;color:var(--t3)">No inpatient beds</div>'}
        <div style="margin-top:11px;display:flex;gap:6px"><button class="btn btn-o btn-sm" onclick="editDept(${d.dept_id})">Edit</button><button class="btn btn-d btn-sm" onclick="delDept(${d.dept_id})">Del</button></div>
      </div>`).join('')}
    </div>`;
}

function deptForm(d={}) { return `<div class="fgrid"><div class="fg full"><label>Name *</label><input id="dp_n" value="${d.dept_name||''}"/></div><div class="fg full"><label>Location</label><input id="dp_l" value="${d.location||''}"/></div><div class="fg"><label>Total Beds</label><input type="number" id="dp_b" value="${d.total_beds||0}" min="0"/></div><div class="fg"><label>Occupied Beds</label><input type="number" id="dp_o" value="${d.occupied_beds||0}" min="0"/></div><div class="fg"><label>Phone Extension</label><input id="dp_ext" value="${d.phone_ext||''}"/></div></div>`; }
async function addDept() { openModal('Add Department', deptForm(), async ov => { const n=ov.querySelector('#dp_n').value.trim(); if(!n){toast('Name required','err');return false;} await POST('/departments',{dept_name:n,location:ov.querySelector('#dp_l').value,total_beds:ov.querySelector('#dp_b').value,phone_ext:ov.querySelector('#dp_ext').value}); toast('Department added'); departments(); }); }
async function editDept(id) { const data=await GET('/departments'); const d=data.find(x=>x.dept_id===id); openModal('Edit Department', deptForm(d), async ov => { await PUT('/departments/'+id,{dept_name:ov.querySelector('#dp_n').value.trim(),location:ov.querySelector('#dp_l').value,total_beds:ov.querySelector('#dp_b').value,occupied_beds:ov.querySelector('#dp_o').value,phone_ext:ov.querySelector('#dp_ext').value}); toast('Updated'); departments(); }); }
function delDept(id) { confirmDel('Delete this department?', async () => { await DELETE('/departments/'+id); toast('Deleted'); departments(); }); }

// ─── ROOMS ───────────────────────────────────────────────────
async function rooms() {
  $('content').innerHTML = loading();
  const [data, depts] = await Promise.all([GET('/rooms'), GET('/departments')]);
  window._depts = depts;
  const avail = data.filter(r=>r.status==='Available').length;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Rooms</div><div class="pgsub">${avail} available · ${data.length} total</div></div>
    <button class="btn btn-p" onclick="addRoom()">+ Add Room</button></div>
    <div class="room-grid">
      ${data.map(r=>{
        const cls = r.occupied_beds>=r.beds?'occ':r.occupied_beds>0?'part':'avail';
        return `<div class="room-card ${cls}">
          <div class="room-num">${r.room_number}</div>
          <div class="room-type">${r.room_type} · ${r.dept_name||'—'}</div>
          <div style="font-size:12px;color:var(--t2);margin-bottom:8px">Floor: ${r.floor||'—'}</div>
          ${r.beds>0?`<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span style="color:var(--t3)">Beds</span><span>${r.occupied_beds}/${r.beds}</span></div>
          <div class="prog"><div class="pf" style="width:${Math.round((r.occupied_beds/r.beds)*100)}%;background:${cls==='occ'?'var(--red)':cls==='part'?'var(--amber)':'var(--accent)'}"></div></div>`:''}
          <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
            ${statusBadge(r.status)}
            <span style="font-size:12px;color:var(--t3)">₹${r.rate_per_day}/day</span></div>
          <div style="margin-top:8px;font-size:11px;color:var(--t3)">${r.amenities||''}</div>
          <div style="margin-top:10px;display:flex;gap:5px"><button class="btn btn-o btn-sm" onclick="editRoom(${r.room_id})">Edit</button><button class="btn btn-d btn-sm" onclick="delRoom(${r.room_id})">Del</button></div>
        </div>`;
      }).join('')}
    </div>`;
}

function roomForm(r={}) { const depts=window._depts||[]; return `<div class="fgrid"><div class="fg"><label>Room Number *</label><input id="r_no" value="${r.room_number||''}"/></div><div class="fg"><label>Room Type</label><select id="r_t">${['General Ward','Semi-Private','Private','Suite','ICU','Operation Theatre','Recovery'].map(o=>`<option${r.room_type===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Department</label><select id="r_d"><option value="">—</option>${depts.map(d=>`<option value="${d.dept_id}"${r.dept_id==d.dept_id?' selected':''}>${d.dept_name}</option>`).join('')}</select></div><div class="fg"><label>Floor</label><input id="r_fl" value="${r.floor||''}"/></div><div class="fg"><label>Total Beds</label><input type="number" id="r_b" value="${r.beds||1}" min="1"/></div><div class="fg"><label>Occupied Beds</label><input type="number" id="r_ob" value="${r.occupied_beds||0}" min="0"/></div><div class="fg"><label>Rate/Day (₹)</label><input type="number" id="r_rate" value="${r.rate_per_day||0}"/></div><div class="fg"><label>Status</label><select id="r_s">${['Available','Occupied','Maintenance'].map(o=>`<option${r.status===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg full"><label>Amenities</label><input id="r_am" value="${r.amenities||''}"/></div></div>`; }
async function addRoom() { openModal('Add Room', roomForm(), async ov => { const no=ov.querySelector('#r_no').value.trim(); if(!no){toast('Room number required','err');return false;} await POST('/rooms',{room_number:no,room_type:ov.querySelector('#r_t').value,dept_id:ov.querySelector('#r_d').value||null,floor:ov.querySelector('#r_fl').value,beds:ov.querySelector('#r_b').value,rate_per_day:ov.querySelector('#r_rate').value,status:ov.querySelector('#r_s').value,amenities:ov.querySelector('#r_am').value}); toast('Room added'); rooms(); }); }
async function editRoom(id) { const data=await GET('/rooms'); const r=data.find(x=>x.room_id===id); openModal('Edit Room', roomForm(r), async ov => { await PUT('/rooms/'+id,{room_number:ov.querySelector('#r_no').value,room_type:ov.querySelector('#r_t').value,dept_id:ov.querySelector('#r_d').value||null,floor:ov.querySelector('#r_fl').value,beds:ov.querySelector('#r_b').value,occupied_beds:ov.querySelector('#r_ob').value,rate_per_day:ov.querySelector('#r_rate').value,status:ov.querySelector('#r_s').value,amenities:ov.querySelector('#r_am').value}); toast('Updated'); rooms(); }); }
function delRoom(id) { confirmDel('Delete this room?', async () => { await DELETE('/rooms/'+id); toast('Deleted'); rooms(); }); }

// ─── ADMISSIONS ──────────────────────────────────────────────
async function admissions() {
  $('content').innerHTML = loading();
  const [data, pts, rms, docs] = await Promise.all([GET('/admissions'), GET('/patients'), GET('/rooms'), GET('/doctors')]);
  window._pts = pts; window._rms = rms; window._docs = docs;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Room Admissions</div><div class="pgsub">${data.filter(a=>a.status==='Admitted').length} currently admitted</div></div>
    <button class="btn btn-p" onclick="addAdmission()">+ Admit Patient</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Patient','Room','Doctor','Admit Date','Discharge','Diagnosis','Status','Actions'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(a=>`<tr>
        <td style="color:var(--t3);font-size:11px">#${a.admission_id}</td>
        <td style="font-weight:500">${a.patient_name||'—'}</td>
        <td><span class="badge bb">${a.room_number||'—'} (${a.room_type||'—'})</span></td>
        <td>${a.doctor_name||'—'}</td><td>${a.admit_date}</td>
        <td>${a.discharge_date||'—'}</td><td>${a.diagnosis||'—'}</td>
        <td>${statusBadge(a.status)}</td>
        <td>${a.status==='Admitted'?`<button class="btn btn-o btn-sm" onclick="dischargeAdmission(${a.admission_id})">Discharge</button>`:''}</td>
      </tr>`).join('') : '<tr><td colspan="9" class="empty">No admissions</td></tr>'}</tbody>
    </table></div>`;
}

function admissionForm() { const pts=window._pts||[],rms=(window._rms||[]).filter(r=>r.status==='Available'||r.occupied_beds<r.beds),docs=window._docs||[]; return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="ad_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Room *</label><select id="ad_r"><option value="">—</option>${rms.map(r=>`<option value="${r.room_id}">${r.room_number} (${r.room_type}) · ₹${r.rate_per_day}/day</option>`).join('')}</select></div><div class="fg"><label>Doctor</label><select id="ad_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}">Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div><div class="fg"><label>Admit Date</label><input type="date" id="ad_dt" value="${today()}"/></div><div class="fg full"><label>Diagnosis</label><textarea id="ad_diag"></textarea></div><div class="fg full"><label>Notes</label><textarea id="ad_notes"></textarea></div></div>`; }
async function addAdmission() { openModal('Admit Patient', admissionForm(), async ov => { const pid=ov.querySelector('#ad_p').value, rid=ov.querySelector('#ad_r').value; if(!pid||!rid){toast('Patient and room required','err');return false;} await POST('/admissions',{patient_id:+pid,room_id:+rid,doctor_id:+ov.querySelector('#ad_d').value||null,admit_date:ov.querySelector('#ad_dt').value,diagnosis:ov.querySelector('#ad_diag').value,notes:ov.querySelector('#ad_notes').value}); toast('Patient admitted'); admissions(); }); }
async function dischargeAdmission(id) { confirmDel('Discharge this patient from room?', async () => { await PATCH('/admissions/'+id+'/discharge',{}); toast('Patient discharged'); admissions(); }); }

// ─── CRITICAL PATIENTS ───────────────────────────────────────
async function critical() {
  $('content').innerHTML = loading();
  const data = await GET('/critical');
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Critical Patients</div><div class="pgsub">${data.filter(c=>c.status==='Active').length} active critical cases</div></div>
    <button class="btn btn-p" onclick="addCritical()">+ Add Critical Alert</button></div>
    ${data.length===0?'<div class="empty">No critical patients currently</div>':''}
    ${data.map(c=>`<div class="card" style="border-left:3px solid var(--red);margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
        <div style="display:flex;gap:12px;align-items:center">${av(c.patient_name||'?','var(--rdim)','var(--red)',44)}
          <div><div style="font-family:var(--fh);font-size:16px;font-weight:700">${c.patient_name||'—'}</div>
               <div style="font-size:12px;color:var(--t3)">Room ${c.room_number||'—'} · Dr. ${c.doctor_name||'—'}</div></div></div>
        <div style="display:flex;gap:8px;align-items:center">${statusBadge(c.severity)}<button class="btn btn-o btn-sm" onclick="editCritical(${c.critical_id})">Update Vitals</button></div></div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:10px">
        ${[['BP',c.bp||'—','mmHg'],['Heart Rate',c.heart_rate||'—','bpm'],['SpO₂',c.spo2||'—','%'],['Temp',c.temperature||'—','°C'],['Ventilator',c.ventilator?'YES':'No','']].map(([l,v,u])=>`
        <div style="background:var(--bg3);border-radius:var(--r);padding:10px;text-align:center">
          <div style="font-size:18px;font-weight:700;font-family:var(--fh);color:${l==='Ventilator'&&v==='YES'?'var(--red)':'var(--text)'}">${v}</div>
          <div style="font-size:10px;color:var(--t3)">${u}</div>
          <div style="font-size:11px;color:var(--t2);margin-top:2px">${l}</div>
        </div>`).join('')}
      </div>
      <div style="font-size:12px;color:var(--t2)"><strong>Condition:</strong> ${c.condition}</div>
      ${c.notes?`<div style="font-size:12px;color:var(--t3);margin-top:4px">${c.notes}</div>`:''}
      <div style="font-size:11px;color:var(--t3);margin-top:6px">ICU Since: ${c.icu_since} · Last Updated: ${c.last_updated}</div>
    </div>`).join('')}`;
  const [pts,rms,docs]=await Promise.all([GET('/patients'),GET('/rooms'),GET('/doctors')]);
  window._pts=pts; window._rms=rms; window._docs=docs; window._critical=data;
}

function criticalForm(c={}) { const pts=window._pts||[],rms=window._rms||[],docs=window._docs||[]; return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="cr_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}"${c.patient_id==p.patient_id?' selected':''}>${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Room</label><select id="cr_r"><option value="">—</option>${rms.map(r=>`<option value="${r.room_id}"${c.room_id==r.room_id?' selected':''}>${r.room_number}</option>`).join('')}</select></div><div class="fg"><label>Doctor</label><select id="cr_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}"${c.doctor_id==d.doctor_id?' selected':''}>Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div><div class="fg"><label>Severity</label><select id="cr_sev">${['Critical','Serious','Stable'].map(o=>`<option${c.severity===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Blood Pressure</label><input id="cr_bp" value="${c.bp||''}"/></div><div class="fg"><label>Heart Rate (bpm)</label><input type="number" id="cr_hr" value="${c.heart_rate||''}"/></div><div class="fg"><label>SpO₂ (%)</label><input type="number" id="cr_spo2" value="${c.spo2||''}"/></div><div class="fg"><label>Temperature (°C)</label><input type="number" id="cr_temp" value="${c.temperature||''}" step="0.1"/></div><div class="check-row"><input type="checkbox" id="cr_vent"${c.ventilator?' checked':''}><label for="cr_vent">On Ventilator</label></div><div class="fg full"><label>Condition *</label><input id="cr_con" value="${c.condition||''}"/></div><div class="fg full"><label>Notes</label><textarea id="cr_notes">${c.notes||''}</textarea></div></div>`; }
async function addCritical() { openModal('Add Critical Patient', criticalForm(), async ov => { const pid=ov.querySelector('#cr_p').value; if(!pid){toast('Patient required','err');return false;} await POST('/critical',{patient_id:+pid,room_id:+ov.querySelector('#cr_r').value||null,doctor_id:+ov.querySelector('#cr_d').value||null,condition:ov.querySelector('#cr_con').value,severity:ov.querySelector('#cr_sev').value,bp:ov.querySelector('#cr_bp').value,heart_rate:ov.querySelector('#cr_hr').value||null,spo2:ov.querySelector('#cr_spo2').value||null,temperature:ov.querySelector('#cr_temp').value||null,ventilator:ov.querySelector('#cr_vent').checked,notes:ov.querySelector('#cr_notes').value}); toast('Critical alert added'); critical(); }, true); }
async function editCritical(id) { const c=(window._critical||[]).find(x=>x.critical_id===id)||{}; openModal('Update Patient Vitals', criticalForm(c), async ov => { await PUT('/critical/'+id,{condition:ov.querySelector('#cr_con').value,severity:ov.querySelector('#cr_sev').value,bp:ov.querySelector('#cr_bp').value,heart_rate:ov.querySelector('#cr_hr').value||null,spo2:ov.querySelector('#cr_spo2').value||null,temperature:ov.querySelector('#cr_temp').value||null,ventilator:ov.querySelector('#cr_vent').checked,notes:ov.querySelector('#cr_notes').value,status:'Active'}); toast('Vitals updated'); critical(); }, true); }

// ─── ONLINE CONSULTATIONS ────────────────────────────────────
async function online() {
  $('content').innerHTML = loading();
  const [data, pts, docs] = await Promise.all([GET('/online-consultations'), GET('/patients'), GET('/doctors')]);
  window._pts=pts; window._docs=docs.filter(d=>d.available_online);
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Online Consultations</div><div class="pgsub">${data.filter(c=>c.status==='Scheduled').length} scheduled</div></div>
    <button class="btn btn-p" onclick="addOnline()">+ Schedule Consult</button></div>
    ${data.length===0?'<div class="empty">No online consultations scheduled</div>':''}
    ${data.map(c=>`<div class="consult-card">
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
          ${av(c.patient_name||'?','var(--bdim)','var(--blue)',36)}
          <div><div style="font-weight:600">${c.patient_name||'—'}</div><div style="font-size:12px;color:var(--t3)">with Dr. ${c.doctor_name||'—'}</div></div>
          ${statusBadge(c.status)}
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,auto);gap:16px;font-size:12px;color:var(--t2)">
          <span>📅 ${c.date} ${c.time}</span><span>📱 ${c.platform}</span><span>💰 ₹${c.fee}</span><span>${c.symptoms||''}</span>
        </div>
        ${c.prescription?`<div style="margin-top:8px;padding:8px 10px;background:var(--adim);border-radius:var(--r);font-size:12px;color:var(--text)"><strong>Prescription:</strong> ${c.prescription}</div>`:''}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
        ${c.link?`<a class="consult-link" href="${c.link}" target="_blank">🔗 Join Call</a>`:''}
        ${c.status==='Scheduled'?`<button class="btn btn-o btn-sm" onclick="completeOnline(${c.consult_id})">Complete</button>`:''}
        <button class="btn btn-d btn-sm" onclick="delOnline(${c.consult_id})">Delete</button>
      </div>
    </div>`).join('')}`;
}

function onlineForm(c={}) { const pts=window._pts||[],docs=window._docs||[]; return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="oc_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Doctor * (Online)</label><select id="oc_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}">Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div><div class="fg"><label>Date *</label><input type="date" id="oc_dt" value="${today()}"/></div><div class="fg"><label>Time</label><input type="time" id="oc_ti" value="10:00"/></div><div class="fg"><label>Platform</label><select id="oc_pl">${['Video Call','Phone Call','Chat'].map(o=>`<option>${o}</option>`).join('')}</select></div><div class="fg"><label>Meeting Link</label><input type="url" id="oc_lnk" placeholder="https://meet.google.com/…"/></div><div class="fg"><label>Fee (₹)</label><input type="number" id="oc_fee" value="300"/></div><div class="fg full"><label>Symptoms</label><textarea id="oc_sym"></textarea></div></div>`; }
async function addOnline() { openModal('Schedule Online Consultation', onlineForm(), async ov => { const pid=ov.querySelector('#oc_p').value, did=ov.querySelector('#oc_d').value; if(!pid||!did){toast('Patient and doctor required','err');return false;} await POST('/online-consultations',{patient_id:+pid,doctor_id:+did,date:ov.querySelector('#oc_dt').value,time:ov.querySelector('#oc_ti').value,platform:ov.querySelector('#oc_pl').value,link:ov.querySelector('#oc_lnk').value,fee:ov.querySelector('#oc_fee').value,symptoms:ov.querySelector('#oc_sym').value}); toast('Consultation scheduled'); online(); }); }
async function completeOnline(id) { openModal('Mark Completed — Add Prescription', `<div class="fgrid"><div class="fg full"><label>Prescription / Notes</label><textarea id="oc_rx" rows="4"></textarea></div></div>`, async ov => { await PATCH('/online-consultations/'+id,{status:'Completed',prescription:ov.querySelector('#oc_rx').value}); toast('Marked complete'); online(); }); }
function delOnline(id) { confirmDel('Delete this consultation?', async () => { await DELETE('/online-consultations/'+id); toast('Deleted'); online(); }); }

// ─── LAB TESTS ───────────────────────────────────────────────
async function lab() {
  $('content').innerHTML = loading();
  const [data, pts, docs] = await Promise.all([GET('/lab-tests'), GET('/patients'), GET('/doctors')]);
  window._pts=pts; window._docs=docs;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Laboratory</div><div class="pgsub">${data.length} tests · ${data.filter(l=>l.status==='Pending').length} pending</div></div>
    <button class="btn btn-p" onclick="addLab()">+ Order Test</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Patient','Doctor','Test','Category','Date','Cost','Status','Result',''].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(l=>`<tr>
        <td style="color:var(--t3);font-size:11px">LAB-${String(l.test_id).padStart(3,'0')}</td>
        <td style="font-weight:500">${l.patient_name||'—'}</td><td>${l.doctor_name||'—'}</td>
        <td>${l.test_name}</td><td><span class="badge bgr">${l.category||'—'}</span></td>
        <td>${l.test_date}</td><td>₹${fmt(l.cost)}</td><td>${statusBadge(l.status)}</td>
        <td style="font-size:12px;color:${l.result?'var(--text)':'var(--t3)'};max-width:160px">${l.result||'Awaiting'}</td>
        <td>${l.status!=='Completed'?`<button class="btn btn-o btn-sm" onclick="enterResult(${l.test_id})">Result</button>`:''}</td>
      </tr>`).join('') : '<tr><td colspan="10" class="empty">No tests ordered</td></tr>'}</tbody>
    </table></div>`;
}

function labForm() { const pts=window._pts||[],docs=window._docs||[]; return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="lb_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Doctor *</label><select id="lb_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}">Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div><div class="fg full"><label>Test Name *</label><input id="lb_n" placeholder="e.g. CBC, MRI Brain…"/></div><div class="fg"><label>Category</label><input id="lb_c" placeholder="Haematology, Radiology…"/></div><div class="fg"><label>Date</label><input type="date" id="lb_dt" value="${today()}"/></div><div class="fg"><label>Cost (₹)</label><input type="number" id="lb_cost" value="0"/></div></div>`; }
async function addLab() { openModal('Order Lab Test', labForm(), async ov => { const pid=ov.querySelector('#lb_p').value, did=ov.querySelector('#lb_d').value, n=ov.querySelector('#lb_n').value.trim(); if(!pid||!did||!n){toast('Fill required fields','err');return false;} await POST('/lab-tests',{patient_id:+pid,doctor_id:+did,test_name:n,category:ov.querySelector('#lb_c').value,test_date:ov.querySelector('#lb_dt').value,cost:ov.querySelector('#lb_cost').value}); toast('Test ordered'); lab(); }); }
async function enterResult(id) { openModal('Enter Test Result', `<div class="fgrid"><div class="fg"><label>Status</label><select id="lr_s">${['Processing','Completed','Cancelled'].map(o=>`<option>${o}</option>`).join('')}</select></div><div class="fg full"><label>Result *</label><textarea id="lr_r"></textarea></div><div class="fg full"><label>Tech Notes</label><textarea id="lr_tn"></textarea></div></div>`, async ov => { await PATCH('/lab-tests/'+id,{status:ov.querySelector('#lr_s').value,result:ov.querySelector('#lr_r').value,tech_notes:ov.querySelector('#lr_tn').value}); toast('Result saved'); lab(); }); }

// ─── PRESCRIPTIONS ───────────────────────────────────────────
async function prescriptions() {
  $('content').innerHTML = loading();
  const [data, pts, docs] = await Promise.all([GET('/prescriptions'), GET('/patients'), GET('/doctors')]);
  window._pts=pts; window._docs=docs;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Prescriptions</div><div class="pgsub">${data.length} records</div></div>
    <button class="btn btn-p" onclick="addRx()">+ New Prescription</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Patient','Doctor','Medicine','Dosage','Frequency','Duration','Date',''].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(r=>`<tr>
        <td style="color:var(--t3);font-size:11px">RX-${String(r.rx_id).padStart(3,'0')}</td>
        <td style="font-weight:500">${r.patient_name||'—'}</td><td>${r.doctor_name||'—'}</td>
        <td style="font-weight:500">${r.medicine_name}</td>
        <td>${r.dosage||'—'}</td><td>${r.frequency||'—'}</td>
        <td>${r.duration_days?r.duration_days+' days':'—'}</td><td>${r.date}</td>
        <td><button class="btn btn-d btn-sm" onclick="delRx(${r.rx_id})">Del</button></td>
      </tr>`).join('') : '<tr><td colspan="9" class="empty">No prescriptions</td></tr>'}</tbody>
    </table></div>`;
}

function rxForm() { const pts=window._pts||[],docs=window._docs||[]; return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="rx_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Doctor *</label><select id="rx_d"><option value="">—</option>${docs.map(d=>`<option value="${d.doctor_id}">Dr. ${d.first_name} ${d.last_name}</option>`).join('')}</select></div><div class="fg full"><label>Medicine Name *</label><input id="rx_m" placeholder="Medicine name"/></div><div class="fg"><label>Dosage</label><input id="rx_dos" placeholder="e.g. 1 tablet"/></div><div class="fg"><label>Frequency</label><input id="rx_fr" placeholder="e.g. Twice daily"/></div><div class="fg"><label>Duration (days)</label><input type="number" id="rx_dur" min="1"/></div><div class="fg full"><label>Instructions</label><textarea id="rx_ins" placeholder="Take after food, avoid alcohol…"></textarea></div></div>`; }
async function addRx() { openModal('New Prescription', rxForm(), async ov => { const pid=ov.querySelector('#rx_p').value, did=ov.querySelector('#rx_d').value, m=ov.querySelector('#rx_m').value.trim(); if(!pid||!did||!m){toast('Fill required fields','err');return false;} await POST('/prescriptions',{patient_id:+pid,doctor_id:+did,medicine_name:m,dosage:ov.querySelector('#rx_dos').value,frequency:ov.querySelector('#rx_fr').value,duration_days:ov.querySelector('#rx_dur').value||null,instructions:ov.querySelector('#rx_ins').value}); toast('Prescription saved'); prescriptions(); }); }
function delRx(id) { confirmDel('Delete this prescription?', async () => { await DELETE('/prescriptions/'+id); toast('Deleted'); prescriptions(); }); }

// ─── INVENTORY ───────────────────────────────────────────────
async function inventory() {
  $('content').innerHTML = loading();
  const data = await GET('/inventory');
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Inventory</div><div class="pgsub">${data.length} items · ${data.filter(i=>i.stock<i.reorder_level).length} low stock</div></div>
    <button class="btn btn-p" onclick="addInv()">+ Add Item</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Item','Category','Stock','Reorder','Expiry','Unit Price','Status','Actions'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(i=>`<tr>
        <td style="color:var(--t3);font-size:11px">${i.item_id}</td>
        <td><div style="font-weight:500">${i.item_name}</div>${i.supplier?`<div style="font-size:11px;color:var(--t3)">${i.supplier}</div>`:''}</td>
        <td><span class="badge bgr">${i.category}</span></td>
        <td style="font-weight:600;color:${i.stock<i.reorder_level?'var(--red)':'var(--text)'}">${i.stock} ${i.unit}</td>
        <td>${i.reorder_level} ${i.unit}</td><td>${i.expiry_date||'—'}</td>
        <td>₹${fmt(i.unit_price)}</td>
        <td>${i.stock<i.reorder_level?'<span class="badge br">Low Stock</span>':'<span class="badge bg">In Stock</span>'}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-o btn-sm" onclick="editInv(${i.item_id})">Edit</button>
          <button class="btn btn-d btn-sm" onclick="delInv(${i.item_id})">Del</button>
        </div></td></tr>`).join('') : '<tr><td colspan="9" class="empty">No items</td></tr>'}</tbody>
    </table></div>`;
  window._inv = data;
}

function invForm(i={}) { return `<div class="fgrid"><div class="fg full"><label>Item Name *</label><input id="iv_n" value="${i.item_name||''}"/></div><div class="fg"><label>Category</label><select id="iv_c">${['Medicine','PPE','IV Fluids','Consumables','Diagnostics','Equipment','Other'].map(o=>`<option${i.category===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Unit</label><input id="iv_u" value="${i.unit||''}"/></div><div class="fg"><label>Stock Qty</label><input type="number" id="iv_s" value="${i.stock||0}" min="0"/></div><div class="fg"><label>Reorder Level</label><input type="number" id="iv_r" value="${i.reorder_level||0}" min="0"/></div><div class="fg"><label>Expiry Date</label><input type="date" id="iv_e" value="${i.expiry_date||''}"/></div><div class="fg"><label>Unit Price (₹)</label><input type="number" id="iv_p" value="${i.unit_price||0}" step="0.5"/></div><div class="fg"><label>Supplier</label><input id="iv_sup" value="${i.supplier||''}"/></div><div class="fg"><label>Batch No.</label><input id="iv_b" value="${i.batch_no||''}"/></div><div class="fg"><label>Storage Location</label><input id="iv_loc" value="${i.location||''}"/></div></div>`; }
const ivData = ov => ({item_name:ov.querySelector('#iv_n').value.trim(),category:ov.querySelector('#iv_c').value,unit:ov.querySelector('#iv_u').value,stock:+ov.querySelector('#iv_s').value,reorder_level:+ov.querySelector('#iv_r').value,expiry_date:ov.querySelector('#iv_e').value,unit_price:+ov.querySelector('#iv_p').value,supplier:ov.querySelector('#iv_sup').value,batch_no:ov.querySelector('#iv_b').value,location:ov.querySelector('#iv_loc').value});
async function addInv() { openModal('Add Inventory Item', invForm(), async ov => { const d=ivData(ov); if(!d.item_name){toast('Name required','err');return false;} await POST('/inventory',d); toast('Item added'); inventory(); }, true); }
async function editInv(id) { const i=(window._inv||[]).find(x=>x.item_id===id)||{}; openModal('Edit Item', invForm(i), async ov => { await PUT('/inventory/'+id,ivData(ov)); toast('Updated'); inventory(); }, true); }
function delInv(id) { confirmDel('Delete this item?', async () => { await DELETE('/inventory/'+id); toast('Deleted'); inventory(); }); }

// ─── BLOOD BANK ──────────────────────────────────────────────
async function blood() {
  $('content').innerHTML = loading();
  const data = await GET('/blood-bank');
  window._blood = data;
  const total = data.reduce((s,b)=>s+b.units_available,0);
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Blood Bank</div><div class="pgsub">${total} units available across ${data.length} groups</div></div></div>
    <div class="blood-grid" style="margin-bottom:20px">
      ${data.map(b=>{
        const pct=b.units_available>0?Math.min(100,Math.round(b.units_available/30*100)):0;
        const color=b.units_available<5?'var(--red)':b.units_available<10?'var(--amber)':'var(--accent)';
        return `<div class="blood-card">
          <div class="blood-type" style="color:${color}">${b.blood_group}</div>
          <div class="blood-units" style="color:${color}">${b.units_available} units</div>
          <div class="blood-reserved">Reserved: ${b.units_reserved}</div>
          <div class="prog" style="margin:8px 0"><div class="pf" style="width:${pct}%;background:${color}"></div></div>
          <div style="font-size:11px;color:var(--t3)">${b.donor_count} donors · Exp: ${b.expiry_date||'—'}</div>
          <button class="btn btn-o btn-sm" style="margin-top:8px;width:100%" onclick="editBlood(${b.blood_id})">Update Stock</button>
        </div>`;
      }).join('')}
    </div>`;
}

async function editBlood(id) { const b=(window._blood||[]).find(x=>x.blood_id===id)||{}; openModal(`Update ${b.blood_group} Blood Stock`, `<div class="fgrid"><div class="fg"><label>Units Available</label><input type="number" id="bb_u" value="${b.units_available||0}" min="0"/></div><div class="fg"><label>Units Reserved</label><input type="number" id="bb_r" value="${b.units_reserved||0}" min="0"/></div><div class="fg"><label>Expiry Date</label><input type="date" id="bb_e" value="${b.expiry_date||''}"/></div><div class="fg"><label>Donor Count</label><input type="number" id="bb_d" value="${b.donor_count||0}" min="0"/></div></div>`, async ov => { await PUT('/blood-bank/'+id,{units_available:ov.querySelector('#bb_u').value,units_reserved:ov.querySelector('#bb_r').value,expiry_date:ov.querySelector('#bb_e').value,donor_count:ov.querySelector('#bb_d').value}); toast('Blood bank updated'); blood(); }); }

// ─── STAFF ───────────────────────────────────────────────────
async function staff() {
  $('content').innerHTML = loading();
  const [data, depts] = await Promise.all([GET('/staff'), GET('/departments')]);
  window._depts = depts; window._staff = data;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Staff Directory</div><div class="pgsub">${data.length} members</div></div>
    <button class="btn btn-p" onclick="addStaff()">+ Add Staff</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Name','Role','Dept','Shift','Phone','Status','Actions'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(s=>`<tr>
        <td style="color:var(--t3);font-size:11px">#${s.staff_id}</td>
        <td><div style="display:flex;align-items:center;gap:8px">${av(s.first_name+' '+s.last_name,'var(--pdim)','var(--purple)')}
          <span style="font-weight:500">${s.first_name} ${s.last_name}</span></div></td>
        <td>${s.role}</td><td>${s.dept_name||'—'}</td>
        <td><span class="badge bgr">${s.shift}</span></td><td>${s.phone}</td>
        <td>${statusBadge(s.status)}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-o btn-sm" onclick="editStaff(${s.staff_id})">Edit</button>
          <button class="btn btn-d btn-sm" onclick="delStaff(${s.staff_id})">Del</button>
        </div></td></tr>`).join('') : '<tr><td colspan="8" class="empty">No staff</td></tr>'}</tbody>
    </table></div>`;
}

function staffForm(s={}) { const depts=window._depts||[]; return `<div class="fgrid"><div class="fg"><label>First Name *</label><input id="st_fn" value="${s.first_name||''}"/></div><div class="fg"><label>Last Name *</label><input id="st_ln" value="${s.last_name||''}"/></div><div class="fg"><label>Role *</label><input id="st_r" value="${s.role||''}" placeholder="Nurse, Pharmacist…"/></div><div class="fg"><label>Department</label><select id="st_d"><option value="">— None —</option>${depts.map(d=>`<option value="${d.dept_id}"${s.dept_id==d.dept_id?' selected':''}>${d.dept_name}</option>`).join('')}</select></div><div class="fg"><label>Phone *</label><input id="st_p" value="${s.phone||''}"/></div><div class="fg"><label>Email</label><input id="st_e" value="${s.email||''}"/></div><div class="fg"><label>Shift</label><select id="st_sh">${['Morning','Evening','Night','Rotating'].map(o=>`<option${s.shift===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Status</label><select id="st_st">${['On Duty','Off Duty','On Leave'].map(o=>`<option${s.status===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Joining Date</label><input type="date" id="st_jd" value="${s.joining_date||''}"/></div><div class="fg"><label>Qualification</label><input id="st_q" value="${s.qualification||''}"/></div></div>`; }
async function addStaff() { openModal('Add Staff Member', staffForm(), async ov => { const fn=ov.querySelector('#st_fn').value.trim(), ph=ov.querySelector('#st_p').value.trim(); if(!fn||!ph){toast('Fill required fields','err');return false;} await POST('/staff',{first_name:fn,last_name:ov.querySelector('#st_ln').value.trim(),role:ov.querySelector('#st_r').value,dept_id:ov.querySelector('#st_d').value||null,phone:ph,email:ov.querySelector('#st_e').value,shift:ov.querySelector('#st_sh').value,status:ov.querySelector('#st_st').value,joining_date:ov.querySelector('#st_jd').value,qualification:ov.querySelector('#st_q').value}); toast('Staff added'); staff(); }, true); }
async function editStaff(id) { const s=(window._staff||[]).find(x=>x.staff_id===id)||{}; openModal('Edit Staff', staffForm(s), async ov => { await PUT('/staff/'+id,{first_name:ov.querySelector('#st_fn').value.trim(),last_name:ov.querySelector('#st_ln').value.trim(),role:ov.querySelector('#st_r').value,dept_id:ov.querySelector('#st_d').value||null,phone:ov.querySelector('#st_p').value,email:ov.querySelector('#st_e').value,shift:ov.querySelector('#st_sh').value,status:ov.querySelector('#st_st').value}); toast('Updated'); staff(); }, true); }
function delStaff(id) { confirmDel('Delete staff member?', async () => { await DELETE('/staff/'+id); toast('Deleted'); staff(); }); }

// ─── BILLING ─────────────────────────────────────────────────
async function billing() {
  $('content').innerHTML = loading();
  const [data, pts, appts] = await Promise.all([GET('/billing'), GET('/patients'), GET('/appointments')]);
  window._pts=pts; window._appts=appts; window._bills=data;
  const tot=data.reduce((s,b)=>s+b.total_amount,0), pend=data.filter(b=>b.status==='Pending').reduce((s,b)=>s+b.total_amount,0);
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Billing</div><div class="pgsub">${data.length} invoices</div></div>
    <button class="btn btn-p" onclick="addBill()">+ Create Bill</button></div>
    <div class="statrow3" style="margin-bottom:16px">
      <div class="sc g"><div class="sl">Total Billed</div><div class="sv">₹${fmt(tot)}</div></div>
      <div class="sc a"><div class="sl">Pending</div><div class="sv">₹${fmt(pend)}</div></div>
      <div class="sc b"><div class="sl">Invoices</div><div class="sv">${data.length}</div></div>
    </div>
    <div class="tw"><table>
      <thead><tr>${['Invoice','Patient','Date','Consult','Lab','Medicine','Room','Discount','Total','Status',''].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(b=>`<tr>
        <td style="color:var(--t3);font-size:11px">INV-${String(b.bill_id).padStart(4,'0')}</td>
        <td style="font-weight:500">${b.patient_name||'—'}</td><td>${b.bill_date}</td>
        <td>₹${fmt(b.consult_fee)}</td><td>₹${fmt(b.lab_charges)}</td>
        <td>₹${fmt(b.medicine_charges)}</td><td>₹${fmt(b.room_charges)}</td>
        <td>${b.discount>0?'<span style="color:var(--accent)">-₹'+fmt(b.discount)+'</span>':'—'}</td>
        <td style="font-weight:700;color:var(--accent)">₹${fmt(b.total_amount)}</td>
        <td>${statusBadge(b.status)}</td>
        <td>${b.status==='Pending'?`<button class="btn btn-o btn-sm" onclick="markPaid(${b.bill_id})">Mark Paid</button>`:''}</td>
      </tr>`).join('') : '<tr><td colspan="11" class="empty">No bills</td></tr>'}</tbody>
    </table></div>`;
}

function billForm() { const pts=window._pts||[]; return `<div class="fgrid"><div class="fg full"><label>Patient *</label><select id="bl_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Consultation Fee (₹)</label><input type="number" id="bl_c" value="500" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Lab Charges (₹)</label><input type="number" id="bl_l" value="0" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Medicine (₹)</label><input type="number" id="bl_m" value="0" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Room Charges (₹)</label><input type="number" id="bl_r" value="0" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Other (₹)</label><input type="number" id="bl_o" value="0" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Discount (₹)</label><input type="number" id="bl_d" value="0" min="0" oninput="updateBillTotal()"/></div><div class="fg"><label>Status</label><select id="bl_s">${['Pending','Paid'].map(o=>`<option>${o}</option>`).join('')}</select></div><div class="fg full"><div style="padding:12px 14px;background:var(--adim);border-radius:var(--r)"><div style="font-size:11px;color:var(--t3)">TOTAL AMOUNT</div><div id="bl_total" style="font-family:var(--fh);font-size:22px;font-weight:700;color:var(--accent)">₹500.00</div></div></div><div class="fg full"><label>Notes</label><textarea id="bl_notes"></textarea></div></div>`; }
function updateBillTotal() { const ids=['bl_c','bl_l','bl_m','bl_r','bl_o','bl_d']; const vals=ids.map(id=>+(document.getElementById(id)?.value||0)); const t=$('bl_total'); if(t) t.textContent='₹'+fmt(vals[0]+vals[1]+vals[2]+vals[3]+vals[4]-vals[5]); }
async function addBill() { openModal('Create Bill', billForm(), async ov => { const pid=ov.querySelector('#bl_p').value; if(!pid){toast('Select patient','err');return false;} await POST('/billing',{patient_id:+pid,consult_fee:ov.querySelector('#bl_c').value,lab_charges:ov.querySelector('#bl_l').value,medicine_charges:ov.querySelector('#bl_m').value,room_charges:ov.querySelector('#bl_r').value,other_charges:ov.querySelector('#bl_o').value,discount:ov.querySelector('#bl_d').value,status:ov.querySelector('#bl_s').value,notes:ov.querySelector('#bl_notes').value}); toast('Bill created'); billing(); }, true); setTimeout(()=>{['bl_c','bl_l','bl_m','bl_r','bl_o','bl_d'].forEach(id=>{const el=document.getElementById(id);if(el)el.oninput=updateBillTotal;});},100); }
async function markPaid(id) { await PATCH('/billing/'+id+'/status',{status:'Paid'}); toast('Marked as paid'); billing(); }

// ─── PAYMENTS ────────────────────────────────────────────────
async function payments() {
  $('content').innerHTML = loading();
  const [data, pts, bills] = await Promise.all([GET('/payments'), GET('/patients'), GET('/billing')]);
  window._pts=pts; window._bills=bills;
  const tot = data.reduce((s,p)=>s+p.amount,0);
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Payment Ledger</div><div class="pgsub">₹${fmt(tot)} total collected</div></div>
    <button class="btn btn-p" onclick="addPayment()">+ Record Payment</button></div>
    <div class="tw"><table>
      <thead><tr>${['#','Patient','Bill Ref','Date','Amount','Method','Receipt','Status'].map(c=>`<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${data.length?data.map(p=>`<tr>
        <td style="color:var(--t3);font-size:11px">PMT-${String(p.payment_id).padStart(4,'0')}</td>
        <td style="font-weight:500">${p.patient_name||'—'}</td>
        <td style="color:var(--t2);font-size:12px">INV-${String(p.bill_id).padStart(4,'0')}</td>
        <td>${p.date}</td>
        <td style="font-weight:700;color:var(--accent)">₹${fmt(p.amount)}</td>
        <td><span class="badge bb">${p.method}</span></td>
        <td style="font-size:11px;color:var(--t3)">${p.receipt_no||'—'}</td>
        <td>${statusBadge(p.status)}</td>
      </tr>`).join('') : '<tr><td colspan="8" class="empty">No payments</td></tr>'}</tbody>
    </table></div>`;
}

function paymentForm() { const pts=window._pts||[],bills=(window._bills||[]).filter(b=>b.status!=='Paid'); return `<div class="fgrid"><div class="fg"><label>Patient *</label><select id="py_p"><option value="">—</option>${pts.map(p=>`<option value="${p.patient_id}">${p.first_name} ${p.last_name}</option>`).join('')}</select></div><div class="fg"><label>Bill *</label><select id="py_b"><option value="">—</option>${bills.map(b=>`<option value="${b.bill_id}">INV-${String(b.bill_id).padStart(4,'0')} · ₹${fmt(b.total_amount)}</option>`).join('')}</select></div><div class="fg"><label>Amount (₹) *</label><input type="number" id="py_a" min="0" step="0.01"/></div><div class="fg"><label>Method *</label><select id="py_m">${['Cash','Card','UPI','Net Banking','Insurance','Cheque'].map(o=>`<option>${o}</option>`).join('')}</select></div><div class="fg"><label>Date</label><input type="date" id="py_dt" value="${today()}"/></div><div class="fg"><label>Transaction Ref</label><input id="py_tr" placeholder="UPI/bank reference"/></div></div>`; }
async function addPayment() { openModal('Record Payment', paymentForm(), async ov => { const pid=ov.querySelector('#py_p').value, bid=ov.querySelector('#py_b').value, amt=ov.querySelector('#py_a').value; if(!pid||!bid||!amt){toast('Fill required fields','err');return false;} const r=await POST('/payments',{patient_id:+pid,bill_id:+bid,amount:+amt,method:ov.querySelector('#py_m').value,date:ov.querySelector('#py_dt').value,transaction_ref:ov.querySelector('#py_tr').value}); toast('Payment recorded · '+r.receipt_no); payments(); }); }

// ─── AMBULANCE ───────────────────────────────────────────────
async function ambulance() {
  $('content').innerHTML = loading();
  const data = await GET('/ambulance');
  window._ambs = data;
  const avail = data.filter(a=>a.status==='Available').length;
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Ambulance Fleet</div><div class="pgsub">${avail} available · ${data.length} total</div></div>
    <button class="btn btn-p" onclick="addAmb()">+ Add Ambulance</button></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:13px">
      ${data.map(a=>{
        const bc=a.status==='Available'?'var(--accent)':a.status==='On Route'?'var(--amber)':'var(--border)';
        return `<div class="card" style="border-top:2px solid ${bc}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
            <div><div style="font-family:var(--fh);font-size:15px;font-weight:700">${a.vehicle_no}</div>
            <span class="badge bgr">${a.type}</span></div>
            ${statusBadge(a.status)}</div>
          ${[['Driver',a.driver_name],['Phone',a.driver_phone],['Location',a.location||'—'],['Last Service',a.last_service||'—']].map(([l,v])=>`
          <div style="display:flex;justify-content:space-between;margin-bottom:5px">
            <span style="font-size:11.5px;color:var(--t3)">${l}</span>
            <span style="font-size:11.5px;font-weight:500">${v}</span></div>`).join('')}
          <div style="margin-top:11px;display:flex;gap:6px">
            <button class="btn btn-o btn-sm" onclick="editAmb(${a.amb_id})">Edit</button>
            <button class="btn btn-d btn-sm" onclick="delAmb(${a.amb_id})">Del</button>
          </div></div>`;
      }).join('')}
    </div>`;
}

function ambForm(a={}) { return `<div class="fgrid"><div class="fg"><label>Vehicle No *</label><input id="am_v" value="${a.vehicle_no||''}"/></div><div class="fg"><label>Type</label><select id="am_t">${['Basic','ALS','BLS','Neonatal'].map(o=>`<option${a.type===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Driver Name *</label><input id="am_dn" value="${a.driver_name||''}"/></div><div class="fg"><label>Driver Phone *</label><input id="am_dp" value="${a.driver_phone||''}"/></div><div class="fg"><label>Status</label><select id="am_s">${['Available','On Route','Maintenance'].map(o=>`<option${a.status===o?' selected':''}>${o}</option>`).join('')}</select></div><div class="fg"><label>Location</label><input id="am_l" value="${a.location||'Hospital Base'}"/></div><div class="fg"><label>Last Service Date</label><input type="date" id="am_ls" value="${a.last_service||''}"/></div></div>`; }
async function addAmb() { openModal('Add Ambulance', ambForm(), async ov => { const v=ov.querySelector('#am_v').value.trim(), dn=ov.querySelector('#am_dn').value.trim(), dp=ov.querySelector('#am_dp').value.trim(); if(!v||!dn||!dp){toast('Fill required fields','err');return false;} await POST('/ambulance',{vehicle_no:v,driver_name:dn,driver_phone:dp,type:ov.querySelector('#am_t').value,status:ov.querySelector('#am_s').value,location:ov.querySelector('#am_l').value,last_service:ov.querySelector('#am_ls').value}); toast('Ambulance added'); ambulance(); }); }
async function editAmb(id) { const a=(window._ambs||[]).find(x=>x.amb_id===id)||{}; openModal('Edit Ambulance', ambForm(a), async ov => { await PUT('/ambulance/'+id,{vehicle_no:ov.querySelector('#am_v').value,driver_name:ov.querySelector('#am_dn').value,driver_phone:ov.querySelector('#am_dp').value,type:ov.querySelector('#am_t').value,status:ov.querySelector('#am_s').value,location:ov.querySelector('#am_l').value,last_service:ov.querySelector('#am_ls').value}); toast('Updated'); ambulance(); }); }
function delAmb(id) { confirmDel('Delete this ambulance record?', async () => { await DELETE('/ambulance/'+id); toast('Deleted'); ambulance(); }); }

// ─── HELPLINE ────────────────────────────────────────────────
async function helpline() {
  $('content').innerHTML = loading();
  const data = await GET('/helpline');
  window._helplines = data;
  const catColors = {Emergency:'var(--red)',Reception:'var(--accent)',ICU:'var(--red)','Poison Control':'var(--amber)','Mental Health':'var(--purple)','Blood Bank':'var(--red)',Ambulance:'var(--amber)',default:'var(--blue)'};
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Helpline Services</div><div class="pgsub">${data.length} numbers registered</div></div>
    <button class="btn btn-p" onclick="addHelpline()">+ Add Helpline</button></div>
    <div class="helpline-grid">
      ${data.map(h=>{
        const color=catColors[h.category]||catColors.default;
        return `<div class="helpline-card" style="border-left:3px solid ${color}">
          <div class="helpline-name">${h.name}</div>
          <div class="helpline-num" style="color:${color}">${h.number}</div>
          <div class="helpline-cat">${h.category} · ${h.available}</div>
          ${h.description?`<div style="font-size:12px;color:var(--t3);margin-top:4px">${h.description}</div>`:''}
          <div style="margin-top:10px;display:flex;gap:6px">
            <button class="btn btn-o btn-sm" onclick="editHelpline(${h.helpline_id})">Edit</button>
            <button class="btn btn-d btn-sm" onclick="delHelpline(${h.helpline_id})">Del</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

function helplineForm(h={}) { return `<div class="fgrid"><div class="fg full"><label>Service Name *</label><input id="hl_n" value="${h.name||''}"/></div><div class="fg"><label>Number *</label><input id="hl_no" value="${h.number||''}"/></div><div class="fg"><label>Category</label><input id="hl_c" value="${h.category||''}" placeholder="Emergency, ICU…"/></div><div class="fg"><label>Available Hours</label><input id="hl_av" value="${h.available||'24/7'}"/></div><div class="fg full"><label>Description</label><textarea id="hl_d">${h.description||''}</textarea></div></div>`; }
async function addHelpline() { openModal('Add Helpline', helplineForm(), async ov => { const n=ov.querySelector('#hl_n').value.trim(), no=ov.querySelector('#hl_no').value.trim(); if(!n||!no){toast('Fill required fields','err');return false;} await POST('/helpline',{name:n,number:no,category:ov.querySelector('#hl_c').value,available:ov.querySelector('#hl_av').value,description:ov.querySelector('#hl_d').value}); toast('Helpline added'); helpline(); }); }
async function editHelpline(id) { const h=(window._helplines||[]).find(x=>x.helpline_id===id)||{}; openModal('Edit Helpline', helplineForm(h), async ov => { await PUT('/helpline/'+id,{name:ov.querySelector('#hl_n').value,number:ov.querySelector('#hl_no').value,category:ov.querySelector('#hl_c').value,available:ov.querySelector('#hl_av').value,description:ov.querySelector('#hl_d').value,active:1}); toast('Updated'); helpline(); }); }
function delHelpline(id) { confirmDel('Delete this helpline number?', async () => { await DELETE('/helpline/'+id); toast('Deleted'); helpline(); }); }

// ─── REPORTS ─────────────────────────────────────────────────
async function reports() {
  $('content').innerHTML = loading();
  const [stats, rev, deptAppts, methods] = await Promise.all([GET('/stats'), GET('/reports/revenue'), GET('/reports/dept-appointments'), GET('/reports/payment-methods')]);
  const maxRev = Math.max(...rev.map(r=>r.total), 1);
  $('content').innerHTML = `
    <div class="pghead"><div><div class="pgtitle">Reports & Analytics</div><div class="pgsub">Live data from database</div></div></div>
    <div class="statrow" style="margin-bottom:18px">
      ${[{l:'Patients',v:stats.patients,c:'g'},{l:'Doctors',v:stats.doctors,c:'b'},{l:'Revenue (₹)',v:fmt(stats.totalCollected),c:'a'},{l:'Critical Active',v:stats.criticalCount,c:'r'}].map(x=>`<div class="sc ${x.c}"><div class="sl">${x.l}</div><div class="sv">${x.v}</div></div>`).join('')}
    </div>
    <div class="two-col" style="margin-bottom:14px">
      <div class="card">
        <div class="card-head"><span class="card-title">Monthly Billing</span></div>
        ${rev.length>0?`<div class="bars">${rev.slice(0,12).reverse().map(r=>`<div class="bar-col">
          <div class="bar-bg" style="height:80px"><div class="bar-fill" style="height:${Math.round(r.total/maxRev*100)}%"></div></div>
          <div class="bar-lbl">${(r.month||'').slice(5)}</div></div>`).join('')}</div>`:'<div class="empty">No billing data</div>'}
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Payment Methods</span></div>
        ${methods.length>0?methods.map(m=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">
          <span style="font-size:13px;color:var(--t2)">${m.method}</span>
          <div style="text-align:right"><div style="font-weight:600">₹${fmt(m.total)}</div><div style="font-size:11px;color:var(--t3)">${m.count} txns</div></div>
        </div>`).join(''):'<div class="empty">No payment data</div>'}
      </div>
    </div>
    <div class="card">
      <div class="card-head"><span class="card-title">Appointments by Department</span></div>
      ${deptAppts.length>0?`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px">
        ${deptAppts.map(d=>{const mx=Math.max(...deptAppts.map(x=>x.count),1);return `<div style="background:var(--bg3);border-radius:var(--r);padding:12px;text-align:center">
          <div style="height:60px;display:flex;align-items:flex-end;justify-content:center;margin-bottom:6px">
            <div style="width:28px;background:var(--accent);border-radius:3px 3px 0 0;height:${Math.round(d.count/mx*60)}px"></div></div>
          <div style="font-size:12px;font-weight:600">${d.count}</div>
          <div style="font-size:11px;color:var(--t3)">${d.dept_name}</div>
        </div>`;}).join('')}</div>`:'<div class="empty">No data</div>'}
    </div>`;
}

// ─── INIT ────────────────────────────────────────────────────
renderNav();
dashboard();
