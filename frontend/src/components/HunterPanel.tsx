import { useGamificationStore } from '../gamification/store';
import { getRankForLevel, xpForNextLevel } from '../gamification/constants';

export const HunterPanel = () => {
  const { stats } = useGamificationStore();
  const rankInfo = getRankForLevel(stats.level);
  const next = xpForNextLevel(stats.level);
  const xpPercent = Math.min((stats.xp / next) * 100, 100);

  return (
    <div className="hunter-panel">
      <div className="rank-header" style={{ borderColor: rankInfo.color, background: `linear-gradient(135deg, ${rankInfo.gradient[0]}33, ${rankInfo.gradient[1]}11)` }}>
        <div className="rank-top">
          <span className="rank-badge" style={{ color: rankInfo.color }}>RANK {rankInfo.rank}</span>
          <span className="rank-title">{rankInfo.title}</span>
        </div>
        <h3 className="level-display">Nível {stats.level}</h3>
        <div className="xp-bar-container">
          <div className="xp-label">
            <span>XP</span>
            <span>{stats.xp} / {next}</span>
          </div>
          <div className="xp-bar">
            <div className="xp-fill" style={{ width: `${xpPercent}%`, backgroundColor: rankInfo.color }} />
          </div>
        </div>
      </div>

      <div className="attributes-grid">
        {[
          { key: 'strength', label: 'Força', icon: '💪', color: '#EF4444' },
          { key: 'endurance', label: 'Resistência', icon: '❤️', color: '#3B82F6' },
          { key: 'speed', label: 'Velocidade', icon: '⚡', color: '#EAB308' },
          { key: 'discipline', label: 'Disciplina', icon: '🎯', color: '#A855F7' },
          { key: 'vitality', label: 'Vitalidade', icon: '✨', color: '#22C55E' },
        ].map(attr => (
          <div key={attr.key} className="attribute-card">
            <span className="attr-icon">{attr.icon}</span>
            <span className="attr-label">{attr.label}</span>
            <span className="attr-value" style={{ color: attr.color }}>
              {stats[attr.key as keyof typeof stats] as number}
            </span>
          </div>
        ))}
      </div>

      <div className="stats-footer">
        <div>🏋️ {stats.totalWorkouts} treinos</div>
        <div>🔥 {stats.streak} dias (melhor: {stats.bestStreak})</div>
        <div>📊 {stats.totalXP} XP total</div>
      </div>
    </div>
  );
};
