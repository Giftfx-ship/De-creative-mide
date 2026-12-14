require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cors = require('cors');
const compression = require('compression');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dcm_v8_secret';

// ============ OWNER (Mide) — LOCKED ============
const OWNER = {
  brand: 'De Creative Mide',
  name: 'Olarewaju Praise Olamide',
  whatsapp: '2349127426203',
  email: 'decreativemide@gmail.com',
  instagram: 'https://www.instagram.com/de_creative_mide/',
};

// ============ DEVELOPER CREDIT — LOCKED, SUBTLE ============
const DEV_CREDIT = {
  text: 'Dev Gift',
  phone: '2349164624021',
  url: 'https://wa.me/2349164624021',
};

// ============ CLEAN MONGODB URI ============
function cleanUri(raw) {
  if (!raw) return '';
  let u = String(raw).trim();
  if ((u.startsWith('"') && u.endsWith('"')) || (u.startsWith("'") && u.endsWith("'"))) u = u.slice(1, -1);
  return u.trim();
}
const RAW_URI = cleanUri(process.env.MONGODB_URI);
const MONGODB_URI = RAW_URI || 'mongodb://127.0.0.1:27017/dcm_portfolio';

const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const FALLBACK_FILE = path.join(DATA_DIR, 'content.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(compression());
app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// ============ DEFAULT CONTENT ============
const DEFAULT_CONTENT = {
  launchMode: false,
  launchDate: '2026-12-16T00:00:00',
  theme: 'wine',
  site: {
    tagline: 'Your Kreative Padi',
    heroTitle: 'Design that gets the point across.',
    heroLede:
      "I'm Olarewaju Praise Olamide, known as De Creative Mide. I design logos, brand identities, social media graphics, flyers and merch, and I plan the strategy behind them so every design has a clear purpose.",
    about: {
      heading: 'A designer first, a strategist always.',
      paragraphs: [
        "I'm Olarewaju Praise Olamide, the designer behind De Creative Mide (Mide for short). Most of my days are spent designing logos, posts, flyers and prints. The other part of my work is strategy: asking why a design exists and who it needs to reach before I start drawing.",
        'Clients call me their Kreative Padi because I work with them, not just for them. You get clear communication, honest advice and designs that do their job.',
      ],
      skillsDesign: ['Brand identity', 'Social media content', 'Print & flyers', 'Merch design'],
      skillsStrategy: ['Brand positioning', 'Content direction', 'Campaign concepts', 'Visual consistency'],
      quote: 'Good design is silent until it sells.',
    },
    images: { hero: '', blazer: '', tee: '' },
  },
  stats: [
    { value: 4, suffix: '+', label: 'Years of creativity' },
    { value: 500, suffix: '+', label: 'Satisfied clients' },
    { value: 80, suffix: '+', label: 'Brands shaped' },
    { value: 24, suffix: 'h', label: 'Avg. reply time' },
  ],
  brands: ['Sucdap', 'Petmax', 'De Creative Mide', '2ICE Fashion & Accessories', 'Marble & Co', 'Lumen Studio'],
  services: [
    { icon: 'd', title: 'Logos & brand identity', text: 'Logo, colours, typefaces and a simple guide so your brand looks the same everywhere.' },
    { icon: 'c', title: 'Social media graphics', text: 'Posts and stories at 1080 × 1350 and 1080 × 1920 that keep your feed consistent.' },
    { icon: 'm', title: 'Flyers & posters', text: 'Event flyers, banners and print ads, delivered print-ready in CMYK with bleed.' },
    { icon: 'o', title: 'Merch & apparel', text: 'T-shirt prints and branded items that people actually want to wear.' },
  ],
  process: [
    { n: '01', title: 'Brief', text: 'We talk about your business, your audience and where the design will be used.' },
    { n: '02', title: 'Strategy', text: 'I define the message, tone and visual direction, and we agree on scope and price.' },
    { n: '03', title: 'Design', text: 'You see concepts first, then we refine one direction together with your feedback.' },
    { n: '04', title: 'Deliver', text: 'Final files in the formats you need: PNG, JPG, PDF, SVG and print-ready.' },
  ],
  promises: [
    { title: 'Clear scope and price', text: 'Agreed in writing before any work starts. No surprises.' },
    { title: 'Regular updates', text: 'You see progress at every stage and always know where your project is.' },
    { title: 'Feedback built in', text: 'Revision rounds are part of the process, so the final design feels right.' },
    { title: 'Files you own', text: 'Final designs are handed over in every format you need, ready to use.' },
  ],
  faq: [
    { q: 'How do I start a project?', a: "Fill in the short brief below or message me on WhatsApp, by email or on Instagram. I'll reply with a few questions, then a clear scope and price." },
    { q: 'What should I send with my request?', a: 'Your brand name, what the design is for, where it will be used, your deadline, and any examples or colours you like. Existing logos or brand files help too.' },
    { q: 'Can I ask for changes?', a: 'Yes. Feedback rounds are part of every project. We agree how many are included before work starts, so expectations are clear on both sides.' },
    { q: 'Which files will I receive?', a: 'You get the formats your project needs: PNG and JPG for screens, PDF for print, and SVG for logos that must scale to any size.' },
    { q: 'How much does a project cost?', a: 'Pricing depends on scope — a logo is different from a full brand launch. After our brief, I send a fixed quote with deliverables and revision rounds included.' },
    { q: 'Do you work with clients outside Nigeria?', a: 'Yes. I work with brands worldwide and coordinate over WhatsApp, email and Instagram. Time zones have never been a problem for my clients.' },
  ],
  projects: [
    { id: 'sucdap', title: 'Sucdap Technologies', kind: 'client', tags: ['Brand design', 'Tech'], summary: 'Modern identity and digital assets crafted for a fintech-style technology brand.', art: 'wine', cover: '', images: [], wide: true },
    { id: 'petmax', title: 'Petmax', kind: 'client', tags: ['Logo', 'Packaging'], summary: 'Playful, memorable pet brand identity designed to stand out on shelves.', art: 'blush', cover: '', images: [], wide: false },
    { id: 'dcm', title: 'De Creative Mide', kind: 'own', tags: ['Personal Brand', 'Merch'], summary: 'My own creative label — visual experiments, merch concepts, and strategy notes.', art: 'dcm', cover: '', images: [], wide: false },
    { id: 'ice', title: '2ICE Fashion & Accessories', kind: 'client', tags: ['Fashion', 'Social Media'], summary: 'A bold fashion-forward visual system built for scroll-stopping social content.', art: 'ink', cover: '', images: [], wide: false },
  ],
};

// ============ MONGOOSE ============
let isMongoConnected = false;

const ContentSchema = new mongoose.Schema(
  { key: { type: String, default: 'main', unique: true }, data: { type: mongoose.Schema.Types.Mixed, default: {} } },
  { timestamps: true, minimize: false }
);
const Content = mongoose.model('Content', ContentSchema);

const AuthSchema = new mongoose.Schema(
  { key: { type: String, default: 'admin', unique: true }, passwordHash: { type: String, required: true } },
  { timestamps: true }
);
const AdminAuth = mongoose.model('AdminAuth', AuthSchema);

const ImageSchema = new mongoose.Schema({
  _id: { type: String, default: () => crypto.randomBytes(10).toString('hex') },
  name: String,
  mime: String,
  size: Number,
  data: Buffer,
  createdAt: { type: Date, default: Date.now },
});
const ImageDoc = mongoose.model('ImageDoc', ImageSchema);

const ActivitySchema = new mongoose.Schema({ action: String, createdAt: { type: Date, default: Date.now } });
const Activity = mongoose.model('Activity', ActivitySchema);

// ============ HELPERS ============
function deepMerge(t, s) {
  if (Array.isArray(s)) return s;
  if (s && typeof s === 'object') {
    const out = { ...(t || {}) };
    for (const k of Object.keys(s)) out[k] = deepMerge(t ? t[k] : undefined, s[k]);
    return out;
  }
  return s === undefined ? t : s;
}

function enforceLocked(data) {
  data.site = data.site || {};
  data.site.name = OWNER.brand;
  data.site.whatsapp = OWNER.whatsapp;
  data.site.email = OWNER.email;
  data.site.instagram = OWNER.instagram;
  data.site.footerCredit = DEV_CREDIT.text;
  data.site.footerCreditUrl = DEV_CREDIT.url;
  return data;
}

async function getContent() {
  if (isMongoConnected) {
    let doc = await Content.findOne({ key: 'main' });
    if (!doc) doc = await Content.create({ key: 'main', data: enforceLocked(JSON.parse(JSON.stringify(DEFAULT_CONTENT))) });
    return enforceLocked(deepMerge(DEFAULT_CONTENT, doc.data));
  }
  if (!fs.existsSync(FALLBACK_FILE)) {
    const seed = enforceLocked(JSON.parse(JSON.stringify(DEFAULT_CONTENT)));
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(seed, null, 2));
    return seed;
  }
  try { return enforceLocked(JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'))); }
  catch { return enforceLocked(JSON.parse(JSON.stringify(DEFAULT_CONTENT))); }
}

async function saveContent(incoming) {
  const cur = await getContent();
  const merged = enforceLocked(deepMerge(cur, incoming));
  if (isMongoConnected) await Content.findOneAndUpdate({ key: 'main' }, { data: merged }, { upsert: true, new: true });
  else fs.writeFileSync(FALLBACK_FILE, JSON.stringify(merged, null, 2));
  return merged;
}

async function logActivity(action) {
  try { if (isMongoConnected) await Activity.create({ action }); } catch {}
}

async function ensureAdminPassword() {
  const envPass = process.env.ADMIN_PASSWORD || 'mide_studio_2026';
  if (isMongoConnected) {
    const existing = await AdminAuth.findOne({ key: 'admin' });
    if (!existing) await AdminAuth.create({ key: 'admin', passwordHash: await bcrypt.hash(envPass, 10) });
  }
}

// ============ AUTH (strict) ============
function signToken() { return jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' }); }
function requireAdmin(req, res, next) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!t) return res.status(401).json({ error: 'Admin login required' });
  try { req.admin = jwt.verify(t, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Session expired. Please log in again.' }); }
}

// ============ UPLOAD ============
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /image\/(jpeg|png|webp|gif|avif)/.test(file.mimetype);
    cb(ok ? null : new Error('Only images allowed'), ok);
  },
});

// ============ API ============
app.get('/api/content', async (_req, res) => {
  try { res.json(await getContent()); } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/login', async (req, res) => {
  try {
    const { password } = req.body || {};
    if (!password) return res.status(400).json({ error: 'Password required' });
    if (isMongoConnected) {
      const auth = await AdminAuth.findOne({ key: 'admin' });
      if (!auth) return res.status(500).json({ error: 'Admin not initialised' });
      const ok = await bcrypt.compare(password, auth.passwordHash);
      if (!ok) return res.status(401).json({ error: 'Wrong password' });
      return res.json({ token: signToken() });
    }
    if (password !== (process.env.ADMIN_PASSWORD || 'mide_studio_2026')) return res.status(401).json({ error: 'Wrong password' });
    res.json({ token: signToken() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/me', requireAdmin, (_req, res) => res.json({ ok: true, role: 'admin' }));

app.post('/api/change-password', requireAdmin, async (req, res) => {
  const { newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Min 6 chars' });
  if (isMongoConnected) await AdminAuth.findOneAndUpdate({ key: 'admin' }, { passwordHash: await bcrypt.hash(newPassword, 10) }, { upsert: true });
  else process.env.ADMIN_PASSWORD = newPassword;
  await logActivity('Password changed');
  res.json({ ok: true });
});

app.put('/api/content', requireAdmin, async (req, res) => {
  try { const updated = await saveContent(req.body); await logActivity('Published site changes'); res.json(updated); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/content', requireAdmin, async (req, res) => {
  try { res.json(await saveContent(req.body)); } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/upload', requireAdmin, upload.array('images', 20), async (req, res) => {
  try {
    const files = [];
    for (const f of req.files || []) {
      if (isMongoConnected) {
        const doc = await ImageDoc.create({ name: f.originalname || 'image', mime: f.mimetype || 'image/jpeg', size: f.size, data: f.buffer });
        files.push({ src: `/img/${doc._id}`, name: doc.name, size: doc.size, id: doc._id });
      } else {
        const ext = path.extname(f.originalname || '.jpg') || '.jpg';
        const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, name), f.buffer);
        files.push({ src: `/uploads/${name}`, name, size: f.size });
      }
    }
    await logActivity(`Uploaded ${files.length} image(s)`);
    res.json({ files });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/img/:id', async (req, res) => {
  try {
    if (!isMongoConnected) return res.status(404).end();
    const doc = await ImageDoc.findById(req.params.id);
    if (!doc) return res.status(404).end();
    res.set('Content-Type', doc.mime || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(doc.data);
  } catch { res.status(404).end(); }
});

app.delete('/api/upload/:id', requireAdmin, async (req, res) => {
  try { if (isMongoConnected) await ImageDoc.findByIdAndDelete(req.params.id); await logActivity(`Deleted image ${req.params.id}`); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/images', requireAdmin, async (_req, res) => {
  try {
    if (!isMongoConnected) return res.json({ images: [] });
    const docs = await ImageDoc.find({}, { data: 0 }).sort({ createdAt: -1 }).limit(300);
    res.json({ images: docs.map(d => ({ id: d._id, name: d.name, size: d.size, src: `/img/${d._id}`, createdAt: d.createdAt })) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/activity', requireAdmin, async (_req, res) => {
  try {
    if (isMongoConnected) {
      const list = await Activity.find().sort({ createdAt: -1 }).limit(80);
      return res.json({ activity: list });
    }
    res.json({ activity: [] });
  } catch { res.json({ activity: [] }); }
});

app.get('/api/backup', requireAdmin, async (_req, res) => {
  try { res.json(await getContent()); } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/restore', requireAdmin, async (req, res) => {
  try {
    const data = req.body;
    if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Invalid payload' });
    const updated = await saveContent(data);
    await logActivity('Restored from backup');
    res.json(updated);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Routes
app.get('/mide', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/admin', (_req, res) => res.redirect('/mide'));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============ START ============
async function start() {
  if (!RAW_URI) console.warn('⚠️ MONGODB_URI not set. Running in local fallback mode.');
  else if (!/^mongodb(\+srv)?:\/\//.test(RAW_URI)) {
    console.error('❌ MONGODB_URI invalid:', RAW_URI.slice(0, 40));
    console.warn('⚠️ Falling back to local JSON storage.');
  } else {
    try {
      await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
      isMongoConnected = true;
      console.log('✅ MongoDB Atlas connected');
    } catch (err) {
      console.error('❌ MongoDB connection failed:', err.message);
      console.warn('⚠️ Falling back to local storage.');
    }
  }
  await ensureAdminPassword();
  await getContent();
  app.listen(PORT, () => {
    console.log(`🚀 DCM → http://localhost:${PORT}`);
    console.log(`🔐 Admin Studio → http://localhost:${PORT}/mide`);
  });
}
start();
