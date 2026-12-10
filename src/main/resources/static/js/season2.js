// ==========================================
// 証拠画像パス設定（※本番用画像ができたらここを差し替えてください）
// 例: "/images/map_past.png" など
// ==========================================
const EVIDENCE_IMAGES = {
  mapPast: createDummyImage("【過去】旧スクールマップ", "本館 / 2号館 / 3号館", "#1e3a8a"),
  mapNow: createDummyImage("【現在】最新スクールマップ", "本館 / 2号館 / 3号館", "#065f46"),
  camMain: createDummyImage("本館 防犯カメラ (17:00)",  "#334155"),
  camBldg2: createDummyImage("2号館 防犯カメラ (17:00)",  "#334155"),
  camBldg3: createDummyImage("3号館 防犯カメラ (17:00)",  "#334155"),
  camBldg4: createDummyImage("4号館 防犯カメラ (17:00?)",  "#7f1d1d")
};

// 仮画像（SVGデータURL）生成関数
function createDummyImage(title, subtitle, bgColor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">
    <rect width="100%" height="100%" fill="${bgColor}"/>
    <rect x="16" y="16" width="568" height="328" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="50%" y="45%" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">${title}</text>
    <text x="50%" y="58%" fill="#cbd5e1" font-family="sans-serif" font-size="16" text-anchor="middle">${subtitle}</text>
    <text x="50%" y="85%" fill="#94a3b8" font-family="monospace" font-size="12" text-anchor="middle">[PLACEHOLDER IMAGE - CLICK TO ZOOM]</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ==========================================
// シナリオ進行ステップ定義
// ==========================================
const STORAGE_KEY_S2 = "oc_arg_season2_state_v1";

let state = {
  step: "START",
  history: []
};

function getCurrentTimeStr() {
  const now = new Date();
  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

function pushMessage(sender, name, text, images = []) {
  state.history.push({
    sender,
    name,
    text,
    images,
    time: getCurrentTimeStr()
  });
  saveState();
  renderChat();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY_S2, JSON.stringify(state));
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY_S2);
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      state = { step: "START", history: [] };
    }
  }
  renderChat();
  updateControls();
}

function resetSeason2() {
  if (confirm("シーズン2の進行状況をリセットして最初から始めますか？")) {
    localStorage.removeItem(STORAGE_KEY_S2);
    state = { step: "START", history: [] };
    renderChat();
    updateControls();
  }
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

  switch (state.step) {
    case "START":
      phaseLabel.textContent = "Phase 0: 追及開始";
      hintText.textContent = "下のボタンを押して、依頼人に最初のメッセージを送信しよう。";
      addChoiceButton("お前は私をだまして不正アクセスしようとしたのか！", () => {
        pushMessage("user", "あなた", "お前は私をだまして不正アクセスしようとしたのか！");
        state.step = "WAIT";
        updateControls();
        setTimeout(() => {
          pushMessage(
            "criminal",
            "依頼人（アカウント凍結済）",
            "……ちっ、やはり私の『本当の目的』に気づいていたか。\nお前のようなオープンキャンパス生に私の手口を見破られるとはな。\n\nだが、不正アクセスが目的だったと気づいた程度で勝った気になるなよ。お前は『なぜ私が危険を冒してまで学校のサーバーに侵入しようとしたのか』その本当の理由までは知らないだろう？");
          state.step = "CHOICE_1";
          saveState();
          updateControls();
        }, 700);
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
      chatInput.placeholder = "消えた建物の名前を入力（例：〇号館）...";
      break;

    case "CHOICE_3":
      phaseLabel.textContent = "Phase 2: 4号館火災の真相";
      hintText.textContent = "「はい」または「いいえ」を選んで依頼人の話を聞こう。";
      addChoiceButton("はい", () => handleChoice3(true));
      addChoiceButton("いいえ", () => handleChoice3(false));
      break;

    case "NAZO_2":
      phaseLabel.textContent = "謎2：防犯カメラの改ざんを見破れ";
      hintText.textContent = "4枚の防犯カメラ映像（17:00撮影）を比較しよう。天候や近くのカフェの電気に矛盾がある建物はどれ？（例：〇号館）";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "改ざんされている建物名を入力（例：〇号館）...";
      break;

    case "NAZO_2_REASON":
      phaseLabel.textContent = "謎2-2：矛盾の証拠を突きつけろ";
      hintText.textContent = "4号館の映像（17時）がおかしい理由を2つのキーワード（天気・カフェ）から1つ入力しよう（例：雨、電気が消えている など）";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "おかしい点（例：雨が降っている / 店の電気）を入力...";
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
  pushMessage("user", "あなた", userText);
  state.step = "WAIT";
  updateControls();

  setTimeout(() => {
    const intro = isYes
      ? "ふん、強がるな。お前に私の過去がわかるはずがない。"
      : "素直だな。だが、ただ教えてやるつもりはない。";
    pushMessage(
      "criminal",
      "依頼人(KURODA)",
      `${intro}\nお前が私の計画を邪魔したおかげで、私の人生は終わりだ。せめてお前にも、私がこの学校に抱えている「恨み」と「焦り」の正体を解かせてやろう。\n\nまずはこの学校の「過去」と「現在」のスクールマップを見比べてみろ。準備はいいか？`
    );
    state.step = "CHOICE_2";
    saveState();
    updateControls();
  }, 650);
}

function handleChoice2(isYes) {
  const userText = isYes ? "はい" : "いいえ";
  pushMessage("user", "あなた", userText);
  state.step = "WAIT";
  updateControls();

  setTimeout(() => {
    const prefix = isYes
      ? "よし、これが学校の過去と現在のマップだ。"
      : "拒否権はない。強制的にデータを送信した。";
    pushMessage(
      "criminal",
      "依頼人(KURODA)",
      `${prefix}\n【謎1】この2枚のスクールマップを比較しろ。\n昔の学校には存在していたのに、現在のマップから不自然に消えている「建物」があるはずだ。その建物の名前を答えてみろ。`,
      [
        { title: "過去のスクールマップ", url: EVIDENCE_IMAGES.mapPast },
        { title: "現在のスクールマップ", url: EVIDENCE_IMAGES.mapNow }
      ]
    );
    state.step = "NAZO_1";
    saveState();
    updateControls();
  }, 650);
}

function handleChoice3(isYes) {
  const userText = isYes ? "はい" : "いいえ";
  pushMessage("user", "あなた", userText);
  state.step = "WAIT";
  updateControls();

  setTimeout(() => {
    const reaction = isYes
      ? "そうだ。かつて私は4号館の担当職員だった。ある寒い日、教室の電気ストーブを消し忘れて帰宅してしまい、4号館を全焼させる火事を起こしてしまったのさ。"
      : "興味がなくても聞くんだな。かつて私は4号館の担当職員だったが、教室の電気ストーブを消し忘れて帰宅し、4号館を全焼させる火事を起こしてしまった。";

    pushMessage(
      "criminal",
      "依頼人(KURODA)",
      `${reaction}\n\n私は責任を逃れるため、自分が退勤した時刻をごまかそうと「4号館の出入口防犯カメラの映像時刻」を改ざんした。完璧なアリバイ工作だったはずだ……。\n\nだが、当時の先生たちは同じ時間帯（17:00）に撮影された4つの建物の防犯カメラ映像を並べて比較し、私の改ざんを見破って私を懲戒解雇にした！\n\n【謎2】今からその4枚の防犯カメラ映像を送る。お前にも見破れるか？ 映像が改ざんされている建物名を答えろ！`,
      [
        { title: "本館 カメラ (17:00)", url: EVIDENCE_IMAGES.camMain },
        { title: "2号館 カメラ (17:00)", url: EVIDENCE_IMAGES.camBldg2 },
        { title: "3号館 カメラ (17:00)", url: EVIDENCE_IMAGES.camBldg3 },
        { title: "4号館 カメラ (17:00)", url: EVIDENCE_IMAGES.camBldg4 }
      ]
    );
    state.step = "NAZO_2";
    saveState();
    updateControls();
  }, 750);
}

// ==========================================
// テキスト入力（謎1・謎2）判定
// ==========================================
function handleTextSubmit(e) {
  e.preventDefault();
  const inputEl = document.getElementById("chat-input");
  const rawText = inputEl.value.trim();
  if (!rawText) return;

  pushMessage("user", "あなた", rawText);
  inputEl.value = "";

  const normalized = rawText
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
    .toLowerCase()
    .replace(/[\s ]+/g, "");

  setTimeout(() => {
    if (state.step === "NAZO_1") {
      if (["4号館", "四号館", "4", "4ごうかん", "よんごうかん"].includes(normalized)) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "……正解だ。「4号館」だ。\nかつてこの学校には4号館が存在した。だが、数年前の火事で全焼し、今は跡形もなく取り壊されている。\n\nなぜ4号館が燃えたのか、知りたいか？"
        );
        state.step = "CHOICE_3";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          `「${rawText}」？ 違うな。2枚のマップに書かれている建物の番号をよく見比べるんだ。1号館、2号館、3号館……何かが欠けていないか？`
        );
      }
    }
    else if (state.step === "NAZO_2") {
      if (["4号館", "四号館", "4", "4ごうかん", "よんごうかん"].includes(normalized)) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "ちっ、やはり「4号館」の映像だと見抜いたか。\nでは、4号館の映像はすべて「17:00」と表示されているのに、なぜ時刻を改ざんしているとバレた？\n他の3枚の映像や周辺の状況と比べて、4号館の映像にある「矛盾（おかしい点）」を1つ挙げてみろ！"
        );
        state.step = "NAZO_2_REASON";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          `「${rawText}」の映像は本物だ。4枚の写真をタップして拡大し、空の天気や周辺の様子が1枚だけおかしい建物を見つけろ。`
        );
      }
    }
    else if (state.step === "NAZO_2_REASON") {
      const isWeatherMatch = normalized.includes("雨") || normalized.includes("天気") || normalized.includes("天候") || normalized.includes("晴れ");
      const isCafeMatch = normalized.includes("電気") || normalized.includes("カフェ") || normalized.includes("店") || normalized.includes("消灯") || normalized.includes("明かり") || normalized.includes("営業時間");

      if (isWeatherMatch || isCafeMatch) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "……ぐっ、その通りだ！\n事件当日の17時は「晴れ」で、近くの昼営業のカフェもまだ「電気がついている時間」だった。私が実際に4号館を出た20時は「雨」が降り、カフェも閉店して消灯していたのに、映像の時刻だけを17時に書き換えたせいで矛盾がバレたんだ！\n\n【すべての真相】\n懲戒解雇された後、私は「学校に冤罪を着せられてクビになった」と嘘をつき、過去の不祥事を隠して別の職場に再就職した。\nだが最近、この学校がシステム刷新に伴い『過去のアーカイブデータ（4号館火災の真の調査報告書）をデジタル化してサーバーへ移行する』という計画を知ってしまったんだ……！\n\n改ざんと解雇の事実が公になれば、今の職場も社会的立場もすべて失う。自分をクビにした学校への復讐も兼ねて、データが移行される前にサーバーへ侵入し、自分の記録をすべて抹消するつもりだった……。\n\nまさか、お前たちオープンキャンパス生にすべて暴かれるとはな……私の完全な敗北だ。"
        );
        state.step = "COMPLETE";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "まだ核心を突けていないな。4号館の映像の「空模様（天気）」か、近くに映っている「昼間のみ営業しているカフェの様子」を他のカメラとよく見比べてみろ！"
        );
      }
    }

    saveState();
    updateControls();
  }, 600);
}

// ==========================================
// チャット描画＆画像モーダル制御
// ==========================================
function renderChat() {
  const container = document.getElementById("chat-messages");
  container.innerHTML = "";

  state.history.forEach((msg) => {
    const wrapper = document.createElement("div");
    wrapper.className = `message-wrapper ${msg.sender}`;

    if (msg.sender === "user") {
      wrapper.innerHTML = `
        <div class="message-bubble">${escapeHtml(msg.text)}</div>
        <span class="message-time">${msg.time}</span>
      `;
    } else {
      let imagesHtml = "";
      if (msg.images && msg.images.length > 0) {
        imagesHtml = `<div class="evidence-grid">` +
          msg.images.map(img => `
            <div onclick="openImageModal('${escapeHtml(img.title)}', '${img.url}')" class="evidence-card">
              <img src="${img.url}" alt="${escapeHtml(img.title)}" class="evidence-thumb" />
              <div class="evidence-caption">🔍 ${escapeHtml(img.title)}</div>
            </div>
          `).join("") +
          `</div>`;
      }

      wrapper.innerHTML = `
        <span class="sender-name">${escapeHtml(msg.name)}</span>
        <div class="message-bubble">${escapeHtml(msg.text)}${imagesHtml}</div>
        <span class="message-time">${msg.time}</span>
      `;
    }

    container.appendChild(wrapper);
  });

  container.scrollTop = container.scrollHeight;
}

function openImageModal(title, url) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-img").src = url;
  document.getElementById("image-modal").classList.remove("hidden");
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

// 初期化
window.addEventListener("DOMContentLoaded", () => {
  loadState();
});