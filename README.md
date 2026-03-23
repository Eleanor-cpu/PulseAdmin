# MediCore Hospital Administration System v2

## Project Structure

```
medicore-hms/
├── app.js                  ← Main server (run this)
├── package.json            ← Dependencies list
├── db/
│   └── database.js         ← Database setup + all 18 tables + seed data
├── routes/
│   └── api.js              ← All REST API endpoints
└── public/
    ├── index.html          ← Main webpage
    ├── css/
    │   └── style.css       ← All styling
    └── js/
        └── app.js          ← All frontend logic
```

## How to Run (Windows Command Prompt)

### Step 1 — Install Node.js
Download from: https://nodejs.org  
Choose the LTS version. Install it normally.

### Step 2 — Open Command Prompt in the project folder
- Open the `medicore-hms` folder in File Explorer
- Click the address bar at the top, type `cmd`, press Enter

### Step 3 — Install dependencies (do this ONCE only)
```
npm install
```
Wait for it to finish. It will create a `node_modules` folder.

### Step 4 — Start the server
```
node app.js
```

### Step 5 — Open the website
Open your browser and go to:
```
http://localhost:3000
```

### To stop the server
Press `Ctrl + C` in the command prompt.

### To start again next time
Just open command prompt in the folder and run:
```
node app.js
```

---

## Tables / Modules

| Module | Description |
|--------|-------------|
| Patients | Full patient registry with emergency contacts |
| Doctors | Doctor profiles, specialty, online availability |
| Appointments | Book, confirm, complete, cancel appointments |
| Departments | All hospital departments with bed tracking |
| Rooms | Room management — General, Private, ICU, OT etc. |
| Admissions | Admit/discharge patients to rooms |
| Critical Patients | ICU monitoring with live vitals |
| Online Consultations | Schedule video/phone/chat consultations |
| Laboratory | Order tests, enter results |
| Prescriptions | Doctor prescriptions per patient |
| Inventory | Stock management with low-stock alerts |
| Blood Bank | Blood group-wise unit tracking |
| Staff | Nurses, pharmacists, technicians etc. |
| Billing | Multi-line invoices with discount support |
| Payments | Record payments, auto-generate receipts |
| Ambulance | Fleet management and driver tracking |
| Helpline | Emergency numbers and service directory |
| Reports | Revenue charts, dept analytics |

---

## Common Issues

| Problem | Fix |
|---------|-----|
| `node` not recognized | Node.js not installed — download from nodejs.org |
| `Cannot find module 'express'` | Run `npm install` first |
| Port 3000 in use | Run `set PORT=3001 && node app.js` and go to localhost:3001 |
| Page shows but data is empty | Database seeds automatically — check terminal for errors |
