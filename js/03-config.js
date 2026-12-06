/* =====================================================================
   CONFIGURAÇÃO DO SUPABASE
   ===================================================================== */
window.PORTAL_CONFIG = {
    SUPABASE_URL: 'https://prvexsajrjbrczfsmfht.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_ABUzttXlbjqUc1tPNhJhAg_E32-8Tgw',   /* chave "anon public" */
    EMAIL_DOMAIN: 'agentes.suportelua.app',        /* domínio técnico do e-mail "BP@domínio" */
    EXIGIR_LOGIN: false,                           /* true = o portal só abre depois do login */
    DIAS_ALERTA_SENHA: 20,                         /* avisa que as senhas salvas podem estar desatualizadas */
    ROBO: { IA_FUNCAO: 'bright-service' }          /* nome da função da IA no Supabase (Edge Functions) */
};
