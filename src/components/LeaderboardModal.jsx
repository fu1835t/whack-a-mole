import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from './Sprites';

export function LeaderboardModal({
  isOpen,
  onClose,
  leaderboard,
  loading,
  currentUserId,
  onRefresh,
  isMock,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-card"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 18 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-wrap">
                <span className="modal-trophy-icon">
                  <Icons.Trophy size={24} />
                </span>
                <div>
                  <h2 className="modal-title">草地英雄榜 Top 10</h2>
                  <p className="modal-subtitle">
                    {isMock ? '目前顯示本機模擬紀錄' : '即時同步自 Google Sheets「打地鼠」工作表'}
                  </p>
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={onRefresh}
                  disabled={loading}
                  title="重新整理排行榜"
                >
                  <Icons.Refresh />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={onClose}
                  title="關閉視窗"
                >
                  <Icons.Close />
                </button>
              </div>
            </div>

            <div className="modal-body">
              {loading ? (
                <div className="leaderboard-empty">正在載入排行榜資料...</div>
              ) : leaderboard.length === 0 ? (
                <div className="leaderboard-empty">
                  目前尚無任何遊玩紀錄，快成為第一位挑戰者吧！
                </div>
              ) : (
                <div className="leaderboard-table-wrap">
                  <table className="leaderboard-table">
                    <thead>
                      <tr>
                        <th>名次</th>
                        <th>玩家 ID</th>
                        <th>最高分</th>
                        <th>總分</th>
                        <th>次數</th>
                        <th>首通</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, idx) => {
                        const isMe = currentUserId && row.userId === currentUserId;
                        return (
                          <tr key={`${row.userId}-${idx}`} className={isMe ? 'is-me' : ''}>
                            <td>
                              <span className={`rank-badge rank-${idx < 3 ? idx + 1 : 'other'}`}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="td-id">
                              {row.userId}
                              {isMe && <span className="me-tag">你</span>}
                            </td>
                            <td className="td-highlight">{row.highScore}</td>
                            <td>{row.totalScore}</td>
                            <td>{row.attempts}</td>
                            <td>
                              {row.firstPassScore !== null && row.firstPassScore !== undefined
                                ? `${row.firstPassScore} 分`
                                : '未通關'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
