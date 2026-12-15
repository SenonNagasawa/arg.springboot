// ==========================================
// 証拠画像・外部サイトURL設定（※完成後にここを差し替えてください）
// ==========================================
const EVIDENCE_IMAGES = {
  mapPast: "images/kako.png",
  mapNow: "images/genzai.png",
  // ▼ 謎2：チームメンバー作成中の「出火原因の写真」パス（完成までは仮画像を表示）
  fireCause: "images/kaji.png", // 例: "/images/fire_cause.png" や "http://localhost:8080/images/fire_cause.png" など
  camMain: "/images/honkan.png",
  camBldg2: "/images/nigoukan.png",
  camBldg3: "/images/sangoukan.png",
  camBldg4: "/images/yongoukan.png"
};

// ▼ 謎4：チームメンバー作成中の「学校の仮ホームページ」URL
const SCHOOL_HP_URL = "/hcssite"; // 例: "/school-hp" や "http://localhost:8080/home" など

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
const STORAGE_KEY_S2 = "oc_arg_season2_state_v3";

let state = {
  step: "START",
  history: [],
  foundReason: null // "weather" または "cafe" を記録
};

function getCurrentTimeStr() {
  const now = new Date();
  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

function pushMessage(sender, name, text, images = [], link = null) {
  state.history.push({
    sender,
    name,
    text,
    images,
    link,
    time: getCurrentTimeStr()
  });

  // メッセージ送信・追加時に調査ヒントを自動で閉じる
  const hintDetails = document.getElementById("hint-details");
  if (hintDetails) {
    hintDetails.open = false;
  }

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
      hintText.textContent = "過去のマップにはあって、現在のマップから消えている建物の名前(例:〇号館)を入力しよう。";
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
      hintText.textContent = "送られてきた現場写真をタップして拡大し、部屋中に散らばっているプリントから危険なところを見つけよう。";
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
      phaseLabel.textContent = "最終謎（謎4）：犯行に及んだきっかけ";
      hintText.textContent = "学校のホームページにある「年間行事」を確認し、過去のアーカイブデータがデジタル化・公開されるきっかけとなった行事や計画名を入力しよう。";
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
      ? "いいだろう。かつて私はその4号館の担当職員だった。"
      : "興味がなくても教えてやる。かつて私はその4号館の担当職員だった。";

    pushMessage(
      "criminal",
      "依頼人(KURODA)",
      `${reaction}\n冬のある日、私は4号館を全焼させる火事を起こしてしまったのさ。\n\n【謎2】当時の調査資料の写真を1枚送ってやる。この写真を見て、4号館の火事の原因となったものが何か当ててみろ！`,
      [
        { title: "4号館 火災調査写真", url: EVIDENCE_IMAGES.fireCause }
      ]
    );
    state.step = "NAZO_2_FIRE";
    saveState();
    updateControls();
  }, 750);
}

// ==========================================
// テキスト入力（謎1〜謎4）判定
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
    // ------------------------------------------
    // 謎1：消えた建物（4号館）の特定
    // ------------------------------------------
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
    // ------------------------------------------
    // 謎2：火事の原因（電気ストーブ）の特定
    // ------------------------------------------
    else if (state.step === "NAZO_2_FIRE") {
      const isStoveMatch =
        normalized.includes("電気ストーブ") ||
        normalized.includes("でんきすとーぶ") ||
        normalized.includes("ストーブ") ||
        normalized.includes("すとーぶ");

      if (isStoveMatch) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "……その通り、「電気ストーブ」だ。\n私は教室の電気ストーブを消し忘れて帰宅し、4号館を全焼させてしまった。\n\nそして私は責任を逃れるため、出入口防犯カメラを改ざんした。完璧なアリバイ工作だったはずだ……。\nだが、当時の先生たちは同じ時刻に撮影された4つの建物の防犯カメラ映像を並べて比較し、私の改ざんを見破って私を懲戒解雇にした！\n\n【謎3】今からその4枚の防犯カメラ映像を送る。この4枚の映像には「矛盾点」が2つある。まずは1つ目の矛盾点を答えてみろ！",
          [
            { title: "本館 防犯カメラ", url: EVIDENCE_IMAGES.camMain },
            { title: "2号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg2 },
            { title: "3号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg3 },
            { title: "4号館 防犯カメラ", url: EVIDENCE_IMAGES.camBldg4 }
          ]
        );
        state.step = "NAZO_3_1";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          `「${rawText}」？ 違うな。写真をタップして拡大し、部屋の中に残されているものをよく見て答えろ。`
        );
      }
    }
    // ------------------------------------------
    // 謎3-1：防犯カメラの矛盾（1つ目）
    // ------------------------------------------
    else if (state.step === "NAZO_3_1") {
      const isWeatherMatch = normalized.includes("雪") || normalized.includes("晴れ");
      const isCafeMatch = normalized.includes("電気") || normalized.includes("カフェ") ||  normalized.includes("消灯") || normalized.includes("明かり") || normalized.includes("営業時間");

      if (isWeatherMatch || isCafeMatch) {
        if (isWeatherMatch) {
          state.foundReason = "weather";
          pushMessage(
            "criminal",
            "依頼人(KURODA)",
            "ちっ……そうだ、1つ目は「天気」だ。他の建物のカメラは晴れているのに、4号館の映像だけ雪が降っている。\nだが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！"
          );
        } else {
          state.foundReason = "cafe";
          pushMessage(
            "criminal",
            "依頼人(KURODA)",
            "ちっ……そうだ、1つ目は「近くのカフェの電気」だ。他のカメラでは店に明かりがついているのに、4号館の映像では消灯している。\nだが矛盾はそれだけじゃない。もう1つ決定的な矛盾があるはずだ。2つ目の矛盾点を答えてみろ！"
          );
        }
        state.step = "NAZO_3_2";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "まだ核心を突けていないな。4枚の写真をタップして拡大し、映像を見比べて、おかしい点を1つ挙げてみろ！"
        );
      }
    }
    // ------------------------------------------
    // 謎3-2：防犯カメラの矛盾（2つ目）
    // ------------------------------------------
    else if (state.step === "NAZO_3_2") {
      const isWeatherMatch = normalized.includes("雪") || normalized.includes("晴れ");
      const isCafeMatch = normalized.includes("電気") || normalized.includes("カフェ") ||  normalized.includes("消灯") || normalized.includes("明かり") || normalized.includes("営業時間");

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
          "……ぐっ、2つとも見抜かれたか！事件当時、カメラに表示されている時刻(17:00)の時の天気は「晴れ」で、近くのカフェもまだ「電気がついている時間帯」だった。だが、私が実際に4号館を出たのは、すでに「雪」が降り始め、カフェも閉店して消灯した後の時間だったんだ……。4号館の映像の時刻だけを書き換えたせいで、その2つの矛盾から改ざんがバレてしまったのさ！\n\nだが、これで終わりだと思うな。\n【最終謎（謎4）】懲戒解雇された後、私は過去の不祥事を隠して別の職場に再就職した。それなのに、なぜ私が今になって危険を冒し、サーバーから過去の記録を消そうとしたのかわかるか？\n\nお前たちの学校のホームページを見てみろ。その中に、私の過去が暴かれる可能性のある「あるイベント（行事）」が載っているはずだ。そのイベント名を答えてみろ！",
          [],
          { label: "🌐 学校のホームページを開く", url: SCHOOL_HP_URL }
        );
        state.step = "NAZO_4_MOTIVE";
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
    // ------------------------------------------
    // 謎4：ホームページの年間行事（デジタル化・公開のきっかけ）
    // ※チームメンバーが作るHPの行事名に合わせてキーワードを調整してください
    // ------------------------------------------
    else if (state.step === "NAZO_4_MOTIVE") {
      const validEvents = [
        "システム刷新",
        "サーバー移行",
        "過去のアーカイブデータ",
        "アーカイブ",
        "デジタル化",
        "システム移行",
        "記念事業",
        "刷新プロジェクト"
      ];
      const isEventMatch = validEvents.some(keyword => normalized.includes(keyword));

      if (isEventMatch) {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          "……くそっ、そこまで辿り着いたか！\n\n【すべての真相】\n懲戒解雇された後、私は「学校に冤罪を着せられてクビになった」と嘘をつき、過去の不祥事を隠して別の職場に再就職した。\nだが最近、この学校がシステム刷新に伴い『過去のアーカイブデータ（4号館火災の真の調査報告書）をデジタル化してサーバーへ移行する』という計画を知ってしまったんだ……！\n\n改ざんと解雇の事実が公になれば、今の職場も社会的立場もすべて失う。自分をクビにした学校への復讐も兼ねて、データが移行される前にサーバーへ侵入し、自分の記録をすべて抹消するつもりだった……。\n\nまさか、お前たちオープンキャンパス生にすべて暴かれるとはな……私の完全な敗北だ。"
        );
        state.step = "COMPLETE";
      } else {
        pushMessage(
          "criminal",
          "依頼人(KURODA)",
          `「${rawText}」ではない。学校のホームページにあるイベント内容をよく見ろ。過去のアーカイブデータやシステムに関わる予定が書かれているはずだ！`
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
        const singleClass = msg.images.length === 1 ? "single" : "";
        imagesHtml = `<div class="evidence-grid ${singleClass}">` +
          msg.images.map(img => `
            <div onclick="openImageModal('${escapeHtml(img.title)}', '${img.url}')" class="evidence-card">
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
        <span class="sender-name">${escapeHtml(msg.name)}</span>
        <div class="message-bubble">${escapeHtml(msg.text)}${imagesHtml}${linkHtml}</div>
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