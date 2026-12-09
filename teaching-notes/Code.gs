/**
 * 參觀筆記收件程式。從私人 Google 試算表的「擴充功能 > Apps Script」建立。
 * 先在編輯器執行 setupNotebookReceiver，再部署為網頁應用程式。
 * 程式不會更改試算表分享權限、不讀取姓名或 Email、不提供回饋查詢介面。
 */
const NOTEBOOK_SERVICE = 'visitor-notebook';
const NOTEBOOK_SHEET = '參觀筆記回饋';
const NOTEBOOK_HEADERS = ['分享時間', '分享編號', '展區', '筆記內容'];
const NOTEBOOK_SECTIONS = {
  lobby: {title:'大廳',labels:['我的好奇','我的連結','隨手記']},
  early: {title:'低年級教室',labels:['我的發現','我的連結','隨手記']},
  middle: {title:'中年級教室',labels:['我的發現','我的連結','隨手記']},
  high: {title:'高年級教室',labels:['我的發現','我的連結','隨手記']},
  reflection: {title:'參觀後的想法',labels:['我想帶走的','我想試試的','還想說的話']}
};

function setupNotebookReceiver() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('請從收件試算表的「擴充功能 > Apps Script」開啟並執行。');
  let sheet = spreadsheet.getSheetByName(NOTEBOOK_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(NOTEBOOK_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1,1,1,4).setValues([NOTEBOOK_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1,1,1,4).setFontWeight('bold');
    sheet.setColumnWidth(1,170); sheet.setColumnWidth(2,300); sheet.setColumnWidth(3,160); sheet.setColumnWidth(4,560);
  } else { notebookCheckHeaders_(sheet); }
  PropertiesService.getScriptProperties().setProperty('NOTEBOOK_SPREADSHEET_ID',spreadsheet.getId());
  console.log('收件表初始化完成；未變更試算表分享權限。');
}

function notebookCheckHeaders_(sheet) {
  const headers = sheet.getRange(1,1,1,4).getValues()[0];
  if (NOTEBOOK_HEADERS.some((name,index) => headers[index] !== name)) throw new Error('收件分頁標題不符，請保留原始四個欄位名稱。');
}
function notebookSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('NOTEBOOK_SPREADSHEET_ID');
  if (!id) throw new Error('請先在 Apps Script 編輯器執行 setupNotebookReceiver。');
  const sheet = SpreadsheetApp.openById(id).getSheetByName(NOTEBOOK_SHEET);
  if (!sheet) throw new Error('找不到收件分頁，請重新執行 setupNotebookReceiver。');
  notebookCheckHeaders_(sheet); return sheet;
}
function notebookJson_(result) {
  return ContentService.createTextOutput(JSON.stringify(Object.assign({service:NOTEBOOK_SERVICE,schemaVersion:1},result)))
    .setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
  // 連線測試只確認收件表存在，不新增資料，也不回傳試算表 ID 或已收筆記。
  try { notebookSheet_(); return notebookJson_({ok:true,ready:true}); }
  catch (error) { return notebookJson_({ok:false,ready:false,error:'收件程式尚未就緒。請檢查初始化、試算表欄位與程式授權。'}); }
}
function notebookValidatePayload_(value) {
  if (!value || value.schemaVersion !== 1 || typeof value.submissionId !== 'string' ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value.submissionId) ||
      !Array.isArray(value.sections) || value.sections.length < 1 || value.sections.length > 5) throw new Error('分享資料格式不符，請重新選擇筆記。');
  const seen = new Set();
  return value.sections.map(section => {
    if (!section || !Object.prototype.hasOwnProperty.call(NOTEBOOK_SECTIONS,section.id) || seen.has(section.id) ||
        !Array.isArray(section.notes) || section.notes.length !== 3 ||
        section.notes.some(text => typeof text !== 'string' || text.length > 12000)) throw new Error('分享展區或筆記內容格式不符。');
    seen.add(section.id);
    const notes = section.notes.map(text => text.trim());
    if (!notes.some(Boolean)) throw new Error('不能送出空白筆記。');
    return {id:section.id,notes};
  });
}
function notebookSafeCell_(value) {
  // 避免參展者輸入被試算表解讀為公式。
  return /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
}
function doPost(event) {
  let lock = null;
  try {
    const raw = event && event.postData && event.postData.contents;
    if (typeof raw !== 'string' || raw.length > 1200000) throw new Error('分享內容不存在或過長。');
    let payload;
    try { payload = JSON.parse(raw); } catch (error) { throw new Error('分享資料不是有效格式。'); }
    const sections = notebookValidatePayload_(payload);
    lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) throw new Error('收件忙碌中，請稍後用相同內容重試。');
    const sheet = notebookSheet_();
    const lastRow = sheet.getLastRow();
    // 相同分享編號只收一次；連線逾時後在原頁重試，不會重複新增。
    const previous = lastRow > 1 ? sheet.getRange(2,2,lastRow-1,1).createTextFinder(payload.submissionId).matchEntireCell(true).findNext() : null;
    if (!previous) {
      const receivedAt = new Date();
      const rows = sections.map(section => {
        const spec = NOTEBOOK_SECTIONS[section.id];
        const text = section.notes.map((note,index) => note ? spec.labels[index] + '\n' + note : '').filter(Boolean).join('\n\n');
        return [receivedAt,payload.submissionId,spec.title,notebookSafeCell_(text)];
      });
      sheet.getRange(lastRow+1,1,rows.length,4).setValues(rows);
      SpreadsheetApp.flush();
    }
    return notebookJson_({ok:true,submissionId:payload.submissionId,sectionCount:sections.length,duplicate:Boolean(previous)});
  } catch (error) {
    // 不輸出例外原文，避免 Google 回覆中夾帶試算表識別或帳號資訊。
    return notebookJson_({ok:false,error:'收件未能確認完成。請檢查資料格式、收件表與程式授權；原筆記不會被清除。'});
  } finally { if (lock && lock.hasLock()) lock.releaseLock(); }
}
