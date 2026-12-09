// The Apps Script that keeps a Google Sheet as a copy of this app's data. The Google
// Sheet copy screen hands it out with the address and public key of this app filled in.
// It only reads: nothing typed in the sheet comes back to the app.
export const sheetScript = (appUrl, appKey) => `/**
 * SAMPLE TO PO FMS  ->  Google Sheet copy
 *
 * What it does: asks the app for all its data and rewrites the tabs of this sheet.
 * It only reads. Whatever is typed in a copied tab is overwritten at the next refresh.
 *
 * Set up, once:
 *   1. Paste this whole script in Extensions > Apps Script, and save.
 *   2. Reload the sheet. A menu "FMS copy" appears.
 *   3. FMS copy > Set the key, and paste the key made in the app (Masters > Google Sheet copy).
 *   4. FMS copy > Refresh now. Allow the permissions Google asks for.
 *   5. FMS copy > Refresh automatically, and choose how often.
 *
 * The first tab, Index, lists every tab with a link that jumps to it.
 */

const APP_URL = '${appUrl}';
const APP_KEY = '${appKey}';
const KEY_NAME = 'FMS_COPY_KEY';
const NOTE_TAB = 'Index';
const DATE_FORMAT = 'd-m-yy';
// The look of every tab: Merriweather, size 10, centred both ways, text wrapped;
// the heading row bold and italic in size 12.
const FONT = 'Merriweather';
const TEXT_SIZE = 10;
const HEAD_SIZE = 12;

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('FMS copy')
    .addItem('Refresh now', 'refreshNow')
    .addSeparator()
    .addItem('Set the key', 'setKey')
    .addItem('Refresh automatically', 'startAuto')
    .addItem('Stop automatic refresh', 'stopAuto')
    .addToUi();
}

// Keeps the key in the script's own hidden properties, never in a cell.
function setKey() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt('Key of the Google Sheet copy', 'Paste the key made in the app (Masters > Google Sheet copy).', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const key = answer.getResponseText().trim();
  if (!key) return ui.alert('No key was pasted.');
  PropertiesService.getScriptProperties().setProperty(KEY_NAME, key);
  ui.alert('The key is saved. Now choose FMS copy > Refresh now.');
}

function startAuto() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt('Refresh automatically', 'Every how many minutes? Type 5, 10, 15, 30 or 60.', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const minutes = Number(answer.getResponseText().trim());
  if ([5, 10, 15, 30, 60].indexOf(minutes) === -1) return ui.alert('Type 5, 10, 15, 30 or 60.');
  removeTriggers_();
  const trigger = ScriptApp.newTrigger('refreshCopy').timeBased();
  if (minutes === 60) trigger.everyHours(1).create();
  else trigger.everyMinutes(minutes).create();
  ui.alert('The sheet will refresh every ' + minutes + ' minutes.');
}

function stopAuto() {
  removeTriggers_();
  SpreadsheetApp.getUi().alert('Automatic refresh is stopped.');
}

function removeTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'refreshCopy') ScriptApp.deleteTrigger(trigger);
  });
}

// From the menu: refresh, and say how it went.
function refreshNow() {
  const ui = SpreadsheetApp.getUi();
  try {
    const done = refreshCopy();
    ui.alert(done ? 'Refreshed: ' + done + ' tabs.' : 'A refresh is already running. Try again in a minute.');
  } catch (failure) {
    ui.alert('The refresh did not work.\\n\\n' + failure.message);
  }
}

// The refresh itself; the timer calls this. Gives back the number of tabs written.
function refreshCopy() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return 0;
  const book = SpreadsheetApp.getActive();
  try {
    const key = PropertiesService.getScriptProperties().getProperty(KEY_NAME);
    if (!key) throw new Error('The key is not set. Choose FMS copy > Set the key.');
    const answer = UrlFetchApp.fetch(APP_URL + '/rest/v1/rpc/sheet_export', {
      method: 'post',
      contentType: 'application/json',
      headers: { apikey: APP_KEY, Authorization: 'Bearer ' + APP_KEY },
      payload: JSON.stringify({ p_key: key }),
      muteHttpExceptions: true,
    });
    if (answer.getResponseCode() !== 200) {
      let reason = answer.getContentText();
      try { reason = JSON.parse(reason).message || reason; } catch (ignored) {}
      throw new Error(reason);
    }
    const data = JSON.parse(answer.getContentText());
    data.tabs.forEach(function (tab) { writeTab_(book, tab); });
    writeNote_(book, data, '');
    return data.tabs.length;
  } catch (failure) {
    writeNote_(book, null, failure.message);
    throw failure;
  } finally {
    lock.releaseLock();
  }
}

// Rewrites one tab: headings in bold on a frozen first row, then the rows.
function writeTab_(book, tab) {
  const sheet = book.getSheetByName(tab.name) || book.insertSheet(tab.name, book.getNumSheets());
  const columns = tab.headers.length;
  const rows = tab.rows.length;
  sheet.clearContents();
  if (sheet.getMaxColumns() < columns) sheet.insertColumnsAfter(sheet.getMaxColumns(), columns - sheet.getMaxColumns());
  if (sheet.getMaxRows() < rows + 1) sheet.insertRowsAfter(sheet.getMaxRows(), rows + 1 - sheet.getMaxRows());
  dress_(sheet, 1);
  sheet.getRange(1, 1, 1, columns).setNumberFormat('@').setValues([tab.headers]);
  sheet.setFrozenRows(1);
  // each column keeps its kind: text stays as typed (so "1:1" or "2-4" is not turned
  // into a time or a date), numbers stay numbers, dates are real dates shown as D-M-YY,
  // a picture is a link that says View and opens the picture, and a sign is a symbol in
  // the colour it has in the app
  const formats = [tab.types.map(function (type) { return type === 'date' ? DATE_FORMAT : type === 'number' ? '0.##' : type === 'link' ? 'General' : '@'; })];
  const depth = Math.max(sheet.getMaxRows() - 1, 1);
  for (let at = 0; at < columns; at += 1) sheet.getRange(2, at + 1, depth, 1).setNumberFormat(formats[0][at]);
  if (rows === 0) return;
  const values = tab.rows.map(function (row) {
    return row.map(function (value, at) {
      if (value === null || value === undefined) return '';
      if (tab.types[at] === 'date') {
        const parts = String(value).split('-');
        return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      }
      if (tab.types[at] === 'link') return '=HYPERLINK("' + String(value).replace(/"/g, '%22') + '","View")';
      // a sign comes as "sign|#colour": the cell gets the sign, its colour is set below
      if (tab.types[at] === 'sign') return String(value).split('|')[0];
      return value;
    });
  });
  sheet.getRange(2, 1, rows, columns).setValues(values);
  // the signs of the Wishlist status tab take the colours of the Symbols master
  tab.types.forEach(function (type, at) {
    if (type !== 'sign') return;
    const colours = tab.rows.map(function (row) { return [String(row[at] === null ? '' : row[at]).split('|')[1] || '#000000']; });
    sheet.getRange(2, at + 1, rows, 1).setFontColors(colours).setFontSize(HEAD_SIZE + 2);
  });
}

// Gives a tab its look: every cell Merriweather 10, centred across and down, wrapped;
// the first headRows rows bold and italic in size 12.
function dress_(sheet, headRows) {
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns())
    .setFontFamily(FONT).setFontSize(TEXT_SIZE).setFontWeight('normal').setFontStyle('normal')
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  sheet.getRange(1, 1, headRows, sheet.getMaxColumns()).setFontWeight('bold').setFontStyle('italic').setFontSize(HEAD_SIZE);
}

// The first tab is the index: when the copy was last refreshed, and every tab with a
// link that jumps to it and its number of rows. A failed try is written here too.
function writeNote_(book, data, problem) {
  const sheet = book.getSheetByName(NOTE_TAB) || book.insertSheet(NOTE_TAB, 0);
  const now = Utilities.formatDate(new Date(), book.getSpreadsheetTimeZone(), 'd-M-yy HH:mm');
  if (problem) {
    // keep the index of the last good refresh underneath
    sheet.getRange(4, 1, 2, 1).setNumberFormat('@').setValues([['Last try: ' + now + ' - it did NOT work'], [problem]]);
    return;
  }
  const top = [
    ['SAMPLE TO PO FMS: copy of the data'],
    ['This sheet is only a copy. Do the work in the app: whatever is typed in a copied tab is overwritten at the next refresh.'],
    [''],
    ['Last refreshed: ' + now],
    [''],
  ];
  const listAt = top.length + 1; // the row of the headings TAB and ROWS
  sheet.clearContents();
  if (sheet.getMaxColumns() < 2) sheet.insertColumnsAfter(1, 1);
  const depth = listAt + data.tabs.length;
  if (sheet.getMaxRows() < depth) sheet.insertRowsAfter(sheet.getMaxRows(), depth - sheet.getMaxRows());
  dress_(sheet, 1);
  sheet.setColumnWidth(1, 520);
  sheet.getRange(1, 1, top.length, 1).setNumberFormat('@').setValues(top);
  sheet.getRange(listAt, 1, 1, 2).setNumberFormat('@').setValues([['TAB', 'ROWS']]).setFontWeight('bold').setFontStyle('italic').setFontSize(HEAD_SIZE);
  // a click on the name of a tab jumps to it
  const links = data.tabs.map(function (tab) {
    const target = book.getSheetByName(tab.name);
    return ['=HYPERLINK("#gid=' + target.getSheetId() + '","' + tab.name.replace(/"/g, '""') + '")'];
  });
  const counts = data.tabs.map(function (tab) { return [tab.rows.length]; });
  sheet.getRange(listAt + 1, 1, links.length, 1).setNumberFormat('General').setFormulas(links);
  sheet.getRange(listAt + 1, 2, counts.length, 1).setNumberFormat('0').setValues(counts);
}
`
