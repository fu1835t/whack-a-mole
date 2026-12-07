/**
 * =========================================================================
 * 草地打地鼠大作戰 - Google Apps Script 後端程式碼
 * =========================================================================
 *
 * 功能對應：
 * 1. 「打地鼠」工作表欄位：
 *    ID、闖關次數、總分、最高分、第一次通關分數、花了幾次通關、最近遊玩時間
 * 2. 後端重算成績：接收前端擊中事件明細陣列，重算普通/黃金/炸彈分數與 Combo 加成
 * 3. 通關防覆蓋保護：若同 ID 已通關過，後續分數不覆蓋「第一次通關分數」與「花了幾次通關」
 * 4. 排行榜查詢：透過 GET 提供 Top 10 最高分排行榜
 *
 * 部署指引：
 * 步驟一：開啟 Google Drive 上的「遊戲紀錄」試算表。
 * 步驟二：點選上方功能表「擴充功能」>「Apps Script」。
 * 步驟三：將本檔案全部內容貼入 Code.gs 並儲存。
 * 步驟四：點選上方「執行」> 選擇「setupSheets」函式並執行一次，安全建立「打地鼠」工作表（不影響其他工作表或既有資料）。
 * 步驟五：點選右上角「部署」>「新增部署作業」：
 *         - 種類選取「網頁應用程式」
 *         - 說明：打地鼠遊戲 API
 *         - 執行身分：我自己 (Me)
 *         - 誰可以存取：所有人 (Anyone)
 * 步驟六：複製部署完成獲得的「網頁應用程式網址」，填入前端專案的 .env 檔案中 (GOOGLE_APP_SCRIPT_URL)。
 */

var SHEET_WHACK_A_MOLE = '打地鼠';

var SCORE_RULES = {
  normal: 10,
  golden: 30,
  bomb: -20,
  comboStep: 5,
  comboBonus: 5
};

/**
 * 處理 HTTP GET 請求（取得排行榜或玩家戰績）
 */
function doGet(e) {
  try {
    var params = e ? e.parameter : {};
    var action = params.action || 'getLeaderboard';

    if (action === 'ping') {
      return sendJsonResponse({ ok: true, sheet: SHEET_WHACK_A_MOLE });
    }

    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ensureWhackAMoleSheet(spreadsheet, false);

    if (action === 'getLeaderboard') {
      var limit = parseInt(params.limit, 10) || 10;
      return sendJsonResponse({
        leaderboard: sheet ? buildLeaderboard(sheet, limit) : []
      });
    }

    if (action === 'getPlayerStats') {
      var userId = String(params.userId || '').trim();
      if (!userId) {
        return sendJsonResponse({ error: '使用者 ID 不可為空' });
      }
      return sendJsonResponse({
        stats: sheet ? findPlayerStats(sheet, userId) : null
      });
    }

    return sendJsonResponse({ error: '無效之操作請求：' + action });
  } catch (error) {
    return sendJsonResponse({ error: '伺服器執行錯誤：' + error.message });
  }
}

/**
 * 處理 HTTP POST 請求（接收擊中明細、計算成績並寫入 Google Sheets）
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return sendJsonResponse({ error: '未接收到有效之請求內文' });
    }

    var requestData = JSON.parse(e.postData.contents);
    var action = requestData.action || 'submitGame';

    if (action !== 'submitGame') {
      return sendJsonResponse({ error: '無效之操作請求：' + action });
    }

    var userId = String(requestData.userId || '').trim();
    if (!userId) {
      return sendJsonResponse({ error: '使用者 ID 不可為空' });
    }
    if (userId.length > 64) {
      return sendJsonResponse({ error: '使用者 ID 長度不可超過 64 字元' });
    }

    var events = Array.isArray(requestData.events) ? requestData.events : [];
    var durationSec = parseInt(requestData.durationSec, 10) || 45;
    var passThreshold = parseInt(requestData.passThreshold, 10) || 200;

    lock.waitLock(15000);
    var result = gradeAndRecordGame(userId, events, durationSec, passThreshold);
    return sendJsonResponse(result);
  } catch (error) {
    return sendJsonResponse({ error: '處理遊戲成績時發生錯誤：' + error.message });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}

/**
 * 依前端擊中明細陣列重算成績，進行合理性檢查並寫入「打地鼠」工作表
 */
function gradeAndRecordGame(userId, events, durationSec, passThreshold) {
  var maxAllowedEvents = Math.max(200, durationSec * 5);
  if (events.length > maxAllowedEvents) {
    throw new Error('回傳擊中次數超出合理範圍，已拒絕計分。');
  }

  var normalHits = 0;
  var goldenHits = 0;
  var bombHits = 0;
  var combo = 0;
  var maxCombo = 0;
  var comboBonus = 0;
  var rawScore = 0;
  var maxAllowedTimeMs = (durationSec + 2) * 1000;

  for (var i = 0; i < events.length; i++) {
    var ev = events[i] || {};
    var type = String(ev.type || '');
    var hole = parseInt(ev.hole, 10);
    var timeMs = Number(ev.timeMs);

    if (isNaN(hole) || hole < 0 || hole > 8) {
      throw new Error('擊中明細包含無效的洞口編號。');
    }
    if (!isNaN(timeMs) && (timeMs < 0 || timeMs > maxAllowedTimeMs)) {
      throw new Error('擊中明細包含超出單局時間範圍的時間戳記。');
    }

    if (type === 'normal') {
      normalHits += 1;
      rawScore += SCORE_RULES.normal;
      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      if (combo % SCORE_RULES.comboStep === 0) {
        comboBonus += SCORE_RULES.comboBonus;
        rawScore += SCORE_RULES.comboBonus;
      }
    } else if (type === 'golden') {
      goldenHits += 1;
      rawScore += SCORE_RULES.golden;
      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      if (combo % SCORE_RULES.comboStep === 0) {
        comboBonus += SCORE_RULES.comboBonus;
        rawScore += SCORE_RULES.comboBonus;
      }
    } else if (type === 'bomb') {
      bombHits += 1;
      rawScore += SCORE_RULES.bomb;
      combo = 0;
    } else {
      throw new Error('擊中明細包含未知目標類型：' + type);
    }
  }

  var finalScore = Math.max(0, rawScore);
  var passed = finalScore >= passThreshold;
  var now = new Date();
  var timestamp = Utilities.formatDate(now, 'Asia/Taipei', 'yyyy/MM/dd HH:mm:ss');

  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ensureWhackAMoleSheet(spreadsheet, true);
  var playerStats = recordToWhackAMoleSheet(sheet, userId, finalScore, passed, timestamp);
  var leaderboard = buildLeaderboard(sheet, 10);

  return {
    score: finalScore,
    passed: passed,
    passThreshold: passThreshold,
    breakdown: {
      normalHits: normalHits,
      goldenHits: goldenHits,
      bombHits: bombHits,
      comboBonus: comboBonus,
      maxCombo: maxCombo
    },
    stats: playerStats,
    leaderboard: leaderboard
  };
}

/**
 * 寫入或更新「打地鼠」工作表資料
 * 欄位順序：ID、闖關次數、總分、最高分、第一次通關分數、花了幾次通關、最近遊玩時間
 */
function recordToWhackAMoleSheet(sheet, userId, currentScore, isPassed, timestamp) {
  var data = sheet.getDataRange().getValues();
  var targetRowIndex = -1;

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === userId) {
      targetRowIndex = i + 1; // 1-based row index
      break;
    }
  }

  if (targetRowIndex === -1) {
    var firstPassScoreVal = isPassed ? currentScore : '';
    var attemptsToPassVal = isPassed ? 1 : '';

    var newRow = [
      userId,            // ID
      1,                 // 闖關次數
      currentScore,      // 總分
      currentScore,      // 最高分
      firstPassScoreVal, // 第一次通關分數
      attemptsToPassVal, // 花了幾次通關
      timestamp          // 最近遊玩時間
    ];

    sheet.appendRow(newRow);

    return {
      userId: userId,
      attempts: 1,
      totalScore: currentScore,
      highScore: currentScore,
      firstPassScore: firstPassScoreVal !== '' ? firstPassScoreVal : null,
      attemptsToPass: attemptsToPassVal !== '' ? attemptsToPassVal : null,
      lastPlayedAt: timestamp
    };
  }

  var currentRow = data[targetRowIndex - 1];
  var prevAttempts = parseInt(currentRow[1], 10) || 0;
  var prevTotalScore = parseInt(currentRow[2], 10) || 0;
  var prevHighScore = parseInt(currentRow[3], 10) || 0;
  var prevFirstPassScore = currentRow[4];
  var prevAttemptsToPass = currentRow[5];

  var newAttempts = prevAttempts + 1;
  var newTotalScore = prevTotalScore + currentScore;
  var newHighScore = Math.max(prevHighScore, currentScore);

  var hasPassedBefore = (
    prevFirstPassScore !== '' &&
    prevFirstPassScore !== null &&
    prevFirstPassScore !== undefined
  );

  var finalFirstPassScore = prevFirstPassScore;
  var finalAttemptsToPass = prevAttemptsToPass;

  if (!hasPassedBefore && isPassed) {
    finalFirstPassScore = currentScore;
    finalAttemptsToPass = newAttempts;
  }

  var updatedRow = [
    userId,
    newAttempts,
    newTotalScore,
    newHighScore,
    (finalFirstPassScore !== '' && finalFirstPassScore !== null && finalFirstPassScore !== undefined) ? finalFirstPassScore : '',
    (finalAttemptsToPass !== '' && finalAttemptsToPass !== null && finalAttemptsToPass !== undefined) ? finalAttemptsToPass : '',
    timestamp
  ];

  sheet.getRange(targetRowIndex, 1, 1, 7).setValues([updatedRow]);

  return {
    userId: userId,
    attempts: newAttempts,
    totalScore: newTotalScore,
    highScore: newHighScore,
    firstPassScore: (finalFirstPassScore !== '' && finalFirstPassScore !== null && finalFirstPassScore !== undefined) ? Number(finalFirstPassScore) : null,
    attemptsToPass: (finalAttemptsToPass !== '' && finalAttemptsToPass !== null && finalAttemptsToPass !== undefined) ? Number(finalAttemptsToPass) : null,
    lastPlayedAt: timestamp
  };
}

/**
 * 查詢單一玩家統計資料
 */
function findPlayerStats(sheet, userId) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[0]).trim() === userId) {
      return {
        userId: userId,
        attempts: parseInt(row[1], 10) || 0,
        totalScore: parseInt(row[2], 10) || 0,
        highScore: parseInt(row[3], 10) || 0,
        firstPassScore: row[4] !== '' && row[4] !== null ? Number(row[4]) : null,
        attemptsToPass: row[5] !== '' && row[5] !== null ? Number(row[5]) : null,
        lastPlayedAt: row[6] ? String(row[6]) : ''
      };
    }
  }
  return null;
}

/**
 * 建立 Top N 最高分排行榜
 */
function buildLeaderboard(sheet, limit) {
  var data = sheet.getDataRange().getValues();
  var players = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var id = String(row[0] || '').trim();
    if (!id) continue;

    players.push({
      userId: id,
      attempts: parseInt(row[1], 10) || 0,
      totalScore: parseInt(row[2], 10) || 0,
      highScore: parseInt(row[3], 10) || 0,
      firstPassScore: row[4] !== '' && row[4] !== null ? Number(row[4]) : null,
      attemptsToPass: row[5] !== '' && row[5] !== null ? Number(row[5]) : null,
      lastPlayedAt: row[6] ? String(row[6]) : ''
    });
  }

  players.sort(function(a, b) {
    if (b.highScore !== a.highScore) return b.highScore - a.highScore;
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return a.attempts - b.attempts;
  });

  return players.slice(0, limit);
}

/**
 * 安全取得或建立「打地鼠」工作表（絕不清空既有資料與其他工作表）
 */
function ensureWhackAMoleSheet(spreadsheet, createIfMissing) {
  var sheet = spreadsheet.getSheetByName(SHEET_WHACK_A_MOLE);
  if (!sheet) {
    if (!createIfMissing) return null;
    sheet = spreadsheet.insertSheet(SHEET_WHACK_A_MOLE);
  }

  if (sheet.getLastRow() === 0) {
    var headers = [
      'ID',
      '闖關次數',
      '總分',
      '最高分',
      '第一次通關分數',
      '花了幾次通關',
      '最近遊玩時間'
    ];
    sheet.appendRow(headers);

    var headerRange = sheet.getRange(1, 1, 1, 7);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#4d9a3d');
    headerRange.setFontColor('#ffffff');
    headerRange.setHorizontalAlignment('center');

    sheet.setColumnWidth(1, 140);
    sheet.setColumnWidth(2, 100);
    sheet.setColumnWidth(3, 100);
    sheet.setColumnWidth(4, 100);
    sheet.setColumnWidth(5, 140);
    sheet.setColumnWidth(6, 130);
    sheet.setColumnWidth(7, 180);

    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * 手動執行：安全初始化「打地鼠」工作表
 */
function setupSheets() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  ensureWhackAMoleSheet(spreadsheet, true);
  Logger.log('「' + SHEET_WHACK_A_MOLE + '」工作表已確認並設置完成。');
}

/**
 * 輔助函式：產生 JSON 回應
 */
function sendJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
