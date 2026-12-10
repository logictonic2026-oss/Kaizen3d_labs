/**
 * Kaizen 3D Labs: order email sender (Google Apps Script web app).
 *
 * The Supabase payment functions POST here once per paid order. This script
 * sends the customer's confirmation (with the PDF invoice) and the shop alert
 * from the Google Workspace account that owns the script.
 *
 * Setup, signed in as the shop's Google Workspace account:
 *  1. script.google.com > New project > paste this file > Save.
 *  2. Project Settings > Script properties > add ORDER_EMAIL_SECRET
 *     (a long random value; Supabase gets the same value).
 *  3. Deploy > New deployment > Web app
 *     Execute as: Me    Who has access: Anyone
 *     Approve the permission prompt, then copy the Web app URL (ends in /exec).
 *  4. In Supabase, set the secrets ORDER_EMAIL_URL (that URL) and ORDER_EMAIL_SECRET.
 *
 * "to": "shop" sends to the account that owns this script.
 */
var MAX_MESSAGES = 5;

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, error: 'bad request' });
  }

  var secret = PropertiesService.getScriptProperties().getProperty('ORDER_EMAIL_SECRET');
  if (!secret || body.secret !== secret) return reply_({ ok: false, error: 'unauthorised' });

  var shop = Session.getEffectiveUser().getEmail();
  var sent = 0;
  var messages = (body.messages || []).slice(0, MAX_MESSAGES);

  messages.forEach(function (m) {
    var to = m.to === 'shop' ? shop : String(m.to || '').trim();
    if (!to || !m.subject || !m.html) return;

    var mail = { to: to, subject: String(m.subject), htmlBody: String(m.html), name: 'Kaizen 3D Labs' };
    if (m.replyTo) mail.replyTo = String(m.replyTo);
    if (m.pdf && m.pdf.html) {
      mail.attachments = [
        Utilities.newBlob(String(m.pdf.html), 'text/html', 'invoice.html')
          .getAs('application/pdf')
          .setName(String(m.pdf.name || 'invoice.pdf')),
      ];
    }
    MailApp.sendEmail(mail);
    sent++;
  });

  return reply_({ ok: true, sent: sent });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
