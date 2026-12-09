(function () {
  'use strict';
  const S = window.NotebookSharing;
  const $ = id => document.getElementById(id);
  const KEY = 'digital-curation-notebook-receiver-v1';
  let endpoint = '', siteEndpoint = '', verified = false;
  const status = $('receiver-status');
  function announce() {
    $('receiver-badge').textContent = verified ? '連線通過' : endpoint ? '已設定' : '尚未設定';
    $('export-receiver').disabled = !endpoint;
    window.dispatchEvent(new Event('notebook-receiver-change'));
  }
  function savedAddress() {
    try { const raw = localStorage.getItem(KEY); if (raw) return S.validateEndpoint(raw); } catch { /* 保留舊資料，改讀全站預設。 */ }
    return '';
  }
  async function initialize() {
    endpoint = savedAddress();
    if (location.protocol !== 'file:') {
      try {
        const response = await fetch('receiver-config.json', {cache:'no-store'});
        const config = response.ok ? await response.json() : null;
        if (config && config.version === 1 && config.appsScriptUrl) siteEndpoint = S.validateEndpoint(config.appsScriptUrl);
      } catch { /* 未設定時，個人筆記仍正常運作。 */ }
    }
    if (!endpoint) endpoint = siteEndpoint;
    $('receiver-url').value = endpoint;
    status.textContent = endpoint ? '已有收件網址；可測試連線，確認部署是否可用。' : '尚未設定收件網址。';
    announce();
  }
  $('save-receiver').addEventListener('click', () => {
    try {
      const next = S.validateEndpoint($('receiver-url').value);
      endpoint = next; verified = false; $('receiver-url').value = next;
      try {
        localStorage.setItem(KEY, next);
        status.textContent = '收件網址已儲存於目前瀏覽器。接著按「測試連線」；測試不會寫入筆記。';
      } catch {
        status.textContent = '本次已套用，但瀏覽器無法記住設定。請下載全站設定檔備份；重新整理後可能需要重填。';
      }
      announce();
    } catch (error) { status.textContent = error.message; }
  });
  $('reset-receiver').addEventListener('click', () => {
    try {
      localStorage.removeItem(KEY); endpoint = siteEndpoint; verified = false; $('receiver-url').value = endpoint;
      status.textContent = endpoint ? '已使用全站預設收件網址。個人筆記沒有變動。' : '全站尚未指定收件網址，目前停用送出。個人筆記沒有變動。'; announce();
    } catch { status.textContent = '瀏覽器無法還原設定，原設定與個人筆記仍保留。'; }
  });
  $('test-receiver').addEventListener('click', async () => {
    const button = $('test-receiver'); button.disabled = true; $('save-receiver').disabled = true;
    status.textContent = '正在測試連線，不會送出筆記…';
    try {
      const candidate = S.validateEndpoint($('receiver-url').value);
      await S.requestJson(candidate);
      verified = candidate === endpoint;
      status.textContent = verified ? '連線通過，收件程式與試算表已就緒。本次測試沒有新增資料。' : '連線通過。請按「儲存網址」，讓筆記本使用這個收件位置。';
      announce();
    } catch (error) { verified = false; status.textContent = error.message; announce(); }
    finally { button.disabled = false; $('save-receiver').disabled = false; }
  });
  $('export-receiver').addEventListener('click', () => {
    if (!endpoint) return;
    const text = JSON.stringify({version:1,appsScriptUrl:endpoint},null,2) + '\n';
    const url = URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));
    const link = document.createElement('a'); link.href = url; link.download = 'receiver-config.json'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url),2000);
    status.textContent = '請將下載的 receiver-config.json 放入網站 dist 資料夾，更新上線後即可套用到所有參展者。';
  });
  window.NotebookReceiver = { endpoint: () => endpoint, ready: initialize() };
})();
