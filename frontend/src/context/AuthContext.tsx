import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { auth, googleProvider } from '../services/firebase';
import { signInWithPopup, signOut, User, onAuthStateChanged } from 'firebase/auth';

interface AuthContextType {
  usuario: User | null;
  carregando: boolean;
  erroAuth: string | null;
  limparErroAuth: () => void;
  loginGoogle: () => Promise<boolean>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function traduzirErroAuth(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as any).code) : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Login cancelado antes da conclusão. Você continua salvo no modo local.';
  }
  if (code === 'auth/popup-blocked') {
    return 'O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Sem conexão no momento. Seus treinos continuam salvos localmente.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domínio não autorizado no Firebase Authentication.';
  }
  return 'Não foi possível concluir o login com o Google. O modo local continua ativo.';
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroAuth, setErroAuth] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      setUsuario(user);
      setCarregando(false);
    });
    return unsubscribe;
  }, []);

  const limparErroAuth = () => setErroAuth(null);

  const loginGoogle = async (): Promise<boolean> => {
    setErroAuth(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      console.error('Erro no login com Google:', err);
      setErroAuth(traduzirErroAuth(err));
      return false;
    }
  };

  const sair = async () => {
    setErroAuth(null);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Erro ao sair:', err);
      setErroAuth('Erro ao desconectar a conta Google.');
    }
  };

  return (
    <AuthContext.Provider value={{ usuario, carregando, erroAuth, limparErroAuth, loginGoogle, sair }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return contexto;
};
