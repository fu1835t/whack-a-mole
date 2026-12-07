export const SCORE_RULES = {
  normal: 10,
  golden: 30,
  bomb: -20,
  comboStep: 5,
  comboBonus: 5,
};

/**
 * 依單次敲擊更新即時狀態（與 Google Apps Script 計算邏輯完全一致）
 */
export function applyHitToState(prev, type) {
  let rawScore = prev.rawScore;
  let combo = prev.combo;
  let maxCombo = prev.maxCombo;
  let comboBonus = prev.comboBonus;
  let normalHits = prev.normalHits;
  let goldenHits = prev.goldenHits;
  let bombHits = prev.bombHits;
  let delta = 0;
  let bonusAwarded = 0;

  if (type === 'normal') {
    normalHits += 1;
    delta = SCORE_RULES.normal;
    rawScore += delta;
    combo += 1;
    if (combo > maxCombo) maxCombo = combo;
    if (combo % SCORE_RULES.comboStep === 0) {
      bonusAwarded = SCORE_RULES.comboBonus;
      comboBonus += bonusAwarded;
      rawScore += bonusAwarded;
    }
  } else if (type === 'golden') {
    goldenHits += 1;
    delta = SCORE_RULES.golden;
    rawScore += delta;
    combo += 1;
    if (combo > maxCombo) maxCombo = combo;
    if (combo % SCORE_RULES.comboStep === 0) {
      bonusAwarded = SCORE_RULES.comboBonus;
      comboBonus += bonusAwarded;
      rawScore += bonusAwarded;
    }
  } else if (type === 'bomb') {
    bombHits += 1;
    delta = SCORE_RULES.bomb;
    rawScore += delta;
    combo = 0;
  }

  return {
    rawScore,
    score: Math.max(0, rawScore),
    combo,
    maxCombo,
    comboBonus,
    normalHits,
    goldenHits,
    bombHits,
    delta,
    bonusAwarded,
  };
}

/**
 * 依據擊中事件陣列重算整局成績（與 Code.gs 完全同步）
 */
export function calculateScoreFromEvents(events, passThreshold = 200) {
  let state = {
    rawScore: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboBonus: 0,
    normalHits: 0,
    goldenHits: 0,
    bombHits: 0,
  };

  for (const ev of events) {
    state = applyHitToState(state, ev.type);
  }

  return {
    score: state.score,
    passed: state.score >= passThreshold,
    passThreshold,
    breakdown: {
      normalHits: state.normalHits,
      goldenHits: state.goldenHits,
      bombHits: state.bombHits,
      comboBonus: state.comboBonus,
      maxCombo: state.maxCombo,
    },
  };
}

/**
 * 依剩餘時間回傳動態難度階段設定
 */
export function getDifficultyStage(remainingSec, totalSec) {
  const ratio = totalSec > 0 ? remainingSec / totalSec : 0;

  if (ratio > 0.66) {
    return {
      key: 'warmup',
      label: '暖身草地',
      spawnIntervalMs: 780,
      stayMinMs: 920,
      stayMaxMs: 1220,
      maxActive: 2,
      goldenChance: 0.14,
      bombChance: 0.14,
    };
  }

  if (ratio > 0.33) {
    return {
      key: 'speedup',
      label: '節奏加速',
      spawnIntervalMs: 600,
      stayMinMs: 720,
      stayMaxMs: 980,
      maxActive: 3,
      goldenChance: 0.18,
      bombChance: 0.18,
    };
  }

  return {
    key: 'fever',
    label: '狂熱衝刺',
    spawnIntervalMs: 440,
    stayMinMs: 560,
    stayMaxMs: 800,
    maxActive: 3,
    goldenChance: 0.24,
    bombChance: 0.20,
  };
}
