import type { Mission } from '../gamification/types';

interface Props {
  mission: Mission;
  onAction?: () => void;
  actionLabel?: string;
}

export const MissionCard = ({ mission, onAction, actionLabel }: Props) => {
  const progressPercent = Math.min((mission.progress / mission.target) * 100, 100);

  return (
    <div className={`mission-item ${mission.completed ? 'completed' : ''}`}>
      <div className="mission-item-header">
        <span className="mission-type">{mission.type === 'daily' ? '☀️ Diária' : '📅 Semanal'}</span>
        <span className="mission-reward">+{mission.rewardXP} XP</span>
      </div>
      <h4>{mission.title}</h4>
      <p className="mission-desc">{mission.description}</p>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="mission-item-footer">
        <span className="progress-text">{mission.progress} / {mission.target}</span>
        {mission.completed ? (
          <span className="completed-badge">✅ Concluída</span>
        ) : onAction ? (
          <button className="mini-action" onClick={onAction}>{actionLabel ?? 'Concluir'}</button>
        ) : null}
      </div>
    </div>
  );
};
