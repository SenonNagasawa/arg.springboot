// ==========================================
// PWA: Service Worker 登録
// ==========================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

// ==========================================
// 設定・テキストデータ（本番前にここを調整）
// ==========================================
const GOAL_ROOM_NAME = "PC室";
const GOAL_DEVICE_NAME = "HCS管理端末（PC）";
const SAFE_CODE = "1234";
const FIRST_IMAGE = "images/first-image.png";
const PDF_FILE_NAME = "file_No1996.pdf";

// 正解キーワード（大文字・小文字・ひらがな・カタカナ・ローマ字揺れは自動吸収）
const ANSWER_ROOM = ["TOSHOSHITSU", "としょしつ", "図書室"];
const ANSWER_ID = ["KURODA", "くろだ", "黒田"];
const ANSWER_CMD_100 = ["HCS1968FREE", "FREE"];       // 100%ルート
const ANSWER_CMD_120 = ["HCS1968FREEZE", "FREEZE"];   // 120%ルート（真エンド）

const SHOW_ID = "KURODA";
const SHOW_CMD_100 = "HCS1968FREE";
const SHOW_CMD_120 = "HCS1968FREEZE";

// ==========================================
// 状態管理
// ==========================================
const STORAGE_KEY = "oc_arg_chat_history_v6";
const PROGRESS_KEY = "oc_arg_progress_v4";

let chatHistory = [];
// cmdType: null | "100" | "120"
let progress = { room: false, id: false, cmd: false, cmdType: null };
let isBotTyping = false;

// ==========================================
// リアルタイム演出用スタイル自動注入（既読・入力中アニメ・アイコン）
// ==========================================
function injectLiveChatStyles() {
  if (document.getElementById("live-chat-enhancements")) return;
  const style = document.createElement("style");
  style.id = "live-chat-enhancements";
  style.textContent = `
    .msg-meta-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
      font-size: 11px;
      color: #64748b;
    }
    .msg--user .msg-meta-row {
      justify-content: flex-end;
    }
    .msg-read-badge {
      color: #38bdf8;
      font-weight: 700;
      opacity: 0;
      transition: opacity 0.3s ease;
    }
    .msg-read-badge.is-read {
      opacity: 1;
    }
    .client-header-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
    }
    .client-avatar {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      font-family: monospace;
      background: #064e3b;
      color: #34d399;
      border: 1px solid #059669;
      flex-shrink: 0;
    }
    .client-avatar.alert {
      background: #450a0a;
      color: #f87171;
      border-color: #dc2626;
    }
    .typing-indicator-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      margin: 4px 0;
      font-size: 12px;
      color: #94a3b8;
      animation: fadeInMsg 0.2s ease-out;
    }
    .typing-dots {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #1e293b;
      padding: 6px 10px;
      border-radius: 12px;
      border: 1px solid #334155;
    }
    .typing-dots span {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #38bdf8;
      animation: typingBounce 1.2s infinite ease-in-out;
    }
    .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes typingBounce {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
      30% { transform: translateY(-4px); opacity: 1; }
    }
    @keyframes fadeInMsg {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .msg-animate {
      animation: fadeInMsg 0.25s ease-out forwards;
    }
  `;
  document.head.appendChild(style);
}

// ==========================================
// キャラクター状態（進行度で名前・アイコンが変化）
// ==========================================
function getClientIdentity() {
  if (progress.cmdType === "120") {
    return { name: "KURODA（動揺中）", avatar: "!", alert: true };
  }
  if (progress.id) {
    return { name: "依頼人（ID: KURODA確認済）", avatar: "K", alert: false };
  }
  if (progress.room) {
    return { name: "依頼人（匿名回線・接続中）", avatar: "?", alert: false };
  }
  return { name: "Unknown", avatar: "U", alert: false };
}

// ==========================================
// 初期化・保存・リセット
// ==========================================
function loadChat() {
  injectLiveChatStyles();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    chatHistory = Array.isArray(saved) ? saved : [];
  } catch (e) {
    chatHistory = [];
  }
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    if (p) {
      progress = {
        room: !!p.room,
        id: !!p.id,
        cmd: !!p.cmd,
        cmdType: p.cmdType || null
      };
    }
  } catch (e) { /* ignore */ }
  trackS1Start();
  if (chatHistory.length === 0) {
    
    playFirstMessages();
  } else {
    updatePhase();
    renderChat();
  }
}

function playFirstMessages() {
  const sequence = [
    { text: "……突然すまない。今、繋がっているか？", delay: 600 },
    { text: "説明している時間がなくてな。実は数日前から、この学校に潜り込んでいた私の「仲間」と急に連絡が取れなくなったんだ。\n奴が最後に残した通信には、このPDFファイルが1つ添付されていただけだった……", delay: 1100 },
    { image: FIRST_IMAGE, delay: 800 },
    { text: "体験授業の教室の中にある「展示物」を見つけ観察してくれ。奴が残した暗号を解くカギがそこにあるはずだ。\n\n答えがわかったら、すぐここに送ってくれ。", delay: 1200 }
  ];
  sendBotSequence(sequence);
}

function saveChat() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory));
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch (e) { /* ignore */ }
}

function resetChat() {
  if (confirm("会話履歴を初期状態に戻しますか？")) {
    chatHistory = [];
    progress = { room: false, id: false, cmd: false, cmdType: null };
    saveChat();
    renderChat();
    updatePhase();
    playFirstMessages();
  }
}

function getCurrentTimeStr() {
  const now = new Date();
  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

function updatePhase() {
  const phaseEl = document.getElementById("mission-phase");
  if (!phaseEl) return;
  let label = "Phase 1: 暗号解読中";
  if (progress.id && progress.cmd) {
    label = progress.cmdType === "120"
      ? "Phase 3: 緊急凍結コマンド検知"
      : "Phase 3: 制限解除準備完了";
  } else if (progress.room || progress.id || progress.cmd) {
    label = "Phase 2: 金庫調査中";
  }
  phaseEl.textContent = label;
}

// ==========================================
// DOM生成・描画（textContent使用で安全）
// ==========================================
function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function makeBubble(text) {
  const bubble = makeEl("div", "msg-bubble");
  text.split(/(https?:\/\/[^\s]+)/g).forEach((part) => {
    if (/^https?:\/\//.test(part)) {
      const a = makeEl("a", "msg-link", part);
      a.href = part;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.style.cssText = "color:inherit;text-decoration:underline;word-break:break-all;";
      bubble.appendChild(a);
    } else if (part) {
      bubble.appendChild(document.createTextNode(part));
    }
  });
  return bubble;
}

function makePdfBubble(src) {
  const bubble = makeEl("div", "msg-bubble");
  const card = document.createElement("button");
  card.type = "button";
  card.style.cssText = "display:flex;align-items:center;gap:12px;width:100%;min-width:220px;padding:4px 2px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;";
  const icon = makeEl("div", "", "PDF");
  icon.style.cssText = "flex:none;width:44px;height:52px;border-radius:6px;background:#dc2626;color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;";
  const info = document.createElement("div");
  const name = makeEl("div", "", PDF_FILE_NAME);
  name.style.cssText = "font-weight:700;word-break:break-all;";
  const meta = makeEl("div", "", "PDF・1ページ タップして開く");
  meta.style.cssText = "font-size:12px;opacity:.7;margin-top:2px;";
  info.append(name, meta);
  card.append(icon, info);
  card.addEventListener("click", () => openPdfViewer(src));
  bubble.appendChild(card);
  return bubble;
}

let pdfViewerEl = null;

function openPdfViewer(src) {
  if (pdfViewerEl) return;
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:1000;background:#334155;display:flex;flex-direction:column;";

  const bar = document.createElement("div");
  bar.style.cssText = "flex:none;display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:#1e293b;color:#e2e8f0;border-bottom:1px solid #0f172a;";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "閉じる");
  close.style.cssText = "flex:none;width:40px;height:40px;border-radius:50%;border:0;background:#0f172a;color:#fff;font-size:24px;line-height:1;cursor:pointer;";
  const title = makeEl("div", "", PDF_FILE_NAME);
  title.style.cssText = "flex:1;min-width:0;font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
  bar.append(close, title);

  const area = document.createElement("div");
  area.style.cssText = "flex:1;overflow:auto;padding:16px;display:flex;justify-content:center;align-items:flex-start;touch-action:pan-x pan-y pinch-zoom;";
  const page = document.createElement("img");
  page.src = src;
  page.alt = PDF_FILE_NAME;
  page.style.cssText = "display:block;max-width:100%;height:auto;background:#fff;box-shadow:0 4px 16px rgba(0,0,0,.5);";
  area.appendChild(page);

  const footer = makeEl("div", "", "1 / 1");
  footer.style.cssText = "flex:none;text-align:center;padding:8px;padding-bottom:max(8px,env(safe-area-inset-bottom));background:#1e293b;color:#cbd5e1;font-size:13px;";

  overlay.append(bar, area, footer);
  close.addEventListener("click", () => history.back());
  document.body.appendChild(overlay);
  pdfViewerEl = overlay;
  history.pushState({ pdfViewer: true }, "");
}

function closePdfViewer() {
  if (!pdfViewerEl) return;
  pdfViewerEl.remove();
  pdfViewerEl = null;
}

window.addEventListener("popstate", closePdfViewer);

function makeMessageEl(msg) {
  const wrapper = makeEl("div", `msg msg--${msg.sender}`);
  if (msg.sender !== "user") {
    const headerRow = makeEl("div", "client-header-row");
    const avatar = makeEl("span", `client-avatar ${msg.alert ? "alert" : ""}`, msg.avatar || "U");
    const nameEl = makeEl("span", "msg-name", msg.name);
    headerRow.append(avatar, nameEl);
    wrapper.appendChild(headerRow);
  }

  wrapper.appendChild(msg.image ? makePdfBubble(msg.image) : makeBubble(msg.text));

  const metaRow = makeEl("div", "msg-meta-row");
  if (msg.sender === "user") {
    const readEl = makeEl("span", `msg-read-badge ${msg.read ? "is-read" : ""}`, "既読");
    metaRow.appendChild(readEl);
  }
  metaRow.appendChild(makeEl("span", "msg-time", msg.time));
  wrapper.appendChild(metaRow);

  return wrapper;
}

function renderChat() {
  const container = document.getElementById("chat-messages");
  container.textContent = "";
  chatHistory.forEach((msg) => container.appendChild(makeMessageEl(msg)));
  container.scrollTop = container.scrollHeight;
}

// ==========================================
// タイピングインジケーター＆分割連続送信エンジン
// ==========================================
function showTypingIndicator() {
  const container = document.getElementById("chat-messages");
  removeTypingIndicator();
  const idInfo = getClientIdentity();
  const wrap = makeEl("div", "typing-indicator-wrap");
  wrap.id = "bot-typing-indicator";
  const dots = document.createElement("div");
  dots.className = "typing-dots";
  dots.innerHTML = "<span></span><span></span><span></span>";
  const label = makeEl("span", "", `${idInfo.name} が入力中...`);
  wrap.append(dots, label);
  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
  const existing = document.getElementById("bot-typing-indicator");
  if (existing) existing.remove();
}

function appendSingleMessage(sender, text, image = null) {
  const idInfo = getClientIdentity();
  const msg = {
    sender,
    name: sender === "client" ? idInfo.name : "",
    avatar: sender === "client" ? idInfo.avatar : "",
    alert: sender === "client" ? idInfo.alert : false,
    text: text || "",
    time: getCurrentTimeStr(),
    read: false
  };
  if (image) msg.image = image;
  chatHistory.push(msg);
  saveChat();

  const container = document.getElementById("chat-messages");
  const el = makeMessageEl(msg);
  el.classList.add("msg-animate");
  container.appendChild(el);
  container.scrollTop = container.scrollHeight;
  return { msg, el };
}

// 複数の吹き出しを「入力中…」を挟みながら順番に送信する
async function sendBotSequence(messages) {
  isBotTyping = true;
  for (let i = 0; i < messages.length; i++) {
    const item = typeof messages[i] === "string"
      ? { text: messages[i], delay: 950 }
      : messages[i];

    showTypingIndicator();
    await new Promise((r) => setTimeout(r, item.delay || 950));
    removeTypingIndicator();
    appendSingleMessage("client", item.text || "", item.image || null);
  }
  isBotTyping = false;
  updatePhase();
}

// ==========================================
// キーワード正規化・表記ゆれ・ローマ字相槌吸収
// ==========================================
function normalizeText(text) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s 、。！？!?,.-]+/g, "")
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

function looseRomaji(text) {
  return text
    .replace(/sh|sy/g, "s")
    .replace(/ch|ty|cy/g, "t")
    .replace(/tsu/g, "tu")
    .replace(/fu/g, "hu")
    .replace(/n+/g, "n");
}

function matches(t, answers) {
  const r = looseRomaji(t);
  return answers.some((a) => {
    const n = normalizeText(a);
    return t.includes(n) || r.includes(looseRomaji(n));
  });
}

function hasWord(t, words) {
  const r = looseRomaji(t);
  return words.some((w) => {
    const n = normalizeText(w);
    return t.includes(n) || r.includes(looseRomaji(n));
  });
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ==========================================
// 会話ロジック（配列で返すと自動で分割連続送信される）
// ==========================================
function makeReplySteps(rawText) {
  const t = normalizeText(rawText);

  const hitId = matches(t, ANSWER_ID);
  // 120%（FREEZE）を先に判定する（"free" が "freeze" に部分一致するため）
  const hitCmd120 = matches(t, ANSWER_CMD_120);
  const hitCmd100 = !hitCmd120 && matches(t, ANSWER_CMD_100);

  // ------------------------------------------
  // 1. ID・コマンド判定（100% / 120% 分岐）
  // ------------------------------------------
  if (hitId || hitCmd100 || hitCmd120) {
    if (hitId) progress.id = true;
    if (hitCmd120) {
      progress.cmd = true;
      progress.cmdType = "120";
    } else if (hitCmd100) {
      progress.cmd = true;
      if (progress.cmdType !== "120") progress.cmdType = "100";
    }
    saveChat();

    // 両方そろった場合：120%ルート（FREEZE）
    if (progress.id && progress.cmd && progress.cmdType === "120") {
      return [
        { text: "【警告：システム凍結コマンド検知】\n……なっ！？ID「KURODA」とコマンド「HCS1968FREEZE（凍結）」をみつけたか……完敗だ。", delay: 800 },
        { text: `くそっ……　やられたな。\n今すぐ【${GOAL_ROOM_NAME}】へ行き、【${GOAL_DEVICE_NAME}】のHCS管理画面にID「${SHOW_ID}」とコマンド「${SHOW_CMD_120}」を入力してみろ。\nすべてが明らかになる……。（※これ以上の謎解きはないから安心して向かってくれ）`, delay: 1400 }
      ];
    }

    // 両方そろった場合：100%ルート（FREE）
    if (progress.id && progress.cmd && progress.cmdType === "100") {
      return [
        { text: "【コマンド確認：制限解除準備完了】\n素晴らしい！ID「KURODA」とコマンド「HCS1968FREE（解放）」……まさに私が求めていたセキュリティ制限の解除コードだ！", delay: 900 },
        { text: "協力者の代わりにここまで辿り着くとは、君に頼んで大正解だったよ。", delay: 900 },
        { text: `今すぐ【${GOAL_ROOM_NAME}】へ入り、【${GOAL_DEVICE_NAME}】のHCS管理サイトに\nID：${SHOW_ID}\nコマンド：${SHOW_CMD_100}\nを入力して実行してくれ。頼んだぞ！（※これ以上の謎解きはないから安心して向かってくれ）`, delay: 1300 }
      ];
    }

    // IDだけ先に送られた場合
    if (progress.id && !progress.cmd) {
      return [
        { text: `「${SHOW_ID}」……それがアクセスできるアカウントIDか。繋がったぞ！`, delay: 800 },
        { text: "あとは「コマンド」さえあればシステムに入れる。金庫の中の暗号文を解読してくれ。頼む、急いでくれ！", delay: 1000 }
      ];
    }

    // コマンドだけ先に送られた場合
    if (progress.cmd && !progress.id) {
      if (progress.cmdType === "120") {
        return [
          { text: "……っ！？「HCS1968FREEZE」……！？ どこでその裏コマンドを見つけた！？", delay: 900 },
          { text: "消えた協力者が私を裏切って仕掛けた罠に気づいたというのか！？", delay: 1300 },
          { text: "……まあいい。ログインするにはまだ「ID」が必要だ。金庫の中に書かれているアカウント名を確認しろ。", delay: 1100 }
        ];
      }
      return [
        { text: `「${SHOW_CMD_100}」……！ 間違いない、これがセキュリティ解除コマンドだ。よく解いたな！`, delay: 800 },
        { text: "あとはログインするための「ID」だ。金庫の中に、仲間のアカウント名が控えてあるはずだ。探してくれ！", delay: 1000 }
      ];
    }
  }

  // ------------------------------------------
  // 2. 最初の暗号（図書室）
  // ------------------------------------------
  if (matches(t, ANSWER_ROOM)) {
    progress.room = true;
    saveChat();
    return [
      { text: "おお、それが暗号の答えか。「図書室」……そうか、奴はそこへ向かっていたのか！", delay: 800 },
      { text: `では、これから図書室に向かってほしい。確か、図書室の前に小型の金庫が置かれているはずだ。\n私たちが共有していた暗証番号は【 ${SAFE_CODE} 】だ。これで開く。`, delay: 850 },
      { text: "中には、仲間の「ID」と「暗号文」が入っているはずだ。\n暗号の答えが、ログイン用のコマンドになる。解けないときは金庫の周りもよく確認してくれ。", delay: 1200 }
    ];
  }

  const done = progress.id && progress.cmd;

  // ------------------------------------------
  // 3. ゴール・場所の確認
  // ------------------------------------------
  if (hasWord(t, ["PC室", "ログイン", "ゴール", "どこにいけば", "どこへいけば", "どこに行け", "dokoni"])) {
    if (done) {
      const cmdToUse = progress.cmdType === "120" ? SHOW_CMD_120 : SHOW_CMD_100;
      return [
        { text: `【${GOAL_ROOM_NAME}】にある【${GOAL_DEVICE_NAME}】だ。周囲に怪しまれないよう操作してくれ。`, delay: 800 },
        { text: `ID：${SHOW_ID}\nコマンド：${cmdToUse}\nを入力すれば完了だ。`, delay: 900 }
      ];
    }
    return [
      { text: "まだ動くな。今はまだログインできない。", delay: 700 },
      { text: "先にIDとコマンドの両方を揃えるのが先決だ。頼んだぞ。", delay: 900 }
    ];
  }

  // ------------------------------------------
  // 4. 金庫関連
  // ------------------------------------------
  if (hasWord(t, ["開かない", "あかない", "開けられない", "暗証番号", "番号", "akanai"])) {
    return [
      { text: `落ち着け。暗証番号は【 ${SAFE_CODE} 】で間違いないはずだ。`, delay: 750 },
      { text: "ダイヤルがズレていないか確認して、もう一度ゆっくり回してみてくれ。", delay: 900 }
    ];
  }

  if (hasWord(t, ["開いた", "あいた", "開きました", "あきました", "開けた", "開けました", "aita"])) {
    return [
      { text: "よし、開いたか！ 中に何が入っている？", delay: 750 },
      { text: "アカウントの「ID」と、コマンドを示す「暗号文」があるはずだ。IDはそのまま、暗号は解読してから私に送ってくれ！", delay: 1050 }
    ];
  }

  // ------------------------------------------
  // 5. ヒント・行き詰まり
  // ------------------------------------------
  if (hasWord(t, ["助けて", "たすけて", "わからない", "わかんない", "分からない", "ヒント", "むずかしい", "難しい", "解けない", "とけない", "暗号", "wakaranai", "tasukete", "hint"])) {
    if (done) {
      return [
        { text: `もう必要なものは全部揃っているぞ！迷うな、【${GOAL_ROOM_NAME}】の【${GOAL_DEVICE_NAME}】へ向かって入力してくれ！`, delay: 900 }
      ];
    }
    if (progress.id) {
      return [
        { text: "IDはもう分かっている。あとはコマンドだけだ。", delay: 750 },
        { text: "暗号が解けないなら、金庫の周りにヒントや対応表が隠されていないか確認してくれ。", delay: 1000 }
      ];
    }
    if (progress.cmd) {
      return [
        { text: "コマンドは合っている。あとはIDだ。", delay: 750 },
        { text: "金庫の中に、仲間のアカウント名（アルファベット）が書かれたメモがないか見てくれ。", delay: 950 }
      ];
    }
    if (progress.room) {
      return [
        { text: "暗号が解けないか……。焦らなくていい、深呼吸しろ。", delay: 800 },
        { text: "奴は念入りな男だ。金庫の周辺に、暗号を解くための手がかりを残しているはずだ。周囲を見回してくれ。", delay: 1100 }
      ];
    }
    return [
      { text: "焦るな、まだ時間はある。体験授業の教室にある「展示物」をもう一度じっくり観察してくれ。", delay: 900 },
      { text: "PDFの暗号と照らし合わせれば、校内の「ある場所の名前」が浮かび上がるはずだ。", delay: 950 }
    ];
  }

  // ------------------------------------------
  // 6. 日常会話・相槌・ローマ字相槌への専用レスポンス
  // ------------------------------------------
  if (hasWord(t, ["わかった", "分かった", "わかりました", "分かりました", "了解", "りょうかい", "りょーかい", "承知", "おっけ", "おけ", "ok", "wakatta", "ryoukai", "ryokai", "hai", "はい", "はーい", "うん"])) {
    if (done) {
      return [{ text: "頼んだぞ。吉報を待っている。", delay: 700 }];
    }
    if (progress.room) {
      return [
        { text: "ああ、気をつけてな。周囲の目には十分注意してくれ。", delay: 800 },
        { text: "金庫の中身がわかったら、すぐ連絡してくれ。", delay: 850 }
      ];
    }
    return [{ text: "頼んだぞ。あまり時間がない、何か掴めたらすぐ送ってくれ。", delay: 800 }];
  }

  if (hasWord(t, ["ありがとう", "ありがと", "感謝", "かんしゃ", "サンキュ", "arigatou", "arigato", "thanks"])) {
    return [{ text: "礼を言うのはこっちの方だ。……本当に助かっている。引き続き頼んだぞ。", delay: 850 }];
  }

  if (hasWord(t, ["こんにちは", "こんばんは", "おはよう", "はじめまして", "初めまして", "やあ", "もしもし", "hello", "konnichiwa", "konnitiwa", "ohayou"])) {
    return [
      { text: "……ああ、繋がっているな。挨拶は省かせてくれ、あまり時間がないんだ。", delay: 850 },
      { text: "手がかりが掴めたら、すぐにここへ送ってくれ。", delay: 800 }
    ];
  }

  if (hasWord(t, ["仲間", "なかま", "どうなった", "無事", "ぶじ", "消息", "しょうそく"])) {
    return [
      { text: "……正直、私にもわからないんだ。最後の通信が途絶えてから、ずっと応答がない。", delay: 950 },
      { text: "向こうの監視に気づかれた可能性もある……だからこそ、急がなきゃならないんだ。", delay: 1000 }
    ];
  }

  if (hasWord(t, ["誰", "だれ", "あなたは", "何者", "なにもの", "名前", "なまえ", "dare"])) {
    return [
      { text: "今は名乗れない。この回線も、いつ誰に傍受されるかわからないんだ。", delay: 900 },
      { text: "ただ、私は消えた仲間の意志を継いで動いている……それだけは信じてくれ。", delay: 950 }
    ];
  }

  if (hasWord(t, ["怪しい", "あやしい", "嘘", "うそ", "怖い", "こわい", "やめたい", "やめる", "帰る", "ayasii", "kowai"])) {
    return [
      { text: "……突然こんな連絡が来れば、疑うのも当然だ。無理強いはしない。", delay: 900 },
      { text: "だが、ここで手を引けば仲間の手がかりはすべて闇に葬られる。……もう少しだけ、力を貸してくれないか。", delay: 1100 }
    ];
  }

  // ------------------------------------------
  // 7. 不正解・想定外入力（ランダムバリエーションで人間味を出す）
  // ------------------------------------------
  const fallbackPatterns = [
    [
      { text: "……いや、それではシステムが弾いてしまうようだ。", delay: 800 },
      { text: "別の言葉か、もう少し正確な表記はないか？ もう一度確認してくれ。", delay: 900 }
    ],
    [
      { text: "うーん、それだと手元のデータと噛み合わないな……。", delay: 850 },
      { text: "展示物や暗号をもう一度見直して、別の答えを送ってみてくれ。", delay: 900 }
    ],
    [
      { text: "すまない、今こっちも回線が不安定でうまく読み取れなかった。", delay: 800 },
      { text: "解読できた「場所」や「コード」の言葉を、そのまま短く送ってくれないか？", delay: 950 }
    ],
    [
      { text: "惜しい気もするが、それでは認証が通らないようだ……。", delay: 850 },
      { text: "タイピングミスや略称になっていないか、もう一度だけ確かめてくれ！", delay: 900 }
    ]
  ];

  return pickRandom(fallbackPatterns);
}

// ==========================================
// フォーム送信ハンドラ（既読演出付き）
// ==========================================
function handleChatSubmit(e) {
  e.preventDefault();
  if (isBotTyping) return; // 相手が入力中の連打を防止

  const inputEl = document.getElementById("chat-input");
  const rawText = inputEl.value.trim();
  if (!rawText) return;
  inputEl.value = "";

  // プレイヤーのメッセージを追加（最初は未読）
  const { msg, el } = appendSingleMessage("user", rawText);

  // 0.5秒後に「既読」をつける演出
  setTimeout(() => {
    msg.read = true;
    saveChat();
    const badge = el.querySelector(".msg-read-badge");
    if (badge) badge.classList.add("is-read");

    // 既読がついた直後から相手が打ち始める
    const replySteps = makeReplySteps(rawText);
    sendBotSequence(replySteps);
  }, 500);
}

// 初期化実行
window.addEventListener("DOMContentLoaded", () => {
  loadChat();
});

// ==========================================
// 統計カウント送信（シーズン1 プレイ開始）
// ==========================================
function trackS1Start() {
  const isUnique = !localStorage.getItem("arg_s1_started");
  fetch(`/api/stats/start?season=s1&isUnique=${isUnique}`, { method: "POST" })
    .then(() => {
      if (isUnique) {
        localStorage.setItem("arg_s1_started", "true");
      }
    })
    .catch(console.error);
}