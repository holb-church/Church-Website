// Adds one row to the RSVP sheet for every Christmas RSVP sent from holb.ca/rsvp.
// Paste into the sheet: Extensions → Apps Script. Then Deploy → New deployment → Web app,
// "Execute as: Me", "Who has access: Anyone". Copy the web app URL into rsvpSheetUrl in src/site.config.mjs.
function doPost(e) {
  const p = e.parameter || {};
  if (p.botcheck) return ContentService.createTextOutput('ignored'); // spam trap
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    sheet.appendRow([new Date(), p.name || '', Number(p.adults) || 0, Number(p.children) || 0, p.allergies_or_food_needs || '', p.phone_or_email || '']);
  } finally {
    lock.release();
  }
  return ContentService.createTextOutput('ok');
}
