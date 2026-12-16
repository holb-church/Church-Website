// Adds one row to the church RSVP sheet for every Christmas RSVP sent from holb.ca/rsvp.
// Create it at script.google.com while signed in as the church account (New project), paste this in,
// then Deploy → New deployment → Web app, "Execute as: Me", "Who has access: Anyone".
// Copy the web app URL into rsvpSheetUrl in src/site.config.mjs.
const SHEET_ID = '19jzlgFDWU_t-GdhcPkmgFztVo-b2Eoe91-FRax845s4';

function doPost(e) {
  const p = e.parameter || {};
  if (p.botcheck) return ContentService.createTextOutput('ignored'); // spam trap
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
    sheet.appendRow([new Date(), p.name || '', Number(p.adults) || 0, Number(p.children) || 0, p.allergies_or_food_needs || '', p.phone_or_email || '']);
  } finally {
    lock.release();
  }
  return ContentService.createTextOutput('ok');
}
