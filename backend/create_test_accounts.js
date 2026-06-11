/**
 * create_test_accounts.js
 * Lance: node create_test_accounts.js
 * Crée les comptes Admin, Recruteur, Candidat dans MongoDB
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGODB_URI;
if (!MONGO_URI) {
  console.error('❌ MONGODB_URI manquant dans .env');
  process.exit(1);
}

// Import le vrai modèle User avec le hook bcrypt
import User from './models/User.js';

const ACCOUNTS = [
  // ─────────────── ADMIN ───────────────
  {
    firstName: 'Admin', lastName: 'Système',
    nameArabic: 'مشرف النظام',
    email: 'admin@poste.tn',
    password: 'Admin123!',
    role: 'admin',
    phone: '+216 71 000 000',
    isActive: true,
  },

  // ─────────────── RECRUTEURS ───────────────
  {
    firstName: 'Sana', lastName: 'Belhaj',
    nameArabic: 'سناء بلحاج',
    email: 'rh.tunis@poste.tn',
    password: 'Recruiter123!',
    role: 'recruiter',
    company: 'المديرية الجهوية للبريد — تونس',
    companyDescription: 'Direction Régionale de La Poste — Tunis',
    phone: '+216 71 100 001',
    isActive: true,
  },
  {
    firstName: 'Khaled', lastName: 'Mzoughi',
    nameArabic: 'خالد مزوغي',
    email: 'rh.sfax@poste.tn',
    password: 'Recruiter123!',
    role: 'recruiter',
    company: 'المديرية الجهوية للبريد — صفاقس',
    companyDescription: 'Direction Régionale de La Poste — Sfax',
    phone: '+216 74 200 002',
    isActive: true,
  },
  {
    firstName: 'Fatma', lastName: 'Trabelsi',
    nameArabic: 'فاطمة الطرابلسي',
    email: 'rh.sousse@poste.tn',
    password: 'Recruiter123!',
    role: 'recruiter',
    company: 'المديرية الجهوية للبريد — سوسة',
    companyDescription: 'Direction Régionale de La Poste — Sousse',
    phone: '+216 73 300 003',
    isActive: true,
  },
  {
    firstName: 'Mohamed', lastName: 'Gharbi',
    nameArabic: 'محمد الغربي',
    email: 'rh.si@poste.tn',
    password: 'Recruiter123!',
    role: 'recruiter',
    company: 'إدارة أنظمة المعلومات',
    companyDescription: 'Direction des Systèmes d\'Information — La Poste',
    phone: '+216 71 400 004',
    isActive: true,
  },
  {
    firstName: 'Amel', lastName: 'Karoui',
    nameArabic: 'آمال القروي',
    email: 'rh.central@poste.tn',
    password: 'Recruiter123!',
    role: 'recruiter',
    company: 'الإدارة المركزية — الديوان الوطني للبريد',
    companyDescription: 'Direction Centrale des Ressources Humaines',
    phone: '+216 71 500 005',
    isActive: true,
  },

  // ─────────────── CANDIDATS ───────────────
  {
    firstName: 'Mohamed', lastName: 'Ben Ali',
    nameArabic: 'محمد بن علي',
    email: 'candidate@email.com',
    password: 'Candidate123!',
    role: 'candidate',
    phone: '+216 22 123 456',
    cinNumber: '12345678',
    dateOfBirth: new Date('1998-05-15'),
    address: 'شارع الحبيب بورقيبة، تونس',
    postalCode: '1000', gouvernorat: 'Tunis',
    education: 'Bac+3 (Licence)', annualAverage: 14.5,
    diplome: 'Licence en Gestion', domaine: 'Administration & gestion',
    situationActuelle: 'demandeur',
    skills: ['إدارة الأعمال', 'Excel', 'Word', 'خدمة الزبائن'],
    experience: 'Débutant',
    isActive: true,
  },
  {
    firstName: 'Amira', lastName: 'Gharbi',
    nameArabic: 'أميرة الغربي',
    email: 'amira.gharbi@email.com',
    password: 'Candidate123!',
    role: 'candidate',
    phone: '+216 25 654 321',
    cinNumber: '87654321',
    dateOfBirth: new Date('2000-03-22'),
    address: 'حي الأمل، صفاقس',
    postalCode: '3000', gouvernorat: 'Sfax',
    education: '4ème secondaire (Bac)', annualAverage: 12.75,
    diplome: 'Baccalauréat Sciences',
    situationActuelle: 'etudiant',
    skills: ['خدمة الزبائن', 'التواصل', 'اللغة الفرنسية'],
    experience: 'Débutant',
    isActive: true,
  },
  {
    firstName: 'Youssef', lastName: 'Chamkhi',
    nameArabic: 'يوسف الشامخي',
    email: 'youssef.chamkhi@email.com',
    password: 'Candidate123!',
    role: 'candidate',
    phone: '+216 29 111 222',
    cinNumber: '11223344',
    dateOfBirth: new Date('1997-11-08'),
    address: 'نهج الاستقلال، سوسة',
    postalCode: '4000', gouvernorat: 'Sousse',
    education: 'Bac+3 (Licence)', annualAverage: 13.25,
    diplome: 'Licence Informatique', domaine: 'Informatique & systèmes',
    situationActuelle: 'demandeur',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
    experience: 'Junior (1-3 ans)',
    isActive: true,
  },
];

async function main() {
  console.log('\n' + '═'.repeat(58));
  console.log('  create_test_accounts.js — البريد التونسي');
  console.log('═'.repeat(58) + '\n');

  console.log('   Connexion à MongoDB Atlas...');
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 });
    console.log('   Connecté !\n');
  } catch (err) {
    console.error('  ❌ Connexion échouée:', err.message);
    console.log('\n  Vérifiez:');
    console.log('  1. Votre connexion internet');
    console.log('  2. L\'adresse IP est autorisée dans MongoDB Atlas (Network Access)');
    console.log('  3. MONGODB_URI dans le fichier .env\n');
    process.exit(1);
  }

  let created = 0, updated = 0, errors = 0;
  const icons = { admin: '🔵', recruiter: '🟢', candidate: '🟡' };

  for (const account of ACCOUNTS) {
    try {
      const { password, ...rest } = account;
      const existing = await User.findOne({ email: rest.email });

      if (existing) {
        // Mise à jour: utiliser save() pour déclencher le pre-save hook (re-hash)
        Object.assign(existing, rest);
        existing.password = password; // mot de passe en clair → le hook le hashera
        await existing.save();
        console.log(`  🔄 Mis à jour : ${icons[rest.role]} ${rest.email}`);
        updated++;
      } else {
        // Création: User.create() déclenche le pre-save hook bcrypt automatiquement
        await User.create({ ...rest, password }); // password en clair → hashé automatiquement
        console.log(`  ✅ Créé       : ${icons[rest.role]} ${rest.email}`);
        created++;
      }
    } catch (e) {
      console.error(`  ❌ Erreur ${account.email}: ${e.message}`);
      errors++;
    }
  }

  await mongoose.disconnect();

  console.log('\n' + '─'.repeat(58));
  console.log(`  Résultat: ✅ ${created} créés  🔄 ${updated} mis à jour  ❌ ${errors} erreurs`);
  console.log('\n' + '═'.repeat(58));
  console.log('  COMPTES DISPONIBLES\n');
  console.log('  Rôle          Email                         Mot de passe');
  console.log('  ' + '─'.repeat(55));
  console.log('  🔵 Admin       admin@poste.tn               Admin123!');
  console.log('  🟢 Recruteur   rh.tunis@poste.tn             Recruiter123!');
  console.log('  🟢 Recruteur   rh.sfax@poste.tn              Recruiter123!');
  console.log('  🟢 Recruteur   rh.sousse@poste.tn            Recruiter123!');
  console.log('  🟢 Recruteur   rh.si@poste.tn                Recruiter123!');
  console.log('  🟢 Recruteur   rh.central@poste.tn           Recruiter123!');
  console.log('  🟡 Candidat    candidate@email.com           Candidate123!');
  console.log('  🟡 Candidat    amira.gharbi@email.com        Candidate123!');
  console.log('  🟡 Candidat    youssef.chamkhi@email.com     Candidate123!');
  console.log('  ' + '─'.repeat(55));
  console.log('═'.repeat(58) + '\n');
}

main().catch(e => { console.error(e); process.exit(1); });
