// ==========================================
// 証拠画像・外部サイトURL設定（※完成後にここを差し替えてください）
// ==========================================
const EVIDENCE_IMAGES = {
  mapPast: "images/kako.png",
  mapNow: "images/genzai.png",
  fireCause: "images/kaji.png",
  camMain: "/images/honkan.png",
  camBldg2: "/images/nigoukan.png",
  camBldg3: "/images/sangoukan.png",
  camBldg4: "/images/yongoukan.png"
};

const SCHOOL_HP_URL = "/hcssite";

// 仮画像（SVGデータURL）生成関数
function createDummyImage(title, subtitle, bgColor, timestamp = "") {
  const timeStampSvg = timestamp
    ? `<text x="565" y="42" fill="#f8fafc" font-family="monospace" font-size="18" font-weight="bold" text-anchor="end">${timestamp}</text>`
    : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">
    <rect width="100%" height="100%" fill="${bgColor}"/>
    <rect x="16" y="16" width="568" height="328" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>
    ${timeStampSvg}
    <text x="50%" y="45%" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">${title}</text>
    <text x="50%" y="58%" fill="#cbd5e1" font-family="sans-serif" font-size="16" text-anchor="middle">${subtitle}</text>
    <text x="50%" y="85%" fill="#94a3b8" font-family="monospace" font-size="12" text-anchor="middle">[PLACEHOLDER IMAGE - CLICK TO ZOOM]</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ==========================================
// シナリオ進行ステップ定義
// ==========================================
const STORAGE_KEY_S2 = "oc_arg_season2_state_v4";

let state = {
  step: "START",
  history: [],
  foundReason: null // "weather" または "cafe" を記録
};

let isCriminalTyping = false;

// 証拠写真スライドショー用
let evidenceList = [];
let currentEvidenceIndex = 0;

// ==========================================
// リアルタイム演出用CSSの自動注入（既読・入力中アニメ・アイコン変化）
// ==========================================
function injectSeason2LiveStyles() {
  if (document.getElementById("s2-live-enhancements")) return;
  const style = document.createElement("style");
  style.id = "s2-live-enhancements";
  style.textContent = `
    .msg-meta-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
    }
    .message-wrapper.user .msg-meta-row {
      justify-content: flex-end;
      margin-right: 4px;
    }
    .message-wrapper.criminal .msg-meta-row {
      justify-content: flex-start;
      margin-left: 4px;
    }
    .msg-read-badge {
      font-size: 0.65rem;
      font-weight: 700;
      color: #22d3ee;
      opacity: 0;
      transition: opacity 0.3s ease;
    }
    .msg-read-badge.is-read {
      opacity: 1;
    }
    .criminal-header-row {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
      margin-left: 2px;
    }
    .criminal-avatar {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      font-family: 'JetBrains Mono', monospace;
      background-color: #450a0a;
      color: #f87171;
      border: 1px solid #dc2626;
      flex-shrink: 0;
    }
    .criminal-avatar.cornered {
      background-color: #451a03;
      color: #fbbf24;
      border-color: #d97706;
    }
    .s2-typing-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 4px;
      font-size: 0.75rem;
      color: #94a3b8;
      animation: fadeIn 0.2s ease-out;
    }
    .s2-typing-dots {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background-color: rgba(30, 41, 59, 0.95);
      border: 1px solid rgba(127, 29, 29, 0.6);
      padding: 6px 10px;
      border-radius: 12px;
    }
    .s2-typing-dots span {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background-color: #f87171;
      animation: s2Bounce 1.2s infinite ease-in-out;
    }
    .s2-typing-dots span:nth-child(2) { animation-delay: 0.2s; }
    .s2-typing-dots span:nth-child(3) { animation-delay: 0.4s; }
    @keyframes s2Bounce {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
      30% { transform: translateY(-4px); opacity: 1; }
    }
    /* 画像モーダル スライド用スタイル */
    .modal-counter {
      font-size: 0.8rem;
      color: #94a3b8;
      margin-left: 10px;
    }
    .modal-nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      background: rgba(15, 23, 42, 0.75);
      color: #f8fafc;
      border: 1px solid rgba(148, 163, 184, 0.4);
      font-size: 2rem;
      line-height: 1;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      cursor: pointer;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
    }
    .modal-nav-btn:hover {
      background: rgba(56, 189, 248, 0.4);
    }
    .modal-nav-btn.left { left: 10px; }
    .modal-nav-btn.right { right: 10px; }
    .modal-nav-btn.hidden { display: none; }
  `;
  document.head.appendChild(style);
}

// ==========================================
// 進行度に応じた相手（KURODA）の名前・アイコン変化
// ==========================================
function getCriminalIdentity() {
  return { name: "依頼人（KURODA）", avatar: "?", cornered: false };
}

function getCurrentTimeStr() {
  const now = new Date();
  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

function closeHintAccordion() {
  const hintDetails = document.getElementById("hint-details");
  if (hintDetails) {
    hintDetails.open = false;
  }
}

function pushMessage(sender, name, text, images = [], link = null) {
  const identity = getCriminalIdentity();
  const msg = {
    sender,
    name: sender === "criminal" ? (name || identity.name) : "あなた",
    avatar: sender === "criminal" ? identity.avatar : "",
    cornered: sender === "criminal" ? identity.cornered : false,
    text,
    images,
    link,
    time: getCurrentTimeStr(),
    read: false
  };
  state.history.push(msg);
  closeHintAccordion();
  saveState();
  renderChat();
  return msg;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY_S2, JSON.stringify(state));
}

// 統計カウント送信（シーズン2 プレイ開始）
function trackS2Start() {
  const isUnique = !localStorage.getItem("arg_s2_started");
  fetch(`/api/stats/start?season=s2&isUnique=${isUnique}`, { method: "POST" })
    .then(() => {
      if (isUnique) {
        localStorage.setItem("arg_s2_started", "true");
      }
    })
    .catch(console.error);
}

// 統計カウント送信（シーズン2 クリア）
function trackS2Clear() {
  if (localStorage.getItem("arg_s2_cleared")) return;
  fetch("/api/stats/clear?type=s2", { method: "POST" })
    .then(() => localStorage.setItem("arg_s2_cleared", "true"))
    .catch(console.error);
}

function loadState() {
  injectSeason2LiveStyles();
  const saved = localStorage.getItem(STORAGE_KEY_S2);
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      state = { step: "START", history: [], foundReason: null };
    }
  }
  trackS2Start();
  renderChat();
  updateControls();
}

function resetSeason2() {
  if (confirm("シーズン2の進行状況をリセットして最初から始めますか？")) {
    localStorage.removeItem(STORAGE_KEY_S2);
    state = { step: "START", history: [], foundReason: null };
    isCriminalTyping = false;
    renderChat();
    updateControls();
  }
}

// ==========================================
// 入力中アニメーション＆分割連続送信エンジン
// ==========================================
function showCriminalTyping() {
  const container = document.getElementById("chat-messages");
  removeCriminalTyping();
  const identity = getCriminalIdentity();
  const wrap = document.createElement("div");
  wrap.id = "s2-typing-indicator";
  wrap.className = "s2-typing-wrap";
  wrap.innerHTML = `
    <div class="s2-typing-dots"><span></span><span></span><span></span></div>
    <span>${escapeHtml(identity.name)} が入力中...</span>
  `;
  container.appendChild(wrap);
  container.scrollTop = container.scrollHeight;
}

function removeCriminalTyping() {
  const el = document.getElementById("s2-typing-indicator");
  if (el) el.remove();
}

async function sendCriminalSequence(messages, nextStep = null) {
  isCriminalTyping = true;
  updateControls();

  for (let i = 0; i < messages.length; i++) {
    const item = typeof messages[i] === "string"
      ? { text: messages[i], delay: 950 }
      : messages[i];

    showCriminalTyping();
    await new Promise((r) => setTimeout(r, item.delay || 950));
    removeCriminalTyping();

    if (nextStep && i === messages.length - 1) {
      state.step = nextStep;
    }
    pushMessage(
      "criminal",
      item.name || null,
      item.text,
      item.images || [],
      item.link || null
    );
  }

  isCriminalTyping = false;
  if (nextStep) {
    state.step = nextStep;
    saveState();
  }
  updateControls();
}

// プレイヤー送信 → 既読点灯 → 相手連続返信 の共通フロー
function sendUserAndRespond(userText, sequence, nextStep) {
  if (isCriminalTyping) return;
  const userMsg = pushMessage("user", "あなた", userText);
  state.step = "WAIT";
  updateControls();

  setTimeout(() => {
    userMsg.read = true;
    saveState();
    renderChat();
    sendCriminalSequence(sequence, nextStep);
  }, 450);
}

// ==========================================
// ステップごとのUI（選択肢 / テキスト入力）制御
// ==========================================
function updateControls() {
  const choiceContainer = document.getElementById("choice-container");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const phaseLabel = document.getElementById("mission-phase");
  const hintText = document.getElementById("hint-text");

  choiceContainer.innerHTML = "";
  choiceContainer.classList.remove("hidden");
  chatForm.classList.add("hidden");

  if (isCriminalTyping || state.step === "WAIT") {
    phaseLabel.textContent = "通信中...";
    choiceContainer.classList.add("hidden");
    return;
  }

  switch (state.step) {
    case "START":
      phaseLabel.textContent = "Phase 0: 追及開始";
      hintText.textContent = "下のボタンを押して、依頼人に最初のメッセージを送信しよう。";
      addChoiceButton("お前は私をだまして不正アクセスしようとしたのか！", () => {
        sendUserAndRespond(
          "お前は私をだまして不正アクセスしようとしたのか！",
          [
            { text: "……ちっ、やはり私の『本当の目的』に気づいていたか。", delay: 850 },
            { text: "お前のようなオープンキャンパス生に私の手口を見破られるとはな。", delay: 950 },
            { text: "だが、不正アクセスが目的だったと気づいた程度で勝った気になるなよ。\nお前は『なぜ私が危険を冒してまで学校のサーバーに侵入しようとしたのか』その本当の理由までは知らないだろう？", delay: 1200 }
          ],
          "CHOICE_1"
        );
      });
      break;

    case "CHOICE_1":
      phaseLabel.textContent = "Phase 1: 動機への入り口";
      hintText.textContent = "「はい」または「いいえ」を選んで会話を進めよう。";
      addChoiceButton("はい（理由を知っている）", () => handleChoice1(true));
      addChoiceButton("いいえ（知らない）", () => handleChoice1(false));
      break;

    case "CHOICE_2":
      phaseLabel.textContent = "Phase 1: 消えた校舎の調査";
      hintText.textContent = "2枚のスクールマップを見比べる準備ができたら「はい」を選ぼう。";
      addChoiceButton("はい（資料を見る）", () => handleChoice2(true));
      addChoiceButton("いいえ（まだ見ない）", () => handleChoice2(false));
      break;

    case "NAZO_1":
      phaseLabel.textContent = "謎1：2つのマップの違和感";
      hintText.textContent = "過去のマップにはあって、現在のマップから消えている建物の名前（例：〇号館）を入力しよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "消えた建物の名前を入力...";
      break;

    case "CHOICE_3":
      phaseLabel.textContent = "Phase 2: 4号館火災の真相";
      hintText.textContent = "「はい」または「いいえ」を選んで資料を受け取ろう。";
      addChoiceButton("はい", () => handleChoice3(true));
      addChoiceButton("いいえ", () => handleChoice3(false));
      break;

    case "NAZO_2_FIRE":
      phaseLabel.textContent = "謎2：4号館火災の出火原因";
      hintText.textContent = "ヒント①：送られてきた現場写真をタップして拡大しよう。\nヒント②：部屋中に散らばっているプリントから危険なところを見つけよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "火事の原因となったモノを入力...";
      break;

    case "NAZO_3_1":
      phaseLabel.textContent = "謎3：防犯カメラの矛盾（1つ目）";
      hintText.textContent = "ヒント①：4枚の防犯カメラ映像（右上の時刻も確認！）を見比べて、天候に注目してみよう。\nヒント②：4枚の防犯カメラ映像（右上の時刻も確認！）を見比べて、近くのカフェにも注目してみよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "1つ目の矛盾点を入力...";
      break;

    case "NAZO_3_2":
      phaseLabel.textContent = "謎3：防犯カメラの矛盾（2つ目）";
      hintText.textContent = "ヒント①：4枚の防犯カメラ映像（右上の時刻も確認！）を見比べて、天候に注目してみよう。\nヒント②：4枚の防犯カメラ映像（右上の時刻も確認！）を見比べて、近くのカフェにも注目してみよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "2つ目の矛盾点を入力...";
      break;

    case "NAZO_4_MOTIVE":
      phaseLabel.textContent = "最終謎：犯行に及んだきっかけ";
      hintText.textContent = "ヒント①：チャット内のリンクから学校のホームページを開こう。\nヒント②：イベント・年間行事の中から、過去のアーカイブデータがデジタル化・公開される計画名を探そう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "きっかけとなった行事・計画名を入力...";
      break;

    case "COMPLETE":
      phaseLabel.textContent = "SEASON 2 COMPLETE // 事件解決";
      hintText.textContent = "すべての謎を解き明かしました！スタッフに画面を提示してください。";
      choiceContainer.innerHTML = `
        <div class="complete-banner">
          <p class="complete-title">🏆 SEASON 2 完全クリア！</p>
          <p class="complete-desc">すべての真相を暴きました。近くのスタッフにこの画面を見せてください。</p>
        </div>
      `;
      break;
  }
}

function addChoiceButton(label, onClickFn) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "choice-btn";
  btn.innerHTML = `<span>${label}</span><span class="choice-arrow">送信 ▶</span>`;
  btn.onclick = onClickFn;
  document.getElementById("choice-container").appendChild(btn);
}

// ==========================================
// 選択肢分岐ハンドラ
// ==========================================
function handleChoice1(isYes) {
  const userText = isYes ? "はい" : "いいえ";
  const intro = isYes
    ? "ふん、強がるな。お前に私の過去がわかるはずがない。"
    : "素直だな。だが、ただ教えてやるつもりはない。";

  sendUserAndRespond(
    userText,
    [
      { text: intro, delay: 750 },
      { text: "お前が私の計画を邪魔したおかげで、私の人生は終わりだ。せめてお前にも、私がこの学校に抱えている「恨み」と「焦り」の正体を解かせてやろう。", delay: 1150 },
      { text: "まずはこの学校の「過去」と「現在」のスクールマップを見比べてみろ。準備はいいか？", delay: 950 }
    ],
    "CHOICE_2"
  );
}

function handleChoice2(isYes) {
  const userText = isYes ? "はい" : "いいえ";
  const prefix = isYes
    ? "よし、これが学校の過去と現在のマップだ。"
    : "拒否権はない。強制的にデータを送信した。";

  sendUserAndRespond(
    userText,
    [
      { text: prefix, delay: 750 },
      {
        text: "【謎1】この2枚のスクールマップを比較しろ。\n昔の学校には存在していたのに、現在のマップから不自然に消えている「建物」があるはずだ。その建物の名前を答えてみろ。",
        delay: 1100,
        images: [
          { title: "過去のスクールマップ", url: EVIDENCE_IMAGES.mapPast },
          { title: "現在のスクールマップ", url: EVIDENCE_IMAGES.mapNow }
        ]
      }
    ],
    "NAZO_1"
  );
}

function handleChoice3(isYes) {
  const userText = isYes ? "はい" : "いいえ";
  const reaction = isYes
    ? "いいだろう。かつて私はその4号館の担当職員だった。"
    : "興味がなくても教えてやる。かつて私はその4号館の担当職員だった。";

  sendUserAndRespond(
    userText,
    [
      { text: `${reaction}\n冬のある日、私は4号館を全焼させる火事を起こしてしまったのさ。`, delay: 900 },
      {
        text: "【謎2】当時の調査資料の写真を1枚送ってやる。この写真を見て、4号館の火事の原因となったものが何か当ててみろ！",
        delay: 1100,
        images: [
          { title: "4号館 火災調査写真", url: EVIDENCE_IMAGES.fireCause }
        ]
      }
    ],
    "NAZO_2_FIRE"
  );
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

function matchesAny(t, keywords) {
  const r = looseRomaji(t);
  return keywords.some((kw) => {
    const n = normalizeText(kw);
    return t.includes(n) || r.includes(looseRomaji(n));
  });
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ==========================================
// テキスト入力（謎1〜謎4 ＋ 日常会話・相槌対応）
// ==========================================
function handleTextSubmit(e) {
  e.preventDefault();
  if (isCriminalTyping) return;

  const inputEl = document.getElementById("chat-input");
  const rawText = inputEl.value.trim();
  if (!rawText) return;
  inputEl.value = "";

  const currentStep = state.step;
  const userMsg = pushMessage("user", "あなた", rawText);
  state.step = "WAIT";
  updateControls();

  setTimeout(() => {
    userMsg.read = true;
    saveState();
    renderChat();

    const { sequence, nextStep } = evaluateUserInput(rawText, currentStep);
    sendCriminalSequence(sequence, nextStep);
  }, 450);
}

function evaluateUserInput(rawText, currentStep) {
  const t = normalizeText(rawText);

  // ------------------------------------------
  // 共通イースターエッグ（日常会話・相槌・煽り・ヒント要求）
  // ------------------------------------------
  if (matchesAny(t, ["わかった", "分かった", "わかりました", "了解", "りょうかい", "ok", "wakatta", "ryoukai", "ryokai", "はい", "はーい", "うん"])) {
    return {
      sequence: [
        { text: "ふん、威勢はいいな。ならさっさと答えを入力してみろ。", delay: 800 }
      ],
      nextStep: currentStep
    };
  }

  if (matchesAny(t, ["ありがとう", "ありがと", "感謝", "arigatou", "arigato", "thanks"])) {
    return {
      sequence: [
        { text: "……礼を言われる筋合いはない。私はただお前に現実を突きつけているだけだ。", delay: 900 }
      ],
      nextStep: currentStep
    };
  }

  if (matchesAny(t, ["こんにちは", "こんばんは", "おはよう", "やあ", "もしもし", "hello", "konnichiwa", "konnitiwa"])) {
    return {
      sequence: [
        { text: "挨拶など不要だ。雑談している暇があるなら、さっさと目の前の謎を解け。", delay: 850 }
      ],
      nextStep: currentStep
    };
  }

  if (matchesAny(t, ["お前が犯人", "許さない", "ゆるさない", "ひどい", "最低", "さいてい", "自首", "じしゅ", "警察", "けいさつ"])) {
    return {
      sequence: [
        { text: "……黙れ！ お前に私の何がわかるというんだ！", delay: 800 },
        { text: "口先だけでなく、最後まで暴けるものなら暴いてみろ！", delay: 900 }
      ],
      nextStep: currentStep
    };
  }

  if (matchesAny(t, ["わからない", "わかんない", "分からない", "ヒント", "むずかしい", "難しい", "解けない", "とけない", "wakaranai", "hint"])) {
    const stepHints = {
      NAZO_1: "情けないな。2枚のマップに書かれている建物の番号を1から順に数えてみろ。1号館、2号館、3号館……何かが抜けているだろう？",
      NAZO_2_FIRE: "写真をタップして拡大しろ。教室の床に散らばっているプリントと、その近くにある暖房器具をよく見るんだ。",
      NAZO_3_1: "4枚の防犯カメラ映像を拡大して比べろ。同じ「17:00」のはずなのに、4号館だけ空の天気や近くのカフェの様子がおかしいはずだ。",
      NAZO_3_2: "1つ目は見抜いたんだろう？ 残りのもう1つ——空模様か、近くにあるカフェの明かりのどちらかを見比べてみろ。",
      NAZO_4_MOTIVE: "チャットのリンクから学校のホームページを開け。イベント・年間行事の欄に、過去のアーカイブデータがデジタル化される計画が載っているはずだ。"
    };
    return {
      sequence: [
        { text: "……はぁ、そんなことも分からないのか。下の『💡 調査ヒント』でも開いて頭を冷やせ。", delay: 800 },
        { text: stepHints[currentStep] || "資料をもう一度よく確認するんだな。", delay: 1000 }
      ],
      nextStep: currentStep
    };
  }

  // ------------------------------------------
  // 謎1：消えた建物（4号館）の特定
  // ------------------------------------------
  if (currentStep === "NAZO_1") {
    if (matchesAny(t, ["4号館", "四号館", "4ごうかん", "よんごうかん", "yongoukan"]) || t === "4") {
      return {
        sequence: [
          { text: "……正解だ。「4号館」だ。", delay: 750 },
          { text: "かつてこの学校には4号館が存在した。だが、数年前の火事で全焼し、今は跡形もなく取り壊されている。", delay: 1050 },
          { text: "なぜ4号館が燃えたのか、知りたいか？", delay: 850 }
        ],
        nextStep: "CHOICE_3"
      };
    }

    const wrongNazo1 = [
      [
        { text: `「${rawText}」？ 違うな。その建物は今のマップにも残っているはずだ。`, delay: 800 },
        { text: "過去と現在のマップを並べて、建物の番号を1つずつ指差し確認してみろ。", delay: 900 }
      ],
      [
        { text: "ハズレだ。よく見ろ、本館、2号館、3号館……その次に何があった？", delay: 850 },
        { text: "消えた建物の名前（〇号館）を正確に答えるんだ。", delay: 850 }
      ],
      [
        { text: "2枚のマップを見比べれば一目でわかるはずだ。", delay: 800 },
        { text: "画像をタップして拡大し、昔のマップにだけ書かれている建物名を探せ。", delay: 900 }
      ]
    ];
    return { sequence: pickRandom(wrongNazo1), nextStep: "NAZO_1" };
  }

  // ------------------------------------------
  // 謎2：火事の原因（電気ストーブ）の特定
  // ------------------------------------------
  if (currentStep === "NAZO_2_FIRE") {
    if (matchesAny(t, ["電気ストーブ", "でんきすとーぶ", "ストーブ", "すとーぶ", "denkisutobu", "sutobu", "暖房", "だんぼう"])) {
      return {
        sequence: [
          { text: "……その通り、「電気ストーブ」だ。", delay: 750 },
          { text: "私は教室の電気ストーブを消し忘れて帰宅し、散らばったプリントに燃え移って4号館を全焼させてしまった。", delay: 1150 },
          { text: "そして私は責任を逃れるため、出入口防犯カメラを改ざんした。完璧なアリバイ工作だったはずだ……。\nだが、当時の先生たちは同じ時刻に撮影された4つの建物の防犯カメラ映像を並べて比較し、私の改ざんを見破って私を懲戒解雇にした！", delay: 1400 },
          {
            text: "【謎3】今からその4枚の防犯カメラ映像を送る。この4枚の映像には「矛盾点」が2つある。まずは1つ目の矛盾点を答えてみろ！",
            delay: 1150,
            images: [
              { title: "本館 防犯カメラ", url: EVIDENCE_IMAGES.camMain },
              { title: "2号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg2 },
              { title: "3号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg3 },
              { title: "4号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg4 }
            ]
          }
        ],
        nextStep: "NAZO_3_1"
      };
    }

    const wrongNazo2 = [
      [
        { text: `「${rawText}」？ 違うな。そんなものが火元ではない。`, delay: 800 },
        { text: "写真をタップして拡大し、床のプリントの近くに置かれている器具をよく見ろ。", delay: 900 }
      ],
      [
        { text: "見当違いだ。冬場の教室で使われていた「モノ」が映っているはずだ。", delay: 850 },
        { text: "私が消し忘れて帰った「モノ」の名前をそのまま入力しろ。", delay: 850 }
      ],
      [
        { text: "それでは火事の原因にはならないな……。", delay: 800 },
        { text: "調査写真の隅々まで拡大して、発火元になった「モノ」を特定してみろ！", delay: 900 }
      ]
    ];
    return { sequence: pickRandom(wrongNazo2), nextStep: "NAZO_2_FIRE" };
  }

  // ------------------------------------------
  // 謎3-1：防犯カメラの矛盾（1つ目）
  // ------------------------------------------
  if (currentStep === "NAZO_3_1") {
    const isWeatherMatch = matchesAny(t, ["雪", "ゆき", "yuki", "晴れ", "はれ", "hare", "天気", "てんき", "天候"]);
    const isCafeMatch = matchesAny(t, ["電気", "でんき", "denki", "カフェ", "かふぇ", "kafe", "cafe", "消灯", "しょうとう", "明かり", "あかり", "営業時間", "閉店","喫茶"]);

    if (isWeatherMatch) {
      state.foundReason = "weather";
      return {
        sequence: [
          { text: "ちっ……そうだ、1つ目は「天気（雪と晴れの違い）」だ。", delay: 800 },
          { text: "他の建物のカメラは晴れているのに、4号館の映像だけ雪が降っている。", delay: 950 },
          { text: "だが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！", delay: 1000 }
        ],
        nextStep: "NAZO_3_2"
      };
    }

    if (isCafeMatch) {
      state.foundReason = "cafe";
      return {
        sequence: [
          { text: "ちっ……そうだ、1つ目は「近くのカフェの電気」だ。", delay: 800 },
          { text: "他のカメラでは店に明かりがついているのに、4号館の映像では消灯している。", delay: 950 },
          { text: "だが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！", delay: 1000 }
        ],
        nextStep: "NAZO_3_2"
      };
    }

    const wrongNazo3_1 = [
      [
        { text: "まだ核心を突けていないな。4枚の映像はすべて同じ「17:00」を示しているはずだ。", delay: 850 },
        { text: "写真をタップして拡大し、4号館の映像だけ他と違う点を1つ挙げてみろ！", delay: 900 }
      ],
      [
        { text: `「${rawText}」ではない。もっと決定的な違和感が映り込んでいるだろう？`, delay: 800 },
        { text: "4枚を見比べれば気づくはずだ。", delay: 900 }
      ],
      [
        { text: "惜しい気もするが、それでは私のアリバイは崩せないな。", delay: 800 },
        { text: "他の3枚のカメラと4号館のカメラを並べて、明らかに矛盾している箇所を指摘しろ！", delay: 950 }
      ]
    ];
    return { sequence: pickRandom(wrongNazo3_1), nextStep: "NAZO_3_1" };
  }

  // ------------------------------------------
  // 謎3-2：防犯カメラの矛盾（2つ目）
  // ------------------------------------------
  if (currentStep === "NAZO_3_2") {
    const isWeatherMatch = matchesAny(t, ["雪", "ゆき", "yuki", "晴れ", "はれ", "hare", "天気", "てんき", "天候"]);
    const isCafeMatch = matchesAny(t, ["電気", "でんき", "denki", "カフェ", "かふぇ", "kafe", "cafe", "消灯", "しょうとう", "明かり", "あかり", "営業時間", "閉店"]);

    const isSecondCorrect =
      (state.foundReason === "weather" && isCafeMatch) ||
      (state.foundReason === "cafe" && isWeatherMatch);

    const isAlreadyAnswered =
      (state.foundReason === "weather" && isWeatherMatch && !isCafeMatch) ||
      (state.foundReason === "cafe" && isCafeMatch && !isWeatherMatch);

    if (isSecondCorrect) {
      return {
        sequence: [
          { text: "……ぐっ、2つとも見抜かれたか！", delay: 750 },
          { text: "事件当時、カメラに表示されている時刻(17:00)の時の天気は「晴れ」で、近くのカフェもまだ「電気がついている時間帯」だった。\nだが、私が実際に4号館を出たのは、すでに「雪」が降り始め、カフェも閉店して消灯した後の時間だったんだ……。", delay: 1350 },
          { text: "4号館の映像の時刻だけを書き換えたせいで、その2つの矛盾から改ざんがバレてしまったのさ！", delay: 1050 },
          {
            text: "だが、これで終わりだと思うな。\n【最終謎】懲戒解雇された後、私は過去の不祥事を隠して別の職場に再就職した。それなのに、なぜ私が今になって危険を冒し、サーバーから過去の記録を消そうとしたのかわかるか？\n\nお前たちの学校のホームページを見てみろ。その中に、私の過去が暴かれる可能性のある「あるイベント（行事）」が載っているはずだ。そのイベント名を答えてみろ！",
            delay: 1450,
            link: { label: "🌐 学校のホームページを開く", url: SCHOOL_HP_URL }
          }
        ],
        nextStep: "NAZO_4_MOTIVE"
      };
    }

    if (isAlreadyAnswered) {
      const repeatHint = state.foundReason === "weather"
        ? "「天気」についてはもう聞いた。それ以外のもう1つの矛盾点を答えるんだ！"
        : "「カフェの電気」についてはもう聞いた。それ以外のもう1つの矛盾点を答えるんだ！";
      return {
        sequence: [{ text: repeatHint, delay: 800 }],
        nextStep: "NAZO_3_2"
      };
    }

    const secondHint = state.foundReason === "weather"
      ? "まだ2つ目を見抜けていないな。4号館の映像に映っている「建物」を他のカメラとよく見比べてみろ！"
      : "まだ2つ目を見抜けていないな。4号館の映像の「外の様子」を他のカメラとよく見比べてみろ！";
    return {
      sequence: [{ text: secondHint, delay: 850 }],
      nextStep: "NAZO_3_2"
    };
  }

  // ------------------------------------------
  // 謎4：ホームページの年間行事（デジタル化・公開のきっかけ）
  // ------------------------------------------
  if (currentStep === "NAZO_4_MOTIVE") {
    const validEvents = [
      "システム刷新",
      "サーバー移行",
      "アーカイブ",
      "デジタル化",
      "システム移行",
      "記念事業",
      "刷新プロジェクト",
      "shisutemusasshin",
      "akaibu"
    ];

    if (matchesAny(t, validEvents)) {
      trackS2Clear();
      return {
        sequence: [
          { text: "……くそっ、そこまで辿り着いたか！", delay: 800 },
          { text: "【すべての真相】\n懲戒解雇された後、私は「学校に冤罪を着せられてクビになった」と嘘をつき、過去の不祥事を隠して別の職場に再就職した。", delay: 1200 },
          { text: "だが最近、この学校がシステム刷新に伴い『過去のアーカイブデータ（4号館火災の真の調査報告書）をデジタル化してサーバーへ移行する』という計画を知ってしまったんだ……！", delay: 1300 },
          { text: "改ざんと解雇の事実が公になれば、今の職場も社会的立場もすべて失う。自分をクビにした学校への復讐も兼ねて、データが移行される前にサーバーへ侵入し、自分の記録をすべて抹消するつもりだった……。\n\nまさか、お前たちオープンキャンパス生にすべて暴かれるとはな……私の完全な敗北だ。", delay: 1500 }
        ],
        nextStep: "COMPLETE"
      };
    }

    const wrongNazo4 = [
      [
        { text: `「${rawText}」ではない。そんな行事では私の過去は暴かれない。`, delay: 800 },
        { text: "学校のホームページにあるイベント内容をよく見ろ。過去のアーカイブデータやシステムに関わる予定が書かれているはずだ！", delay: 950 }
      ],
      [
        { text: "違うな。ホームページの年間行事やニュース欄を隅々まで確認したか？", delay: 850 },
        { text: "古い資料やデータが「デジタル化」されて表に出るきっかけとなる計画名を入力しろ。", delay: 950 }
      ],
      [
        { text: "惜しいな……だが、私が恐れていたのはその予定ではない。", delay: 800 },
        { text: "リンクからホームページを開き、サーバーやアーカイブに関連するイベント名を正確に見つけ出せ！", delay: 950 }
      ]
    ];
    return { sequence: pickRandom(wrongNazo4), nextStep: "NAZO_4_MOTIVE" };
  }

  return {
    sequence: [{ text: "……すまない、うまく読み取れなかった。もう一度送ってくれ。", delay: 750 }],
    nextStep: currentStep
  };
}

// ==========================================
// チャット描画＆画像モーダル制御（スライドショー対応）
// ==========================================
// ==========================================
// チャット描画＆画像モーダル制御（グループ別スライドショー対応）
// ==========================================
function renderChat() {
  const container = document.getElementById("chat-messages");
  container.innerHTML = "";

  state.history.forEach((msg, msgIndex) => {
    const wrapper = document.createElement("div");
    wrapper.className = `message-wrapper ${msg.sender}`;

    if (msg.sender === "user") {
      wrapper.innerHTML = `
        <div class="message-bubble">${escapeHtml(msg.text)}</div>
        <div class="msg-meta-row">
          <span class="msg-read-badge ${msg.read ? "is-read" : ""}">既読</span>
          <span class="message-time">${msg.time}</span>
        </div>
      `;
    } else {
      let imagesHtml = "";
      if (msg.images && msg.images.length > 0) {
        const singleClass = msg.images.length === 1 ? "single" : "";
        imagesHtml = `<div class="evidence-grid ${singleClass}">` +
          msg.images.map((img, imgIndex) => `
            <div onclick="openImageModal(${msgIndex}, ${imgIndex})" class="evidence-card">
              <img src="${img.url}" alt="${escapeHtml(img.title)}" class="evidence-thumb" />
              <div class="evidence-caption">🔍 ${escapeHtml(img.title)}</div>
            </div>
          `).join("") +
          `</div>`;
      }

      let linkHtml = "";
      if (msg.link) {
        linkHtml = `
          <a href="${escapeHtml(msg.link.url)}" target="_blank" rel="noopener noreferrer" class="hp-link-btn">
            <span>${escapeHtml(msg.link.label)}</span>
            <span>↗</span>
          </a>
        `;
      }

      wrapper.innerHTML = `
        <div class="criminal-header-row">
          <span class="criminal-avatar ${msg.cornered ? "cornered" : ""}">${escapeHtml(msg.avatar || "?")}</span>
          <span class="sender-name">${escapeHtml(msg.name)}</span>
        </div>
        <div class="message-bubble">${escapeHtml(msg.text)}${imagesHtml}${linkHtml}</div>
        <div class="msg-meta-row">
          <span class="message-time">${msg.time}</span>
        </div>
      `;
    }

    container.appendChild(wrapper);
  });

  container.scrollTop = container.scrollHeight;
}

function openImageModal(msgIndex, imgIndex) {
  const msg = state.history[msgIndex];
  if (!msg || !msg.images || msg.images.length === 0) return;

  // クリックされたメッセージ内の写真だけをスライド対象にする
  evidenceList = msg.images.map(img => ({ title: img.title, url: img.url }));
  currentEvidenceIndex = imgIndex;

  updateModalView();
  document.getElementById("image-modal").classList.remove("hidden");
}

function updateModalView() {
  if (evidenceList.length === 0) return;
  const item = evidenceList[currentEvidenceIndex];
  document.getElementById("modal-title").textContent = item.title;
  document.getElementById("modal-img").src = item.url;

  const counterEl = document.getElementById("modal-counter");
  if (counterEl) {
    counterEl.textContent = evidenceList.length > 1 ? `(${currentEvidenceIndex + 1} / ${evidenceList.length})` : "";
  }

  const isSingle = evidenceList.length <= 1;
  const prevBtn = document.getElementById("modal-prev-btn");
  const nextBtn = document.getElementById("modal-next-btn");
  if (prevBtn) prevBtn.classList.toggle("hidden", isSingle);
  if (nextBtn) nextBtn.classList.toggle("hidden", isSingle);
}

function changeModalImage(step) {
  if (evidenceList.length <= 1) return;
  currentEvidenceIndex = (currentEvidenceIndex + step + evidenceList.length) % evidenceList.length;
  updateModalView();
}

function closeImageModal() {
  document.getElementById("image-modal").classList.add("hidden");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// 初期化＆スワイプ・キーボード操作の登録
window.addEventListener("DOMContentLoaded", () => {
  loadState();

  const modalImg = document.getElementById("modal-img");
  if (modalImg) {
    let modalTouchStartX = 0;
    modalImg.addEventListener("touchstart", (e) => {
      modalTouchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    modalImg.addEventListener("touchend", (e) => {
      const diff = e.changedTouches[0].screenX - modalTouchStartX;
      if (diff > 50) changeModalImage(-1);  // 右スワイプ → 前へ
      if (diff < -50) changeModalImage(1);  // 左スワイプ → 次へ
    }, { passive: true });
  }

  document.addEventListener("keydown", (e) => {
    const modal = document.getElementById("image-modal");
    if (!modal || modal.classList.contains("hidden")) return;
    if (e.key === "ArrowLeft") changeModalImage(-1);
    if (e.key === "ArrowRight") changeModalImage(1);
    if (e.key === "Escape") closeImageModal();
  });
});