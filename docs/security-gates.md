# Gates antes de uso comercial ou publicação em produção

- [ ] Revisar dependências e fixar `package-lock.json` gerado em ambiente confiável.
- [ ] Executar CI e testes locais com PostgreSQL de desenvolvimento.
- [ ] Testes de isolamento entre no mínimo duas empresas e papéis.
- [x] Verificação de e-mail antes de concessão de sessão operacional (envio depende do relay).
- [x] Recuperação segura de senha com token de uso único; MFA ainda pendente.
- [ ] Revisão da UX de consentimento, aviso de privacidade e retenção (LGPD).
- [ ] Integração cadastral CNPJ + comprovação de representação + fluxo administrativo de aprovação.
- [ ] Habilitar log estruturado de auditoria, alertas e monitoramento.
- [x] Validar CNPJ alfanumérico, incluindo exemplo oficial da Receita Federal.
- [ ] Validar ambiente de checkout Eduzz, produtos, quantidades, valores e emissão fiscal.
- [ ] Implementar verificação assinada de webhooks + processamento idempotente + reconciliação.
- [ ] Comprovar que eventos Meta Purchase não duplicam o rastreamento existente em vivaion.com.br.
- [ ] Homologar concessão/revogação de vagas na Área do Aluno por API autorizada; não acessar tabelas diretamente.
- [ ] Definir catálogo em produção, frequência de sincronização e alertas de stale feed.
- [ ] Análise de segurança HTTP (cookies, CSP, CSRF, XSS, rate limit, proteção de credenciais).
- [ ] Habilitar backups, restauração testada, rollback e controle de acesso operacional.
- [ ] Aprovar ambiente de produção, DNS, SSL e acessos antes do deploy.

Flags padrão: `CORPORATE_PRICING_ENABLED=false` e `PUBLIC_SITE_LIVE=false`.

O simples cadastro de empresa não habilita preços, benefícios, matrícula ou checkout. Não há integração real com Eduzz ou Área do Aluno neste commit.

## Identidade por e-mail (iteracao #2)

- [x] Fluxo de confirmacao de e-mail com token hash SHA-256, expiracao e uso unico.
- [x] Bloqueio de sessao para contas sem e-mail confirmado.
- [x] Redefinicao de senha com revogacao de sessoes.
- [x] Login escopado por CNPJ + e-mail + senha, com seleção explícita do vínculo empresarial.
- [x] Scrypt reforçado para novas senhas e atualização transparente do hash antigo no login.
- [x] Limite de tentativas de login por IP; sessão em cookie HttpOnly/Secure/SameSite.
- [x] Restrições SQL cruzadas entre empresa, pedido, vagas e colaborador.
- [ ] Provedor de envio de e-mail validado, reputacao de dominio (SPF/DKIM/DMARC) e tratamento de falhas. As variáveis de relay do HML estão vazias; cadastro e recuperação seguem fechados.
- [ ] Verificacao humana da representacao legal do CNPJ e do direito de administrar a empresa.
- [ ] MFA, monitoramento de tentativas distribuidas e fluxo de revogacao administrativa.
