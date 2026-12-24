import { useJogador } from '../context/JogadorContext';

export interface AudioFeedbackHook {
  isMuted: boolean;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  playLevelUpSound: () => void;
  playSetCompleteSound: () => void;
  playShadowQuestVictorySound: () => void;
  playChallengeSuccessSound: () => void;
  playHackerAccessSound: () => void;
  playXPGainSound: () => void;
}

/**
 * Hook wrapping the Web Audio API game audio manager stored in JogadorContext
 * for epic RPG 'level up', set completion, Shadow Quest victory, and 'hacker access' feedback.
 */
export function useAudioFeedback(): AudioFeedbackHook {
  const { audioManager } = useJogador();

  return {
    isMuted: audioManager.isMuted,
    toggleMute: audioManager.toggleMute,
    setMuted: audioManager.setMuted,
    playLevelUpSound: audioManager.playLevelUp,
    playSetCompleteSound: audioManager.playSetComplete,
    playShadowQuestVictorySound: audioManager.playShadowQuestVictory,
    playChallengeSuccessSound: audioManager.playChallengeSuccess,
    playHackerAccessSound: audioManager.playHackerAccess,
    playXPGainSound: audioManager.playXPGain,
  };
}
