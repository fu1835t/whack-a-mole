import config from './config';
import { calculateScoreFromEvents } from './scoring';

const MOCK_DB_KEY = 'whack_a_mole_mock_records';

export function isUsingMock() {
  const url = config.GOOGLE_APP_SCRIPT_URL;
  return !url || url.includes('YOUR_SCRIPT_ID');
}

function readMockDb() {
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMockDb(db) {
  try {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('寫入本機模擬資料庫失敗:', err);
  }
}

function formatNowTaipei() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function buildMockLeaderboard(db, limit = 10) {
  return Object.values(db)
    .sort((a, b) => {
      if (b.highScore !== a.highScore) return b.highScore - a.highScore;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.attempts - b.attempts;
    })
    .slice(0, limit);
}

function submitLocalMock(userId, events) {
  const graded = calculateScoreFromEvents(events, config.PASS_THRESHOLD);
  const db = readMockDb();
  const timestamp = formatNowTaipei();

  const existing = db[userId] || {
    userId,
    attempts: 0,
    totalScore: 0,
    highScore: 0,
    firstPassScore: null,
    attemptsToPass: null,
    lastPlayedAt: timestamp,
  };

  existing.attempts += 1;
  existing.totalScore += graded.score;
  existing.highScore = Math.max(existing.highScore, graded.score);
  existing.lastPlayedAt = timestamp;

  if (existing.firstPassScore === null && graded.passed) {
    existing.firstPassScore = graded.score;
    existing.attemptsToPass = existing.attempts;
  }

  db[userId] = existing;
  writeMockDb(db);

  return {
    ...graded,
    stats: existing,
    leaderboard: buildMockLeaderboard(db, 10),
    isMock: true,
  };
}

/**
 * 將本局擊中明細送交 Google Apps Script 計算成績與紀錄
 */
export async function submitGameResult(userId, events) {
  if (isUsingMock()) {
    return submitLocalMock(userId, events);
  }

  const payload = {
    action: 'submitGame',
    userId,
    events,
    durationSec: config.GAME_DURATION,
    passThreshold: config.PASS_THRESHOLD,
  };

  try {
    const response = await fetch(config.GOOGLE_APP_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`伺服器結算錯誤（HTTP ${response.status}）`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      ...data,
      isMock: false,
    };
  } catch (err) {
    console.warn('送出至 Google Apps Script 失敗，改以本機模擬模式結算:', err);
    const fallback = submitLocalMock(userId, events);
    fallback.fallbackReason = err.message;
    return fallback;
  }
}

/**
 * 查詢 Top 10 最高分排行榜
 */
export async function fetchLeaderboard(limit = 10) {
  if (isUsingMock()) {
    return {
      leaderboard: buildMockLeaderboard(readMockDb(), limit),
      isMock: true,
    };
  }

  const endpoint = `${config.GOOGLE_APP_SCRIPT_URL}?action=getLeaderboard&limit=${limit}`;
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      mode: 'cors',
    });

    if (!response.ok) {
      throw new Error(`讀取排行榜失敗（HTTP ${response.status}）`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
      isMock: false,
    };
  } catch (err) {
    console.warn('無法自 Google Apps Script 讀取排行榜，切換至本機資料:', err);
    return {
      leaderboard: buildMockLeaderboard(readMockDb(), limit),
      isMock: true,
      fallbackReason: err.message,
    };
  }
}
