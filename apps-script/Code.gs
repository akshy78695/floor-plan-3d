/**
 * Floor plan order receiver (free, runs in your own Google account).
 *
 * What it does:
 *  - Makes a Drive folder "Floor plan orders" with one folder per order.
 *  - Saves every file the customer sends (floor plan, room photos, room videos) into that order's folder.
 *  - Adds one row per order to a Google Sheet "Floor plan orders" in the same Drive folder.
 *  - Emails you when an order is complete, with the customer's details and a link to the folder.
 *
 * It also saves "Design your home" answers from dwellwalk.com/design/: one row per brief in a second tab
 * ("Design briefs"), a folder per brief with the answers and any pictures, and an email to you.
 *
 * Setup steps are in SETUP.md.
 */

const ROOT_NAME = 'Floor plan orders';
const MAX_FILE_BYTES = 36 * 1024 * 1024;     // about the most one web request can carry
const ORDER_RE = /^FP-\d{8}-[A-Z2-9]{4}$/;
const BRIEF_RE = /^DW-\d{8}-[A-Z2-9]{4}$/;
const BRIEF_FOLDER = 'Design briefs';

function doGet() {
  return out_({ ok: true, service: 'floor plan orders' });
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b && /^brief_/.test(String(b.action || ''))) return out_(brief_(b));
    if (!b || !ORDER_RE.test(String(b.order || ''))) return out_({ ok: false, error: 'Bad order number.' });
    if (b.action === 'start') return out_(start_(b));
    if (b.action === 'file') return out_(file_(b));
    if (b.action === 'finish') return out_(finish_(b));
    return out_({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    console.error(err && err.stack || err);
    return out_({ ok: false, error: 'Server error: ' + String(err && err.message || err).slice(0, 200) });
  }
}

function start_(b) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const root = root_();
    if (root.getFoldersByName(b.order).hasNext()) return { ok: true };   // already started
    const folder = root.createFolder(b.order);
    const d = clean_(b.details || {});
    folder.createFile('order-details.txt', detailsText_(b.order, d), MimeType.PLAIN_TEXT);
    const rooms = (d.rooms || []).map(function (r) {
      return r.name + (r.size ? ' (' + r.size + ')' : '') + (r.photos ? ', ' + r.photos + ' photo(s)' : '') + (r.video ? ', video' : '');
    }).join('; ');
    sheet_().appendRow([
      new Date(), b.order, 'Uploading', d.name, "'" + d.phone, d.email, d.city, d.role, d.homeType,
      d.planShowsSizes, rooms, (d.styles || []).join(', '), d.notes, folder.getUrl(), 0
    ]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function file_(b) {
  const folder = orderFolder_(b.order);
  if (!folder) return { ok: false, error: 'Order not found.' };
  const bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length) return { ok: false, error: 'Empty file.' };
  if (bytes.length > MAX_FILE_BYTES) return { ok: false, error: 'File too big.' };
  const mime = /^(image|video|application\/pdf)/.test(String(b.mime)) ? String(b.mime) : 'application/octet-stream';
  const ext = (String(b.name || '').match(/\.[A-Za-z0-9]{1,5}$/) || [''])[0];
  const label = String(b.label || 'File').replace(/[^\w ()\/-]/g, '').replace(/\//g, '-').slice(0, 60);
  folder.createFile(Utilities.newBlob(bytes, mime, label + ext));
  return { ok: true };
}

function finish_(b) {
  const folder = orderFolder_(b.order);
  if (!folder) return { ok: false, error: 'Order not found.' };
  const sh = sheet_();
  const ids = sh.getRange(1, 2, sh.getLastRow(), 1).getValues();
  let rowVals = null;
  for (let i = ids.length - 1; i >= 0; i--) {
    if (ids[i][0] === b.order) {
      const row = i + 1;
      if (sh.getRange(row, 3).getValue() === 'New') return { ok: true };   // already finished
      sh.getRange(row, 3).setValue('New');
      sh.getRange(row, 15).setValue(Number(b.files) || 0);
      rowVals = sh.getRange(row, 1, 1, 15).getValues()[0];
      break;
    }
  }
  if (rowVals) {
    const me = Session.getEffectiveUser().getEmail();
    const subject = 'New floor plan order ' + b.order + ' from ' + rowVals[3];
    const body = [
      'Name: ' + rowVals[3],
      'WhatsApp: ' + String(rowVals[4]).replace(/^'/, '') + '  (https://wa.me/91' + String(rowVals[4]).replace(/\D/g, '') + ')',
      'Email: ' + (rowVals[5] || '-'),
      'City: ' + (rowVals[6] || '-'),
      'They are: ' + (rowVals[7] || '-'),
      'Home: ' + rowVals[8],
      'Plan shows sizes: ' + rowVals[9],
      'Rooms: ' + rowVals[10],
      'Style: ' + (rowVals[11] || '-'),
      'Notes: ' + (rowVals[12] || '-'),
      'Files: ' + rowVals[14],
      '',
      'Files folder: ' + rowVals[13]
    ].join('\n');
    MailApp.sendEmail(me, subject, body);
  }
  return { ok: true };
}

/* ---------- design briefs ---------- */

function brief_(b) {
  if (!BRIEF_RE.test(String(b.brief || ''))) return { ok: false, error: 'Bad brief code.' };
  const parent = sub_(root_(), BRIEF_FOLDER);
  if (b.action === 'brief_start') {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const text = String(b.text || '').slice(0, 8000);
      const found = parent.getFoldersByName(b.brief);
      let folder;
      if (found.hasNext()) {
        folder = found.next();
        if (hasRow_(b.brief)) return { ok: true };       // already saved
      } else {
        folder = parent.createFolder(b.brief);
        folder.createFile('brief.txt', text, MimeType.PLAIN_TEXT);
        folder.createFile('answers.json', JSON.stringify(b.answers || {}, null, 2).slice(0, 20000), MimeType.PLAIN_TEXT);
      }
      const a = b.answers || {};
      const s = function (v, n) { v = String(v == null ? '' : v).slice(0, n || 300); return /^[=+\-@]/.test(v) ? "'" + v : v; };
      try {
        briefSheet_().appendRow([new Date(), b.brief, 'Sending', s(a.name, 80), s(a.contact, 80), s(b.ref, 24), s(a.home, 10),
          s(text, 4000), folder.getUrl(), 0]);
      } catch (e) { console.error('Sheet not available: ' + e); }   // answers are still safe in the Drive folder
      return { ok: true };
    } finally { lock.releaseLock(); }
  }
  const it = parent.getFoldersByName(b.brief);
  if (!it.hasNext()) return { ok: false, error: 'Brief not found.' };
  const folder = it.next();
  if (b.action === 'brief_file') {
    const bytes = Utilities.base64Decode(String(b.data || ''));
    if (!bytes.length) return { ok: false, error: 'Empty file.' };
    if (bytes.length > MAX_FILE_BYTES) return { ok: false, error: 'File too big.' };
    const mime = /^(image\/|application\/pdf$)/.test(String(b.mime)) ? String(b.mime) : 'image/jpeg';
    const label = String(b.label || 'Picture').replace(/[^\w ()-]/g, '').slice(0, 40);
    const ext = mime === 'application/pdf' ? '.pdf' : (mime === 'image/png' ? '.png' : '.jpg');
    folder.createFile(Utilities.newBlob(bytes, mime, label + ext));
    return { ok: true };
  }
  if (b.action === 'brief_finish') {
    let text = '', name = '';
    try {
      const sh = briefSheet_();
      const ids = sh.getRange(1, 2, sh.getLastRow(), 1).getValues();
      for (let i = ids.length - 1; i >= 0; i--) {
        if (ids[i][0] === b.brief) {
          const row = i + 1;
          if (sh.getRange(row, 3).getValue() === 'New') return { ok: true };
          sh.getRange(row, 3).setValue('New');
          sh.getRange(row, 10).setValue(Number(b.files) || 0);
          name = String(sh.getRange(row, 4).getValue() || '');
          break;
        }
      }
    } catch (e) { console.error('Sheet not available: ' + e); }
    try {
      const f = folder.getFilesByName('brief.txt');
      if (f.hasNext()) text = f.next().getBlob().getDataAsString();
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New home brief ' + b.brief + (name ? ' from ' + name : ''),
        text + '\n\nPictures: ' + (Number(b.files) || 0) + '\nFolder: ' + folder.getUrl());
    } catch (e) { console.error('Email not sent: ' + e); }
    return { ok: true };
  }
  return { ok: false, error: 'Unknown action.' };
}

function hasRow_(brief) {
  try {
    const sh = briefSheet_();
    const ids = sh.getRange(1, 2, sh.getLastRow(), 1).getValues();
    return ids.some(function (r) { return r[0] === brief; });
  } catch (e) { return false; }
}

function sub_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function briefSheet_() {
  const ss = sheet_().getParent();
  let sh = ss.getSheetByName('Design briefs');
  if (!sh) {
    sh = ss.insertSheet('Design briefs');
    sh.appendRow(['Time', 'Brief', 'Status', 'Name', 'Contact', 'Link code', 'Home', 'Answers', 'Folder', 'Pictures']);
    sh.setFrozenRows(1);
  }
  return sh;
}

/* ---------- helpers ---------- */

function root_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('ROOT_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder(ROOT_NAME);
  props.setProperty('ROOT_ID', f.getId());
  return f;
}

function orderFolder_(order) {
  const it = root_().getFoldersByName(order);
  return it.hasNext() ? it.next() : null;
}

function sheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (e) {} }
  const ss = SpreadsheetApp.create(ROOT_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(root_());
  const sh = ss.getSheets()[0];
  sh.appendRow(['Time', 'Order', 'Status', 'Name', 'WhatsApp', 'Email', 'City', 'They are', 'Home',
    'Plan shows sizes', 'Rooms', 'Style', 'Notes', 'Files folder', 'Files']);
  sh.setFrozenRows(1);
  props.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function clean_(d) {
  const s = function (v, n) { v = String(v == null ? '' : v).slice(0, n || 200); return /^[=+\-@]/.test(v) ? "'" + v : v; };
  return {
    name: s(d.name, 80), phone: String(d.phone || '').replace(/\D/g, '').slice(0, 12), email: s(d.email, 120),
    city: s(d.city, 80), role: s(d.role, 30), homeType: s(d.homeType, 20), planShowsSizes: s(d.planShowsSizes, 10),
    rooms: (Array.isArray(d.rooms) ? d.rooms.slice(0, 30) : []).map(function (r) {
      return { name: s(r.name, 40), size: s(r.size, 30), photos: Number(r.photos) || 0, video: !!r.video };
    }),
    styles: (Array.isArray(d.styles) ? d.styles.slice(0, 8) : []).map(function (x) { return s(x, 30); }),
    notes: s(d.notes, 1500)
  };
}

function detailsText_(order, d) {
  return [
    'Order: ' + order,
    'Name: ' + d.name,
    'WhatsApp: ' + d.phone,
    'Email: ' + d.email,
    'City: ' + d.city,
    'They are: ' + d.role,
    'Home: ' + d.homeType,
    'Plan shows sizes: ' + d.planShowsSizes,
    'Rooms:',
    (d.rooms || []).map(function (r) { return '  - ' + r.name + (r.size ? ', ' + r.size : '') + ', photos: ' + r.photos + (r.video ? ', video: yes' : ''); }).join('\n'),
    'Style: ' + (d.styles || []).join(', '),
    'Notes: ' + d.notes
  ].join('\n');
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor to give the script permission and create the folder and sheet. */
function setup() {
  root_();
  sheet_();
  briefSheet_();
  Logger.log('Folder: ' + root_().getUrl());
}
