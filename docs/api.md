# API empresarial — v0.1

**Base:** mesmo domínio do frontend, prefixo `/api`. Em produção, o backend deve escutar somente em loopback; no HML ele usa `127.0.0.1:8091` e o Apache encaminha `/api/` para esse serviço. O HML usa HTTPS e a autenticação do próprio portal; o catálogo continua público.

| Método | Rota | Autenticação | Estado |
| --- | --- | --- | --- |
| GET | /api/health | pública | funcional |
| GET | /api/ready | pública | depende do PostgreSQL |
| GET | /api/catalog | pública | snapshot sincronizado |
| GET | /api/courses/:kind/:slug | pública | dados institucionais do curso, módulos/docentes publicados e destino oficial de matrícula |
| POST | /api/contact | pública | salva contato com rate limit |
| POST | /api/auth/register | pública | empresa começa pendente |
| POST | /api/auth/login | pública | CNPJ + e-mail + senha; sessão HttpOnly |
| POST | /api/auth/logout | cookie | encerra sessão |
| GET | /api/auth/me | cookie | perfil e empresa |
| GET | /api/companies/me | cookie | empresa ativa |
| GET | /api/companies/me/people | admin/gestor | membros da própria empresa |
| GET | /api/orders | cookie | solicitações/pedidos da empresa |
| GET | /api/seats | cookie | vagas da empresa |
| POST | /api/proposals | admin/gestor/financeiro | solicitação sem cobrança |
| GET | /api/pricing/status | pública | disponibilidade de preços |
| POST | /api/pricing/quote | verificada + perfil autorizado | bloqueada por padrão |
| POST | /api/checkout | perfil autorizado | 503: aguardando Eduzz |
| POST | /api/seats/assign | perfil autorizado | 503: aguardando Área do Aluno |
| POST | /api/companies/lookup | cookie | 503: consulta de CNPJ desativada |
| POST | /api/integrations/eduzz/webhook | pública | 503: nenhum processamento |

**Escritas:** exigem header `Origin` correspondente a `APP_ORIGIN`; backend não tem CORS liberado. Requisições do frontend utilizam `/api` no mesmo domínio. CSRF deve ser submetido a testes de segurança adicionais antes da produção.

**Segurança:** CNPJ é o identificador da empresa, nunca um segredo. O login vincula CNPJ, e-mail confirmado, senha e associação explícita àquela empresa. A checagem matemática do CNPJ não comprova situação cadastral ou representação: registros permanecem pendentes até revisão independente. Senhas novas usam scrypt com custo reforçado e sessões usam cookie HttpOnly, Secure em produção, SameSite=Lax e validade de sete dias. Não incluir dados confidenciais em respostas ou logs.

**Catálogo HML:** o endpoint `/api/catalog` serve o snapshot validado do catálogo oficial no PostgreSQL isolado `vivaion_empresas_hml`. `GET /api/courses/:kind/:slug` combina esse produto com `data/course-details.json`, extraído das páginas públicas oficiais. Quando não há módulos/docentes publicados, a resposta contém listas vazias. `nextStep.url` aponta para a página canônica institucional; não expõe links diretos de pagamento.

## Identidade e recuperação — iteração #2

| Método | Rota | Requisito |
| --- | --- | --- |
| POST | /api/auth/request-verification | Envio genérico de novo link para conta ainda não verificada |
| POST | /api/auth/verify-email | Token de 43 caracteres, 24h, uso único |
| POST | /api/auth/forgot-password | Resposta genérica, sem expor existência da conta |
| POST | /api/auth/reset-password | Token de uso único, 30min, revoga sessões |

A API não registra, devolve em JSON ou imprime em logs tokens de e-mail e recuperação. Tokens são armazenados somente com hash SHA-256. A saída de e-mails é um relay HTTPS configurável (ver `docs/email-relay.md`) e um coletor estritamente de testes quando `NODE_ENV=test`. O HML mantém essas ações fechadas até configurar o relay.

É proibido ativar uma conta por mera digitação do CNPJ. `companies.status` permanece `pending` até a verificação empresarial independente.
