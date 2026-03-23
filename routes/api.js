const express = require('express');
const router  = express.Router();
const { getDb, run, get, all } = require('../db/database');

const wrap = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { console.error(e.message); res.status(500).json({ error: e.message }); }
};

const today = () => new Date().toISOString().split('T')[0];

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', wrap(async (req, res) => {
  res.json({
    patients:       get('SELECT COUNT(*) as c FROM patient').c,
    admitted:       get("SELECT COUNT(*) as c FROM patient WHERE status='Admitted'").c,
    doctors:        get('SELECT COUNT(*) as c FROM doctor').c,
    todayAppts:     get('SELECT COUNT(*) as c FROM appointment WHERE date=?', [today()]).c,
    pendingAppts:   get("SELECT COUNT(*) as c FROM appointment WHERE status='Pending'").c,
    criticalCount:  get("SELECT COUNT(*) as c FROM critical_patient WHERE status='Active'").c,
    availableRooms: get("SELECT COUNT(*) as c FROM room WHERE status='Available'").c,
    totalRooms:     get('SELECT COUNT(*) as c FROM room').c,
    lowStock:       get('SELECT COUNT(*) as c FROM inventory WHERE stock < reorder_level').c,
    pendingBills:   get("SELECT COALESCE(SUM(total_amount),0) as s FROM billing WHERE status='Pending'").s,
    totalCollected: get("SELECT COALESCE(SUM(amount),0) as s FROM payment WHERE status='Completed'").s,
    onlineScheduled:get("SELECT COUNT(*) as c FROM online_consultation WHERE status='Scheduled'").c,
    labPending:     get("SELECT COUNT(*) as c FROM lab_test WHERE status='Pending'").c,
    ambulanceAvail: get("SELECT COUNT(*) as c FROM ambulance WHERE status='Available'").c,
    bloodUnits:     get('SELECT COALESCE(SUM(units_available),0) as s FROM blood_bank').s,
  });
}));

// ── DEPARTMENTS ──────────────────────────────────────────────
router.get('/departments', wrap(async (req, res) => res.json(all('SELECT * FROM department ORDER BY dept_id'))));
router.post('/departments', wrap(async (req, res) => {
  const { dept_name, location, total_beds, phone_ext } = req.body;
  run('INSERT INTO department (dept_name,location,total_beds,phone_ext) VALUES (?,?,?,?)', [dept_name, location, total_beds||0, phone_ext||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ dept_id: r.id });
}));
router.put('/departments/:id', wrap(async (req, res) => {
  const { dept_name, location, total_beds, occupied_beds, phone_ext } = req.body;
  run('UPDATE department SET dept_name=?,location=?,total_beds=?,occupied_beds=?,phone_ext=? WHERE dept_id=?', [dept_name, location, total_beds||0, occupied_beds||0, phone_ext||null, req.params.id]);
  res.json({ success: true });
}));
router.delete('/departments/:id', wrap(async (req, res) => { run('DELETE FROM department WHERE dept_id=?', [req.params.id]); res.json({ success: true }); }));

// ── PATIENTS ─────────────────────────────────────────────────
router.get('/patients', wrap(async (req, res) => {
  const q = req.query.q || '';
  const rows = q
    ? all("SELECT * FROM patient WHERE first_name||' '||last_name LIKE ? OR phone LIKE ? ORDER BY patient_id DESC", [`%${q}%`, `%${q}%`])
    : all('SELECT * FROM patient ORDER BY patient_id DESC');
  res.json(rows);
}));
router.get('/patients/:id', wrap(async (req, res) => {
  const p = get('SELECT * FROM patient WHERE patient_id=?', [req.params.id]);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.appointments = all('SELECT a.*,d.first_name||" "||d.last_name as doctor_name FROM appointment a LEFT JOIN doctor d ON a.doctor_id=d.doctor_id WHERE a.patient_id=? ORDER BY a.date DESC', [req.params.id]);
  res.json(p);
}));
router.post('/patients', wrap(async (req, res) => {
  const { first_name,last_name,gender,dob,phone,email,blood_group,address,emergency_contact_name,emergency_contact_phone,insurance_id,status,notes } = req.body;
  run('INSERT INTO patient (first_name,last_name,gender,dob,phone,email,blood_group,address,emergency_contact_name,emergency_contact_phone,insurance_id,status,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [first_name,last_name,gender,dob,phone,email||null,blood_group,address||null,emergency_contact_name||null,emergency_contact_phone||null,insurance_id||null,status||'Active',notes||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ patient_id: r.id });
}));
router.put('/patients/:id', wrap(async (req, res) => {
  const { first_name,last_name,gender,dob,phone,email,blood_group,address,emergency_contact_name,emergency_contact_phone,insurance_id,status,notes } = req.body;
  run('UPDATE patient SET first_name=?,last_name=?,gender=?,dob=?,phone=?,email=?,blood_group=?,address=?,emergency_contact_name=?,emergency_contact_phone=?,insurance_id=?,status=?,notes=? WHERE patient_id=?',
    [first_name,last_name,gender,dob,phone,email||null,blood_group,address||null,emergency_contact_name||null,emergency_contact_phone||null,insurance_id||null,status,notes||null,req.params.id]);
  res.json({ success: true });
}));
router.delete('/patients/:id', wrap(async (req, res) => { run('DELETE FROM patient WHERE patient_id=?', [req.params.id]); res.json({ success: true }); }));

// ── DOCTORS ──────────────────────────────────────────────────
router.get('/doctors', wrap(async (req, res) => res.json(all('SELECT d.*,dep.dept_name FROM doctor d LEFT JOIN department dep ON d.dept_id=dep.dept_id ORDER BY d.doctor_id'))));
router.post('/doctors', wrap(async (req, res) => {
  const { first_name,last_name,specialty,dept_id,phone,email,experience,license_no,qualification,schedule,status,joining_date,available_online,consultation_fee } = req.body;
  run('INSERT INTO doctor (first_name,last_name,specialty,dept_id,phone,email,experience,license_no,qualification,schedule,status,joining_date,available_online,consultation_fee) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [first_name,last_name,specialty,dept_id||null,phone,email||null,experience||0,license_no||null,qualification||null,schedule||null,status||'Available',joining_date||null,available_online?1:0,consultation_fee||500]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ doctor_id: r.id });
}));
router.put('/doctors/:id', wrap(async (req, res) => {
  const { first_name,last_name,specialty,dept_id,phone,email,experience,license_no,qualification,schedule,status,available_online,consultation_fee } = req.body;
  run('UPDATE doctor SET first_name=?,last_name=?,specialty=?,dept_id=?,phone=?,email=?,experience=?,license_no=?,qualification=?,schedule=?,status=?,available_online=?,consultation_fee=? WHERE doctor_id=?',
    [first_name,last_name,specialty,dept_id||null,phone,email||null,experience||0,license_no||null,qualification||null,schedule||null,status,available_online?1:0,consultation_fee||500,req.params.id]);
  res.json({ success: true });
}));
router.delete('/doctors/:id', wrap(async (req, res) => { run('DELETE FROM doctor WHERE doctor_id=?', [req.params.id]); res.json({ success: true }); }));

// ── ROOMS ────────────────────────────────────────────────────
router.get('/rooms', wrap(async (req, res) => res.json(all('SELECT r.*,d.dept_name FROM room r LEFT JOIN department d ON r.dept_id=d.dept_id ORDER BY r.room_id'))));
router.post('/rooms', wrap(async (req, res) => {
  const { room_number,room_type,dept_id,floor,beds,rate_per_day,status,amenities } = req.body;
  run('INSERT INTO room (room_number,room_type,dept_id,floor,beds,rate_per_day,status,amenities) VALUES (?,?,?,?,?,?,?,?)',
    [room_number,room_type,dept_id||null,floor||null,beds||1,rate_per_day||0,status||'Available',amenities||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ room_id: r.id });
}));
router.put('/rooms/:id', wrap(async (req, res) => {
  const { room_number,room_type,dept_id,floor,beds,occupied_beds,rate_per_day,status,amenities } = req.body;
  run('UPDATE room SET room_number=?,room_type=?,dept_id=?,floor=?,beds=?,occupied_beds=?,rate_per_day=?,status=?,amenities=? WHERE room_id=?',
    [room_number,room_type,dept_id||null,floor||null,beds||1,occupied_beds||0,rate_per_day||0,status,amenities||null,req.params.id]);
  res.json({ success: true });
}));
router.delete('/rooms/:id', wrap(async (req, res) => { run('DELETE FROM room WHERE room_id=?', [req.params.id]); res.json({ success: true }); }));

// ── ADMISSIONS ───────────────────────────────────────────────
router.get('/admissions', wrap(async (req, res) => res.json(all('SELECT ra.*,p.first_name||" "||p.last_name as patient_name,r.room_number,r.room_type,d.first_name||" "||d.last_name as doctor_name FROM room_admission ra LEFT JOIN patient p ON ra.patient_id=p.patient_id LEFT JOIN room r ON ra.room_id=r.room_id LEFT JOIN doctor d ON ra.doctor_id=d.doctor_id ORDER BY ra.admission_id DESC'))));
router.post('/admissions', wrap(async (req, res) => {
  const { patient_id,room_id,doctor_id,admit_date,diagnosis,notes } = req.body;
  run('INSERT INTO room_admission (patient_id,room_id,doctor_id,admit_date,diagnosis,notes) VALUES (?,?,?,?,?,?)',
    [patient_id,room_id,doctor_id||null,admit_date||today(),diagnosis||null,notes||null]);
  run("UPDATE room SET occupied_beds=occupied_beds+1 WHERE room_id=?", [room_id]);
  run("UPDATE patient SET status='Admitted' WHERE patient_id=?", [patient_id]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ admission_id: r.id });
}));
router.patch('/admissions/:id/discharge', wrap(async (req, res) => {
  const adm = get('SELECT * FROM room_admission WHERE admission_id=?', [req.params.id]);
  run("UPDATE room_admission SET status='Discharged',discharge_date=? WHERE admission_id=?", [today(), req.params.id]);
  run("UPDATE room SET occupied_beds=MAX(0,occupied_beds-1),status='Available' WHERE room_id=?", [adm.room_id]);
  run("UPDATE patient SET status='Discharged' WHERE patient_id=?", [adm.patient_id]);
  res.json({ success: true });
}));

// ── APPOINTMENTS ─────────────────────────────────────────────
router.get('/appointments', wrap(async (req, res) => {
  const { status, date } = req.query;
  let sql = 'SELECT a.*,p.first_name||" "||p.last_name as patient_name,d.first_name||" "||d.last_name as doctor_name,dep.dept_name FROM appointment a LEFT JOIN patient p ON a.patient_id=p.patient_id LEFT JOIN doctor d ON a.doctor_id=d.doctor_id LEFT JOIN department dep ON a.dept_id=dep.dept_id WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND a.status=?'; params.push(status); }
  if (date)   { sql += ' AND a.date=?';   params.push(date); }
  sql += ' ORDER BY a.date DESC, a.time DESC';
  res.json(all(sql, params));
}));
router.post('/appointments', wrap(async (req, res) => {
  const { patient_id,doctor_id,dept_id,date,time,reason,type,status,fee,notes } = req.body;
  run('INSERT INTO appointment (patient_id,doctor_id,dept_id,date,time,reason,type,status,fee,notes) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [patient_id,doctor_id,dept_id||null,date,time,reason||null,type||'Consultation',status||'Pending',fee||500,notes||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ appointment_id: r.id });
}));
router.patch('/appointments/:id/status', wrap(async (req, res) => {
  run('UPDATE appointment SET status=? WHERE appointment_id=?', [req.body.status, req.params.id]);
  res.json({ success: true });
}));
router.delete('/appointments/:id', wrap(async (req, res) => { run('DELETE FROM appointment WHERE appointment_id=?', [req.params.id]); res.json({ success: true }); }));

// ── ONLINE CONSULTATIONS ─────────────────────────────────────
router.get('/online-consultations', wrap(async (req, res) => res.json(all('SELECT oc.*,p.first_name||" "||p.last_name as patient_name,d.first_name||" "||d.last_name as doctor_name FROM online_consultation oc LEFT JOIN patient p ON oc.patient_id=p.patient_id LEFT JOIN doctor d ON oc.doctor_id=d.doctor_id ORDER BY oc.date DESC'))));
router.post('/online-consultations', wrap(async (req, res) => {
  const { patient_id,doctor_id,date,time,platform,link,fee,symptoms,notes } = req.body;
  run('INSERT INTO online_consultation (patient_id,doctor_id,date,time,platform,link,fee,symptoms,notes) VALUES (?,?,?,?,?,?,?,?,?)',
    [patient_id,doctor_id,date,time,platform||'Video Call',link||null,fee||300,symptoms||null,notes||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ consult_id: r.id });
}));
router.patch('/online-consultations/:id', wrap(async (req, res) => {
  const { status, prescription, notes } = req.body;
  run('UPDATE online_consultation SET status=?,prescription=?,notes=? WHERE consult_id=?', [status,prescription||null,notes||null,req.params.id]);
  res.json({ success: true });
}));
router.delete('/online-consultations/:id', wrap(async (req, res) => { run('DELETE FROM online_consultation WHERE consult_id=?', [req.params.id]); res.json({ success: true }); }));

// ── CRITICAL PATIENTS ────────────────────────────────────────
router.get('/critical', wrap(async (req, res) => res.json(all('SELECT cp.*,p.first_name||" "||p.last_name as patient_name,r.room_number,d.first_name||" "||d.last_name as doctor_name FROM critical_patient cp LEFT JOIN patient p ON cp.patient_id=p.patient_id LEFT JOIN room r ON cp.room_id=r.room_id LEFT JOIN doctor d ON cp.doctor_id=d.doctor_id ORDER BY cp.critical_id'))));
router.post('/critical', wrap(async (req, res) => {
  const { patient_id,room_id,doctor_id,condition,severity,bp,heart_rate,spo2,temperature,ventilator,notes } = req.body;
  run('INSERT INTO critical_patient (patient_id,room_id,doctor_id,condition,severity,bp,heart_rate,spo2,temperature,ventilator,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [patient_id,room_id||null,doctor_id||null,condition,severity||'Critical',bp||null,heart_rate||null,spo2||null,temperature||null,ventilator?1:0,notes||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ critical_id: r.id });
}));
router.put('/critical/:id', wrap(async (req, res) => {
  const { condition,severity,bp,heart_rate,spo2,temperature,ventilator,notes,status } = req.body;
  run('UPDATE critical_patient SET condition=?,severity=?,bp=?,heart_rate=?,spo2=?,temperature=?,ventilator=?,notes=?,status=? WHERE critical_id=?',
    [condition,severity,bp||null,heart_rate||null,spo2||null,temperature||null,ventilator?1:0,notes||null,status||'Active',req.params.id]);
  res.json({ success: true });
}));

// ── LAB TESTS ────────────────────────────────────────────────
router.get('/lab-tests', wrap(async (req, res) => res.json(all('SELECT l.*,p.first_name||" "||p.last_name as patient_name,d.first_name||" "||d.last_name as doctor_name FROM lab_test l LEFT JOIN patient p ON l.patient_id=p.patient_id LEFT JOIN doctor d ON l.doctor_id=d.doctor_id ORDER BY l.test_date DESC'))));
router.post('/lab-tests', wrap(async (req, res) => {
  const { patient_id,doctor_id,appointment_id,test_name,category,test_date,cost } = req.body;
  run('INSERT INTO lab_test (patient_id,doctor_id,appointment_id,test_name,category,test_date,cost) VALUES (?,?,?,?,?,?,?)',
    [patient_id,doctor_id,appointment_id||null,test_name,category||null,test_date,cost||0]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ test_id: r.id });
}));
router.patch('/lab-tests/:id', wrap(async (req, res) => {
  const { status,result,tech_notes } = req.body;
  run('UPDATE lab_test SET status=?,result=?,tech_notes=? WHERE test_id=?', [status,result||null,tech_notes||null,req.params.id]);
  res.json({ success: true });
}));
router.delete('/lab-tests/:id', wrap(async (req, res) => { run('DELETE FROM lab_test WHERE test_id=?', [req.params.id]); res.json({ success: true }); }));

// ── BILLING ──────────────────────────────────────────────────
router.get('/billing', wrap(async (req, res) => res.json(all('SELECT b.*,p.first_name||" "||p.last_name as patient_name FROM billing b LEFT JOIN patient p ON b.patient_id=p.patient_id ORDER BY b.bill_id DESC'))));
router.post('/billing', wrap(async (req, res) => {
  const { patient_id,appointment_id,consult_fee,lab_charges,medicine_charges,room_charges,other_charges,discount,status,notes,due_date } = req.body;
  const cf=+consult_fee||0,lc=+lab_charges||0,mc=+medicine_charges||0,rc=+room_charges||0,oc=+other_charges||0,dc=+discount||0;
  const total = cf+lc+mc+rc+oc-dc;
  run('INSERT INTO billing (patient_id,appointment_id,consult_fee,lab_charges,medicine_charges,room_charges,other_charges,discount,total_amount,status,notes,due_date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    [patient_id,appointment_id||null,cf,lc,mc,rc,oc,dc,total,status||'Pending',notes||null,due_date||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ bill_id: r.id, total_amount: total });
}));
router.patch('/billing/:id/status', wrap(async (req, res) => {
  run('UPDATE billing SET status=? WHERE bill_id=?', [req.body.status, req.params.id]);
  res.json({ success: true });
}));
router.delete('/billing/:id', wrap(async (req, res) => { run('DELETE FROM billing WHERE bill_id=?', [req.params.id]); res.json({ success: true }); }));

// ── PAYMENTS ─────────────────────────────────────────────────
router.get('/payments', wrap(async (req, res) => res.json(all('SELECT py.*,p.first_name||" "||p.last_name as patient_name FROM payment py LEFT JOIN patient p ON py.patient_id=p.patient_id ORDER BY py.payment_id DESC'))));
router.post('/payments', wrap(async (req, res) => {
  const { bill_id,patient_id,amount,method,date,transaction_ref,notes } = req.body;
  const receipt = 'RCP-' + Date.now();
  run('INSERT INTO payment (bill_id,patient_id,amount,method,date,transaction_ref,receipt_no,notes) VALUES (?,?,?,?,?,?,?,?)',
    [bill_id,patient_id,+amount,method,date||today(),transaction_ref||null,receipt,notes||null]);
  const bill = get('SELECT * FROM billing WHERE bill_id=?', [bill_id]);
  const paid = get("SELECT COALESCE(SUM(amount),0) as s FROM payment WHERE bill_id=? AND status='Completed'", [bill_id]).s;
  const newStatus = paid >= bill.total_amount ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Pending';
  run('UPDATE billing SET status=? WHERE bill_id=?', [newStatus, bill_id]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ payment_id: r.id, receipt_no: receipt });
}));

// ── INVENTORY ────────────────────────────────────────────────
router.get('/inventory', wrap(async (req, res) => res.json(all('SELECT * FROM inventory ORDER BY item_id'))));
router.post('/inventory', wrap(async (req, res) => {
  const { item_name,category,stock,unit,reorder_level,expiry_date,unit_price,supplier,batch_no,location } = req.body;
  run('INSERT INTO inventory (item_name,category,stock,unit,reorder_level,expiry_date,unit_price,supplier,batch_no,location,last_restocked) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [item_name,category,+stock||0,unit,+reorder_level||0,expiry_date||null,+unit_price||0,supplier||null,batch_no||null,location||null,today()]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ item_id: r.id });
}));
router.put('/inventory/:id', wrap(async (req, res) => {
  const { item_name,category,stock,unit,reorder_level,expiry_date,unit_price,supplier,batch_no,location } = req.body;
  run('UPDATE inventory SET item_name=?,category=?,stock=?,unit=?,reorder_level=?,expiry_date=?,unit_price=?,supplier=?,batch_no=?,location=?,last_restocked=? WHERE item_id=?',
    [item_name,category,+stock||0,unit,+reorder_level||0,expiry_date||null,+unit_price||0,supplier||null,batch_no||null,location||null,today(),req.params.id]);
  res.json({ success: true });
}));
router.delete('/inventory/:id', wrap(async (req, res) => { run('DELETE FROM inventory WHERE item_id=?', [req.params.id]); res.json({ success: true }); }));

// ── PRESCRIPTIONS ────────────────────────────────────────────
router.get('/prescriptions', wrap(async (req, res) => res.json(all('SELECT pr.*,p.first_name||" "||p.last_name as patient_name,d.first_name||" "||d.last_name as doctor_name FROM prescription pr LEFT JOIN patient p ON pr.patient_id=p.patient_id LEFT JOIN doctor d ON pr.doctor_id=d.doctor_id ORDER BY pr.date DESC'))));
router.post('/prescriptions', wrap(async (req, res) => {
  const { patient_id,doctor_id,appointment_id,medicine_name,dosage,frequency,duration_days,instructions } = req.body;
  run('INSERT INTO prescription (patient_id,doctor_id,appointment_id,medicine_name,dosage,frequency,duration_days,instructions) VALUES (?,?,?,?,?,?,?,?)',
    [patient_id,doctor_id,appointment_id||null,medicine_name,dosage||null,frequency||null,duration_days||null,instructions||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ rx_id: r.id });
}));
router.delete('/prescriptions/:id', wrap(async (req, res) => { run('DELETE FROM prescription WHERE rx_id=?', [req.params.id]); res.json({ success: true }); }));

// ── STAFF ────────────────────────────────────────────────────
router.get('/staff', wrap(async (req, res) => res.json(all('SELECT s.*,d.dept_name FROM staff s LEFT JOIN department d ON s.dept_id=d.dept_id ORDER BY s.staff_id'))));
router.post('/staff', wrap(async (req, res) => {
  const { first_name,last_name,role,dept_id,phone,email,shift,status,joining_date,qualification } = req.body;
  run('INSERT INTO staff (first_name,last_name,role,dept_id,phone,email,shift,status,joining_date,qualification) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [first_name,last_name,role,dept_id||null,phone,email||null,shift||'Morning',status||'On Duty',joining_date||null,qualification||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ staff_id: r.id });
}));
router.put('/staff/:id', wrap(async (req, res) => {
  const { first_name,last_name,role,dept_id,phone,email,shift,status } = req.body;
  run('UPDATE staff SET first_name=?,last_name=?,role=?,dept_id=?,phone=?,email=?,shift=?,status=? WHERE staff_id=?',
    [first_name,last_name,role,dept_id||null,phone,email||null,shift,status,req.params.id]);
  res.json({ success: true });
}));
router.delete('/staff/:id', wrap(async (req, res) => { run('DELETE FROM staff WHERE staff_id=?', [req.params.id]); res.json({ success: true }); }));

// ── HELPLINE ─────────────────────────────────────────────────
router.get('/helpline', wrap(async (req, res) => res.json(all('SELECT * FROM helpline ORDER BY helpline_id'))));
router.post('/helpline', wrap(async (req, res) => {
  const { name,number,category,available,description } = req.body;
  run('INSERT INTO helpline (name,number,category,available,description) VALUES (?,?,?,?,?)', [name,number,category,available||'24/7',description||null]);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ helpline_id: r.id });
}));
router.put('/helpline/:id', wrap(async (req, res) => {
  const { name,number,category,available,description,active } = req.body;
  run('UPDATE helpline SET name=?,number=?,category=?,available=?,description=?,active=? WHERE helpline_id=?', [name,number,category,available,description||null,active?1:0,req.params.id]);
  res.json({ success: true });
}));
router.delete('/helpline/:id', wrap(async (req, res) => { run('DELETE FROM helpline WHERE helpline_id=?', [req.params.id]); res.json({ success: true }); }));

// ── AMBULANCE ────────────────────────────────────────────────
router.get('/ambulance', wrap(async (req, res) => res.json(all('SELECT * FROM ambulance ORDER BY amb_id'))));
router.post('/ambulance', wrap(async (req, res) => {
  const { vehicle_no,driver_name,driver_phone,type,status,last_service,location } = req.body;
  run('INSERT INTO ambulance (vehicle_no,driver_name,driver_phone,type,status,last_service,location) VALUES (?,?,?,?,?,?,?)',
    [vehicle_no,driver_name,driver_phone,type||'Basic',status||'Available',last_service||null,location||'Hospital Base']);
  const r = get('SELECT last_insert_rowid() as id'); res.json({ amb_id: r.id });
}));
router.put('/ambulance/:id', wrap(async (req, res) => {
  const { vehicle_no,driver_name,driver_phone,type,status,last_service,location } = req.body;
  run('UPDATE ambulance SET vehicle_no=?,driver_name=?,driver_phone=?,type=?,status=?,last_service=?,location=? WHERE amb_id=?',
    [vehicle_no,driver_name,driver_phone,type,status,last_service||null,location||'Hospital Base',req.params.id]);
  res.json({ success: true });
}));
router.delete('/ambulance/:id', wrap(async (req, res) => { run('DELETE FROM ambulance WHERE amb_id=?', [req.params.id]); res.json({ success: true }); }));

// ── BLOOD BANK ───────────────────────────────────────────────
router.get('/blood-bank', wrap(async (req, res) => res.json(all('SELECT * FROM blood_bank ORDER BY blood_id'))));
router.put('/blood-bank/:id', wrap(async (req, res) => {
  const { units_available,units_reserved,expiry_date,donor_count } = req.body;
  run("UPDATE blood_bank SET units_available=?,units_reserved=?,expiry_date=?,donor_count=?,last_updated=date('now') WHERE blood_id=?",
    [+units_available||0,+units_reserved||0,expiry_date||null,+donor_count||0,req.params.id]);
  res.json({ success: true });
}));

// ── REPORTS ──────────────────────────────────────────────────
router.get('/reports/revenue', wrap(async (req, res) => res.json(all("SELECT strftime('%Y-%m',bill_date) as month,SUM(total_amount) as total,COUNT(*) as count FROM billing GROUP BY month ORDER BY month DESC LIMIT 12"))));
router.get('/reports/dept-appointments', wrap(async (req, res) => res.json(all('SELECT dep.dept_name,COUNT(*) as count FROM appointment a LEFT JOIN department dep ON a.dept_id=dep.dept_id GROUP BY a.dept_id ORDER BY count DESC'))));
router.get('/reports/payment-methods', wrap(async (req, res) => res.json(all("SELECT method,COUNT(*) as count,SUM(amount) as total FROM payment WHERE status='Completed' GROUP BY method"))));

module.exports = router;
