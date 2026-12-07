import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import config from './config';
import { applyHitToState, getDifficultyStage } from './scoring';
import { submitGameResult, fetchLeaderboard, isUsingMock } from './api';
import { soundFX } from './sound';
import {
  NormalMoleSvg,
  GoldenMoleSvg,
  BombSvg,
  MalletSvg,
  Icons,
} from './components/Sprites';
import { LeaderboardModal } from './components/LeaderboardModal';
import './App.css';

const HOLE_COUNT = 9;
const INITIAL_SCORE_STATE = {
  rawScore: 0,
  score: 0,
  combo: 0,
  maxCombo: 0,
  comboBonus: 0,
  normalHits: 0,
  goldenHits: 0,
  bombHits: 0,
};

function createEmptyHoles() {
  return Array.from({ length: HOLE_COUNT }, (_, id) => ({
    id,
    active: false,
    type: 'normal',
    hit: false,
    token: 0,
  }));
}

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'playing' | 'submitting' | 'result'
  const [userId, setUserId] = useState(() => {
    try {
      return localStorage.getItem('whack_a_mole_last_id') || '';
    } catch {
      return '';
    }
  });
  const [idError, setIdError] = useState('');
  const [muted, setMuted] = useState(() => soundFX.isMuted());

  // 遊戲進行中狀態
  const [holes, setHoles] = useState(createEmptyHoles);
  const [hud, setHud] = useState(INITIAL_SCORE_STATE);
  const [timeLeft, setTimeLeft] = useState(config.GAME_DURATION);
  const [stageInfo, setStageInfo] = useState(() =>
    getDifficultyStage(config.GAME_DURATION, config.GAME_DURATION)
  );
  const [floatingPopups, setFloatingPopups] = useState([]);
  const [malletHole, setMalletHole] = useState(null);
  const [boardShake, setBoardShake] = useState(false);

  // 結算與排行榜狀態
  const [result, setResult] = useState(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [isMockMode, setIsMockMode] = useState(() => isUsingMock());

  // 遊戲迴圈與計時 Refs（避免閉包過期）
  const holesRef = useRef(createEmptyHoles());
  const scoreRef = useRef(INITIAL_SCORE_STATE);
  const eventsRef = useRef([]);
  const startTimeRef = useRef(0);
  const gameActiveRef = useRef(false);
  const tokenCounterRef = useRef(0);
  const lastHoleRef = useRef(-1);
  const spawnTimerRef = useRef(null);
  const clockTimerRef = useRef(null);
  const hideTimersRef = useRef({});
  const popupCounterRef = useRef(0);

  const clearAllTimers = useCallback(() => {
    if (spawnTimerRef.current) {
      clearTimeout(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
    if (clockTimerRef.current) {
      clearInterval(clockTimerRef.current);
      clockTimerRef.current = null;
    }
    Object.values(hideTimersRef.current).forEach((t) => clearTimeout(t));
    hideTimersRef.current = {};
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const toggleMute = () => {
    const next = !muted;
    soundFX.setMuted(next);
    setMuted(next);
  };

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    const res = await fetchLeaderboard(10);
    setLeaderboard(res.leaderboard || []);
    setIsMockMode(Boolean(res.isMock));
    setLeaderboardLoading(false);
  }, []);

  const openLeaderboard = () => {
    setLeaderboardOpen(true);
    loadLeaderboard();
  };

  const addFloatingPopup = useCallback((holeId, text, tone, subText = '') => {
    const id = ++popupCounterRef.current;
    setFloatingPopups((prev) => [...prev.slice(-12), { id, holeId, text, tone, subText }]);
    setTimeout(() => {
      setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
    }, 750);
  }, []);

  const finishGame = useCallback(async (activeUserId) => {
    if (!gameActiveRef.current) return;
    gameActiveRef.current = false;
    clearAllTimers();

    const cleared = createEmptyHoles();
    holesRef.current = cleared;
    setHoles(cleared);
    setScreen('submitting');

    const submitted = await submitGameResult(activeUserId, eventsRef.current);
    setResult(submitted);
    if (Array.isArray(submitted.leaderboard)) {
      setLeaderboard(submitted.leaderboard);
    }
    setIsMockMode(Boolean(submitted.isMock));
    setScreen('result');

    if (submitted.passed) {
      soundFX.playPassFanfare();
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#ffcf33', '#67b246', '#f97316', '#38bdf8', '#f472b6'],
      });
    } else {
      soundFX.playFailTone();
    }
  }, [clearAllTimers]);

  const scheduleNextSpawn = useCallback(() => {
    if (!gameActiveRef.current) return;

    const elapsedMs = performance.now() - startTimeRef.current;
    const remainingSec = Math.max(0, config.GAME_DURATION - elapsedMs / 1000);
    const stage = getDifficultyStage(remainingSec, config.GAME_DURATION);

    const activeCount = holesRef.current.filter((h) => h.active).length;
    if (activeCount < stage.maxActive) {
      const candidates = holesRef.current.filter(
        (h) => !h.active && h.id !== lastHoleRef.current
      );
      const pool = candidates.length > 0
        ? candidates
        : holesRef.current.filter((h) => !h.active);

      if (pool.length > 0) {
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        const roll = Math.random();
        let type = 'normal';
        if (roll < stage.bombChance) {
          type = 'bomb';
        } else if (roll < stage.bombChance + stage.goldenChance) {
          type = 'golden';
        }

        const token = ++tokenCounterRef.current;
        lastHoleRef.current = chosen.id;

        const nextHoles = holesRef.current.map((h) =>
          h.id === chosen.id
            ? { id: chosen.id, active: true, type, hit: false, token }
            : h
        );
        holesRef.current = nextHoles;
        setHoles(nextHoles);

        const stayDuration =
          stage.stayMinMs + Math.random() * (stage.stayMaxMs - stage.stayMinMs);

        if (hideTimersRef.current[chosen.id]) {
          clearTimeout(hideTimersRef.current[chosen.id]);
        }

        hideTimersRef.current[chosen.id] = setTimeout(() => {
          if (!gameActiveRef.current) return;
          const current = holesRef.current[chosen.id];
          if (current && current.active && current.token === token && !current.hit) {
            const hidden = holesRef.current.map((h) =>
              h.id === chosen.id ? { ...h, active: false, hit: false } : h
            );
            holesRef.current = hidden;
            setHoles(hidden);
          }
        }, stayDuration);
      }
    }

    const jitter = 0.85 + Math.random() * 0.3;
    spawnTimerRef.current = setTimeout(
      scheduleNextSpawn,
      Math.round(stage.spawnIntervalMs * jitter)
    );
  }, []);

  const startGame = useCallback((trimmedId) => {
    clearAllTimers();
    const cleanId = (trimmedId || userId).trim();
    if (!cleanId) {
      setIdError('請先輸入您的玩家 ID 才能開始遊戲。');
      return;
    }

    setIdError('');
    setUserId(cleanId);
    try {
      localStorage.setItem('whack_a_mole_last_id', cleanId);
    } catch {
      // ignore
    }

    const freshHoles = createEmptyHoles();
    holesRef.current = freshHoles;
    scoreRef.current = INITIAL_SCORE_STATE;
    eventsRef.current = [];
    lastHoleRef.current = -1;
    gameActiveRef.current = true;
    startTimeRef.current = performance.now();

    setHoles(freshHoles);
    setHud(INITIAL_SCORE_STATE);
    setTimeLeft(config.GAME_DURATION);
    setStageInfo(getDifficultyStage(config.GAME_DURATION, config.GAME_DURATION));
    setFloatingPopups([]);
    setResult(null);
    setScreen('playing');

    soundFX.playStart();

    // 倒數計時更新
    clockTimerRef.current = setInterval(() => {
      if (!gameActiveRef.current) return;
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, config.GAME_DURATION - elapsedSec);
      setTimeLeft(remaining);
      setStageInfo(getDifficultyStage(remaining, config.GAME_DURATION));

      if (remaining <= 0) {
        finishGame(cleanId);
      }
    }, 100);

    // 短暫延遲後開始冒出地鼠
    spawnTimerRef.current = setTimeout(scheduleNextSpawn, 350);
  }, [clearAllTimers, finishGame, scheduleNextSpawn, userId]);

  const whackHole = useCallback((holeId) => {
    if (!gameActiveRef.current) return;

    setMalletHole({ id: holeId, key: Date.now() + Math.random() });
    setTimeout(() => {
      setMalletHole((curr) => (curr && curr.id === holeId ? null : curr));
    }, 170);

    const target = holesRef.current[holeId];
    if (!target || !target.active || target.hit) {
      soundFX.playMiss();
      return;
    }

    const hitToken = target.token;
    const hitTimeMs = Math.max(
      0,
      Math.min(config.GAME_DURATION * 1000, Math.round(performance.now() - startTimeRef.current))
    );

    // 標記已擊中並記錄事件
    const marked = holesRef.current.map((h) =>
      h.id === holeId ? { ...h, hit: true } : h
    );
    holesRef.current = marked;
    setHoles(marked);

    eventsRef.current.push({
      type: target.type,
      hole: holeId,
      timeMs: hitTimeMs,
    });

    const nextHud = applyHitToState(scoreRef.current, target.type);
    scoreRef.current = nextHud;
    setHud(nextHud);

    // 音效與視覺回饋
    if (target.type === 'normal') {
      soundFX.playWhackNormal();
      addFloatingPopup(
        holeId,
        '+10',
        'normal',
        nextHud.bonusAwarded > 0 ? `+${nextHud.bonusAwarded} COMBO!` : ''
      );
    } else if (target.type === 'golden') {
      soundFX.playWhackGolden();
      addFloatingPopup(
        holeId,
        '+30',
        'golden',
        nextHud.bonusAwarded > 0 ? `+${nextHud.bonusAwarded} COMBO!` : ''
      );
    } else if (target.type === 'bomb') {
      soundFX.playBombHit();
      addFloatingPopup(holeId, '-20', 'bomb', '連擊歸零');
      setBoardShake(true);
      setTimeout(() => setBoardShake(false), 280);
    }

    if (nextHud.bonusAwarded > 0) {
      soundFX.playComboBonus();
    }

    if (hideTimersRef.current[holeId]) {
      clearTimeout(hideTimersRef.current[holeId]);
    }
    hideTimersRef.current[holeId] = setTimeout(() => {
      const curr = holesRef.current[holeId];
      if (curr && curr.token === hitToken) {
        const reset = holesRef.current.map((h) =>
          h.id === holeId ? { ...h, active: false, hit: false } : h
        );
        holesRef.current = reset;
        setHoles(reset);
      }
    }, 240);
  }, [addFloatingPopup]);

  // 支援鍵盤 1-9 快速敲擊對應洞口
  useEffect(() => {
    if (screen !== 'playing') return;
    const handleKeyDown = (e) => {
      const match = e.code.match(/^(?:Digit|Numpad)([1-9])$/);
      if (match) {
        e.preventDefault();
        whackHole(parseInt(match[1], 10) - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, whackHole]);

  const handleHomeSubmit = (e) => {
    e.preventDefault();
    startGame(userId);
  };

  const progressRatio = Math.min(100, Math.round((hud.score / config.PASS_THRESHOLD) * 100));
  const timeRatio = Math.max(0, Math.min(100, (timeLeft / config.GAME_DURATION) * 100));

  return (
    <div className="app-shell">
      {/* 頂部狀態列 */}
      <header className="topbar">
        <div className="topbar__brand">
          <span className="topbar__dot" />
          <span className="topbar__name">草地打地鼠大作戰</span>
        </div>
        <div className="topbar__actions">
          <button
            type="button"
            className="pill-btn"
            onClick={openLeaderboard}
          >
            <Icons.Trophy size={16} />
            <span>排行榜</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            title={muted ? '開啟音效' : '靜音'}
            aria-label={muted ? '開啟音效' : '靜音'}
          >
            {muted ? <Icons.VolumeOff /> : <Icons.VolumeOn />}
          </button>
        </div>
      </header>

      <main className="main-stage">
        <AnimatePresence mode="wait">
          {/* ================= 首頁 ================= */}
          {screen === 'home' && (
            <motion.section
              key="home"
              className="card home-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
            >
              {isMockMode && (
                <div className="notice-banner">
                  目前為本機模擬模式（紀錄暫存於瀏覽器）。配置 <code>.env</code> 的{' '}
                  <code>GOOGLE_APP_SCRIPT_URL</code> 後即可同步寫入 Google Sheets「打地鼠」工作表。
                </div>
              )}

              <div className="hero-box">
                <div className="hero-illustration">
                  <div className="hero-mole">
                    <NormalMoleSvg />
                  </div>
                  <div className="hero-mallet">
                    <MalletSvg />
                  </div>
                </div>
                <h1 className="hero-title">草地打地鼠大作戰</h1>
                <p className="hero-subtitle">
                  限時 {config.GAME_DURATION} 秒反應挑戰，累計達 {config.PASS_THRESHOLD} 分即可通關！
                </p>
              </div>

              <div className="legend-grid">
                <div className="legend-item legend-normal">
                  <div className="legend-sprite">
                    <NormalMoleSvg />
                  </div>
                  <div className="legend-info">
                    <span className="legend-name">普通地鼠</span>
                    <span className="legend-score is-plus">+10 分</span>
                  </div>
                </div>
                <div className="legend-item legend-golden">
                  <div className="legend-sprite">
                    <GoldenMoleSvg />
                  </div>
                  <div className="legend-info">
                    <span className="legend-name">黃金地鼠</span>
                    <span className="legend-score is-gold">+30 分</span>
                  </div>
                </div>
                <div className="legend-item legend-bomb">
                  <div className="legend-sprite">
                    <BombSvg />
                  </div>
                  <div className="legend-info">
                    <span className="legend-name">炸彈陷阱</span>
                    <span className="legend-score is-minus">-20 分</span>
                  </div>
                </div>
              </div>

              <div className="combo-tip">
                連續擊中不誤觸炸彈可累積 Combo，每達 <strong>5 連擊</strong>額外贈送{' '}
                <strong>+5 分</strong>！桌機亦可使用數字鍵 <strong>1–9</strong> 敲擊。
              </div>

              <form className="id-form" onSubmit={handleHomeSubmit}>
                <label htmlFor="player-id-input" className="id-label">
                  請輸入玩家 ID（將記錄至 Google Sheets）
                </label>
                <div className="id-input-wrap">
                  <span className="id-input-icon">
                    <Icons.User />
                  </span>
                  <input
                    id="player-id-input"
                    type="text"
                    className={`id-input ${idError ? 'has-error' : ''}`}
                    placeholder="例如：A001 或您的暱稱"
                    value={userId}
                    maxLength={64}
                    onChange={(e) => {
                      setUserId(e.target.value);
                      if (idError) setIdError('');
                    }}
                    autoComplete="off"
                  />
                </div>
                {idError && <p className="error-text">{idError}</p>}

                <button type="submit" className="primary-btn start-btn">
                  <Icons.Play />
                  <span>開始闖關</span>
                </button>
              </form>
            </motion.section>
          )}

          {/* ================= 遊戲中 ================= */}
          {screen === 'playing' && (
            <motion.section
              key="playing"
              className="play-stage"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="hud-grid">
                <div className="hud-pill">
                  <span className="hud-label">玩家 ID</span>
                  <strong className="hud-value hud-id">{userId}</strong>
                </div>
                <div className="hud-pill hud-score-pill">
                  <span className="hud-label">目前分數（目標 {config.PASS_THRESHOLD}）</span>
                  <div className="hud-score-row">
                    <strong className="hud-value hud-score">{hud.score}</strong>
                    <span className={`stage-chip stage-${stageInfo.key}`}>
                      {stageInfo.label}
                    </span>
                  </div>
                  <div className="mini-progress">
                    <div
                      className={`mini-progress-fill ${hud.score >= config.PASS_THRESHOLD ? 'is-passed' : ''}`}
                      style={{ width: `${progressRatio}%` }}
                    />
                  </div>
                </div>
                <div className="hud-pill hud-combo-pill">
                  <span className="hud-label">連擊 Combo</span>
                  <strong className={`hud-value ${hud.combo >= 5 ? 'is-hot' : ''}`}>
                    {hud.combo} 連擊
                  </strong>
                </div>
              </div>

              {/* 倒數計時條 */}
              <div className="timer-wrap">
                <div className="timer-header">
                  <span>剩餘時間</span>
                  <strong className={timeLeft <= 10 ? 'timer-urgent' : ''}>
                    {Math.ceil(timeLeft)} 秒
                  </strong>
                </div>
                <div className="timer-track">
                  <div
                    className={`timer-fill ${timeLeft <= 10 ? 'is-urgent' : ''}`}
                    style={{ width: `${timeRatio}%` }}
                  />
                </div>
              </div>

              {/* 3x3 草地九宮格 */}
              <div className={`meadow-board ${boardShake ? 'is-shaking' : ''}`}>
                {holes.map((hole, idx) => {
                  const popupsHere = floatingPopups.filter((p) => p.holeId === idx);
                  const isWhacking = malletHole && malletHole.id === idx;

                  return (
                    <div
                      key={hole.id}
                      className="mole-cell"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        whackHole(idx);
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`洞口 ${idx + 1}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          whackHole(idx);
                        }
                      }}
                    >
                      <span className="hole-key-hint">{idx + 1}</span>
                      <div className="hole-pit" />

                      <div className="hole-mask">
                        <AnimatePresence>
                          {hole.active && (
                            <motion.div
                              key={hole.token}
                              className={`mole-actor ${hole.hit ? 'is-hit' : ''}`}
                              initial={{ y: '105%' }}
                              animate={{ y: hole.hit ? '18%' : '4%' }}
                              exit={{ y: '108%' }}
                              transition={{
                                type: 'spring',
                                stiffness: 460,
                                damping: 28,
                              }}
                            >
                              {hole.type === 'normal' && <NormalMoleSvg hit={hole.hit} />}
                              {hole.type === 'golden' && <GoldenMoleSvg hit={hole.hit} />}
                              {hole.type === 'bomb' && <BombSvg hit={hole.hit} />}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="hole-front-rim" />

                      {/* 木槌敲擊動畫 */}
                      {isWhacking && (
                        <motion.div
                          key={malletHole.key}
                          className="mallet-hit-overlay"
                          initial={{ rotate: 32, scale: 0.9, opacity: 0.95 }}
                          animate={{ rotate: -26, scale: 1.05, opacity: 1 }}
                          transition={{ duration: 0.12 }}
                        >
                          <MalletSvg />
                        </motion.div>
                      )}

                      {/* 浮動加減分提示 */}
                      {popupsHere.map((p) => (
                        <div key={p.id} className={`float-score tone-${p.tone}`}>
                          <span>{p.text}</span>
                          {p.subText && <small>{p.subText}</small>}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* ================= 送出結算中 ================= */}
          {screen === 'submitting' && (
            <motion.section
              key="submitting"
              className="card status-card"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="spinner" />
              <h2 className="status-title">正在結算成績並寫入 Google Sheets</h2>
              <p className="status-desc">
                系統正將本局擊中明細傳送至 Google Apps Script 進行計分與紀錄保存，請稍候...
              </p>
            </motion.section>
          )}

          {/* ================= 結算頁面 ================= */}
          {screen === 'result' && result && (
            <motion.section
              key="result"
              className="card result-card"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {result.fallbackReason && (
                <div className="notice-banner is-warn">
                  無法連線至 Google Apps Script（{result.fallbackReason}），本局成績已暫存於本機模擬紀錄。
                </div>
              )}

              <div className={`result-banner ${result.passed ? 'is-pass' : 'is-fail'}`}>
                <span className="result-badge">
                  {result.passed ? '挑戰成功・順利通關' : '差一點點・再接再厲'}
                </span>
                <div className="result-score-big">{result.score} 分</div>
                <p className="result-threshold">
                  通關標準：{result.passThreshold} 分（本局由{' '}
                  {result.isMock ? '本機模擬引擎' : 'Google Apps Script'} 核計）
                </p>
              </div>

              {/* 本局明細 */}
              <div className="result-section">
                <h3 className="section-heading">本局擊中明細</h3>
                <div className="breakdown-grid">
                  <div className="stat-box">
                    <span className="stat-label">普通地鼠 (+10)</span>
                    <strong className="stat-val">{result.breakdown?.normalHits ?? 0} 隻</strong>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">黃金地鼠 (+30)</span>
                    <strong className="stat-val is-gold">{result.breakdown?.goldenHits ?? 0} 隻</strong>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">誤觸炸彈 (-20)</span>
                    <strong className="stat-val is-danger">{result.breakdown?.bombHits ?? 0} 顆</strong>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">最高連擊 / 加成</span>
                    <strong className="stat-val">
                      {result.breakdown?.maxCombo ?? 0} 連擊 (+{result.breakdown?.comboBonus ?? 0})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Google Sheets 累計戰績 */}
              {result.stats && (
                <div className="result-section">
                  <h3 className="section-heading">
                    玩家「{userId}」累計戰績（Google Sheets「打地鼠」紀錄）
                  </h3>
                  <div className="breakdown-grid">
                    <div className="stat-box">
                      <span className="stat-label">闖關次數</span>
                      <strong className="stat-val">{result.stats.attempts} 次</strong>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">累計總分</span>
                      <strong className="stat-val">{result.stats.totalScore} 分</strong>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">歷史最高分</span>
                      <strong className="stat-val is-green">{result.stats.highScore} 分</strong>
                    </div>
                    <div className="stat-box">
                      <span className="stat-label">第一次通關（已鎖定）</span>
                      <strong className="stat-val">
                        {result.stats.firstPassScore !== null && result.stats.firstPassScore !== undefined
                          ? `${result.stats.firstPassScore} 分（第 ${result.stats.attemptsToPass} 次）`
                          : '尚未通關'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              <div className="result-actions">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => startGame(userId)}
                >
                  <Icons.Refresh />
                  <span>再玩一局</span>
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={openLeaderboard}
                >
                  <Icons.Trophy size={18} />
                  <span>Top 10 排行榜</span>
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => setScreen('home')}
                >
                  更換玩家 ID
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <LeaderboardModal
        isOpen={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        leaderboard={leaderboard}
        loading={leaderboardLoading}
        currentUserId={userId.trim()}
        onRefresh={loadLeaderboard}
        isMock={isMockMode}
      />
    </div>
  );
}
