const express      = require('express');
const jwt          = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const path         = require('path');
const fs           = require('fs');

const app        = express();
const PORT       = 3000;
const SECRET_KEY = 'manswini_super_secret_key_2024';
const DATA_FILE  = path.join(__dirname, 'data.json');

// ── TWO FIXED USERS ────────────────────────────────────────────────────────
const SYSTEM_USERS = [
  { id:1, username:'receptionist', name:'Receptionist',  role:'receptionist', password:'recep2024'         },
  { id:2, username:'labmanager',   name:'Lab Manager',   role:'lab-manager',  password:'manaswini23022004' },
];

// ── BUILT-IN TEST CATALOG ──────────────────────────────────────────────────
const BUILT_IN_TESTS = [
  { id:'CBC',     name:'Complete Blood Count (CBC)',  dept:'HAEMATOLOGY',   sampleType:'Whole Blood EDTA',       price:350,  isBuiltIn:true,
    params:[{name:'Haemoglobin',unit:'g/dL',low:12.0,high:17.0},{name:'WBC Count',unit:'×10³/μL',low:4.5,high:11.0},{name:'RBC Count',unit:'Millions/cumm',low:3.8,high:4.8},{name:'Platelets',unit:'Lakhs/cumm',low:1.5,high:4.0},{name:'Haematocrit (PCV)',unit:'%',low:36.0,high:46.0},{name:'MCV',unit:'fL',low:83.0,high:101.0},{name:'MCH',unit:'pg',low:27.0,high:32.0},{name:'MCHC',unit:'g/dL',low:31.5,high:34.5},{name:'RDW-CV',unit:'%',low:7.5,high:15.5},{name:'Total Leucocyte Count',unit:'/cumm',low:4000,high:10000},{name:'Neutrophils',unit:'%',low:40,high:80},{name:'Lymphocytes',unit:'%',low:20,high:40},{name:'Monocytes',unit:'%',low:2,high:10},{name:'Eosinophils',unit:'%',low:1,high:6},{name:'Platelet Count',unit:'Lakhs/cumm',low:1.5,high:4.0},{name:'ESR',unit:'mm/hr',low:0,high:20}]},
  { id:'LIPID',   name:'Lipid Profile',              dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:650,  isBuiltIn:true,
    params:[{name:'Total Cholesterol',unit:'mg/dL',low:0,high:200},{name:'HDL Cholesterol',unit:'mg/dL',low:40,high:60},{name:'LDL Cholesterol',unit:'mg/dL',low:0,high:130},{name:'VLDL',unit:'mg/dL',low:5,high:40},{name:'Triglycerides',unit:'mg/dL',low:0,high:150},{name:'Non-HDL Cholesterol',unit:'mg/dL',low:0,high:130}]},
  { id:'TFT',     name:'Thyroid (T3/T4/TSH)',        dept:'ENDOCRINOLOGY', sampleType:'Serum',                  price:800,  isBuiltIn:true,
    params:[{name:'T3 (Triiodothyronine)',unit:'ng/dL',low:80,high:200},{name:'T4 (Thyroxine)',unit:'μg/dL',low:5.1,high:14.1},{name:'TSH - Thyroid Stimulating Hormone',unit:'μIU/mL',low:0.27,high:4.20}]},
  { id:'FBS',     name:'Blood Glucose (FBS)',         dept:'BIO-CHEMISTRY', sampleType:'Sodium Fluoride Plasma', price:120,  isBuiltIn:true,
    params:[{name:'Fasting Blood Sugar',unit:'mg/dL',low:70,high:100}]},
  { id:'PPBS',    name:'Blood Glucose (PPBS)',        dept:'BIO-CHEMISTRY', sampleType:'Sodium Fluoride Plasma', price:120,  isBuiltIn:true,
    params:[{name:'Post Prandial Blood Sugar',unit:'mg/dL',low:70,high:140}]},
  { id:'RBS',     name:'Blood Glucose (Random)',      dept:'BIO-CHEMISTRY', sampleType:'Sodium Fluoride Plasma', price:100,  isBuiltIn:true,
    params:[{name:'Glucose - Random',unit:'mg/dL',low:60,high:140}]},
  { id:'HBA1C',   name:'HbA1c',                      dept:'BIO-CHEMISTRY', sampleType:'Whole Blood EDTA',       price:450,  isBuiltIn:true,
    params:[{name:'HbA1c',unit:'%',low:4.0,high:5.6}]},
  { id:'LFT',     name:'Liver Function Test (LFT)',  dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:700,  isBuiltIn:true,
    params:[{name:'Total Bilirubin',unit:'mg/dL',low:0.2,high:1.2},{name:'Direct Bilirubin',unit:'mg/dL',low:0.0,high:0.4},{name:'Indirect Bilirubin',unit:'mg/dL',low:0.1,high:0.8},{name:'SGOT (AST)',unit:'U/L',low:5,high:40},{name:'SGPT (ALT)',unit:'U/L',low:7,high:56},{name:'Alkaline Phosphatase',unit:'U/L',low:44,high:147},{name:'Total Protein',unit:'g/dL',low:6.0,high:8.0},{name:'Albumin',unit:'g/dL',low:3.5,high:5.0}]},
  { id:'KFT',     name:'Kidney Function Test (KFT)', dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:650,  isBuiltIn:true,
    params:[{name:'Blood Urea',unit:'mg/dL',low:7,high:25},{name:'Serum Creatinine',unit:'mg/dL',low:0.51,high:0.95},{name:'Uric Acid',unit:'mg/dL',low:3.5,high:7.2},{name:'eGFR',unit:'mL/min/1.73m²',low:60,high:120}]},
  { id:'ELEC',    name:'Electrolyte Profile',        dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:500,  isBuiltIn:true,
    params:[{name:'Sodium - Serum',unit:'mmol/L',low:136,high:146},{name:'Potassium - Serum',unit:'mmol/L',low:3.5,high:5.1},{name:'Chloride - Serum',unit:'mmol/L',low:101,high:109}]},
  { id:'UCE',     name:'Urine Complete Examination', dept:'MICROBIOLOGY',  sampleType:'Urine',                  price:180,  isBuiltIn:true,
    params:[{name:'pH',unit:'',low:4.5,high:8.0},{name:'Protein',unit:'mg/dL',low:0,high:15},{name:'Glucose',unit:'mg/dL',low:0,high:15},{name:'WBC',unit:'/HPF',low:0,high:5},{name:'RBC',unit:'/HPF',low:0,high:2}]},
  { id:'VITD',    name:'Vitamin D (25-OH)',          dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:1200, isBuiltIn:true,
    params:[{name:'25 Hydroxy Vitamin D',unit:'ng/mL',low:31,high:100}]},
  { id:'B12',     name:'Vitamin B12',                dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:900,  isBuiltIn:true,
    params:[{name:'Vitamin B12',unit:'pg/mL',low:197,high:771}]},
  { id:'VITPRO',  name:'Vitamin Profile - Basic',    dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:1800, isBuiltIn:true,
    params:[{name:'Vitamin B12',unit:'pg/mL',low:197,high:771},{name:'25 Hydroxy Vitamin D',unit:'ng/mL',low:31,high:100}]},
  { id:'CREA',    name:'Creatinine - Serum',         dept:'BIO-CHEMISTRY', sampleType:'Serum',                  price:250,  isBuiltIn:true,
    params:[{name:'Creatinine - Serum',unit:'mg/dL',low:0.51,high:0.95}]},
  { id:'HB',      name:'Haemoglobin',                dept:'HAEMATOLOGY',   sampleType:'Whole Blood EDTA',       price:150,  isBuiltIn:true,
    params:[{name:'Haemoglobin',unit:'gm/dL',low:12.0,high:15.0}]},
];

// ── DB HELPERS ────────────────────────────────────────────────────────────
function readDB() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch (_) { return { orders:[], activityLog:[], nextId:100001, nextPid:1001, nextSmp:9001, receiptCounter:100 }; }
}
function writeDB(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8'); }

function initDB() {
  const db = readDB();
  let changed = false;
  if (!db.tests || !db.tests.length) { db.tests = BUILT_IN_TESTS; changed = true; }
  if (!db.nextId)          { db.nextId = 100001; changed = true; }
  if (changed) writeDB(db);
  console.log('  ✓ DB ready — ' + (db.tests||[]).length + ' tests, ' + (db.orders||[]).length + ' orders');
}

// ── MIDDLEWARE ─────────────────────────────────────────────────────────────
app.use(express.json());
app.use(cookieParser());

function checkAuth(req, res, next) {
  const token = req.cookies.auth_token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try { req.user = jwt.verify(token, SECRET_KEY); next(); }
  catch (_) { res.clearCookie('auth_token'); res.status(401).json({ error: 'Session expired' }); }
}
function requireLabManager(req, res, next) {
  if (req.user.role !== 'lab-manager') return res.status(403).json({ error: 'Lab Manager access required' });
  next();
}

// ── STATIC ASSETS ──────────────────────────────────────────────────────────
app.get('/logo.png', (req, res) => {
  const p = path.join(__dirname, 'logo.png');
  if (fs.existsSync(p)) return res.sendFile(p);
  res.status(404).end();
});

// ── PAGES ─────────────────────────────────────────────────────────────────
app.get('/',          (req, res) => res.sendFile(path.join(__dirname, 'login.html')));
app.get('/dashboard', checkAuth, (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── AUTH ──────────────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ success:false, message:'Username and password required' });
  const user = SYSTEM_USERS.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ success:false, message:'Incorrect username or password' });
  const token = jwt.sign({ id:user.id, username:user.username, name:user.name, role:user.role }, SECRET_KEY, { expiresIn:'8h' });
  res.cookie('auth_token', token, { httpOnly:true, sameSite:'lax' });
  res.json({ success:true, user:{ name:user.name, role:user.role } });
});
app.post('/api/logout', (req, res) => { res.clearCookie('auth_token'); res.json({ success:true }); });
app.get('/api/me', checkAuth, (req, res) => res.json({ id:req.user.id, name:req.user.name, role:req.user.role, username:req.user.username }));

// ── ORDERS ────────────────────────────────────────────────────────────────
app.get('/api/orders', checkAuth, (req, res) => {
  const db = readDB();
  res.json({ orders:db.orders||[], nextPid:db.nextPid||1001, nextSmp:db.nextSmp||9001, receiptCounter:db.receiptCounter||100 });
});

app.post('/api/orders', checkAuth, (req, res) => {
  const db = readDB();
  if (!db.nextId) db.nextId = 100001;
  const { name, age, gender, phone, ref, priority, tests, amount, paymode, receipt, date, time } = req.body;
  if (!name || !tests || !tests.length) return res.status(400).json({ error:'Name and tests required' });
  const pid = 'PT-' + String(db.nextPid).padStart(5,'0');
  const baseSmp = db.nextSmp;
  db.nextPid++; db.nextSmp++;
  tests.forEach((testName, ti) => {
    db.orders.push({ id:db.nextId++, pid, smpId:'SMP-'+baseSmp+(ti>0?'-'+(ti+1):''),
      name:name.trim(), age:age||'', gender:gender||'', phone:phone||'',
      ref:ref||'Self', priority:priority||'Normal', test:testName,
      amount:amount||'', paymode:paymode||'Cash', receipt:receipt||'',
      date:date||new Date().toLocaleDateString('en-IN'),
      time:time||new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),
      status:'pending', results:null, note:'', reportSentAt:null });
  });
  db.receiptCounter = (db.receiptCounter||100)+1;
  writeDB(db);
  res.status(201).json({ success:true, orders:db.orders, nextPid:db.nextPid, nextSmp:db.nextSmp, receiptCounter:db.receiptCounter });
});

app.put('/api/orders/:id', checkAuth, requireLabManager, (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const idx = db.orders.findIndex(o => o.id === id);
  if (idx===-1) return res.status(404).json({ error:'Order not found' });
  ['status','results','note','ref','priority','phone','reportSentAt'].forEach(k => { if (req.body[k]!==undefined) db.orders[idx][k]=req.body[k]; });
  writeDB(db);
  res.json({ success:true, order:db.orders[idx] });
});

app.delete('/api/orders/:id', checkAuth, requireLabManager, (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  db.orders = db.orders.filter(o => o.id !== id);
  writeDB(db); res.json({ success:true });
});

// ── TESTS CATALOG ─────────────────────────────────────────────────────────
app.get('/api/tests', checkAuth, (req, res) => {
  const db = readDB(); res.json(db.tests||[]);
});

app.post('/api/tests', checkAuth, requireLabManager, (req, res) => {
  const db = readDB();
  if (!db.tests) db.tests = [];
  const { name, dept, sampleType, price, params } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error:'Test name required' });
  if (db.tests.find(t => t.name.toLowerCase()===name.trim().toLowerCase()))
    return res.status(400).json({ error:'Test with this name already exists' });
  const test = { id:'custom_'+Date.now(), name:name.trim(), dept:(dept||'CUSTOM').toUpperCase(),
    sampleType:sampleType||'Serum', price:parseFloat(price)||0,
    params:(params||[]).filter(p=>p.name&&p.name.trim()), isBuiltIn:false };
  db.tests.push(test);
  writeDB(db);
  res.status(201).json({ success:true, test });
});

app.put('/api/tests/:id', checkAuth, requireLabManager, (req, res) => {
  const db = readDB();
  const idx = db.tests.findIndex(t => t.id===req.params.id);
  if (idx===-1) return res.status(404).json({ error:'Test not found' });
  const { name, dept, sampleType, price, params } = req.body;
  if (name)   db.tests[idx].name       = name.trim();
  if (dept)   db.tests[idx].dept       = dept.toUpperCase();
  if (sampleType) db.tests[idx].sampleType = sampleType;
  if (price!==undefined) db.tests[idx].price = parseFloat(price)||0;
  if (params) db.tests[idx].params     = params.filter(p=>p.name&&p.name.trim());
  writeDB(db);
  res.json({ success:true, test:db.tests[idx] });
});

app.delete('/api/tests/:id', checkAuth, requireLabManager, (req, res) => {
  const db = readDB();
  db.tests = db.tests.filter(t => t.id!==req.params.id);
  writeDB(db); res.json({ success:true });
});

// ── ACTIVITY ──────────────────────────────────────────────────────────────
app.get('/api/activity', checkAuth, (req, res) => { const db=readDB(); res.json(db.activityLog||[]); });
app.post('/api/activity', checkAuth, (req, res) => {
  const { text, color } = req.body;
  const db = readDB();
  if (!db.activityLog) db.activityLog=[];
  db.activityLog.unshift({ text, color:color||'var(--teal-500)', time:new Date().toISOString() });
  db.activityLog = db.activityLog.slice(0,100);
  writeDB(db); res.json({ success:true });
});

// ── STATS ─────────────────────────────────────────────────────────────────
app.get('/api/stats', checkAuth, (req, res) => {
  const { orders } = readDB(); const os=orders||[];
  res.json({ total:os.length, pending:os.filter(o=>['pending','collected','processing'].includes(o.status)).length,
    ready:os.filter(o=>o.status==='ready').length, abnormal:os.filter(o=>o.status==='abnormal').length,
    revenue:os.reduce((s,o)=>s+(parseFloat(o.amount)||0),0) });
});

// ── START ─────────────────────────────────────────────────────────────────
initDB();
app.listen(PORT, () => {
  console.log('\n  ╔══════════════════════════════════════════╗');
  console.log('  ║   Manswini Hospitals Lab System v3       ║');
  console.log('  ║   http://localhost:' + PORT + '                  ║');
  console.log('  ╚══════════════════════════════════════════╝\n');
  console.log('  👤  Receptionist  → receptionist / recep2024');
  console.log('  🔬  Lab Manager   → labmanager / manaswini23022004\n');
  console.log('  📁  Place hospital logo as: logo.png\n');
});
