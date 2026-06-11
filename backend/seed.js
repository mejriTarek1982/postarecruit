import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import User from './models/User.js';
import Job from './models/Job.js';
import connectDB from './config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

// ====== Données La Poste Tunisienne ======
const gouvernorats = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul',
  'Zaghouan', 'Bizerte', 'Béja', 'Jendouba', 'Kef',
  'Siliana', 'Sousse', 'Monastir', 'Mahdia', 'Sfax',
  'Kairouan', 'Kasserine', 'Sidi Bouzid', 'Gabès', 'Médenine',
  'Tataouine', 'Gafsa', 'Tozeur', 'Kébili'
];

const directions = [
  'Direction Générale',
  'Direction Régionale - Tunis',
  'Direction Régionale - Sfax',
  'Direction Régionale - Sousse',
  'Direction Régionale - Nord',
  'Direction Régionale - Sud',
  'Direction des Systèmes d\'Information',
  'Direction des Ressources Humaines',
  'Direction Financière',
  'Direction des Services Postaux'
];

const posteJobs = [
  // ══════════════════════════════════════════════════════════════════════
  // عروض شغل حقيقية — مستوحاة من بلاغات البريد التونسي الرسمية 2022-2024
  // ══════════════════════════════════════════════════════════════════════
  {
    title: 'عون بريد — نافذة وخدمة الزبائن',
    description: 'تنظيم مناظرة خارجية (بالملفات مع اختبار كتابي واختبار شفاهي) لانتداب أعوان بريد للعمل بالنافذة وتقديم الخدمات للزبائن بمكاتب البريد.\nالمهام: استقبال الزبائن، معالجة العمليات البريدية والمالية (CCP, Mandats)، بيع الطوابع والبطاقات، الخدمات الرقمية.',
    requirements: 'السنة الثالثة أو الرابعة ثانوي منهاة\nأن لا يتجاوز السن 35 سنة\nتونسي الجنسية متمتع بحقوقه المدنية\nمؤهل لممارسة الخطة',
    skills: ['خدمة الزبائن', 'Caisse', 'CCP', 'الخدمات البريدية', 'التواصل'],
    type: 'Titulaire', salaryMin: 800, salaryMax: 1100, experience: 'Débutant', education: 'Bac'
  },
  {
    title: 'عون توزيع بريد — بريد متجوّل',
    description: 'مناظرة خارجية لانتداب أعوان بريد للقيام بمهام السياقة والتوزيع بالبريد المتجوّل بالمناطق الريفية والحضرية.\nالمهام: توزيع البريد العادي والمسجّل، تسليم الطرود والمدفوعات المنزلية، تمثيل البريد التونسي لدى المواطنين.',
    requirements: 'السنة الثالثة أو الرابعة ثانوي منهاة\nرخصة سياقة صنف A أو B سارية المفعول\nأن لا يتجاوز السن 35 سنة\nتونسي الجنسية',
    skills: ['رخصة السياقة', 'التوزيع', 'الدراجة النارية', 'معرفة الطرق'],
    type: 'Titulaire', salaryMin: 750, salaryMax: 1050, experience: 'Débutant', education: 'Bac',
    urgent: true
  },
  {
    title: 'عون نوافذ — مكاتب البريد الإضافية بالمناطق الريفية',
    description: 'مناظرة خارجية لانتداب أعوان نوافذ للعمل بمكاتب البريد الإضافية بالمناطق الريفية.\nالمهام: تقديم الخدمات البريدية والمالية للمواطنين في المناطق الريفية، إدارة عمليات الحساب الجاري البريدي وخدمات التوفير.',
    requirements: 'السنة الثالثة أو الرابعة ثانوي منهاة\nأن لا يتجاوز السن 35 سنة\nاستعداد للعمل بالمناطق الريفية',
    skills: ['خدمة الزبائن', 'CCP', 'الخدمات المالية', 'التواصل باللغة العربية'],
    type: 'Titulaire', salaryMin: 800, salaryMax: 1100, experience: 'Débutant', education: 'Bac'
  },
  {
    title: 'متصرف — علوم التصرف وإدارة الأعمال',
    description: 'مناظرة خارجية بالملفات مع اختبار كتابي وشفاهي لانتداب متصرفين من حاملي شهادة الإجازة في علوم التصرف.\nالمهام: التسيير الإداري والمالي، متابعة الإجراءات والعقود، المساهمة في تطوير الأداء المؤسسي.',
    requirements: 'شهادة الإجازة الأساسية أو الإجازة التطبيقية (نظام أمد)\nأو الأستاذية أو شهادة معادلة\nفي اختصاص: إدارة أعمال أو موارد بشرية أو محاسبة أو مالية أو تسويق',
    skills: ['إدارة الأعمال', 'الموارد البشرية', 'المحاسبة', 'التسويق'],
    type: 'Titulaire', salaryMin: 1400, salaryMax: 2000, experience: 'Débutant', education: 'Bac+3'
  },
  {
    title: 'متصرف — قانون خاص',
    description: 'مناظرة خارجية لانتداب متصرفين من حاملي شهادة الإجازة في القانون الخاص للعمل بالديوان الوطني للبريد.\nالمهام: صياغة العقود والاتفاقيات، متابعة الملفات القانونية، الإسداء القانوني لمختلف المصالح.',
    requirements: 'شهادة الإجازة في القانون الخاص (نظام أمد أو الأستاذية)\nمعرفة التشريع التونسي\nأن لا يتجاوز السن 35 سنة',
    skills: ['القانون الخاص', 'صياغة العقود', 'التشريع التونسي', 'المنازعات'],
    type: 'Titulaire', salaryMin: 1400, salaryMax: 2000, experience: 'Débutant', education: 'Bac+3'
  },
  {
    title: 'مهندس إعلامية — أنظمة المعلومات',
    description: 'مناظرة خارجية لانتداب مهندسين في اختصاص الإعلامية وأنظمة المعلومات.\nالمهام: تطوير التطبيقات المعلوماتية، إدارة قواعد البيانات، المشاركة في مشاريع التحول الرقمي للبريد التونسي.',
    requirements: 'شهادة المهندس أو الماجستير في الإعلامية\nإجادة لغات البرمجة (Java, Python, PHP)\nمعرفة بقواعد البيانات SQL/NoSQL\nاللغة الفرنسية: مستوى جيد',
    skills: ['Java', 'Python', 'SQL', 'MongoDB', 'REST API', 'Git'],
    type: 'CDD', salaryMin: 2000, salaryMax: 3000, experience: 'Junior (1-3 ans)', education: 'Bac+5'
  },
  {
    title: 'مهندس شبكات واتصالات',
    description: 'انتداب مهندسين في اختصاص الشبكات والاتصالات لتأمين البنية التحتية الشبكية لمكاتب البريد والمديريات الجهوية.\nالمهام: إدارة الشبكات، رصد الحوادث، صيانة المعدات الشبكية.',
    requirements: 'شهادة المهندس في الشبكات والاتصالات\nمعرفة بـ Cisco، CCNA مُفضَّل\nخبرة في الـ Firewall وأمن الشبكات',
    skills: ['Cisco', 'TCP/IP', 'VPN', 'Firewall', 'VLAN', 'CCNA'],
    type: 'CDD', salaryMin: 1800, salaryMax: 2800, experience: 'Junior (1-3 ans)', education: 'Bac+5'
  },
  {
    title: 'تقني أول — صيانة وإعلامية',
    description: 'انتداب تقنيين أوّل في مجال الإعلامية والصيانة للعمل بمكاتب البريد ومراكز المعالجة.\nالمهام: صيانة الأجهزة والمعدات، دعم المستخدمين، ضمان استمرارية الخدمات التقنية.',
    requirements: 'شهادة تقني سامي في الإعلامية (Bac+2)\nمعرفة بأنظمة التشغيل Windows/Linux\nمهارات في صيانة الأجهزة',
    skills: ['Windows', 'Linux', 'Hardware', 'دعم المستخدمين', 'Office'],
    type: 'Contractuel', salaryMin: 1100, salaryMax: 1600, experience: 'Junior (1-3 ans)', education: 'Bac+2'
  },
  {
    title: 'محاسب — مديرية جهوية',
    description: 'انتداب محاسبين للعمل بالمديريات الجهوية للديوان الوطني للبريد.\nالمهام: إعداد الكشوفات المالية، متابعة الحسابات، التدقيق الداخلي، إعداد تقارير الأداء المالي.',
    requirements: 'إجازة في المحاسبة أو المالية\nمعرفة بمحاسبة القطاع العام\nإتقان برامج المحاسبة',
    skills: ['المحاسبة العامة', 'المحاسبة التحليلية', 'Excel', 'ERP'],
    type: 'Contractuel', salaryMin: 1300, salaryMax: 1900, experience: 'Junior (1-3 ans)', education: 'Bac+3'
  },
  {
    title: 'إطار موارد بشرية',
    description: 'انتداب إطارات في إدارة الموارد البشرية بالديوان الوطني للبريد.\nالمهام: متابعة ملفات الموظفين، تنظيم إجراءات الانتداب، إعداد برامج التكوين، تطبيق قانون الشغل.',
    requirements: 'إجازة في الموارد البشرية أو علم النفس العمل\nمعرفة قانون الوظيفة العمومية\nمهارات تواصل عالية',
    skills: ['الموارد البشرية', 'قانون الشغل', 'التوظيف', 'التكوين', 'SIRH'],
    type: 'Contractuel', salaryMin: 1300, salaryMax: 1900, experience: 'Junior (1-3 ans)', education: 'Bac+3'
  },
  {
    title: 'متربص إجازة — أنظمة المعلومات',
    description: 'فرصة تربص إجازة بمصلحة أنظمة المعلومات — الديوان الوطني للبريد.\nالمشروع: تطوير منصة رقمية لإدارة وتتبع عمليات التوزيع البريدي (إطار التحول الرقمي للبريد التونسي).',
    requirements: 'طالب في السنة الأخيرة (Bac+3 أو Bac+5) في الإعلامية\nمعرفة بـ React أو Node.js\nشغف بالتقنيات الرقمية',
    skills: ['React', 'Node.js', 'MongoDB', 'JavaScript', 'Git'],
    type: 'Stage PFE', salaryMin: 350, salaryMax: 600, experience: 'Débutant', education: 'Bac+3'
  },
  {
    title: 'متربص مهني — المالية والتصرف',
    description: 'تربص مهني بالمديرية المالية للديوان الوطني للبريد.\nالمهام: المساعدة في إعداد الميزانيات التوقعية، تحليل التكاليف، إعداد تقارير الأداء المالي.',
    requirements: 'طالب بمعهد عالٍ في الإدارة أو المالية\nإجادة Excel والأدوات المكتبية\nصرامة ودقة في العمل',
    skills: ['المالية', 'Excel', 'التحليل المالي', 'المحاسبة'],
    type: 'Stage Professionnel', salaryMin: 350, salaryMax: 500, experience: 'Débutant', education: 'Bac+2'
  },
];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getRandomBool = (prob = 0.3) => Math.random() < prob;

const seedData = async () => {
  try {
    await connectDB();
    console.log('📦 Connecté à MongoDB...');

    console.log('🧹 Nettoyage de la base de données...');
    await User.deleteMany({});
    await Job.deleteMany({});

    console.log('🚀 Génération des données La Poste Tunisienne...');

    // 1. Admin
    await User.create({
      firstName: 'Admin',
      lastName: 'Système',
      email: 'admin@poste.tn',
      password: 'Admin123!',
      role: 'admin'
    });
    console.log('✅ Admin créé: admin@poste.tn / Admin123!');

    // 2. Responsables RH (recruteurs)
    const hrManagers = [];
    const hrData = [
      { firstName: 'Sana',    lastName: 'Belhaj',   email: 'rh.tunis@poste.tn',   direction: directions[1] },
      { firstName: 'Khaled',  lastName: 'Mzoughi',  email: 'rh.sfax@poste.tn',    direction: directions[2] },
      { firstName: 'Fatma',   lastName: 'Trabelsi', email: 'rh.sousse@poste.tn',  direction: directions[3] },
      { firstName: 'Mohamed', lastName: 'Gharbi',   email: 'rh.si@poste.tn',      direction: directions[6] },
      { firstName: 'Amel',    lastName: 'Karoui',   email: 'rh.central@poste.tn', direction: directions[0] }
    ];
    for (const hr of hrData) {
      const manager = await User.create({
        ...hr,
        password: 'Recruiter123!',
        role: 'recruiter',
        company: hr.direction,
        companyDescription: `Service des Ressources Humaines - ${hr.direction} de La Poste Tunisienne.`,
        phone: '+216 7' + Math.floor(1000000 + Math.random() * 9000000)
      });
      hrManagers.push(manager);
    }
    console.log(`✅ ${hrManagers.length} Responsables RH créés`);

    // 3. Candidats
    const candidatesData = [
      { firstName: 'Ahmed',   lastName: 'Ben Ali',     email: 'ahmed.benali@email.com' },
      { firstName: 'Mariem',  lastName: 'Chaabane',    email: 'mariem.chaabane@email.com' },
      { firstName: 'Yassine', lastName: 'Jebali',      email: 'yassine.jebali@email.com' },
      { firstName: 'Ines',    lastName: 'Hamdi',       email: 'ines.hamdi@email.com' },
      { firstName: 'Sami',    lastName: 'Chihi',       email: 'sami.chihi@email.com' },
    ];
    // Aussi un compte de démo facile à utiliser
    candidatesData.push({ firstName: 'Candidat', lastName: 'Demo', email: 'candidate@email.com' });

    for (const cand of candidatesData) {
      await User.create({
        ...cand,
        password: 'Candidate123!',
        role: 'candidate',
        phone: '+216 2' + Math.floor(1000000 + Math.random() * 9000000)
      });
    }
    console.log(`✅ ${candidatesData.length} Candidats créés`);

    // 4. Offres d'emploi
    const jobs = [];
    // Créer ~3 offres par poste type, dans différents gouvernorats
    for (let i = 0; i < 40; i++) {
      const jobTemplate = posteJobs[i % posteJobs.length];
      const recruiter = getRandom(hrManagers);
      const gouvernorat = getRandom(gouvernorats);
      const direction = recruiter.company;
      const isFeatured = getRandomBool(0.25);
      const isUrgent  = getRandomBool(0.15);
      const daysAgo   = Math.floor(Math.random() * 45);

      jobs.push({
        title: jobTemplate.title,
        company: direction,
        description: jobTemplate.description + `\n\nPoste basé à ${gouvernorat}. La Poste Tunisienne offre un cadre de travail agréable et des avantages sociaux complets.`,
        requirements: jobTemplate.requirements,
        location: gouvernorat,
        type: jobTemplate.type,
        salary: `${jobTemplate.salaryMin} - ${jobTemplate.salaryMax} TND`,
        salaryMin: jobTemplate.salaryMin,
        salaryMax: jobTemplate.salaryMax,
        currency: 'TND',
        experience: jobTemplate.experience,
        education: jobTemplate.education,
        skills: jobTemplate.skills,
        recruiterId: recruiter._id,
        status: 'active',
        moderationStatus: 'approved',
        featured: isFeatured,
        urgent: isUrgent,
        remote: 'Non',
        tags: [jobTemplate.type, gouvernorat].filter(Boolean),
        createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
      });
    }

    await Job.insertMany(jobs);
    console.log(`✅ ${jobs.length} Offres d'emploi créées`);

    console.log('\n═══════════════════════════════════════════');
    console.log('🎉 BASE DE DONNÉES LA POSTE TUNISIENNE INITIALISÉE !');
    console.log('═══════════════════════════════════════════');
    console.log('Comptes disponibles :');
    console.log('  Admin      : admin@poste.tn           / Admin123!');
    console.log('  RH Tunis   : rh.tunis@poste.tn        / Recruiter123!');
    console.log('  RH Sfax    : rh.sfax@poste.tn         / Recruiter123!');
    console.log('  Candidat   : candidate@email.com      / Candidate123!');
    console.log('═══════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation :', error);
    process.exit(1);
  }
};

seedData();
