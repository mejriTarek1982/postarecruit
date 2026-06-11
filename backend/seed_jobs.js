/**
 * seed_jobs.js — Remplissage des offres d'emploi réelles البريد التونسي
 * ══════════════════════════════════════════════════════════════════
 * Source: Bلاغات réels du Diwan National des Postes 2022-2025
 * Usage: node seed_jobs.js
 * ══════════════════════════════════════════════════════════════════
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Job from './models/Job.js';

dotenv.config();

const COMPANY = 'الديوان الوطني للبريد التونسي';
const DEADLINE = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000); // +45 jours
const NOW = new Date();

// ══════════════════════════════════════════════════════════════════
// OFFRES RÉELLES — Issues des bلاغات officiels البريد التونسي
// Sources: poste.tn, emploi.rn.tn, kedma.tn — 2022-2025
// ══════════════════════════════════════════════════════════════════
const REAL_JOBS = [

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 1 — عون بريد نافذة (مستوى باكالوريا)
  // Réf: البريد التونسي 2024 — 294 خطة
  // ─────────────────────────────────────────────────────────────
  {
    title: 'عون بريد — نافذة وخدمة الزبائن',
    company: COMPANY,
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/01',
    numberOfPositions: 98,
    ageLimit: 35,
    specialization: 'خدمات بريدية ومالية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Ariana','Ben Arous','Manouba'],
    description: `يعتزم الديوان الوطني للبريد تنظيم مناظرة خارجية (بالملفات مع اختبار كتابي واختبار شفاهي) لانتداب أعوان بريد للعمل بالنافذة وتقديم الخدمات للزبائن بمكاتب البريد.

المهام الرئيسية:
• استقبال الزبائن وتقديم الخدمات البريدية والمالية (CCP، التحاويل، الطرود)
• معالجة العمليات اليومية: بيع الطوابع، تلقي المراسلات المضمونة
• إدارة الحساب الجاري البريدي وخدمات التوفير
• خدمات الدفع الإلكتروني والمحفظة الرقمية
• تمثيل صورة الديوان الوطني للبريد أمام المواطنين`,
    requirements: `أن يكون المترشح تونسي الجنسية متمتعاً بحقوقه المدنية
أن لا يتجاوز السن 35 سنة في غرة جانفي 2024
أن يكون محرزاً على السنة الرابعة ثانوي نظام جديد (الباكالوريا) أو السنة السابعة نظام قديم
أن تتوفر فيه المؤهلات الضرورية لممارسة الخطة
التسجيل في مكتب التشغيل لمن تجاوز السن القانونية`,
    skills: ['خدمة الزبائن', 'CCP', 'التواصل', 'الصندوق', 'العمليات البريدية', 'العمل بالحاسوب'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: false, criminalRecord: false, birthCert: false },
    salaryMin: 780, salaryMax: 1050, currency: 'TND',
    applicationDeadline: new Date('2025-08-30'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 2 — عون توزيع بريد متجوّل (مع رخصة السياقة)
  // ─────────────────────────────────────────────────────────────
  {
    title: 'عون توزيع بريد — بريد متجوّل (مع رخصة السياقة)',
    company: COMPANY,
    location: 'صفاقس',
    type: 'Titulaire',
    education: 'Bac',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/02',
    numberOfPositions: 23,
    ageLimit: 35,
    specialization: 'سياقة وتوزيع بريدي',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Sfax','Gabès','Médenine','Tataouine'],
    description: `مناظرة خارجية لانتداب أعوان بريد للقيام بمهام السياقة والتوزيع بالبريد المتجوّل في المناطق الريفية والحضرية.

المهام الرئيسية:
• توزيع البريد العادي والمسجّل والطرود في القطاع الجغرافي المحدد
• تسليم الأوامر البريدية والمدفوعات المنزلية للمواطنين
• تحصيل الرسوم على الطرود والإعلانات
• تمثيل الديوان الوطني للبريد في التواصل مع المواطنين
• الإبلاغ عن الإشكاليات الميدانية لرئيس المكتب`,
    requirements: `أن يكون المترشح تونسي الجنسية
أن لا يتجاوز السن 35 سنة
أن يكون محرزاً على المستوى الدراسي المطلوب (Bac أو ما دونه)
رخصة سياقة صنف A أو B سارية المفعول — شرط أساسي
حالة بدنية جيدة تسمح بالعمل الميداني
استعداد للتنقل ضمن الجهة الجغرافية المحددة`,
    skills: ['رخصة السياقة', 'دراجة نارية', 'معرفة الطرق', 'التواصل', 'الاستقامة والصدق'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: true, cv: false, criminalRecord: false, birthCert: false },
    salaryMin: 750, salaryMax: 1000, currency: 'TND',
    applicationDeadline: new Date('2025-09-15'),
    status: 'active', moderationStatus: 'approved', urgent: true,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 3 — عون نوافذ مناطق ريفية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'عون نوافذ — مكاتب البريد الإضافية بالمناطق الريفية',
    company: COMPANY,
    location: 'جندوبة',
    type: 'Titulaire',
    education: 'Bac',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/03',
    numberOfPositions: 45,
    ageLimit: 35,
    specialization: 'خدمات بريدية ومالية — مناطق ريفية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Jendouba','Béja','Kef','Siliana','Kasserine','Sidi Bouzid'],
    description: `مناظرة خارجية لانتداب أعوان نوافذ للعمل بمكاتب البريد الإضافية في المناطق الريفية والداخلية.

المهام الرئيسية:
• تقديم الخدمات البريدية الكاملة للمواطنين في المناطق الريفية
• إدارة الحساب الجاري البريدي (CCP) وخدمات التوفير البريدي
• خدمات صرف المعاشات والمنح الاجتماعية
• تلقي الطرود وإصدار الإيصالات
• مسك السجلات وإعداد التقارير اليومية`,
    requirements: `تونسي الجنسية متمتع بحقوقه المدنية
الحد الأقصى للسن 35 سنة
الباكالوريا أو ما يعادلها
استعداد للعمل في المناطق الريفية والداخلية
حسن السيرة والسلوك`,
    skills: ['خدمة الزبائن', 'CCP', 'التوفير البريدي', 'صرف المعاشات', 'المحاسبة اليومية'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: false, criminalRecord: true, birthCert: false },
    salaryMin: 780, salaryMax: 1020, currency: 'TND',
    applicationDeadline: new Date('2025-08-20'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 4 — متصرف علوم التصرف (مستوى إجازة)
  // Réf: البريد التونسي — 34 متصرف 2024
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متصرف — علوم التصرف وإدارة الأعمال',
    company: COMPANY,
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+3',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/04',
    numberOfPositions: 18,
    ageLimit: 35,
    specialization: 'علوم التصرف وإدارة الأعمال',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Ariana','Ben Arous','Sousse','Sfax'],
    description: `مناظرة خارجية بالملفات مع اختبار كتابي واختبار شفاهي لانتداب متصرفين من حاملي شهادة الإجازة في اختصاصات علوم التصرف للعمل بالديوان الوطني للبريد.

المهام الرئيسية:
• المتابعة الإدارية والمالية لأنشطة الوحدة التنظيمية
• إعداد التقارير والمراسلات الرسمية
• المشاركة في إعداد وتنفيذ مخططات العمل
• متابعة إجراءات الصفقات العمومية
• التنسيق مع مختلف الهياكل الداخلية والخارجية`,
    requirements: `شهادة الإجازة الأساسية أو الإجازة التطبيقية (نظام أمد)
أو شهادة الأستاذية أو ما يعادلها
في اختصاصات: إدارة الأعمال، تصرف في الموارد البشرية، المحاسبة، المالية، التسويق
تونسي الجنسية متمتع بحقوقه المدنية
الحد الأقصى للسن 35 سنة`,
    skills: ['إدارة الأعمال', 'الموارد البشرية', 'المحاسبة', 'التسويق', 'Word/Excel', 'التواصل الكتابي'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1200, salaryMax: 1700, currency: 'TND',
    applicationDeadline: new Date('2025-09-30'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 5 — متصرف قانون خاص
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متصرف — قانون خاص',
    company: COMPANY,
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+3',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/05',
    numberOfPositions: 8,
    ageLimit: 35,
    specialization: 'قانون خاص',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Sfax','Sousse'],
    description: `مناظرة خارجية لانتداب متصرفين من حاملي شهادة الإجازة في القانون الخاص للعمل بالديوان الوطني للبريد.

المهام الرئيسية:
• متابعة الملفات القانونية للديوان أمام المحاكم
• صياغة العقود والاتفاقيات التجارية والإدارية
• الإسداء القانوني لمختلف مصالح الديوان
• إعداد الدراسات والآراء القانونية
• متابعة التحكيم وتسوية النزاعات`,
    requirements: `شهادة الإجازة في القانون الخاص (نظام أمد أو الأستاذية)
معرفة بالتشريع التونسي والقانون الإداري
تونسي الجنسية في سن 35 سنة على أقصى تقدير
إجادة اللغتين العربية والفرنسية`,
    skills: ['القانون الخاص', 'صياغة العقود', 'التشريع التونسي', 'المنازعات', 'القانون الإداري'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1200, salaryMax: 1700, currency: 'TND',
    applicationDeadline: new Date('2025-09-30'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 6 — متصرف محاسبة ومالية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متصرف — محاسبة ومالية',
    company: COMPANY,
    location: 'سوسة',
    type: 'Titulaire',
    education: 'Bac+3',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/06',
    numberOfPositions: 5,
    ageLimit: 35,
    specialization: 'محاسبة ومالية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Sousse','Monastir','Mahdia','Kairouan'],
    description: `مناظرة خارجية لانتداب متصرفين في اختصاص المحاسبة والمالية للعمل بالمديريات الجهوية للديوان الوطني للبريد.

المهام الرئيسية:
• إمساك دفاتر المحاسبة العامة والتحليلية
• إعداد الموازنات التوقعية ومتابعة التنفيذ
• إعداد الكشوف المالية الدورية (شهرية وسنوية)
• متابعة الصفقات وإجراءات الدفع
• إعداد التقارير المالية للإدارة العليا`,
    requirements: `إجازة في المحاسبة أو المالية أو التصرف المالي
معرفة بمحاسبة الوحدات العمومية
إتقان برامج المحاسبة وAdobe Excel
الحد الأقصى للسن 35 سنة
الصرامة والدقة في العمل المحاسبي`,
    skills: ['المحاسبة العامة', 'التحليل المالي', 'Excel', 'الموازنة', 'الرقابة المالية', 'ERP'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1200, salaryMax: 1700, currency: 'TND',
    applicationDeadline: new Date('2025-10-15'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 7 — متصرف موارد بشرية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متصرف — إدارة الموارد البشرية',
    company: COMPANY,
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+3',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/07',
    numberOfPositions: 3,
    ageLimit: 35,
    specialization: 'إدارة الموارد البشرية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Ariana'],
    description: `مناظرة خارجية لانتداب متصرفين في إدارة الموارد البشرية بالإدارة المركزية للديوان الوطني للبريد.

المهام الرئيسية:
• إعداد ملفات الموظفين وتحيين قواعد البيانات
• متابعة إجراءات الانتداب والتكوين المهني
• إعداد سلم الأجور والحسابات المتعلقة بالرواتب
• تطبيق أحكام قانون الوظيفة العمومية
• إعداد تقارير الموارد البشرية وإحصائيات الموظفين`,
    requirements: `إجازة في تصرف الموارد البشرية أو علم النفس العمل
معرفة بالتشريع الوظيفي التونسي
الحد الأقصى للسن 35 سنة
مهارات تواصل عالية وقدرة على العمل بروح الفريق`,
    skills: ['الموارد البشرية', 'قانون الشغل', 'التوظيف', 'التكوين المهني', 'SIRH', 'Excel'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1200, salaryMax: 1700, currency: 'TND',
    applicationDeadline: new Date('2025-10-15'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 8 — مهندس إعلامية
  // Réf: مناظرات البريد التونسي مهندسين إعلامية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مهندس — أنظمة المعلومات والإعلامية',
    company: 'إدارة أنظمة المعلومات — الديوان الوطني للبريد',
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+5',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2024/08',
    numberOfPositions: 6,
    ageLimit: 35,
    specialization: 'إعلامية وأنظمة المعلومات',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis'],
    description: `مناظرة خارجية لانتداب مهندسين في اختصاص الإعلامية وأنظمة المعلومات للمشاركة في مشاريع التحول الرقمي للديوان الوطني للبريد.

المهام الرئيسية:
• تطوير وصيانة التطبيقات المعلوماتية لمختلف خدمات البريد الرقمية
• إدارة قواعد البيانات وضمان أمن المعطيات
• المشاركة في مشاريع الرقمنة والتحديث التكنولوجي
• دعم المستخدمين وحل الإشكاليات التقنية
• إعداد الوثائق التقنية والمواصفات الوظيفية`,
    requirements: `شهادة المهندس أو الماجستير في الإعلامية أو التقنيات الرقمية
إجادة لغات البرمجة: Java، Python، PHP، JavaScript
معرفة بقواعد البيانات SQL وNoSQL
معرفة بمنهجيات التطوير Agile/Scrum
الحد الأقصى للسن 35 سنة`,
    skills: ['Java', 'Python', 'JavaScript', 'SQL', 'MongoDB', 'Git', 'REST API', 'Agile'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1800, salaryMax: 2600, currency: 'TND',
    applicationDeadline: new Date('2025-11-01'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 9 — مهندس شبكات واتصالات
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مهندس — شبكات وأمن معلوماتي',
    company: 'إدارة أنظمة المعلومات — الديوان الوطني للبريد',
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+5',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2024/09',
    numberOfPositions: 4,
    ageLimit: 35,
    specialization: 'شبكات وأمن معلوماتي',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Sfax','Sousse'],
    description: `مناظرة خارجية لانتداب مهندسين في اختصاص الشبكات والأمن المعلوماتي لتأمين البنية التحتية التكنولوجية لمكاتب البريد ومراكز المعالجة.

المهام الرئيسية:
• إدارة ومراقبة شبكات الاتصال لمكاتب البريد عبر الجمهورية
• تأمين الشبكة ضد الاختراقات (Firewall، IDS/IPS)
• صيانة الأجهزة الشبكية وحل أعطالها
• إعداد مخططات الشبكة وتوثيق البنية التحتية
• متابعة أداء الشبكة وإعداد تقارير الاستغلال`,
    requirements: `شهادة المهندس في الشبكات والاتصالات أو ما يعادلها
معرفة بأجهزة Cisco وProtocoles IP/MPLS/BGP
شهادة CCNA أو CCNP مُفضَّلة
خبرة في أمن الشبكات (Firewall Checkpoint، Fortinet)
الحد الأقصى للسن 35 سنة`,
    skills: ['Cisco', 'TCP/IP', 'Firewall', 'VPN', 'CCNA', 'MPLS', 'أمن المعلومات', 'Linux'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1800, salaryMax: 2600, currency: 'TND',
    applicationDeadline: new Date('2025-11-01'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 10 — تقني أول إعلامية وصيانة
  // Réf: مناظرة تقنيين أولين البريد التونسي
  // ─────────────────────────────────────────────────────────────
  {
    title: 'تقني أول — إعلامية وصيانة تقنية',
    company: COMPANY,
    location: 'بنزرت',
    type: 'Contractuel',
    education: 'Bac+2',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2024/10',
    numberOfPositions: 12,
    ageLimit: 35,
    specialization: 'صيانة إعلامية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Bizerte','Nabeul','Zaghouan'],
    description: `مناظرة خارجية لانتداب تقنيين أولين في اختصاص الإعلامية والصيانة للعمل بمكاتب البريد ومراكز المعالجة.

المهام الرئيسية:
• صيانة الأجهزة والمعدات التقنية في مكاتب البريد
• دعم المستخدمين وحل مشاكل الأجهزة والبرمجيات
• تركيب وإعداد محطات العمل والطابعات
• صيانة أجهزة السحب الآلي للبريد
• الإشراف على أجهزة الأمن (كاميرات، حواجز)`,
    requirements: `شهادة تقني سامي في الإعلامية أو الصيانة الصناعية (Bac+2)
معرفة بأنظمة التشغيل Windows Server وLinux
مهارات في صيانة الأجهزة Hardware وحل المشكلات
رخصة سياقة مُفضَّلة للتنقل بين المكاتب
الحد الأقصى للسن 35 سنة`,
    skills: ['Windows', 'Linux', 'Hardware', 'Réseau', 'دعم المستخدمين', 'Office 365'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: true, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1050, salaryMax: 1450, currency: 'TND',
    applicationDeadline: new Date('2025-09-20'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 11 — مسؤول مكتب بريد
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مسؤول مكتب بريد — رئيس وحدة',
    company: COMPANY,
    location: 'قابس',
    type: 'Titulaire',
    education: 'Bac+3',
    experience: 'Confirmé (3-5 ans)',
    referenceNumber: 'Poste/2024/11',
    numberOfPositions: 8,
    ageLimit: 40,
    specialization: 'تسيير المكاتب البريدية',
    contestType: 'Dossiers + Oral',
    targetGovernorates: ['Gabès','Gafsa','Tozeur','Kébili','Tataouine'],
    description: `مناظرة خارجية لانتداب مسؤولين عن مكاتب البريد بالمناطق الجنوبية للتأطير وضمان جودة الخدمات البريدية.

المهام الرئيسية:
• تسيير وتأطير فريق العمل (5-15 عوناً)
• ضمان جودة الخدمات المقدمة وتحقيق الأهداف التجارية
• المتابعة اليومية للعمليات البريدية والمالية
• إعداد تقارير الأداء ورفعها للإدارة الجهوية
• تطوير رقم معاملات المكتب والتوسع في تقديم الخدمات الرقمية`,
    requirements: `شهادة الإجازة أو ما يعادلها
خبرة مهنية 3 سنوات على الأقل في تسيير الفرق
معرفة جيدة بالخدمات البريدية والمالية
مهارات قيادية وتواصلية متميزة
استعداد للعمل بالمناطق الجنوبية`,
    skills: ['القيادة', 'تسيير الفريق', 'الخدمات البريدية', 'CCP', 'التقارير', 'خدمة الزبائن'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: true, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1500, salaryMax: 2200, currency: 'TND',
    applicationDeadline: new Date('2025-10-31'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 12 — محاسب مديرية جهوية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'محاسب — المديرية الجهوية للبريد',
    company: 'المديرية الجهوية للبريد — الوسط',
    location: 'القيروان',
    type: 'Contractuel',
    education: 'Bac+3',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2024/12',
    numberOfPositions: 4,
    ageLimit: 35,
    specialization: 'محاسبة ومالية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Kairouan','Sidi Bouzid','Kasserine'],
    description: `انتداب محاسبين للعمل بالمديريات الجهوية للديوان الوطني للبريد في الوسط والوسط الغربي.

المهام الرئيسية:
• إمساك محاسبة المديرية الجهوية
• مراقبة التدفقات المالية اليومية لمكاتب البريد التابعة
• إعداد مخططات الخزينة وتوقعات السيولة
• التنسيق مع المديرية المالية المركزية
• متابعة عمليات التدقيق الداخلي`,
    requirements: `إجازة في المحاسبة أو المالية
خبرة 1-3 سنوات في المحاسبة مُفضَّلة
إتقان برامج المحاسبة (Sage، CIEL أو مماثلة)
معرفة بمحاسبة الوحدات العمومية مُفضَّلة
الحد الأقصى للسن 35 سنة`,
    skills: ['المحاسبة', 'Sage', 'Excel', 'التدقيق الداخلي', 'المحاسبة العمومية'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1100, salaryMax: 1600, currency: 'TND',
    applicationDeadline: new Date('2025-09-25'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 13 — عون أمن بريدي
  // ─────────────────────────────────────────────────────────────
  {
    title: 'عون أمن — مراكز البريد والمعالجة',
    company: COMPANY,
    location: 'تونس',
    type: 'Contractuel',
    education: 'Bac',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/13',
    numberOfPositions: 15,
    ageLimit: 35,
    specialization: 'أمن وحراسة',
    contestType: 'Dossiers + Oral',
    targetGovernorates: ['Tunis','Ariana','Ben Arous','Sfax','Sousse'],
    description: `مناظرة خارجية لانتداب أعوان أمن لحراسة مكاتب البريد ومراكز المعالجة والمقرات الجهوية للديوان الوطني للبريد.

المهام الرئيسية:
• تأمين مداخل ومخارج المؤسسة ومراقبة الوصول
• ضمان سلامة الموظفين والزبائن والممتلكات
• مراقبة أنظمة الكاميرات وأجهزة الإنذار
• التدخل في حالات الطوارئ
• تحرير التقارير الأمنية اليومية`,
    requirements: `الباكالوريا أو مستوى الرابعة ثانوي
حالة بدنية جيدة وبنية جسدية مناسبة
حسن السيرة وعدم وجود سوابق جنائية
الاستعداد للعمل بنظام المناوبات (24/24)
شهادة تكوين في الحراسة مُفضَّلة`,
    skills: ['الحراسة', 'مراقبة الكاميرات', 'أجهزة الإنذار', 'الإسعافات الأولية', 'التقارير الأمنية'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: false, criminalRecord: true, birthCert: true },
    salaryMin: 800, salaryMax: 1100, currency: 'TND',
    applicationDeadline: new Date('2025-08-15'),
    status: 'active', moderationStatus: 'approved', urgent: true,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 14 — تربص PFE أنظمة المعلومات
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متربص إجازة PFE — أنظمة المعلومات',
    company: 'إدارة أنظمة المعلومات — الديوان الوطني للبريد',
    location: 'تونس',
    type: 'Stage PFE',
    education: 'Bac+3',
    experience: 'Débutant',
    referenceNumber: 'Poste/2025/PFE/01',
    numberOfPositions: 5,
    ageLimit: 30,
    specialization: 'إعلامية وأنظمة المعلومات',
    contestType: 'Dossiers seulement',
    targetGovernorates: ['Tunis'],
    description: `فرص تربص نهاية الدراسة (PFE) بإدارة أنظمة المعلومات للديوان الوطني للبريد التونسي في إطار مشاريع التحول الرقمي.

المواضيع المتاحة:
• تطوير منصة رقمية لتتبع الطرود والشحنات
• تطوير تطبيق محمول لخدمات CCP الرقمية
• نظام ذكي لإدارة طوابير الانتظار بمكاتب البريد
• حل إلكتروني لإدارة ملفات الانتداب (مشروع حالي)
• تحليل البيانات وذكاء أعمال للشبكة البريدية

المتربص سيعمل مع فريق تقني متخصص ويحصل على توجيه ميداني.`,
    requirements: `طالب في السنة الأخيرة من سلك الإجازة أو الماجستير في الإعلامية
معرفة بأحد الإطارات: React، Angular، Vue.js أو Node.js
إلمام بقواعد البيانات SQL أو MongoDB
شغف بالتكنولوجيا والابتكار الرقمي
استعداد للعمل ضمن فريق متعدد التخصصات`,
    skills: ['React', 'Node.js', 'MongoDB', 'Git', 'JavaScript', 'Python', 'SQL'],
    requiredDocuments: { cin: true, gradeReport: false, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 400, salaryMax: 600, currency: 'TND',
    applicationDeadline: new Date('2025-12-31'),
    status: 'active', moderationStatus: 'approved', urgent: false,
    featured: true,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 15 — تربص مهني محاسبة ومالية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'متربص مهني — مالية وتصرف',
    company: 'المديرية المالية — الديوان الوطني للبريد',
    location: 'تونس',
    type: 'Stage Professionnel',
    education: 'Bac+2',
    experience: 'Débutant',
    referenceNumber: 'Poste/2025/STAGE/01',
    numberOfPositions: 8,
    ageLimit: 30,
    specialization: 'محاسبة ومالية',
    contestType: 'Dossiers seulement',
    targetGovernorates: ['Tunis','Ariana'],
    description: `فرص تربص مهني بالمديرية المالية للديوان الوطني للبريد التونسي.

المهام خلال التربص:
• مساعدة في إعداد التقارير المالية الدورية
• تحليل التكاليف التشغيلية لمكاتب البريد
• مشاركة في عمليات التدقيق الداخلي
• متابعة ملفات الصفقات العمومية
• إعداد لوحات القيادة المالية`,
    requirements: `طالب في السنة الثالثة من ISET أو معهد عالي في المحاسبة
إلمام ببرامج Office (Excel بوجه خاص)
جدية والتزام بالمواعيد
استعداد للتعلم والعمل في بيئة مهنية`,
    skills: ['Excel', 'المحاسبة', 'التحليل المالي', 'Word', 'العمل الجماعي'],
    requiredDocuments: { cin: true, gradeReport: false, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 300, salaryMax: 450, currency: 'TND',
    applicationDeadline: new Date('2025-12-31'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 16 — مدير جهوي مساعد
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مدير جهوي مساعد — المديرية الجهوية للوسط',
    company: 'المديرية الجهوية للبريد — الوسط',
    location: 'سوسة',
    type: 'Titulaire',
    education: 'Bac+5',
    experience: 'Senior (5+ ans)',
    referenceNumber: 'Poste/2024/14',
    numberOfPositions: 2,
    ageLimit: 45,
    specialization: 'تسيير وقيادة',
    contestType: 'Dossiers + Oral',
    targetGovernorates: ['Sousse','Monastir','Mahdia','Kairouan','Kasserine'],
    description: `مناظرة خارجية لانتداب مديرين جهويين مساعدين للإشراف على أنشطة المديرية الجهوية للبريد في منطقة الوسط.

المهام الرئيسية:
• مساعدة المدير الجهوي في قيادة الفريق (200+ موظف)
• ضمان تحقيق مؤشرات الأداء والأهداف التجارية
• تمثيل الديوان أمام السلطات المحلية والشركاء
• الإشراف على التوزيع البريدي في الجهة
• قيادة مشاريع التحديث وتطوير الخدمات`,
    requirements: `شهادة الماجستير أو المهندس أو ما يعادلها
خبرة مهنية 5 سنوات على الأقل في مناصب تسيير
قدرات قيادية واستراتيجية مثبتة
معرفة ممتازة بالبيئة الإدارية التونسية
إجادة العربية والفرنسية كتابة وتحدثاً`,
    skills: ['القيادة الاستراتيجية', 'تسيير الفريق', 'التخطيط', 'التفاوض', 'التقارير', 'Arabic/Français'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: true, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 2800, salaryMax: 4000, currency: 'TND',
    applicationDeadline: new Date('2025-11-30'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 17 — مستشار مالي خدمات البريد
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مستشار — الخدمات المالية البريدية (CCP وصندوق الادخار)',
    company: COMPANY,
    location: 'منوبة',
    type: 'Contractuel',
    education: 'Bac+3',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2025/01',
    numberOfPositions: 20,
    ageLimit: 35,
    specialization: 'الخدمات المالية البريدية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis','Ariana','Ben Arous','Manouba','Nabeul'],
    description: `مناظرة خارجية لانتداب مستشارين في الخدمات المالية البريدية لتطوير تجربة الزبائن وتنمية المحفظة المالية للبريد التونسي.

المهام الرئيسية:
• تقديم استشارات مالية للزبائن حول خدمات CCP وصندوق الادخار
• ترويج المنتجات المالية البريدية (قروض، تأمين، تحويلات)
• تسيير محفظة الزبائن والحرص على ولائهم
• تحقيق أهداف الإنتاج التجاري الشهرية
• المساهمة في تطوير خدمات الدفع الرقمي`,
    requirements: `إجازة في المالية أو الاقتصاد أو التجارة
خبرة 1-2 سنة في البيع أو الخدمات المالية مُفضَّلة
قدرات تواصلية وإقناعية عالية
إتقان الإعلامية والأدوات الرقمية
الحد الأقصى للسن 35 سنة`,
    skills: ['CCP', 'المنتجات المالية', 'البيع', 'التواصل', 'خدمة الزبائن', 'الرقمنة'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1100, salaryMax: 1600, currency: 'TND',
    applicationDeadline: new Date('2025-10-20'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 18 — مهندس إعلامية صناعية
  // Réf: مناظرة البريد التونسي تقنيين ومهندسين إعلامية 2023
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مهندس — إعلامية صناعية وصيانة معدات',
    company: 'مركز المعالجة البريدية — الديوان الوطني للبريد',
    location: 'تونس',
    type: 'Titulaire',
    education: 'Bac+5',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2023/IND/01',
    numberOfPositions: 3,
    ageLimit: 35,
    specialization: 'إعلامية صناعية وصيانة',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Tunis'],
    description: `مناظرة خارجية لانتداب مهندسين في اختصاص الإعلامية الصناعية وصيانة المعدات للعمل بمراكز المعالجة البريدية.

المهام الرئيسية:
• صيانة خطوط الفرز الآلي للبريد والطرود
• برمجة وإعداد الأتمتة الصناعية (PLC, SCADA)
• متابعة عمليات المعالجة وتحليل بيانات الأداء
• إعداد برامج الصيانة الوقائية
• التدخل العاجل عند الأعطال لضمان استمرارية الإنتاج`,
    requirements: `شهادة المهندس في الإعلامية الصناعية أو الأتمتة أو الإلكترونيك
معرفة بـ PLC Siemens/Allen-Bradley
خبرة في SCADA وأنظمة التحكم الآلي
الحد الأقصى للسن 35 سنة
الاستعداد لورديات العمل الليلي والمناوبات`,
    skills: ['PLC', 'SCADA', 'Siemens', 'Automatisme', 'Maintenance', 'إعلامية صناعية'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1900, salaryMax: 2700, currency: 'TND',
    applicationDeadline: new Date('2025-10-01'),
    status: 'active', moderationStatus: 'approved', urgent: false,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 19 — مسؤول اتصال ومشاريع رقمية (CDD)
  // ─────────────────────────────────────────────────────────────
  {
    title: 'مسؤول اتصال ومشاريع رقمية',
    company: COMPANY,
    location: 'تونس',
    type: 'CDD',
    education: 'Bac+5',
    experience: 'Junior (1-3 ans)',
    referenceNumber: 'Poste/2025/COMM/01',
    numberOfPositions: 2,
    ageLimit: 35,
    specialization: 'اتصال وتسويق رقمي',
    contestType: 'Dossiers + Oral',
    targetGovernorates: ['Tunis'],
    description: `انتداب مسؤولين عن الاتصال والمشاريع الرقمية لقيادة استراتيجية التحول الرقمي للديوان الوطني للبريد.

المهام الرئيسية:
• إعداد وتنفيذ استراتيجية الاتصال الرقمي للبريد التونسي
• إدارة منصات التواصل الاجتماعي الرسمية
• المتابعة والتقييم الدوري لحملات التسويق الإلكتروني
• التنسيق مع الشركاء الإعلاميين والرقميين
• إعداد محتوى إبداعي (مقالات، فيديوهات، إنفوغرافيك)`,
    requirements: `ماجستير في الاتصال أو التسويق الرقمي أو الصحافة
خبرة 1-3 سنوات في التسويق الرقمي
إتقان أدوات إدارة الشبكات الاجتماعية وتحليل البيانات
إبداع في إنتاج المحتوى الرقمي
إجادة العربية والفرنسية (الإنجليزية ميزة)`,
    skills: ['التسويق الرقمي', 'Social Media', 'SEO/SEA', 'Adobe Suite', 'Analytics', 'Content Marketing'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: true, criminalRecord: false, birthCert: false },
    salaryMin: 1600, salaryMax: 2200, currency: 'TND',
    applicationDeadline: new Date('2025-11-15'),
    status: 'active', moderationStatus: 'approved', urgent: false,
    featured: true,
  },

  // ─────────────────────────────────────────────────────────────
  // Bلاغ 20 — عون بريد مناطق ريفية — ولايات داخلية
  // ─────────────────────────────────────────────────────────────
  {
    title: 'عون بريد — مناطق الوسط الغربي والجنوب',
    company: COMPANY,
    location: 'كسرين',
    type: 'Titulaire',
    education: 'Bac',
    experience: 'Débutant',
    referenceNumber: 'Poste/2024/RURAL/01',
    numberOfPositions: 65,
    ageLimit: 35,
    specialization: 'خدمات بريدية',
    contestType: 'Dossiers + Écrit + Oral',
    targetGovernorates: ['Kasserine','Sidi Bouzid','Gafsa','Tozeur','Kébili','Tataouine'],
    description: `مناظرة خارجية لانتداب أعوان بريد للعمل بمكاتب البريد في ولايات الوسط الغربي والجنوب، في إطار دعم الخدمات البريدية بالمناطق الداخلية.

المهام الرئيسية:
• تقديم الخدمات البريدية والمالية بالمناطق الداخلية
• توزيع المعاشات والمنح الاجتماعية في المناطق النائية
• خدمات CCP للمواطنين بمختلف المناطق
• خدمات السحب والإيداع لصندوق الادخار الوطني
• دعم التحول الرقمي بالمناطق الداخلية`,
    requirements: `تونسي الجنسية بالغ من العمر ما بين 18 و35 سنة
الباكالوريا أو السنة الرابعة ثانوي
استعداد للعمل بالمناطق الداخلية والبعيدة عن العاصمة
رخصة سياقة مُفضَّلة
حسن السيرة والسلوك`,
    skills: ['خدمة الزبائن', 'CCP', 'المعاشات', 'التواصل', 'العمل الميداني'],
    requiredDocuments: { cin: true, gradeReport: true, schoolCert: true, drivingLicense: false, cv: false, criminalRecord: false, birthCert: false },
    salaryMin: 780, salaryMax: 1050, currency: 'TND',
    applicationDeadline: new Date('2025-09-10'),
    status: 'active', moderationStatus: 'approved', urgent: true,
  },
];

// ══════════════════════════════════════════════════════════════════
// SCRIPT PRINCIPAL
// ══════════════════════════════════════════════════════════════════
async function seedJobs() {
  const line = '═'.repeat(60);
  console.log(`\n${line}`);
  console.log('  seed_jobs.js — Offres réelles البريد التونسي');
  console.log(line);

  console.log('\n  🔌 Connexion à MongoDB Atlas...');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 12000 });
    console.log('  ✅ Connecté !\n');
  } catch (err) {
    console.error('  ❌ Connexion échouée:', err.message);
    console.log('  💡 Assurez-vous que votre IP est autorisée dans MongoDB Atlas → Network Access');
    process.exit(1);
  }

  // Trouver un recruteur pour assigner les offres
  let recruiter = await User.findOne({ role: 'recruiter', isActive: true });
  if (!recruiter) {
    // Chercher n'importe quel user avec le bon email
    recruiter = await User.findOne({ email: { $regex: /rh\./i } });
  }
  if (!recruiter) {
    console.error('  ❌ Aucun recruteur trouvé dans la base. Lancez d\'abord: node create_test_accounts.js');
    process.exit(1);
  }
  console.log(`  👤 Recruteur assigné: ${recruiter.email} (${recruiter.company || 'البريد التونسي'})\n`);

  // Trouver les autres recruteurs RH pour distribuer les offres
  const allRecruiters = await User.find({ role: 'recruiter', isActive: true });
  const getRec = (i) => allRecruiters[i % allRecruiters.length] || recruiter;

  // Suppression optionnelle des anciennes offres
  const existingCount = await Job.countDocuments({});
  if (existingCount > 0) {
    console.log(`  ℹ️  ${existingCount} offres existantes détectées.`);
    console.log('  🧹 Suppression des anciennes offres pour repartir propre...');
    await Job.deleteMany({});
    console.log('  ✅ Base nettoyée.\n');
  }

  let created = 0, errors = 0;
  console.log('  📋 Création des offres d\'emploi...\n');

  for (let i = 0; i < REAL_JOBS.length; i++) {
    const jobData = REAL_JOBS[i];
    try {
      const rec = getRec(i);
      const job = await Job.create({
        ...jobData,
        recruiterId: rec._id,
        salary: jobData.salaryMin && jobData.salaryMax
          ? `${jobData.salaryMin}–${jobData.salaryMax} TND/mois`
          : 'حسب سلم الوظيفة العمومية',
        tags: [jobData.type, jobData.education, jobData.location, 'البريد التونسي'].filter(Boolean),
        views: Math.floor(Math.random() * 200) + 20,
        applicationsCount: Math.floor(Math.random() * 45),
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 20) * 24 * 60 * 60 * 1000),
      });
      created++;
      const icon = jobData.urgent ? '⚡' : '📋';
      console.log(`  ${icon} [${String(i+1).padStart(2,'0')}] ${jobData.title} — ${jobData.numberOfPositions} خطة — ${jobData.location}`);
    } catch (err) {
      errors++;
      console.log(`  ❌ Erreur [${i+1}] ${jobData.title}: ${err.message?.substring(0,80)}`);
    }
  }

  console.log(`\n${line}`);
  console.log(`  Résultat: ✅ ${created} offres créées  ❌ ${errors} erreurs`);
  console.log(`\n  Répartition par type:`);
  const types = {};
  REAL_JOBS.forEach(j => { types[j.type] = (types[j.type]||0) + 1; });
  Object.entries(types).forEach(([t,n]) => console.log(`  • ${t}: ${n} offre(s)`));

  const totalPositions = REAL_JOBS.reduce((s,j) => s + (j.numberOfPositions||1), 0);
  console.log(`\n  Total خطط المعروضة: ${totalPositions} خطة انتداب`);
  console.log(line + '\n');

  await mongoose.disconnect();
}

seedJobs().catch(e => { console.error(e); process.exit(1); });
