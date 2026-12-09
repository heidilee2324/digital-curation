(function (root) {
  'use strict';
  const STORAGE_KEY = 'digital-curation-visitor-notebook-v1';
  const MAX_LENGTH = 12000;
  const sections = [
    { id: 'lobby', title: '大廳', kicker: '參觀起點', icon: '⌂', description: '先停留一下。這趟參觀，你想帶著什麼問題出發？', prompts: [
      ['我的好奇', '我對這次展覽有哪些好奇？', '例如：我想知道，一堂課背後有哪些看不見的準備。'],
      ['我的連結', '展覽主題讓我想到哪些學習或教學經驗？', '想到一段自己的經驗，也可以只留幾個關鍵字。'],
      ['隨手記', '其他想法、疑問或靈感。', '還沒想清楚也沒關係，先記下來。'] ] },
    { id: 'early', title: '低年級教室', kicker: '走進低年級的學習現場', icon: '✿', description: '從老師的安排、孩子的回應，到教室裡的小細節，記下讓你停下腳步的地方。', prompts: [
      ['我的發現', '我注意到哪些教學安排？', '哪一個安排最吸引你？它可能想幫助孩子學會什麼？'],
      ['我的連結', '這讓我想到哪些學習經驗？', '可以記下一次被引導、被鼓勵，或需要協助的經驗。'],
      ['隨手記', '其他想法、疑問或靈感。', '一句話、一個問題，都可以留下。'] ] },
    { id: 'middle', title: '中年級教室', kicker: '看見教學的不同選擇', icon: '▧', description: '同樣是學習，老師可以如何安排？把讓你有感的做法留下來。', prompts: [
      ['我的發現', '有哪些做法讓我印象深刻？', '記下一個具體做法，以及讓你在意的原因。'],
      ['我的連結', '和剛才的展區或自己的經驗，有什麼相似或不同？', '你也可以記下一個想進一步比較的地方。'],
      ['隨手記', '其他想法、疑問或靈感。', '留給下一次思考的線索。'] ] },
    { id: 'high', title: '高年級教室', kicker: '換個角度看學習', icon: '◈', description: '留意不同年級的學習需求，也想想老師會如何調整自己的選擇。', prompts: [
      ['我的發現', '不同年級的教學有哪些差異？', '可以從提問方式、活動安排或學生參與開始觀察。'],
      ['我的連結', '如果由我來安排，會保留或調整什麼？', '說說你的想法，不需要有標準答案。'],
      ['隨手記', '其他想法、疑問或靈感。', '有哪些想繼續追問的事？'] ] },
    { id: 'reflection', title: '參觀後的想法', kicker: '帶走一點新的可能', icon: '✧', description: '不用整理成完整的心得。留下一個值得帶走的想法，就已經很好。', prompts: [
      ['我想帶走的', '這趟參觀，哪個發現最值得留下？', '可能是一個畫面、一句話，或一個新的理解。'],
      ['我想試試的', '我想帶走或嘗試的一個點子是什麼？', '如果能從一個小行動開始，你會想做什麼？'],
      ['還想說的話', '其他感受、問題，或想留給策展者的話。', '這裡的內容也只會在你主動分享後，才提供給策展者。'] ] }
  ];
  function emptyState() {
    return { version: 1, active: 'lobby', updatedAt: null, notes: Object.fromEntries(sections.map(s => [s.id, ['', '', '']])) };
  }
  // 僅接受已知欄位；限制長度，避免損壞或不相容的儲存資料進入介面。
  function parseState(raw) {
    if (!raw) return emptyState();
    const value = JSON.parse(raw);
    if (!value || value.version !== 1 || !value.notes || typeof value.notes !== 'object') throw new Error('不支援的筆記格式');
    const state = emptyState();
    if (sections.some(s => s.id === value.active)) state.active = value.active;
    if (typeof value.updatedAt === 'string' && !Number.isNaN(Date.parse(value.updatedAt))) state.updatedAt = value.updatedAt;
    for (const s of sections) {
      if (Array.isArray(value.notes[s.id])) state.notes[s.id] = [0, 1, 2].map(i => typeof value.notes[s.id][i] === 'string' ? value.notes[s.id][i].slice(0, MAX_LENGTH) : '');
    }
    return state;
  }
  function fieldCount(state, id) { return state.notes[id].filter(text => text.trim()).length; }
  function recordedSections(state) { return sections.filter(s => fieldCount(state, s.id) > 0); }
  function exportText(state, selectedIds = sections.map(s => s.id), shared = false) {
    const selected = new Set(selectedIds);
    const lines = [shared ? '參觀筆記｜匿名分享草稿（尚未送出）' : '隨手記｜我的參觀筆記', ''];
    for (const section of sections) {
      if (!selected.has(section.id)) continue;
      if (shared && fieldCount(state, section.id) === 0) continue;
      lines.push(`【${section.title}】`);
      section.prompts.forEach((prompt, i) => {
        const content = state.notes[section.id][i].trim();
        if (content) lines.push(`${prompt[0]}｜${prompt[1]}`, content, '');
      });
      if (!fieldCount(state, section.id)) lines.push('（尚未填寫）', '');
    }
    return lines.join('\n').trimEnd() + '\n';
  }
  const api = { STORAGE_KEY, MAX_LENGTH, sections, emptyState, parseState, fieldCount, recordedSections, exportText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VisitNotebook = api;
})(typeof window !== 'undefined' ? window : globalThis);
