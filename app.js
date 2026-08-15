// ========================================================
// 🌶️ 辛口勉強タイマー (Spicy Study Timer)
// ランク Rank D ~ Rank GOD 100%確実表示バージョン
// ========================================================

let timerState = {
  isRunning: false,
  seconds: 0,
  intervalId: null,
  lastComment: '',
  lastRarityLabel: '',
  lastRankLabel: ''
};

// ユーザー様の最新 comment.txt を100%完全保持
const rawUserCommentText = `# ========================================================
# 🌶️ 辛口勉強タイマー コメント定義ファイル (comment.txt)
# --------------------------------------------------------
# 5分以下
# --------------------------------------------------------
[5MIN_COMMON]
common アディショナルタイムかて
common ギリお前の聞いてる音楽のほうが長いよ
rare 集中力ないね♪まぁこの文字も見てないだろうね♪
rare なるほど？5分休憩の間に勉強してるのか！えらいね～！
common このサイトにたどり着く時間のほうが長いじゃんね？
Epic Short動画見てたほうが有益なんじゃない？
Legendary もうやめなよ（笑）これ以上勉強したら脳が爆発しちゃうよ？あ、もうやめてるか！
rare 氷解けるまで勉強しようとしたろ？コップ見てみろ
rare 現代文読んでるそこのお前、まだ2行目だろ
Legendary アインシュタインもいまごろ中指立ててるよ
Epic 5分経ったね♪で、勉強は？
rare その潔さ、映画化してあげたい。
Epic お前の集中力は切れ、Bluetoothはまだ切れず...
common 5分間座ってただけだな。椅子が可哀想😢
common ペンだけ持ってテンション上がるな

[5MIN_UR]
ur【0.01%超激レア】今日はもう寝ちゃおう。だって5分も勉強したんでしょw
ur【0.01%超激レア】外出て地面見てみろよ。アリですらずっと働いてるぞ
ur【0.01%超激レア】世界一無駄な時間だったね♪ギネスのURLはこちら : https://www.guinnessworldrecords.jp/
ur【0.01%超激レア】勉強の 核心突いた 5分間(笑)

# --------------------------------------------------------
# 15分
# --------------------------------------------------------
[15MIN_COMMON]
common そんなに心配してどうした。スマホのバッテリーよりお前のバッテリーのほうが切れてるわ
common タイマー止めんな。まだ人参すら切れてねえよ
Legendary さ、さすがっす先輩！15分以上も勉強できたんすね！
Rare 15分以上も頑張ったからアイス食べたい？氷でも舐めてろ
Rare おー！シャー芯がまだ生きてる！？お前は家計の救世主だ！

[15MIN_UR]
ur 【0.01%超激レア】どうせ苺と一緒にこの画像をインスタに乗せるんだろ
ur 【0.01%超激レア】夢の国すら行けないね（笑）だって並べないじゃん

# --------------------------------------------------------
# 1時間
# --------------------------------------------------------
[60MIN_COMMON]
common 1時間…まあ頑張った方だが、半分以上スマホいじってただろ？
common 1時間勉強して自分へのご褒美にYouTube3時間見るタイプだな
common ここで止めたら、ただの「凡人」で終わりだぞ

[60MIN_UR]
ur 【0.01%超激レア】たったの1時間？あ、今日平日ってことかな？

# --------------------------------------------------------
# 10時間耐久
# --------------------------------------------------------
[10HR_COMMON]
rare 10時間達成…！？正気？国家試験目指してます？
rare どうせあれだろ、タイマー消し忘れたんだろお前
Epic もはや頭悪いだろ 今何時だと思ってんだよ

[10HR_UR]
ur 【0.01%超激レア】お、お前...体が透明だけど大丈夫？`;

let commentDb = {};

// DOM参照
const timerDigits = document.getElementById('timer-digits');
const ringActive = document.getElementById('ring-active');
const btnStart = document.getElementById('btn-start');
const btnReset = document.getElementById('btn-reset');
const btnShare = document.getElementById('btn-share');

// テーマ切替ボタン
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.querySelector('.theme-icon');

// コメント表示要素
const commentBox = document.getElementById('comment-box');
const commentText = document.getElementById('comment-text');
const rarityBadge = document.getElementById('rarity-badge');

// うまい棒モーダル
const btnUmaibo = document.getElementById('btn-umaibo');
const umaiboModal = document.getElementById('umaibo-modal');
const btnCloseModal = document.getElementById('btn-close-modal');

// リング円周 (2 * PI * 95 = 596.90)
const CIRCUMFERENCE = 596.90;

// --------------------------------------------------------
// 1. テーマ切替機能 (Dark / Light)
// --------------------------------------------------------
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyTheme(savedTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);

  if (theme === 'dark') {
    themeIcon.textContent = '☀️';
  } else {
    themeIcon.textContent = '🌙';
  }
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
}

// --------------------------------------------------------
// 2. コメントパースエンジン (5段階ランク＆レア度解析)
// --------------------------------------------------------
function parseCommentText(text) {
  const lines = text.split('\n');
  let currentSection = 'GENERAL';
  commentDb = {};

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1);
      if (!commentDb[currentSection]) commentDb[currentSection] = [];
    } else {
      if (!commentDb[currentSection]) commentDb[currentSection] = [];
      const parsedItem = parseLineRarityAndRank(trimmed, currentSection);
      commentDb[currentSection].push(parsedItem);
    }
  });
}

function parseLineRarityAndRank(line, sectionKey) {
  let rarity = 'COMMON';
  let rankLabel = 'Rank D';
  let badgeLabel = 'Rank D [Common]';
  let badgeClass = 'badge-common';
  let content = line;

  if (/^ur/i.test(line)) {
    rarity = 'UR';
    rankLabel = 'Rank GOD (0.01%)';
    badgeLabel = 'Rank GOD [UR]';
    badgeClass = 'badge-ur';
    content = line.replace(/^ur\s*/i, '');
  } else if (/^legendary/i.test(line)) {
    rarity = 'LEGENDARY';
    rankLabel = 'Rank S';
    badgeLabel = 'Rank S [Legendary]';
    badgeClass = 'badge-legendary';
    content = line.replace(/^legendary\s*/i, '');
  } else if (/^epic/i.test(line)) {
    rarity = 'EPIC';
    rankLabel = 'Rank A';
    badgeLabel = 'Rank A [Epic]';
    badgeClass = 'badge-epic';
    content = line.replace(/^epic\s*/i, '');
  } else if (/^rare/i.test(line)) {
    rarity = 'RARE';
    rankLabel = 'Rank B';
    badgeLabel = 'Rank B [Rare]';
    badgeClass = 'badge-rare';
    content = line.replace(/^rare\s*/i, '');
  } else if (/^common/i.test(line)) {
    rarity = 'COMMON';
    rankLabel = 'Rank D';
    badgeLabel = 'Rank D [Common]';
    badgeClass = 'badge-common';
    content = line.replace(/^common\s*/i, '');
  } else {
    if (sectionKey.endsWith('_UR')) {
      rarity = 'UR';
      rankLabel = 'Rank GOD (0.01%)';
      badgeLabel = 'Rank GOD [UR]';
      badgeClass = 'badge-ur';
    } else {
      rarity = 'COMMON';
      rankLabel = 'Rank D';
      badgeLabel = 'Rank D [Common]';
      badgeClass = 'badge-common';
    }
  }

  return { content, rarity, rankLabel, badgeLabel, badgeClass };
}

// 初期化パース
parseCommentText(rawUserCommentText);

// 外部 comment.txt 同期
async function syncExternalCommentFile() {
  try {
    const res = await fetch('comment.txt');
    if (res.ok) {
      const text = await res.text();
      parseCommentText(text);
    }
  } catch (e) {
    // ローカル閲覧用
  }
}

// --------------------------------------------------------
// 3. タイマー表示 ＆ リング更新
// --------------------------------------------------------
function updateDisplay() {
  const hrs = Math.floor(timerState.seconds / 3600);
  const mins = Math.floor((timerState.seconds % 3600) / 60);
  const secs = timerState.seconds % 60;

  timerDigits.textContent = 
    String(hrs).padStart(2, '0') + ':' +
    String(mins).padStart(2, '0') + ':' +
    String(secs).padStart(2, '0');

  const ratio = (timerState.seconds % 3600) / 3600;
  const offset = CIRCUMFERENCE * (1 - ratio);
  ringActive.style.strokeDashoffset = offset;
}

function toggleTimer() {
  if (timerState.isRunning) {
    clearInterval(timerState.intervalId);
    timerState.isRunning = false;
    btnStart.textContent = 'スタート';
    triggerSpicyComment();
  } else {
    timerState.isRunning = true;
    btnStart.textContent = 'ストップ (辛口判定)';

    timerState.intervalId = setInterval(() => {
      timerState.seconds++;
      updateDisplay();
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerState.intervalId);
  timerState.isRunning = false;
  timerState.seconds = 0;
  btnStart.textContent = 'スタート';
  updateDisplay();

  timerState.lastComment = '';
  timerState.lastRarityLabel = '';
  timerState.lastRankLabel = '';
  rarityBadge.classList.add('hidden');
  commentText.textContent = 'ここにコメントがでる';
}

// --------------------------------------------------------
// 4. 辛口コメント ＆ ランクバッジ確実表示
// --------------------------------------------------------
function triggerSpicyComment() {
  commentText.textContent = '辛口判定中...🌶️';
  rarityBadge.classList.add('hidden');

  setTimeout(() => {
    const rand = Math.random();
    const isUR = rand < 0.0001; // 0.01% (1/10000)

    const item = getCommentItem(isUR);

    // テキスト本文のセット
    commentText.textContent = item.content;

    // ランクバッジのセット ＆ 隠し解除（100%確実に表示）
    rarityBadge.textContent = item.badgeLabel;
    rarityBadge.className = `rarity-corner-badge ${item.badgeClass}`;
    rarityBadge.classList.remove('hidden');

    // 状態の保存
    timerState.lastComment = item.content;
    timerState.lastRarityLabel = item.badgeLabel;
    timerState.lastRankLabel = item.rankLabel;
  }, 400);
}

function getCommentItem(isUR) {
  const secs = timerState.seconds;

  let key = '5MIN';
  if (secs >= 36000) key = '10HR';
  else if (secs >= 3600) key = '60MIN';
  else if (secs >= 900) key = '15MIN';

  if (isUR) {
    const urList = commentDb[`${key}_UR`];
    if (urList && urList.length > 0) return getRandom(urList);
    return {
      content: '【0.01%超激レア】今日はもう寝ちゃおう。だって5分も勉強したんでしょw',
      rarity: 'UR',
      rankLabel: 'Rank GOD (0.01%)',
      badgeLabel: 'Rank GOD [UR]',
      badgeClass: 'badge-ur'
    };
  }

  const commonList = commentDb[`${key}_COMMON`];
  if (commonList && commonList.length > 0) {
    return getRandom(commonList);
  }

  return {
    content: 'ペンだけ持ってテンション上がるな',
    rarity: 'COMMON',
    rankLabel: 'Rank D',
    badgeLabel: 'Rank D [Common]',
    badgeClass: 'badge-common'
  };
}

function getRandom(arr) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

// --------------------------------------------------------
// 5. 𝕏 (Twitter) ポスト
// --------------------------------------------------------
function shareToX() {
  let comment = timerState.lastComment;
  let rankStr = timerState.lastRankLabel;

  if (!comment || comment === 'ここにコメントがでる') {
    const fallback = getCommentItem(false);
    comment = fallback.content;
    rankStr = fallback.rankLabel;
  }

  const hrs = Math.floor(timerState.seconds / 3600);
  const mins = Math.floor((timerState.seconds % 3600) / 60);
  const secs = timerState.seconds % 60;
  
  let timeStr = '';
  if (hrs > 0) {
    timeStr = `${hrs}時間${mins}分${secs}秒`;
  } else if (mins > 0) {
    timeStr = `${mins}分${secs}秒`;
  } else {
    timeStr = `${secs}秒`;
  }

  const tweetText = `辛口勉強タイマーで煽られたｗｗ🔥\n\n【勉強時間】${timeStr}\n【判定ランク】${rankStr}\n【辛口ツッコミ】\n「${comment}」\n\n#辛口勉強タイマー`;

  const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
  window.open(shareUrl, '_blank');
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  syncExternalCommentFile();
  updateDisplay();

  themeToggle.addEventListener('click', toggleTheme);
  btnStart.addEventListener('click', toggleTimer);
  btnReset.addEventListener('click', resetTimer);
  btnShare.addEventListener('click', shareToX);

  btnUmaibo.addEventListener('click', () => umaiboModal.classList.remove('hidden'));
  btnCloseModal.addEventListener('click', () => umaiboModal.classList.add('hidden'));
});
