import nodemailer from 'nodemailer';

// ─── Créer le transporteur ────────────────────────────────────────────────────
const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  const emailHost = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const emailPort = parseInt(process.env.EMAIL_PORT || '587');

  if (!emailUser || !emailPass) {
    console.warn('[EmailService] EMAIL_USER / EMAIL_PASS non configurés — emails désactivés');
    return null;
  }

  return nodemailer.createTransport({
    host: emailHost,
    port: emailPort,
    secure: emailPort === 465,
    auth: { user: emailUser, pass: emailPass },
    tls: { rejectUnauthorized: false },
  });
};

let transporter = null;
let transporterReady = false;

const getTransporter = async () => {
  if (transporterReady) return transporter;
  transporter = createTransporter();
  if (!transporter) { transporterReady = true; return null; }
  try {
    await transporter.verify();
    transporterReady = true;
    console.log('[EmailService] ✅ Connexion SMTP vérifiée');
  } catch (err) {
    console.warn('[EmailService] ⚠️  SMTP non disponible:', err.message);
    transporter = null;
    transporterReady = true;
  }
  return transporter;
};

// ─── Template HTML de base ────────────────────────────────────────────────────
const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>La Poste Tunisienne</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #f4f4f4; color: #333; }
    .container { max-width: 620px; margin: 30px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.1); }
    .header { background: linear-gradient(135deg, #c8a86b 0%, #8B6914 100%); color: #fff; padding: 28px 32px; text-align: center; }
    .header h1 { margin: 0; font-size: 22px; letter-spacing: 1px; }
    .header p  { margin: 6px 0 0; font-size: 13px; opacity: .85; }
    .body { padding: 32px; }
    .body p  { line-height: 1.7; margin: 0 0 14px; }
    .info-box { background: #f9f6f0; border-left: 4px solid #c8a86b; border-radius: 4px; padding: 18px 20px; margin: 22px 0; }
    .info-box p { margin: 6px 0; font-size: 14px; }
    .info-box strong { color: #8B6914; min-width: 120px; display: inline-block; }
    .badge { display: inline-block; background: #c8a86b; color: #fff; border-radius: 4px; padding: 4px 12px; font-size: 12px; font-weight: bold; }
    .footer { background: #f4f4f4; text-align: center; padding: 18px 32px; font-size: 12px; color: #888; border-top: 1px solid #e8e8e8; }
    .footer strong { color: #8B6914; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🏛️ La Poste Tunisienne</h1>
      <p>الديوان الوطني للبريد التونسي &mdash; Service Recrutement</p>
    </div>
    <div class="body">${content}</div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} <strong>La Poste Tunisienne</strong> &mdash; Portail de Recrutement</p>
      <p>Cet email est envoyé automatiquement, merci de ne pas y répondre.</p>
    </div>
  </div>
</body>
</html>`;

// ─── Envoi générique ──────────────────────────────────────────────────────────
const sendMail = async ({ to, subject, html }) => {
  try {
    const t = await getTransporter();
    if (!t) {
      console.log('[EmailService] Envoi ignoré (SMTP non configuré)');
      return { skipped: true };
    }
    const info = await t.sendMail({
      from: `"La Poste Tunisienne — Recrutement" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log('[EmailService] ✅ Email envoyé à', to, '— MessageId:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('[EmailService] ❌ Erreur envoi email à', to, ':', err.message);
    return { error: true, message: err.message };
  }
};

// ─── Email de convocation ─────────────────────────────────────────────────────
export const sendConvocationEmail = async ({ candidateName, candidateEmail, jobTitle, jobReference, interviewDate, interviewTime, location, convocationType, printUrl }) => {
  const typeLabel = {
    oral_interview: 'Entretien oral',
    written_test:   'Test écrit',
    medical_visit:  'Visite médicale',
  }[convocationType] || convocationType;

  const dateFormatted = interviewDate
    ? new Date(interviewDate).toLocaleDateString('fr-TN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : '—';

  const html = baseTemplate(`
    <p>Bonjour <strong>${candidateName}</strong>,</p>
    <p>
      Nous avons l’honneur de vous informer que vous êtes convoqué(e) dans le cadre de votre candidature
      à l’offre suivante&nbsp;:
    </p>
    <div class="info-box">
      <p><strong>Offre&nbsp;:</strong> ${jobTitle}</p>
      ${jobReference ? `<p><strong>Référence&nbsp;:</strong> ${jobReference}</p>` : ''}
      <p><strong>Type&nbsp;:</strong> <span class="badge">${typeLabel}</span></p>
      <p><strong>Date&nbsp;:</strong> ${dateFormatted}</p>
      <p><strong>Heure&nbsp;:</strong> ${interviewTime || '—'}</p>
      <p><strong>Lieu&nbsp;:</strong> ${location || '—'}</p>
    </div>
    ${printUrl ? `
    <div style="text-align:center; margin: 28px 0;">
      <a href="${printUrl}"
         style="display:inline-block; background:linear-gradient(135deg,#c8a86b,#8B6914); color:#fff;
                padding:14px 32px; border-radius:8px; text-decoration:none;
                font-size:15px; font-weight:bold; letter-spacing:.5px;">
        🖨️ Voir et imprimer ma convocation PDF
      </a>
      <p style="font-size:12px; color:#888; margin-top:8px;">
        Ou copiez ce lien dans votre navigateur&nbsp;:<br/>
        <a href="${printUrl}" style="color:#8B6914; word-break:break-all;">${printUrl}</a>
      </p>
    </div>` : ''}
    <p>
      Merci de vous présenter <strong>à l’heure indiquée</strong>, muni(e) de votre carte d’identité
      nationale et de tous les documents justificatifs relatifs à votre dossier de candidature.
    </p>
    <p>
      En cas d’empêchement, veuillez nous contacter dans les plus brefs délais via votre espace candidat.
    </p>
    <p>Cordialement,<br/><strong>Service Recrutement — La Poste Tunisienne</strong></p>
  `);

  return sendMail({
    to: candidateEmail,
    subject: `Convocation à un entretien – La Poste Tunisienne (${jobTitle})`,
    html,
  });
};


// ─── Email de confirmation d'inscription ──────────────────────────────────────
export const sendWelcomeEmail = async ({ name, email }) => {
  const html = baseTemplate(`
    <p>Bonjour <strong>${name}</strong>,</p>
    <p>Bienvenue sur le portail de recrutement de <strong>La Poste Tunisienne</strong>&nbsp;!</p>
    <p>Votre compte candidat a été créé avec succès. Vous pouvez dès à présent&nbsp;:</p>
    <ul>
      <li>Consulter les offres d'emploi disponibles</li>
      <li>Déposer vos candidatures en ligne</li>
      <li>Suivre l'état de vos dossiers en temps réel</li>
      <li>Recevoir vos convocations administratives</li>
    </ul>
    <p>Bonne chance dans vos démarches&nbsp;!</p>
    <p>Cordialement,<br/><strong>Service Recrutement — La Poste Tunisienne</strong></p>
  `);
  return sendMail({ to: email, subject: 'Bienvenue sur le portail de recrutement – La Poste Tunisienne', html });
};

// ─── Email changement de statut de candidature ───────────────────────────────
export const sendApplicationStatusEmail = async ({ candidateName, candidateEmail, jobTitle, newStatus, note }) => {
  const statusMessages = {
    initial_selection: { label: 'Présélection initiale', message: 'Votre dossier a été présélectionné lors de la phase de sélection initiale.' },
    written_test:      { label: 'Test écrit',           message: 'Vous êtes convoqué(e) pour passer un test écrit.' },
    oral_test:         { label: 'Entretien oral',        message: 'Vous êtes convoqué(e) pour un entretien oral.' },
    accepted:          { label: 'Candidature acceptée ✓', message: 'Félicitations&nbsp;! Votre candidature a été retenue.' },
    rejected:          { label: 'Candidature non retenue', message: 'Nous sommes au regret de vous informer que votre candidature n\'a pas été retenue lors de cette étape.' },
  };

  const info = statusMessages[newStatus] || { label: newStatus, message: `Le statut de votre candidature a été mis à jour&nbsp;: <strong>${newStatus}</strong>.` };

  const html = baseTemplate(`
    <p>Bonjour <strong>${candidateName}</strong>,</p>
    <p>Nous vous informons d'une mise à jour concernant votre candidature pour l'offre
       <strong>«&nbsp;${jobTitle}&nbsp;»</strong>&nbsp;:</p>
    <div class="info-box">
      <p><strong>Nouveau statut&nbsp;:</strong> <span class="badge">${info.label}</span></p>
      <p>${info.message}</p>
      ${note ? `<p><strong>Remarque&nbsp;:</strong> ${note}</p>` : ''}
    </div>
    <p>Connectez-vous à votre espace candidat pour consulter le détail de votre dossier.</p>
    <p>Cordialement,<br/><strong>Service Recrutement — La Poste Tunisienne</strong></p>
  `);

  return sendMail({
    to: candidateEmail,
    subject: `Mise à jour de votre candidature – La Poste Tunisienne`,
    html,
  });
};

export default { sendConvocationEmail, sendWelcomeEmail, sendApplicationStatusEmail };
