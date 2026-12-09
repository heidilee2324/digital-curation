(function () {
  'use strict';
  const N = window.VisitNotebook;
  const $ = id => document.getElementById(id);
  let state;
  let storageAvailable = true;
  try { state = N.parseState(localStorage.getItem(N.STORAGE_KEY)); }
  catch { state = N.emptyState(); storageAvailable = false; }
  const dialog = $('share-dialog');
  const receiver = window.NotebookReceiver;
  const sharing = window.NotebookSharing;
  let sending = false, pendingSubmission = null;
  function save() {
    state.updatedAt = new Date().toISOString();
    if (storageAvailable) {
      try { localStorage.setItem(N.STORAGE_KEY, JSON.stringify(state)); }
      catch { storageAvailable = false; }
    }
    showSaveStatus();
  }
  function showSaveStatus() {
    const status = $('save-status');
    status.parentElement.classList.toggle('warning', !storageAvailable);
    status.previousElementSibling.textContent = storageAvailable ? '✓' : '!';
    if (!storageAvailable) status.textContent = '目前無法自動儲存，請下載筆記備份。既有儲存資料未被清除。';
    else if (state.updatedAt) status.textContent = '已儲存在此瀏覽器 · ' + new Date(state.updatedAt).toLocaleTimeString('zh-TW', {hour:'2-digit', minute:'2-digit'});
    else status.textContent = '筆記只保留在此瀏覽器';
  }
  function renderNav() {
    const nav = $('sections'); nav.replaceChildren();
    N.sections.forEach(s => {
      const count = N.fieldCount(state, s.id);
      const button = document.createElement('button');
      button.className = 'section-link';
      button.setAttribute('aria-label', s.title + (count ? '，已有筆記' : '，尚未填寫'));
      if (state.active === s.id) button.setAttribute('aria-current', 'page');
      button.innerHTML = `<span class="nav-icon" aria-hidden="true">${s.icon}</span><span class="nav-copy"><span class="nav-title">${s.title}</span><span class="nav-detail">${count ? '已留下筆記' : '等待你的想法'}</span></span>`;
      if (count) { const mark = document.createElement('span'); mark.className = 'nav-mark'; mark.textContent = '✓'; mark.setAttribute('aria-hidden','true'); button.append(mark); }
      button.addEventListener('click', () => goTo(s.id)); nav.append(button);
    });
    const count = N.recordedSections(state).length;
    $('progress-label').textContent = `${count} / 5 區`; $('progress').value = count;
  }
  function updateCounts() {
    // 不重建導覽按鈕，以保留焦點並避免行動裝置的橫向捲動位置跳動。
    [...$('sections').children].forEach((button, i) => {
      const section = N.sections[i], count = N.fieldCount(state, section.id);
      button.setAttribute('aria-label', section.title + (count ? '，已有筆記' : '，尚未填寫'));
      button.querySelector('.nav-detail').textContent = count ? '已留下筆記' : '等待你的想法';
      let mark = button.querySelector('.nav-mark');
      if (count && !mark) { mark = document.createElement('span'); mark.className = 'nav-mark'; mark.textContent = '✓'; mark.setAttribute('aria-hidden','true'); button.append(mark); }
      if (!count && mark) mark.remove();
    });
    const total = N.recordedSections(state).length;
    $('progress-label').textContent = `${total} / 5 區`; $('progress').value = total;
    const count = N.fieldCount(state, state.active);
    $('field-progress').textContent = count ? `這一區已記錄 ${count} 個欄位` : '這一區尚未留下筆記';
  }
  function renderFields() {
    const section = N.sections.find(s => s.id === state.active);
    $('section-icon').textContent = section.icon;
    $('section-kicker').textContent = section.kicker;
    $('section-title').textContent = section.title;
    $('section-description').textContent = section.description;
    const fields = $('fields'); fields.replaceChildren();
    section.prompts.forEach((prompt, i) => {
      const card = document.createElement('div'); card.className = 'field-card';
      const title = document.createElement('div'); title.className = 'field-title';
      const dot = document.createElement('span'); dot.className = 'field-dot'; dot.setAttribute('aria-hidden','true');
      const label = document.createElement('label'); label.htmlFor = `note-${i}`; label.textContent = prompt[0]; title.append(dot, label);
      const hint = document.createElement('p'); hint.className = 'field-hint'; hint.id = `hint-${i}`; hint.textContent = prompt[1];
      const input = document.createElement('textarea'); input.id = `note-${i}`; input.maxLength = N.MAX_LENGTH; input.rows = 3; input.value = state.notes[section.id][i]; input.placeholder = prompt[2]; input.setAttribute('aria-describedby', hint.id); input.autocomplete = 'off';
      const count = document.createElement('div'); count.className = 'field-count'; count.textContent = input.value.length ? `${input.value.length.toLocaleString()} / 12,000 字` : '';
      input.addEventListener('input', () => {
        state.notes[section.id][i] = input.value;
        count.textContent = input.value.length ? `${input.value.length.toLocaleString()} / 12,000 字` : '';
        save(); updateCounts();
      });
      card.append(title,hint,input,count); fields.append(card);
    });
    const index = N.sections.indexOf(section), next = $('next');
    next.textContent = index === N.sections.length - 1 ? '下載我的筆記' : `前往${N.sections[index + 1].title}`;
    next.onclick = () => index === N.sections.length - 1 ? downloadAll() : goTo(N.sections[index + 1].id, true);
    updateCounts();
  }
  function goTo(id, focus = false) {
    state.active = id; save();
    // 保留原本的導覽按鈕，避免切換時丟失鍵盤焦點或重設橫向捲動。
    [...$('sections').children].forEach((button, i) => {
      if (N.sections[i].id === id) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    renderFields();
    if (focus) $('notes').focus({preventScroll:true});
  }
  function download(text, filename) {
    const blob = new Blob(['\ufeff', text], {type:'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function dateStamp() { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; }
  function downloadAll() { download(N.exportText(state), `我的參觀筆記_${dateStamp()}.txt`); }
  function selectedShareIds() { return [...$('share-options').querySelectorAll('input:checked')].map(input => input.value); }
  function updateSharePreview() {
    const ids = selectedShareIds();
    $('share-preview').textContent = ids.length ? N.exportText(state, ids, true) : '勾選一個有筆記的區域，就能在這裡預覽。';
    $('download-share').disabled = !ids.length;
    updateSendState();
  }
  function updateSendState() {
    const configured = Boolean(receiver.endpoint());
    $('connection-title').textContent = configured ? 'Google 試算表收件' : '尚未設定收件位置';
    $('connection-description').textContent = configured ? '只會送出勾選區域的內容。你的其他筆記仍保留在目前瀏覽器。' : '你可以先預覽或下載分享草稿。策展者可從側邊欄的「分享設定」接上收件網址。';
    $('send-share').disabled = sending || !configured || !selectedShareIds().length || !$('share-consent').checked;
    $('send-share').textContent = sending ? '正在送出…' : '確認分享';
    $('share-consent').disabled = sending;
    $('share-options').querySelectorAll('input').forEach(input => { input.disabled = sending || !N.fieldCount(state,input.value); });
    $('close-share').disabled = sending; $('cancel-share').disabled = sending;
  }
  async function sendShare() {
    if ($('send-share').disabled) return;
    sending = true; updateSendState(); $('share-status').textContent = '正在等候收件確認，請稍候…';
    try {
      const ids = selectedShareIds(), endpoint = receiver.endpoint();
      const signature = JSON.stringify({endpoint,notes:ids.map(id => [id,state.notes[id]])});
      // 同一內容逾時後重試沿用分享編號，由收件端避免重複新增。
      if (!pendingSubmission || pendingSubmission.signature !== signature) pendingSubmission = {
        signature, payload: sharing.createSubmission(state,ids,crypto.randomUUID(),N.sections)
      };
      const result = await sharing.requestJson(endpoint,pendingSubmission.payload);
      $('share-status').textContent = `已確認收到 ${result.sectionCount} 區筆記。分享編號：${result.submissionId}。你的個人筆記仍保留。`;
      $('share-consent').checked = false;
    } catch (error) { $('share-status').textContent = error.message; }
    finally { sending = false; updateSendState(); }
  }
  function openShare() {
    const options = $('share-options'); options.querySelectorAll('label').forEach(label => label.remove());
    N.sections.forEach(s => {
      const count = N.fieldCount(state, s.id), label = document.createElement('label'); label.className = 'share-option';
      const input = document.createElement('input'); input.type = 'checkbox'; input.value = s.id; input.disabled = !count; input.addEventListener('change', updateSharePreview);
      const text = document.createElement('span'); text.textContent = s.title;
      const status = document.createElement('small'); status.textContent = count ? `${count} 個欄位` : '尚無筆記';
      label.append(input,text,status); options.append(label);
    });
    $('share-consent').checked = false; $('share-status').textContent = '';
    updateSharePreview(); dialog.showModal();
  }
  $('download').addEventListener('click', downloadAll);
  $('share').addEventListener('click', openShare);
  $('close-share').addEventListener('click', () => dialog.close());
  $('cancel-share').addEventListener('click', () => dialog.close());
  $('download-share').addEventListener('click', () => download(N.exportText(state, selectedShareIds(), true), `匿名分享草稿_${dateStamp()}.txt`));
  $('send-share').addEventListener('click',sendShare);
  $('share-consent').addEventListener('change',updateSendState);
  dialog.addEventListener('cancel',event => { if (sending) event.preventDefault(); });
  window.addEventListener('notebook-receiver-change',updateSendState);
  receiver.ready.then(updateSendState);
  renderNav(); renderFields(); showSaveStatus();
})();
