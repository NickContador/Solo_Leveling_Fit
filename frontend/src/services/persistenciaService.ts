const CHAVE_LOCAL = 'solo_legends_jogador_v3';

export const salvarLocal = (dados: any) => {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify({
      ...dados,
      ultimaAtualizacao: new Date().toISOString()
    }));
  } catch {
    // local storage error guard
  }
};

export const carregarLocal = (): any | null => {
  try {
    const salvo = localStorage.getItem(CHAVE_LOCAL);
    if (!salvo) return null;
    return JSON.parse(salvo);
  } catch {
    return null;
  }
};
