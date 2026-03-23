const path = require('path');
const fs   = require('fs');
const initSqlJs = require('sql.js');

let db;

async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs();
  const dbPath = path.join(__dirname, 'medicore.db');

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Save helper
  db.save = () => {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  };

  db.pragma = () => {};

  createTables();
  seed();

  return db;
}

function run(sql, params = []) {
  db.run(sql, params);
  db.save();
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return undefined;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function createTables() {
  db.run(`CREATE TABLE IF NOT EXISTS department (
    dept_id INTEGER PRIMARY KEY AUTOINCREMENT, dept_name TEXT UNIQUE NOT NULL,
    location TEXT, total_beds INTEGER DEFAULT 0, occupied_beds INTEGER DEFAULT 0,
    phone_ext TEXT, created_at TEXT DEFAULT (date('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS doctor (
    doctor_id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
    specialty TEXT NOT NULL, dept_id INTEGER, phone TEXT UNIQUE NOT NULL, email TEXT UNIQUE,
    experience INTEGER DEFAULT 0, license_no TEXT, qualification TEXT, schedule TEXT,
    status TEXT DEFAULT 'Available', joining_date TEXT, available_online INTEGER DEFAULT 0,
    consultation_fee REAL DEFAULT 500)`);

  db.run(`CREATE TABLE IF NOT EXISTS patient (
    patient_id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT,
    gender TEXT NOT NULL, dob TEXT NOT NULL, phone TEXT UNIQUE NOT NULL, email TEXT,
    blood_group TEXT NOT NULL, address TEXT, emergency_contact_name TEXT,
    emergency_contact_phone TEXT, insurance_id TEXT, status TEXT DEFAULT 'Active',
    notes TEXT, registered_date TEXT DEFAULT (date('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS room (
    room_id INTEGER PRIMARY KEY AUTOINCREMENT, room_number TEXT UNIQUE NOT NULL,
    room_type TEXT NOT NULL, dept_id INTEGER, floor TEXT, beds INTEGER DEFAULT 1,
    occupied_beds INTEGER DEFAULT 0, rate_per_day REAL DEFAULT 0,
    status TEXT DEFAULT 'Available', amenities TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS room_admission (
    admission_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL, doctor_id INTEGER, admit_date TEXT DEFAULT (date('now')),
    discharge_date TEXT, diagnosis TEXT, status TEXT DEFAULT 'Admitted', notes TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS appointment (
    appointment_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL, dept_id INTEGER, date TEXT NOT NULL, time TEXT NOT NULL,
    reason TEXT, type TEXT DEFAULT 'Consultation', status TEXT DEFAULT 'Pending',
    fee REAL DEFAULT 500, notes TEXT, created_at TEXT DEFAULT (datetime('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS online_consultation (
    consult_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
    platform TEXT DEFAULT 'Video Call', link TEXT, status TEXT DEFAULT 'Scheduled',
    fee REAL DEFAULT 300, symptoms TEXT, prescription TEXT, notes TEXT,
    created_at TEXT DEFAULT (datetime('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS critical_patient (
    critical_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    room_id INTEGER, doctor_id INTEGER, condition TEXT NOT NULL,
    severity TEXT DEFAULT 'Critical', bp TEXT, heart_rate INTEGER, spo2 REAL,
    temperature REAL, ventilator INTEGER DEFAULT 0,
    icu_since TEXT DEFAULT (datetime('now')), last_updated TEXT DEFAULT (datetime('now')),
    notes TEXT, status TEXT DEFAULT 'Active')`);

  db.run(`CREATE TABLE IF NOT EXISTS vitals (
    vital_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    appointment_id INTEGER, bp TEXT, heart_rate INTEGER, temperature REAL,
    spo2 REAL, weight_kg REAL, height_cm REAL,
    recorded_at TEXT DEFAULT (datetime('now')), recorded_by TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS lab_test (
    test_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL, appointment_id INTEGER, test_name TEXT NOT NULL,
    category TEXT, test_date TEXT NOT NULL, result TEXT, normal_range TEXT,
    cost REAL DEFAULT 0, status TEXT DEFAULT 'Pending', tech_notes TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS billing (
    bill_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    appointment_id INTEGER, consult_fee REAL DEFAULT 0, lab_charges REAL DEFAULT 0,
    medicine_charges REAL DEFAULT 0, room_charges REAL DEFAULT 0,
    other_charges REAL DEFAULT 0, discount REAL DEFAULT 0,
    total_amount REAL NOT NULL, bill_date TEXT DEFAULT (date('now')),
    due_date TEXT, status TEXT DEFAULT 'Pending', notes TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS payment (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT, bill_id INTEGER NOT NULL,
    patient_id INTEGER NOT NULL, amount REAL NOT NULL, method TEXT NOT NULL,
    date TEXT DEFAULT (date('now')), transaction_ref TEXT, receipt_no TEXT UNIQUE,
    status TEXT DEFAULT 'Completed', notes TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS inventory (
    item_id INTEGER PRIMARY KEY AUTOINCREMENT, item_name TEXT NOT NULL,
    category TEXT NOT NULL, stock INTEGER DEFAULT 0, unit TEXT NOT NULL,
    reorder_level INTEGER DEFAULT 0, expiry_date TEXT, unit_price REAL DEFAULT 0,
    supplier TEXT, batch_no TEXT, location TEXT, last_restocked TEXT,
    created_at TEXT DEFAULT (datetime('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS prescription (
    rx_id INTEGER PRIMARY KEY AUTOINCREMENT, patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL, appointment_id INTEGER, medicine_name TEXT NOT NULL,
    dosage TEXT, frequency TEXT, duration_days INTEGER, instructions TEXT,
    date TEXT DEFAULT (date('now')))`);

  db.run(`CREATE TABLE IF NOT EXISTS staff (
    staff_id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL,
    last_name TEXT NOT NULL, role TEXT NOT NULL, dept_id INTEGER,
    phone TEXT UNIQUE NOT NULL, email TEXT, shift TEXT DEFAULT 'Morning',
    status TEXT DEFAULT 'On Duty', joining_date TEXT, qualification TEXT)`);

  db.run(`CREATE TABLE IF NOT EXISTS helpline (
    helpline_id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
    number TEXT NOT NULL, category TEXT NOT NULL, available TEXT DEFAULT '24/7',
    description TEXT, active INTEGER DEFAULT 1)`);

  db.run(`CREATE TABLE IF NOT EXISTS ambulance (
    amb_id INTEGER PRIMARY KEY AUTOINCREMENT, vehicle_no TEXT UNIQUE NOT NULL,
    driver_name TEXT NOT NULL, driver_phone TEXT NOT NULL,
    type TEXT DEFAULT 'Basic', status TEXT DEFAULT 'Available',
    last_service TEXT, location TEXT DEFAULT 'Hospital Base')`);

  db.run(`CREATE TABLE IF NOT EXISTS blood_bank (
    blood_id INTEGER PRIMARY KEY AUTOINCREMENT, blood_group TEXT NOT NULL,
    units_available INTEGER DEFAULT 0, units_reserved INTEGER DEFAULT 0,
    last_updated TEXT DEFAULT (date('now')), expiry_date TEXT, donor_count INTEGER DEFAULT 0)`);

  db.save();
}

function seed() {
  const already = get('SELECT COUNT(*) as c FROM department').c;
  if (already > 0) return;

  const depts = [
    ['Cardiology','Block A, 2nd Floor',20,16,'101'],['Neurology','Block B, 3rd Floor',15,10,'102'],
    ['Orthopedics','Block C, 1st Floor',18,8,'103'],['Pediatrics','Block D, 2nd Floor',25,18,'104'],
    ['Oncology','Block E, 4th Floor',12,11,'105'],['Emergency','Ground Floor',10,7,'100'],
    ['Radiology','Block F, 1st Floor',0,0,'106'],['General Surgery','Block G, 3rd Floor',22,14,'107'],
    ['Internal Medicine','Block H, 2nd Floor',30,21,'108'],['Dermatology','Block B, 1st Floor',8,3,'109'],
    ['ICU','Block A, 1st Floor',8,6,'110'],['Psychiatry','Block D, 3rd Floor',10,4,'111'],
  ];
  depts.forEach(d => db.run('INSERT INTO department (dept_name,location,total_beds,occupied_beds,phone_ext) VALUES (?,?,?,?,?)', d));

  const docs = [
    ['Radhakrishnan','V.','Cardiology',1,'9900001111','dr.radha@medicore.com',18,'MBBS,MD','Mon-Fri','Available','2020-01-10',1,800],
    ['Anitha','Sreedharan','Neurology',2,'9900001112','dr.anitha@medicore.com',12,'MBBS,DM','Mon-Sat','In Consultation','2021-03-15',1,700],
    ['Biju','Thomas','Orthopedics',3,'9900001113','dr.biju@medicore.com',9,'MBBS,MS','Tue-Sat','Available','2022-06-01',0,600],
    ['Meera','Krishnan','Pediatrics',4,'9900001114','dr.meera@medicore.com',14,'MBBS,MD','Mon-Fri','On Leave','2019-08-20',1,500],
    ['Vineeth','Nambiar','Oncology',5,'9900001115','dr.vineeth@medicore.com',20,'MBBS,DM','Mon-Thu','Available','2018-11-05',1,1000],
    ['Sreeja','Pillai','Emergency',6,'9900001116','dr.sreeja@medicore.com',8,'MBBS,MD','Rotating','Available','2023-01-15',0,500],
  ];
  docs.forEach(d => db.run('INSERT INTO doctor (first_name,last_name,specialty,dept_id,phone,email,experience,qualification,schedule,status,joining_date,available_online,consultation_fee) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', d));

  const patients = [
    ['Arjun','Menon','Male','1985-04-12','9876543210','arjun.m@email.com','O+','Pattom, TVM',null,null,null,'Active','2024-01-15'],
    ['Priya','Nair','Female','1992-08-23','9876543211','priya.n@email.com','A+','Vellayambalam, TVM',null,null,null,'Active','2024-02-10'],
    ['Rajan','Pillai','Male','1978-11-05','9876543212','rajan.p@email.com','B+','Kazhakuttom, TVM','Sheena Pillai','9876540001',null,'Admitted','2024-01-28'],
    ['Divya','Kumar','Female','2000-03-17','9876543213','divya.k@email.com','AB-','Kowdiar, TVM',null,null,null,'Active','2024-03-02'],
    ['Suresh','Varma','Male','1965-07-30','9876543214','suresh.v@email.com','O-','Nanthancode, TVM','Radha Varma','9876540002',null,'Admitted','2024-03-14'],
    ['Lakshmi','Iyer','Female','1988-12-01','9876543215','lakshmi.i@email.com','A-','Sasthamangalam, TVM',null,null,null,'Active','2024-04-01'],
  ];
  patients.forEach(p => db.run('INSERT INTO patient (first_name,last_name,gender,dob,phone,email,blood_group,address,emergency_contact_name,emergency_contact_phone,insurance_id,status,registered_date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', p));

  const rooms = [
    ['101-A','General Ward',1,'1st Floor',4,3,800,'Available','TV, AC'],
    ['101-B','General Ward',1,'1st Floor',4,2,800,'Available','TV, AC'],
    ['102-A','Semi-Private',2,'2nd Floor',2,1,1500,'Available','TV, AC, Attached Bath'],
    ['ICU-1','ICU',11,'1st Floor',1,1,5000,'Occupied','Ventilator, Monitor'],
    ['ICU-2','ICU',11,'1st Floor',1,1,5000,'Occupied','Ventilator, Monitor'],
    ['ICU-3','ICU',11,'1st Floor',1,0,5000,'Available','Ventilator, Monitor'],
    ['201-A','Private',4,'2nd Floor',1,1,3000,'Occupied','TV, AC, Sofa, Fridge'],
    ['201-B','Private',4,'2nd Floor',1,0,3000,'Available','TV, AC, Sofa, Fridge'],
  ];
  rooms.forEach(r => db.run('INSERT INTO room (room_number,room_type,dept_id,floor,beds,occupied_beds,rate_per_day,status,amenities) VALUES (?,?,?,?,?,?,?,?,?)', r));

  const appts = [
    [1,1,1,'2024-12-20','10:00','Chest pain','Consultation','Confirmed',500],
    [2,2,2,'2024-12-21','11:30','Migraines','Follow-up','Pending',400],
    [3,3,3,'2024-12-22','09:00','Knee pain','Consultation','Completed',500],
    [4,4,4,'2024-12-23','14:00','Fever','Emergency','Cancelled',600],
    [5,5,5,'2024-12-24','15:30','Chemo follow-up','Follow-up','Confirmed',800],
  ];
  appts.forEach(a => db.run('INSERT INTO appointment (patient_id,doctor_id,dept_id,date,time,reason,type,status,fee) VALUES (?,?,?,?,?,?,?,?,?)', a));

  const oc = [
    [1,1,'2024-12-26','11:00','Video Call','https://meet.medicore.com/abc123','Scheduled',600,'Chest tightness'],
    [2,2,'2024-12-27','14:00','Video Call','https://meet.medicore.com/def456','Completed',500,'Recurring headache'],
  ];
  oc.forEach(o => db.run('INSERT INTO online_consultation (patient_id,doctor_id,date,time,platform,link,status,fee,symptoms) VALUES (?,?,?,?,?,?,?,?,?)', o));

  db.run('INSERT INTO critical_patient (patient_id,room_id,doctor_id,condition,severity,bp,heart_rate,spo2,temperature,ventilator,notes,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [3,4,1,'Post-cardiac arrest','Critical','90/60',110,94,37.8,1,'Hourly monitoring','Active']);
  db.run('INSERT INTO critical_patient (patient_id,room_id,doctor_id,condition,severity,bp,heart_rate,spo2,temperature,ventilator,notes,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', [5,5,5,'Sepsis secondary to chemo','Critical','100/70',98,96,38.2,0,'IV antibiotics started','Active']);

  const labs = [
    [1,1,1,'CBC','Haematology','2024-12-20','All normal',350,'Completed'],
    [3,3,2,'X-Ray Knee','Radiology','2024-12-22','Mild arthritis',600,'Completed'],
    [5,5,3,'Tumor Markers','Oncology','2024-12-24','—',2800,'Processing'],
    [2,2,null,'MRI Brain','Radiology','2024-12-21','—',4500,'Pending'],
  ];
  labs.forEach(l => db.run('INSERT INTO lab_test (patient_id,doctor_id,appointment_id,test_name,category,test_date,result,cost,status) VALUES (?,?,?,?,?,?,?,?,?)', l));

  const bills = [
    [1,1,500,1200,850,0,0,0,2550,'2024-12-20','Paid'],
    [3,3,500,0,320,800,0,0,1620,'2024-12-22','Pending'],
    [5,5,800,4500,2100,5000,0,500,11900,'2024-12-24','Partially Paid'],
  ];
  bills.forEach(b => db.run('INSERT INTO billing (patient_id,appointment_id,consult_fee,lab_charges,medicine_charges,room_charges,other_charges,discount,total_amount,bill_date,status) VALUES (?,?,?,?,?,?,?,?,?,?,?)', b));

  db.run('INSERT INTO payment (bill_id,patient_id,amount,method,date,transaction_ref,receipt_no,status) VALUES (?,?,?,?,?,?,?,?)', [1,1,2550,'UPI','2024-12-20','UPI202412201','RCP-0001','Completed']);
  db.run('INSERT INTO payment (bill_id,patient_id,amount,method,date,transaction_ref,receipt_no,status) VALUES (?,?,?,?,?,?,?,?)', [3,5,5000,'Card','2024-12-24','CARD202412241','RCP-0002','Completed']);

  const inv = [
    ['Paracetamol 500mg','Medicine',500,'Tablets',100,'2026-06-30',2.5,'MediSupply Co','BATCH-001'],
    ['Amoxicillin 250mg','Medicine',80,'Capsules',100,'2025-12-31',8,'PharmaPlus','BATCH-002'],
    ['Surgical Gloves M','PPE',200,'Pairs',50,'2027-01-01',15,'SafeGlove','BATCH-003'],
    ['Saline IV 500ml','IV Fluids',30,'Bags',50,'2025-09-30',45,'IVCare India','BATCH-004'],
    ['Insulin Syringes','Consumables',350,'Pieces',100,'2026-03-15',5,'SyringeWorld','BATCH-005'],
    ['Blood Glucose Strips','Diagnostics',12,'Boxes',20,'2025-11-20',220,'DiagnosticHub','BATCH-006'],
    ['Morphine 10mg','Medicine',45,'Vials',20,'2025-08-15',180,'NovaPharma','BATCH-007'],
    ['N95 Masks','PPE',300,'Pieces',100,'2026-12-31',35,'SafeGear','BATCH-008'],
  ];
  inv.forEach(i => db.run('INSERT INTO inventory (item_name,category,stock,unit,reorder_level,expiry_date,unit_price,supplier,batch_no) VALUES (?,?,?,?,?,?,?,?,?)', i));

  db.run("INSERT INTO prescription (patient_id,doctor_id,appointment_id,medicine_name,dosage,frequency,duration_days,instructions) VALUES (?,?,?,?,?,?,?,?)", [1,1,1,'Atorvastatin 20mg','1 tablet','Once daily at night',30,'Take after food']);
  db.run("INSERT INTO prescription (patient_id,doctor_id,appointment_id,medicine_name,dosage,frequency,duration_days,instructions) VALUES (?,?,?,?,?,?,?,?)", [2,2,2,'Sumatriptan 50mg','1 tablet','As needed',10,'Take at migraine onset']);

  const staffList = [
    ['Anjali','Raju','Head Nurse',6,'9811001101','anjali.r@medicore.com','Morning','On Duty','2021-05-01','BSc Nursing'],
    ['Ramesh','Babu','Pharmacist',null,'9811001102','ramesh.b@medicore.com','Evening','Off Duty','2020-08-15','B.Pharm'],
    ['Smitha','George','Lab Technician',null,'9811001103','smitha.g@medicore.com','Morning','On Duty','2022-01-10','DMLT'],
    ['Anoop','Chandran','Receptionist',null,'9811001104','anoop.c@medicore.com','Morning','On Duty','2023-03-20','BCom'],
  ];
  staffList.forEach(s => db.run('INSERT INTO staff (first_name,last_name,role,dept_id,phone,email,shift,status,joining_date,qualification) VALUES (?,?,?,?,?,?,?,?,?,?)', s));

  const helplines = [
    ['Emergency (General)','108','Emergency','24/7','Ambulance and emergency services'],
    ['Hospital Reception','+91 471 234 5678','Reception','24/7','Main reception desk'],
    ['ICU Nurse Station','+91 471 234 5679','ICU','24/7','Direct ICU contact'],
    ['Poison Control','1800-425-1213','Poison Control','24/7','National poison control helpline'],
    ['Mental Health Helpline','9152987821','Mental Health','Mon-Sat 8am-10pm','Psychological first aid'],
    ['Blood Bank','+91 471 234 5680','Blood Bank','24/7','Emergency blood requests'],
    ['Ambulance (Hospital)','+91 471 234 5690','Ambulance','24/7','MediCore ambulance dispatch'],
    ['Women Helpline','181','Women Safety','24/7','Government women helpline'],
    ['Child Helpline','1098','Pediatric Emergency','24/7','National child helpline'],
  ];
  helplines.forEach(h => db.run('INSERT INTO helpline (name,number,category,available,description) VALUES (?,?,?,?,?)', h));

  const ambs = [
    ['KL-01-AB-1234','Rajesh Kumar','9800001111','ALS','Available','2024-06-01','Hospital Base'],
    ['KL-01-AB-5678','Sunil Das','9800001112','BLS','On Route','2024-05-15','City Centre'],
    ['KL-01-AB-9012','Arun Nair','9800001113','ALS','Available','2024-07-01','Hospital Base'],
  ];
  ambs.forEach(a => db.run('INSERT INTO ambulance (vehicle_no,driver_name,driver_phone,type,status,last_service,location) VALUES (?,?,?,?,?,?,?)', a));

  const blood = [
    ['A+',18,3,'2025-06-30',22],['A-',5,1,'2025-06-30',6],
    ['B+',22,2,'2025-06-30',28],['B-',4,0,'2025-06-30',5],
    ['AB+',8,1,'2025-06-30',10],['AB-',2,0,'2025-06-30',2],
    ['O+',30,5,'2025-06-30',38],['O-',6,2,'2025-06-30',8],
  ];
  blood.forEach(b => db.run('INSERT INTO blood_bank (blood_group,units_available,units_reserved,expiry_date,donor_count) VALUES (?,?,?,?,?)', b));

  db.save();
  console.log('✅ Database seeded');
}

module.exports = { getDb, run, get, all };
