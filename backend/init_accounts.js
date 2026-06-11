/**
 * ═══════════════════════════════════════════════════════════════
 *  init_accounts.js — Initialiser les comptes de test
 *  Portail Recrutement — الديوان الوطني للبريد التونسي
 *  Usage: node init_accounts.js
 * ═══════════════════════════════════════════════════════════════
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

const USERS = [
  // ── ADMINISTRATEUR ──────────────────────────────────────────
  {
    firstName: 'Admin', lastName: 'Système',
    nameArabic: 'مشرف النظام',
    email: 'admin@poste.tn', password: 'Admin123!', role: 'admin',
    phone: '+216 71 000 000', isActive: true,
  },

  // ── RECRUTEURS RH ────────────────────────────────────────────
  {
    firstName: 'Sana', lastName: 'Belhaj',
    nameArabic: 'سناء بلحاج',
    email: 'rh.tunis@poste.tn', password: 'Recruiter123!', role: 'recruiter',
    company: 'المديرية الجهوية للبريد — تونس',
    phone: '+216 71 100 001', isActive: true,
  },
  {
    firstName: 'Khaled', lastName: 'Mzoughi',
    nameArabic: 'خالد مزوغي',
    email: 'rh.sfax@poste.tn', password: 'Recruiter123!', role: 'recruiter',
    company: 'المديرية الجهوية للبريد — صفاقس',
    phone: '+216 74 200 002', isActive: true,
  },
  {
    firstName: 'Fatma', lastName: 'Trabelsi',
    nameArabic: 'فاطمة الطرابلسي',
    email: 'rh.sousse@poste.tn', password: 'Recruiter123!', role: 'recruiter',
    company: 'المديرية الجهوية للبريد — سوسة',
    phone: '+216 73 300 003', isActive: true,
  },

  // ── CANDIDATS ────────────────────────────────────────────────
  {
    firstName: 'Mohamed', lastName: 'Ben Ali',
    nameArabic: 'محمد بن علي',
    email: 'candidate@email.com', password: 'Candidate123!', role: 'candidate',
    phone: '+216 22 123 456',
    cinNumber: '12345678',
    dateOfBirth: new Date('1998-05-15'),
    address: 'شارع الحبيب بورقيبة، تونس', postalCode: '1000', gouvernorat: 'Tunis',
    education: 'Bac+3 (Licence)', annualAverage: 14.5,
    diplome: 'Licence en Gestion', domaine: 'Administration & gestion',
    situationActuelle: 'demandeur',
    skills: ['إدارة الأعمال', 'Excel', 'Word'], isActive: true,
  },
  {
    firstName: 'Amira', lastName: 'Gharbi',
    nameArabic: 'أميرة الغربي',
    email: 'amira.gharbi@email.com', password: 'Candidate123!', role: 'candidate',
    phone: '+216 25 654 321',
    cinNumber: '87654321',
    dateOfBirth: new Date('2000-03-22'),
    address: 'حي الأمل، صفاقس', postalCode: '3000', gouvernorat: 'Sfax',
    education: '4ème secondaire (Bac)', annualAverage: 12.75,
    diplome: 'Baccalauréat Sciences',
    situationActuelle: 'etudiant',
    skills: ['خدمة الزبائن', 'التواصل', 'اللغة الفرنسية'], isActive: true,
  },
];

const UserSchema = new mongoose.Schema({
  firstName:        String,  lastName:       String,
  nameArabic:       String,  cinNumber:      String,
  email:            { type: String, unique: true },
  password:         String,  role:           String,
  phone:            String,  company:        String,
  dateOfBirth:      Date,    address:        String,
  postalCode:       String,  gouvernorat:    String,
  education:        String,  annualAverage:  Number,
  diplome:          String,  domaine:        String,
  situationActuelle:String,  skills:         [String],
  isActive:         { type: Boolean, default: true },
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

(async () => {
  const line = '═'.repeat(56);
  console.log(`\n${line}`);
  console.log('  init_accounts.js — Création des comptes de test');
  console.log(line);

  try {
    console.log('\n  🔌 Connexion à MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    console.log('  ✅ MongoDB connecté\n');

    let created = 0, updated = 0;

    for (const u of USERS) {
      const hash = await bcrypt.hash(u.password, 12);
      const { password, ...rest } = u;
      const doc = { ...rest, password: hash };
      
      const exists = await User.findOne({ email: doc.email });
      const roleIcon = { admin:'🔵', recruiter:'🟢', candidate:'🟡' }[doc.role];
      
      if (exists) {
        await User.findOneAndUpdate({ email: doc.email }, doc, { new: true });
        console.log(`  🔄 Mis à jour : ${roleIcon} ${doc.email}`);
        updated++;
      } else {
        await User.create(doc);
        console.log(`  ✅ Créé       : ${roleIcon} ${doc.email}`);
        created++;
      }
    }

    console.log(`\n  ✅ ${created} créés, ${updated} mis à jour\n`);
  } catch (e) {
    console.log(`  ⚠️  MongoDB: ${e.message.substring(0,70)}`);
    console.log('  → Lancez "node seed.js" pour initialiser depuis votre machine\n');
  }

  console.log(line);
  console.log('  COMPTES DE TEST\n');
  console.log('  Rôle        Email                        Mot de passe');
  console.log('  ' + '─'.repeat(52));
  console.log('  Admin       admin@poste.tn               Admin123!');
  console.log('  Recruteur   rh.tunis@poste.tn             Recruiter123!');
  console.log('  Recruteur   rh.sfax@poste.tn              Recruiter123!');
  console.log('  Recruteur   rh.sousse@poste.tn            Recruiter123!');
  console.log('  Candidat    candidate@email.com           Candidate123!');
  console.log('  Candidat    amira.gharbi@email.com        Candidate123!');
  console.log('  ' + '─'.repeat(52));
  console.log(`${line}\n`);

  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
