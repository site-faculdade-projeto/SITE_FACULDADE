const nodemailer = require('nodemailer');
const db = require('./database');

async function getEmailSettings() {
  const [rows] = await db.query('SELECT * FROM site_settings LIMIT 1');
  return rows[0];
}

function createTransporter(settings, type = 'transactional') {
  let host, port, user, pass, secure;

  if (type === 'newsletter') {
    host = settings.newsletter_smtp_host;
    port = settings.newsletter_smtp_port;
    user = settings.newsletter_smtp_user;
    pass = settings.newsletter_smtp_pass;
    secure = settings.newsletter_smtp_secure;
  } else {
    host = settings.smtp_host;
    port = settings.smtp_port;
    user = settings.smtp_user;
    pass = settings.smtp_pass;
    secure = settings.smtp_secure;
  }

  // Fallback to transactional if newsletter settings are missing but requested? 
  // For now, let's assume they might be empty and nodemailer will throw/fail, which is fine.

  return nodemailer.createTransport({
    host: host,
    port: port,
    // Auto-detect secure connection based on port if flag is ambiguous
    secure: secure || (port === 465),
    auth: {
      user: user,
      pass: pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
}

async function sendVerificationEmail(to, username, code) {
  const settings = await getEmailSettings();
  
  if (!settings || !settings.smtp_host) {
    throw new Error('Configurações de e-mail não encontradas.');
  }

  const transporter = createTransporter(settings, 'transactional');

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
      <!-- Header with Yellow Background and Logo -->
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: #5c3c92; margin: 0; font-size: 32px;">Artesão Conectado</h1>
      </div>

      <div style="padding: 40px 20px; text-align: center; background-color: #fff; border: 1px solid #e0e0e0; border-top: none;">
        <h2 style="color: #333; font-size: 18px; margin-bottom: 20px;">${username}, sua chave de acesso chegou!</h2>
        
        <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
          Para liberarmos o seu acesso, precisamos da sua<br>
          confirmação utilizando um código de acesso.
        </p>

        <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 30px;">
          Este é um procedimento de segurança.<br>
          Não compartilhe com ninguém, ok?
        </p>

        <p style="color: #333; font-weight: bold; margin-bottom: 10px;">Utilize o código abaixo na página:</p>
        
        <div style="font-size: 36px; font-weight: bold; color: #5c3c92; letter-spacing: 2px; margin-bottom: 30px;">
          ${code}
        </div>
      </div>

      <!-- Footer -->
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
        <h3 style="color: #5c3c92; margin: 0 0 10px 0;">Aqui a brincadeira não acaba!</h3>
        <p style="font-size: 12px; color: #333; margin: 0;">
          www.Artesão Conectado.com.br
        </p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: settings.email_from || settings.smtp_user,
    to: to,
    subject: `${username}, sua chave de acesso é ${code}`,
    html: htmlContent,
  });

  return info;
}

async function sendUpdateConfirmationEmail(to, username, code, type) {
  const settings = await getEmailSettings();
  
  if (!settings || !settings.smtp_host) {
    throw new Error('Configurações de e-mail não encontradas.');
  }

  const transporter = createTransporter(settings, 'transactional');

  const typeText = type === 'email' ? 'seu novo e-mail' : 'seu novo número de celular';
  const subjectText = type === 'email' ? 'Confirmação de alteração de e-mail' : 'Confirmação de alteração de celular';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: #5c3c92; margin: 0; font-size: 32px;">Artesão Conectado</h1>
      </div>

      <div style="padding: 40px 20px; text-align: center; background-color: #fff; border: 1px solid #e0e0e0; border-top: none;">
        <h2 style="color: #333; font-size: 18px; margin-bottom: 20px;">${username}, confirme a alteração de dados</h2>
        
        <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
          Recebemos uma solicitação para alterar ${typeText}.<br>
          Para confirmar essa alteração, utilize o código abaixo.
        </p>

        <p style="color: #666; font-size: 14px; line-height: 1.6; margin-bottom: 30px;">
          Se não foi você que solicitou, ignore este e-mail.
        </p>

        <p style="color: #333; font-weight: bold; margin-bottom: 10px;">Código de Verificação:</p>
        
        <div style="font-size: 36px; font-weight: bold; color: #5c3c92; letter-spacing: 2px; margin-bottom: 30px;">
          ${code}
        </div>
      </div>

      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
        <h3 style="color: #5c3c92; margin: 0 0 10px 0;">Aqui a brincadeira não acaba!</h3>
        <p style="font-size: 12px; color: #333; margin: 0;">
          www.Artesão Conectado.com.br
        </p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: settings.email_from || settings.smtp_user,
    to: to,
    subject: `Artesão Conectado - ${subjectText}`,
    html: htmlContent,
  });

  return info;
}

async function sendCampaignEmail(to, subject, content) {
  const settings = await getEmailSettings();
  
  if (!settings || !settings.newsletter_smtp_host) {
     // Optional: Fallback to transactional if newsletter not configured?
     // For now, throw error to prompt configuration.
    throw new Error('Configurações de e-mail de marketing não encontradas.');
  }

  const transporter = createTransporter(settings, 'newsletter');

  // Wrap content in the standard template
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
      <!-- Header with Yellow Background and Logo -->
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: #5c3c92; margin: 0; font-size: 32px;">Artesão Conectado</h1>
      </div>

      <div style="padding: 40px 20px; background-color: #fff; border: 1px solid #e0e0e0; border-top: none;">
        ${content}
      </div>

      <!-- Footer -->
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
        <h3 style="color: #5c3c92; margin: 0 0 10px 0;">Aqui a brincadeira não acaba!</h3>
        <p style="font-size: 12px; color: #333; margin: 0;">
          www.Artesão Conectado.com.br
        </p>
        <p style="font-size: 10px; color: #666; margin-top: 10px;">
          Você está recebendo este e-mail porque se cadastrou em nossa newsletter.
        </p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: settings.newsletter_email_from || settings.newsletter_smtp_user,
    to: to,
    subject: subject,
    html: htmlContent,
  });

  return info;
}

async function sendRestockAlertEmail(to, payload = {}) {
  const settings = await getEmailSettings();

  if (!settings || !settings.smtp_host) {
    throw new Error('Configurações de e-mail transacional não encontradas.');
  }

  const transporter = createTransporter(settings, 'transactional');
  const productName = String(payload.productName || 'Seu produto').trim();
  const colorName = String(payload.colorName || '').trim();
  const productUrl = String(payload.productUrl || '').trim();
  const imageUrl = String(payload.imageUrl || '').trim();
  const subject = colorName
    ? `${productName} - ${colorName} voltou ao estoque`
    : `${productName} voltou ao estoque`;
  const formattedPrice = Number.isFinite(Number(payload.price))
    ? Number(payload.price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
        <h1 style="color: #5c3c92; margin: 0; font-size: 32px;">Artesão Conectado</h1>
      </div>

      <div style="padding: 32px 24px; background-color: #fff; border: 1px solid #e0e0e0; border-top: none;">
        <h2 style="margin: 0 0 12px; color: #1f2937; font-size: 24px;">Avise-me quando chegar</h2>
        <p style="margin: 0 0 24px; color: #4b5563; font-size: 15px; line-height: 1.6;">
          O produto que você pediu para acompanhar está novamente disponível em estoque.
        </p>

        <div style="display: flex; gap: 16px; align-items: center; border: 1px solid #e5e7eb; border-radius: 16px; padding: 16px; background: #f9fafb;">
          ${imageUrl ? `<img src="${imageUrl}" alt="" style="width: 72px; height: 72px; object-fit: contain; border-radius: 12px; background: #fff; border: 1px solid #e5e7eb;" />` : ''}
          <div style="flex: 1; min-width: 0;">
            <p style="margin: 0; font-size: 18px; font-weight: 700; color: #111827;">${productName}</p>
            ${colorName ? `<p style="margin: 8px 0 0; font-size: 14px; color: #6b7280;">Opção: ${colorName}</p>` : ''}
            ${formattedPrice ? `<p style="margin: 10px 0 0; font-size: 22px; font-weight: 700; color: #9d174d;">${formattedPrice}</p>` : ''}
          </div>
        </div>

        ${productUrl ? `
          <div style="margin-top: 28px; text-align: center;">
            <a href="${productUrl}" style="display: inline-block; background: #9d174d; color: #fff; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-weight: 700;">
              Ver produto agora
            </a>
          </div>
        ` : ''}
      </div>

      <div style="background-color: #FFD700; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
        <h3 style="color: #5c3c92; margin: 0 0 10px 0;">Aqui a brincadeira não acaba!</h3>
        <p style="font-size: 12px; color: #333; margin: 0;">
          www.Artesão Conectado.com.br
        </p>
      </div>
    </div>
  `;

  const info = await transporter.sendMail({
    from: settings.email_from || settings.smtp_user,
    to,
    subject,
    html: htmlContent
  });

  return info;
}

module.exports = {
  sendVerificationEmail,
  sendUpdateConfirmationEmail,
  sendCampaignEmail,
  sendRestockAlertEmail
};
