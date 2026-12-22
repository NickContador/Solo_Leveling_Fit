/**
 * Sincronização em nuvem OPCIONAL (local-first).
 * - Sem configuração: funciona 100% local (localStorage por escopo + backup JSON).
 * - Com Firebase/Supabase configurado: sincronizar por uid (nunca por chave global).
 *
 * Este módulo é um ponto de integração; não importa SDKs para não quebrar o modo offline.
 */

export type CloudStatus = 'disabled' | 'ready' | 'error';

export interface CloudSyncAdapter {
  status: CloudStatus;
  pull: (uid: string) => Promise<unknown | null>;
  push: (uid: string, payload: unknown) => Promise<void>;
}

const hasFirebaseEnv = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

export const cloudSync: CloudSyncAdapter = {
  status: hasFirebaseEnv ? 'ready' : 'disabled',
  async pull(_uid: string) {
    // Integração real: buscar usuarios/{uid} no Firestore/Supabase quando SDK estiver configurado.
    return null;
  },
  async push(_uid: string, _payload: unknown) {
    // Integração real: gravar usuarios/{uid} com merge + validação por uid.
  },
};

export function isCloudSyncEnabled() {
  return cloudSync.status === 'ready';
}
