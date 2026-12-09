(function (root) {
  'use strict';
  const SERVICE = 'visitor-notebook';
  function validateEndpoint(value) {
    let url;
    try { url = new URL(String(value).trim()); } catch { throw new Error('請貼上完整的 Apps Script 網頁應用程式網址。'); }
    if (url.protocol !== 'https:' || url.hostname !== 'script.google.com' || url.port || url.username || url.password ||
        !/^\/(?:macros\/s|a\/macros\/[^/]+\/s)\/[A-Za-z0-9_-]+\/exec\/?$/.test(url.pathname) || url.search || url.hash) {
      throw new Error('請使用 script.google.com 的部署網址，結尾須為 /exec；編輯器與 /dev 網址無法收件。');
    }
    return url.origin + url.pathname.replace(/\/$/, '');
  }
  function createSubmission(state, selectedIds, submissionId, sections) {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(submissionId)) throw new Error('分享編號格式錯誤。');
    const selected = new Set(selectedIds);
    const records = sections.filter(s => selected.has(s.id)).map(s => ({
      id: s.id, notes: state.notes[s.id].map(text => text.trim())
    })).filter(s => s.notes.some(Boolean));
    if (!records.length) throw new Error('請先勾選一個有筆記的區域。');
    return { schemaVersion: 1, submissionId, sections: records };
  }
  function validateResponse(value, submissionId) {
    if (!value || value.service !== SERVICE || value.schemaVersion !== 1) throw new Error('收件程式的回覆格式不符，請確認已部署提供的程式。');
    if (!value.ok) throw new Error(value.error || '收件程式回報失敗，筆記仍保留在本機。');
    if (submissionId && value.submissionId !== submissionId) throw new Error('收件回覆與本次分享不符，尚無法確認是否送達。');
    if (submissionId && (!Number.isInteger(value.sectionCount) || value.sectionCount < 1 || value.sectionCount > 5)) throw new Error('收件回覆缺少有效的展區數量，尚無法確認是否送達。');
    return value;
  }
  // 使用可跨來源的簡單請求；必須讀到正確回覆才算成功，不能用 no-cors 當作收件證明。
  async function requestJson(endpoint, payload, options = {}) {
    const address = validateEndpoint(endpoint);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 20000);
    try {
      const response = await (options.fetchImpl || root.fetch)(address, {
        method: payload ? 'POST' : 'GET', credentials: 'omit', redirect: 'follow', signal: controller.signal,
        ...(payload ? { headers: {'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload) } : {})
      });
      if (!response.ok || response.type === 'opaque') throw new Error('無法讀取收件回覆，請確認部署權限與網址。');
      let value;
      try { value = await response.json(); } catch { throw new Error('收件網址沒有回傳預期資料，請確認已部署為任何人可存取的網頁應用程式。'); }
      validateResponse(value, payload && payload.submissionId);
      if (!payload && value.ready !== true) throw new Error('收件程式尚未完成初始化。');
      return value;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('等候收件回覆逾時，無法確認是否送達。請先查看收件表，再決定是否重試。');
      if (error instanceof TypeError) throw new Error('連線中斷或瀏覽器無法讀取回覆，無法確認是否送達。請先查看收件表，原筆記仍會保留。');
      throw error;
    } finally { clearTimeout(timeout); }
  }
  const api = { SERVICE, validateEndpoint, createSubmission, validateResponse, requestJson };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NotebookSharing = api;
})(typeof window !== 'undefined' ? window : globalThis);
