import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Configuration du stockage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'uploads/';

    // Créer des dossiers spécifiques selon le type de fichier
    if (file.fieldname === 'resume') {
      uploadPath += 'resumes/';
    } else if (file.fieldname === 'profilePicture') {
      uploadPath += 'profiles/';
    } else if (file.fieldname === 'documents' || file.fieldname === 'portfolio') {
      uploadPath += 'documents/';
    } else if (file.fieldname === 'coverLetterFile') {
      uploadPath += 'cover-letters/';
    } else {
      uploadPath += 'misc/';
    }

    // Créer le dossier s'il n'existe pas
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Générer un nom de fichier unique
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, extension);

    // Nettoyer le nom de fichier
    const cleanBaseName = baseName
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 50);

    const fileName = `${cleanBaseName}_${uniqueSuffix}${extension}`;
    cb(null, fileName);
  }
});

// Filtre pour les types de fichiers autorisés
const fileFilter = (req, file, cb) => {
  const allowedTypes = {
    resume: ['.pdf', '.doc', '.docx'],
    profilePicture: ['.jpg', '.jpeg', '.png', '.gif'],
    documents: ['.pdf', '.doc', '.docx', '.txt', '.jpg', '.jpeg', '.png'],
    coverLetterFile: ['.pdf', '.doc', '.docx'],
    portfolio: ['.pdf', '.doc', '.docx', '.zip']
  };

  const fileExtension = path.extname(file.originalname).toLowerCase();
  const fieldName = file.fieldname;

  if (allowedTypes[fieldName] && allowedTypes[fieldName].includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(new Error(`Type de fichier non autorisé pour ${fieldName}. Types autorisés: ${allowedTypes[fieldName]?.join(', ') || 'aucun'}`), false);
  }
};

// Configuration de multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB par défaut
    files: 5 // Maximum 5 fichiers par requête
  }
});

// Middleware pour gérer les erreurs d'upload
export const handleUploadError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    let message = 'Erreur lors de l\'upload du fichier';

    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = `Fichier trop volumineux. Taille maximale: ${(parseInt(process.env.MAX_FILE_SIZE) || 5242880) / 1024 / 1024}MB`;
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Trop de fichiers. Maximum 5 fichiers par requête';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Champ de fichier inattendu';
        break;
      default:
        message = error.message;
    }

    return res.status(400).json({
      success: false,
      message: message
    });
  }

  if (error.message.includes('Type de fichier non autorisé')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  next(error);
};

// Middleware pour l'upload de CV
export const uploadResume = upload.single('resume');

// Middleware pour l'upload de photo de profil
export const uploadProfilePicture = upload.single('profilePicture');

// Middleware pour l'upload de documents multiples
export const uploadDocuments = upload.array('documents', 5);

// Middleware pour l'upload de fichiers mixtes
export const uploadMixed = upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'profilePicture', maxCount: 1 },
  { name: 'documents', maxCount: 5 },
  { name: 'coverLetterFile', maxCount: 1 },
  { name: 'portfolio', maxCount: 1 }
]);

// Fonction utilitaire pour supprimer un fichier
export const deleteFile = (filePath) => {
  return new Promise((resolve, reject) => {
    fs.unlink(filePath, (err) => {
      if (err && err.code !== 'ENOENT') {
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

// Fonction utilitaire pour obtenir l'URL publique d'un fichier
export const getFileUrl = (req, filePath) => {
  if (!filePath) return null;

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/${filePath.replace(/\\/g, '/')}`;
};

// Middleware pour servir les fichiers statiques avec vérification d'autorisation
export const serveProtectedFile = async (req, res, next) => {
  try {
    const filePath = req.params.filePath;
    const fullPath = path.join(process.cwd(), 'uploads', filePath);

    // Vérifier si le fichier existe
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({
        success: false,
        message: 'Fichier non trouvé'
      });
    }

    // Ici, vous pouvez ajouter une logique pour vérifier si l'utilisateur
    // a le droit d'accéder à ce fichier spécifique
    // Par exemple, vérifier si c'est son propre CV ou si c'est un recruteur
    // qui a accès aux candidatures

    // Pour l'instant, on sert le fichier directement
    res.sendFile(fullPath);
  } catch (error) {
    console.error('Erreur lors de la récupération du fichier:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur lors de la récupération du fichier'
    });
  }
};

// Fonction utilitaire pour valider les types de fichiers
export const validateFileType = (file, allowedTypes) => {
  const fileExtension = path.extname(file.originalname).toLowerCase();
  return allowedTypes.includes(fileExtension);
};

// Fonction utilitaire pour obtenir les informations d'un fichier
export const getFileInfo = (filePath) => {
  try {
    const stats = fs.statSync(filePath);
    const extension = path.extname(filePath).toLowerCase();

    return {
      size: stats.size,
      extension: extension,
      type: getFileType(extension),
      lastModified: stats.mtime
    };
  } catch (error) {
    return null;
  }
};

// Fonction utilitaire pour déterminer le type de fichier
const getFileType = (extension) => {
  const typeMap = {
    '.pdf': 'pdf',
    '.doc': 'doc',
    '.docx': 'docx',
    '.txt': 'txt',
    '.jpg': 'image',
    '.jpeg': 'image',
    '.png': 'image',
    '.gif': 'image'
  };

  return typeMap[extension] || 'unknown';
};


// ── Upload documents candidature البريد التونسي ─────────────────────────────

const appDocStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dirs = {
      cinDoc:          'uploads/applications/cin/',
      gradeReportDoc:  'uploads/applications/grades/',
      schoolCertDoc:   'uploads/applications/certs/',
      drivingLicenseDoc: 'uploads/applications/driving/',
      cvFile:          'uploads/resumes/',
    };
    const dest = dirs[file.fieldname] || 'uploads/applications/misc/';
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g,'_').substring(0,40);
    cb(null, `${base}_${Date.now()}${ext}`);
  }
});

const appDocFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
  else cb(new Error('Seuls PDF, JPG et PNG sont acceptés'), false);
};

export const uploadApplicationDocs = multer({
  storage: appDocStorage,
  fileFilter: appDocFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo max par fichier
}).fields([
  { name: 'cinDoc',           maxCount: 1 },  // بطاقة التعريف (وجه أمامي)
  { name: 'gradeReportDoc',   maxCount: 1 },  // بطاقة أعداد المعدل
  { name: 'schoolCertDoc',    maxCount: 1 },  // الشهادة المدرسية
  { name: 'drivingLicenseDoc',maxCount: 1 },  // رخصة السياقة (اختياري)
  { name: 'cvFile',           maxCount: 1 },  // السيرة الذاتية (اختياري)
]);
