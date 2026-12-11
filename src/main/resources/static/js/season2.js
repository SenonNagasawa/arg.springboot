// ==========================================
// 証拠画像パス設定（※本番用画像ができたらここを差し替えてください）
// 例: "/images/map_past.png" など
// ==========================================
const EVIDENCE_IMAGES = {
  mapPast: "images/kako.png",
  mapNow: "images/genzai.png",
  camMain: "/images/honnkan.png",
  camBldg2:"/images/nigoukan.png",
  camBldg3: createDummyImage("3号館 防犯カメラ", "天気・周辺の様子", "#334155", "17:00"),
  camBldg4: createDummyImage("4号館 防犯カメラ", "天気・周辺の様子", "#7f1d1d", "17:00")
};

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
const STORAGE_KEY_S2 = "oc_arg_season2_state_v2";

let state = {
  step: "START",
  history: [],
  foundReason: null // "weather" または "cafe" を記録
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
      state = { step: "START", history: [], foundReason: null };
    }
  }
  renderChat();
  updateControls();
}

function resetSeason2() {
  if (confirm("シーズン2の進行状況をリセットして最初から始めますか？")) {
    localStorage.removeItem(STORAGE_KEY_S2);
    state = { step: "START", history: [], foundReason: null };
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
            "……ちっ、やはり私の『本当の目的』に気づいていたか。\nお前のようなオープンキャンパス生に私の手口を見破られるとはな。\n\nだが、不正アクセスが目的だったと気づいた程度で勝った気になるなよ。お前は『なぜ私が危険を冒してまで学校のサーバーに侵入しようとしたのか』その本当の理由までは知らないだろう？"
          );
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

    case "NAZO_2_1":
      phaseLabel.textContent = "謎2：防犯カメラの矛盾（1つ目）";
      hintText.textContent = "4枚の防犯カメラ映像（右上の時刻も確認！）を見比べて、4号館の映像にある矛盾点をまず1つ入力しよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "1つ目の矛盾点を入力...";
      break;

    case "NAZO_2_2":
      phaseLabel.textContent = "謎2：防犯カメラの矛盾（2つ目）";
      hintText.textContent = "あと1つ！4号館の映像と他の映像を比べて、もう1つの矛盾点を入力しよう。";
      choiceContainer.classList.add("hidden");
      chatForm.classList.remove("hidden");
      chatInput.placeholder = "2つ目の矛盾点を入力...";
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
      ? "かつて私は4号館の担当職員だった。冬のある日、教室の電気ストーブを消し忘れて帰宅してしまい、4号館を全焼させる火事を起こしてしまったのさ。"
      : "興味がなくても聞くんだな。かつて私は4号館の担当職員だったが、教室の電気ストーブを消し忘れて帰宅し、4号館を全焼させる火事を起こしてしまった。";

    pushMessage(
      "criminal",
      "依頼人(KURODA)",
      `${reaction}\n\n私は責任を逃れるため、自分が退勤した時刻をごまかそうと「4号館の出入口防犯カメラの映像時刻」を改ざんした。完璧なアリバイ工作だったはずだ……。\n\nだが、当時の先生たちは同じ時刻に撮影された4つの建物の防犯カメラ映像を並べて比較し、私の改ざんを見破って私を懲戒解雇にした！\n\n【謎2】今からその4枚の防犯カメラ映像を送る。その4枚の防犯カメラの映像には「矛盾点」が2つある。まずは1つ目の矛盾点を答えてみろ！`,
      [
        { title: "本館 防犯カメラ", url: EVIDENCE_IMAGES.camMain },
        { title: "2号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg2 },
        { title: "3号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg3 },
        { title: "4号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg4 }
      ]
    );
    state.step = "NAZO_2_1";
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
    else if (state.step === "NAZO_2_1") {
      const isWeatherMatch = normalized.includes("雨") || normalized.includes("天気") || normalized.includes("天候") || normalized.includes("晴れ");
      const isCafeMatch = normalized.includes("電気") || normalized.includes("カフェ") || normalized.includes("店") || normalized.includes("消灯") || normalized.includes("明かり") || normalized.includes("営業時間");

      if (isWeatherMatch && isCafeMatch) {
        // 一度に2つとも書かれた場合でも、1つずつ確認する流れを維持するか、ここでクリアにするか選べます。
        // 今回は「1つ目を答えられたら2つ目を答える」仕様に合わせて片方ずつ受理します。
        state.foundReason = "weather";
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "ちっ……まずは1つ目、「天気（雨と晴れの違い）」だな。\nだがそれだけじゃない。もう1つ決定的な矛盾点があるはずだ。2つ目の矛盾点を答えてみろ！"
        );
        state.step = "NAZO_2_2";
      } else if (isWeatherMatch) {
        state.foundReason = "weather";
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "ちっ……そうだ、1つ目は「天気」だ。他の建物のカメラは晴れているのに、4号館の映像だけ雨が降っている。\nだが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！"
        );
        state.step = "NAZO_2_2";
      } else if (isCafeMatch) {
        state.foundReason = "cafe";
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "ちっ……そうだ、1つ目は「近くのカフェの電気」だ。他のカメラでは店に明かりがついているのに、4号館の映像では消灯している。\nだが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！"
        );
        state.step = "NAZO_2_2";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "まだ核心を突けていないな。4枚の写真をタップして拡大し、他のカメラと4号館の映像を見比べて、おかしい点を1つ挙げてみろ！"
        );
      }
    }
    else if (state.step === "NAZO_2_2") {
      const isWeatherMatch = normalized.includes("雨") || normalized.includes("天気") || normalized.includes("天候") || normalized.includes("晴れ");
      const isCafeMatch = normalized.includes("電気") || normalized.includes("カフェ") || normalized.includes("店") || normalized.includes("消灯") || normalized.includes("明かり") || normalized.includes("営業時間");

      const isSecondCorrect =
        (state.foundReason === "weather" && isCafeMatch) ||
        (state.foundReason === "cafe" && isWeatherMatch);

      const isAlreadyAnswered =
        (state.foundReason === "weather" && isWeatherMatch && !isCafeMatch) ||
        (state.foundReason === "cafe" && isCafeMatch && !isWeatherMatch);

      if (isSecondCorrect) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "……ぐっ、2つとも見抜かれたか！\n事件当時、カメラに表示されている時刻は「晴れ」で、近くのカフェもまだ「電気がついている時間」だった。私が実際に4号館を出た遅い時間は「雨」が降り、カフェも閉店して消灯していたのに、映像の時刻だけを書き換えたせいで2つの矛盾がバレたんだ！\n\n【すべての真相】\n懲戒解雇された後、私は「学校に冤罪を着せられてクビになった」と嘘をつき、過去の不祥事を隠して別の職場に再就職した。\nだが最近、この学校がシステム刷新に伴い『過去のアーカイブデータ（4号館火災の真の調査報告書）をデジタル化してサーバーへ移行する』という計画を知ってしまったんだ……！\n\n改ざんと解雇の事実が公になれば、今の職場も社会的立場もすべて失う。自分をクビにした学校への復讐も兼ねて、データが移行される前にサーバーへ侵入し、自分の記録をすべて抹消するつもりだった……。\n\nまさか、お前たちオープンキャンパス生にすべて暴かれるとはな……私の完全な敗北だ。"
        );
        state.step = "COMPLETE";
      } else if (isAlreadyAnswered) {
        const repeatHint = state.foundReason === "weather"
          ? "「天気」についてはもう聞いた。それ以外のもう1つの矛盾点を答えるんだ！"
          : "「カフェの電気」についてはもう聞いた。それ以外のもう1つの矛盾点を答えるんだ！";
        pushMessage("criminal", "依頼人(KURODA)", repeatHint);
      } else {
        const secondHint = state.foundReason === "weather"
          ? "まだ2つ目を見抜けていないな。4号館の映像に映っている「周囲の建物やお店の様子」を他のカメラとよく見比べてみろ！"
          : "まだ2つ目を見抜けていないな。4号館の映像の「空模様」や外の様子を他のカメラとよく見比べてみろ！";
        pushMessage("criminal", "依頼人(KURODA)", secondHint);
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