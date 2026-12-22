# Elysia with Bun runtime

## Getting Started
To get started with this template, simply paste this command into your terminal:
```bash
bun create elysia ./elysia-example
```

## Development
To start the development server run:
```bash
bun run dev
```

Open http://localhost:3001/health to verify the backend is running.

## Deploy com Docker

O `Dockerfile` instala somente as dependências de produção com o `bun.lock` e executa o backend na imagem `oven/bun:1.4.4-distroless`, com usuário sem privilégios de root. O contexto do build é o diretório da API.

Para construir a imagem localmente a partir da raiz do monorepo:

```bash
docker build -t fichas-rpg-api:local apps/api
docker run --rm -p 3001:3001 --env-file apps/api/.env -e NODE_ENV=production fichas-rpg-api:local
```

Se o repositório conectado ao serviço contiver apenas o backend, use o próprio diretório raiz como contexto. O container escuta na porta `3001` e possui um healthcheck em `/health` implementado com o Bun.

| Configuração | Coolify | Dokploy |
| --- | --- | --- |
| Estratégia | Dockerfile | Dockerfile |
| Contexto no monorepo | Base Directory: `/apps/api` | Docker Context Path: `./apps/api` |
| Dockerfile no monorepo | `/Dockerfile` (relativo à base) | `apps/api/Dockerfile` |
| Contexto em repositório exclusivo da API | `/` | `.` |
| Dockerfile em repositório exclusivo da API | `/Dockerfile` | `Dockerfile` |
| Porta interna | `3001` | `3001` |

No Coolify, mantenha o healthcheck definido no Dockerfile. Se o healthcheck do painel estiver habilitado, desabilite-o para usar o healthcheck da imagem. A imagem distroless não possui `curl`, `wget` ou shell.

Configure as variáveis de ambiente **em runtime**, no painel do serviço:

- `NODE_ENV=production` e `PORT=3001` (já definidos pela imagem).
- `CORS_ORIGINS=https://seu-frontend.vercel.app` (origem HTTPS real do frontend; separadas por vírgula para múltiplas origens).
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` e `PASSWORD_RECOVERY_SECRET` para recuperar senhas por OTP.

O `.dockerignore` exclui arquivos `.env`, chaves, testes, dependências locais e arquivos desnecessários. O Firebase deve receber a chave privada pelas variáveis do serviço, que podem usar quebras de linha reais ou `\n`. O segredo de recuperação precisa ser o mesmo entre os containers da API. No deploy do frontend, configure `VITE_API_URL` como a URL HTTPS pública do backend.

Depois de alterar dependências da API, atualize o lockfile executando `bun install --lockfile-only` no diretório `apps/api` e versione o `bun.lock` junto com o `package.json`.

## Autenticação

Habilite os provedores Email/Senha e Google no Firebase Authentication e configure o Firestore no mesmo projeto. As coleções `users` e `usernames` são internas à API. As regras do Firestore devem impedir leitura e escrita direta dessas coleções pelo cliente, em especial dos dados de nascimento.

O cliente utilizará o SDK do Firebase para criar a conta e entrar com email/senha (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`) ou Google (`signInWithPopup` com `GoogleAuthProvider`). Após autenticar, deverá obter o ID token (`getIdToken`) e enviá-lo no cabeçalho `Authorization: Bearer <token>` das requisições. O Firebase administra senhas, renovação dos tokens e autenticação das credenciais. O backend verifica a assinatura, validade e revogação do ID token.

| Método | Rota | Resultado |
| --- | --- | --- |
| GET | `/auth/session` | Identidade autenticada, perfil e indicação de necessidade de onboarding |
| POST | `/auth/onboarding` | Conclui o cadastro e reserva o username atomicamente |
| PATCH | `/auth/profile/pronouns` | Altera ou remove a preferência de pronomes da própria conta |

Ambas as opções de entrada usam o mesmo onboarding. Após iniciar sessão, `onboardingRequired: true` indica que o cadastro precisa ser concluído. O campo `identity.suggestedDisplayName` pode ser usado como sugestão editável para quem entrar com Google.

Corpo do `POST /auth/onboarding`:

```json
{
  "displayName": "Alex",
  "username": "alex_rpg",
  "birthDate": "2000-05-18",
  "pronouns": "elu/delu"
}
```

O `displayName` aceita nomes Unicode de até 100 caracteres. O `username` é normalizado para minúsculas e aceita de 3 a 32 caracteres entre `a-z`, `0-9` e `_`, sem `@`. A data é armazenada no formato ISO `AAAA-MM-DD` e não pode estar no futuro. Nesta etapa não há restrição de idade mínima. Email, UID e provedor são obtidos do token verificado.

O campo opcional `pronouns` representa uma preferência de tratamento. Os valores aceitos são `ele/dele`, `ela/dela`, `elu/delu`, `qualquer` e `null` (prefere não informar). A interface deverá oferecer a escolha de maneira facultativa e explicar sua finalidade. A preferência é retornada apenas à própria conta nas rotas autenticadas atuais. Para alterá-la, envie `{"pronouns":"ela/dela"}` ao `PATCH /auth/profile/pronouns`. Para removê-la, envie `{"pronouns":null}`. Perfis antigos sem o campo são retornados com `pronouns: null`.

Uma criação bem-sucedida responde com HTTP 201. Repetir o mesmo cadastro retorna 200. Uma sessão inválida retorna 401, provedor não aceito retorna 403, dados inválidos retornam 400 e username em uso ou cadastro já concluído com outros dados retornam 409. Se o cadastro falhar, a mesma conta Firebase pode retomar o onboarding na próxima sessão.

## Testes

Execute `bun test` dentro de `apps/api`. Os testes exercitam as rotas do Elysia e a lógica de autenticação e onboarding com implementações simuladas do Firebase Auth e Firestore, sem utilizar credenciais ou alterar dados reais.

## Listagem de mesas

`GET /mesas` exige token e cadastro concluído. Retorna `{ mesas, nextCursor }`, com `role` (`master` ou `player`) e `systemName` em cada mesa. Por padrão, a resposta inclui os dois papéis e até 20 mesas.

| Parâmetro | Valores |
| --- | --- |
| `role` | `all`, `master` ou `player` |
| `system` | Nome exato do sistema configurado na mesa |
| `visibility` | `public` ou `private` |
| `usesAi`, `adultsOnly`, `recruitmentOpen` | `true` ou `false` |
| `limit` | De 1 a 50 |
| `cursor` | `nextCursor` da página anterior com os mesmos filtros |

Exemplo `GET /mesas?role=master&system=Ordem+Paranormal&visibility=private&usesAi=false`.

A coleção `mesas` é interna à API e deve ficar protegida contra leitura e escrita direta pelo cliente. A listagem identifica jogadores pelo campo interno `playerUids`, que contém os UIDs dos participantes ativos. Mesas exclusivas para adultos só aparecem para jogadores cuja data declarada indique 18 anos completos.

### Preset D&D 2024

| Método e rota | Resultado |
| --- | --- |
| `GET /sistemas?scope=presets` | Catálogo de presets, com nome, edição, revisão, fonte e `coverImageUrl`. |
| `GET /sistemas/dnd-2024` | Modelo modular e dados de referência com 12 classes, 18 perícias, 4 antecedentes e 9 espécies. |
| `GET /sistemas/dnd-2024/cover` | Capa WebP do preset após autenticação. |

Para usar o preset, envie `presetId: "dnd-2024"` no corpo normal de `POST /mesas`. A API copia a estrutura para a mesa e grava a origem em `system.baseSystems`. Para editar antes de criar, envie também `system` com a estrutura já adaptada. A rota continua aceitando um `system` próprio sem `presetId`. O preset tem capa própria, e a mesa pode receber outra pelo formulário multipart.

O modelo inclui seleções com IDs estáveis, linhas que agrupam campos de uma mesma seção, contadores com máximo fixo ou associado a um campo e seções repetíveis. A API entrega a estrutura para preenchimento manual. A persistência de fichas preenchidas e os cálculos automáticos entram em etapas posteriores.

Com as variáveis de R2 configuradas, publique a capa a partir de `apps/api` com `bun run src/modules/sistemas/publish-cover.ts`. O objeto usa a chave `sistemas/presets/dnd-2024/v1/cover.webp`. A API serve a cópia empacotada se o R2 estiver desconfigurado ou se o objeto ainda estiver ausente.

O preset adapta dados de referência do [System Reference Document 5.2.1](https://www.dndbeyond.com/srd), da Wizards of the Coast LLC, sob a licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode). A imagem veio do arquivo fornecido no projeto.

### Criação com imagem de capa

`POST /mesas` aceita o JSON da mesa ou um formulário `multipart/form-data` com os campos abaixo.

| Campo | Valor |
| --- | --- |
| `mesa` | O JSON da mesa serializado como texto |
| `coverImage` | Arquivo opcional JPEG, PNG ou WebP de até 5 MiB |

Com imagem, a API envia o arquivo ao Cloudflare R2 antes de gravar a mesa e salva `coverImageUrl` no documento do Firestore. A resposta `201` inclui esse campo com o caminho `/mesas/<id>/cover`. Sem imagem, o campo é `null`. Para exibir a imagem, resolva o caminho com a base da API e carregue-o via `GET` com o mesmo token de autenticação. O mestre e os jogadores com vínculo ativo e idade elegível têm acesso.

Configure um bucket R2 privado e as variáveis de ambiente abaixo no backend. A credencial deve ter permissão de leitura e escrita de objetos no bucket. Sem configuração do R2, é possível criar mesas sem capa.

```dotenv
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_BUCKET=<nome-do-bucket>
R2_ACCESS_KEY_ID=<access-key-id>
R2_SECRET_ACCESS_KEY=<secret-access-key>
```

### Recrutamento e convites

As rotas exigem conta autenticada com cadastro concluído. O mestre gerencia os vínculos da própria mesa. A aprovação de um pedido ou o aceite de um convite por `@` libera o acesso à mesa, respeitando a elegibilidade etária.

| Método e rota | Comportamento |
| --- | --- |
| `GET /mesas/publicas` | Lista anúncios públicos com inscrições abertas. Aceita `limit` e `cursor`. |
| `POST /mesas/:id/solicitacoes` | Envia um pedido de entrada em uma mesa pública. |
| `GET /mesas/:id/solicitacoes` | Lista pedidos pendentes da mesa com origem `public` ou `link`. Aceita `limit` e `cursor`. |
| `PATCH /mesas/:id/solicitacoes/:uid` | Decide um pedido com `{"decision":"approve"}` ou `{"decision":"reject"}`. |
| `POST /mesas/:id/convites` | Envia um convite com `{"username":"@nome"}`. |
| `GET /mesas/:id/convites` | Lista convites pendentes para o mestre. Aceita `limit` e `cursor`. |
| `GET /mesas/:id/convites/me` | Mostra ao destinatário o convite, os avisos e o resumo da mesa. |
| `PATCH /mesas/:id/convites/me` | Responde ao convite com `{"decision":"accept"}` ou `{"decision":"decline"}`. |
| `DELETE /mesas/:id/convites/:uid` | Cancela um convite pendente. |
| `POST /mesas/:id/link-convite` | Gera ou troca o link de uma mesa privada e retorna `{ url }`. |
| `GET /mesas/:id/link-convite` | Consulta o link ativo ou retorna `{ url: null }`. |
| `DELETE /mesas/:id/link-convite` | Revoga o link. Os pedidos já enviados permanecem na fila. |
| `GET /mesas/convites/:token` | Consulta o resumo e os avisos de uma mesa privada pelo link. |
| `POST /mesas/convites/:token/solicitacoes` | Gera um pedido de entrada pelo link. |

O campo `url` indica a rota autenticada de prévia na API. O frontend pode usar o token na sua página de convite e consultar essa rota antes de enviar a solicitação. A visibilidade pública revoga o link privado. O aceite de um convite ou a aprovação de um pedido encerra qualquer outra entrada pendente da mesma conta naquela mesa.

### Notificações

`GET /notifications` retorna `{ notifications, nextCursor }` para a conta autenticada, em ordem decrescente de criação. Aceita `limit` e `cursor`. `PATCH /notifications/:id/read` marca a notificação como lida e retorna o registro atualizado.

A coleção interna `notifications` guarda `type`, `actorUid`, `actorUsername`, `recipientUid`, `mesaId`, `mesaName`, `createdAt` e `readAt`. Cada evento de convite ou pedido é gravado na mesma transação da mudança que o gerou. O cliente deve usar a API também para as notificações e evitar acesso direto a elas e às subcoleções `invites` e `joinRequests`.

## Recuperação de senha com OTP

A recuperação de contas com senha é realizada pela API. O Firebase Admin atualiza a senha somente depois da validação de um OTP e de uma autorização de redefinição de uso único. Contas que usam exclusivamente o Google continuam entrando pelo Google.

Configure no `.env` da API:

```dotenv
RESEND_API_KEY=<chave de envio do Resend>
RESEND_FROM_EMAIL="Fichas RPG <contato@seu-dominio.com>"
PASSWORD_RECOVERY_SECRET=<segredo aleatório de pelo menos 32 caracteres>
```

Use um domínio verificado no Resend. Para desenvolvimento, `Fichas RPG <onboarding@resend.dev>` pode enviar apenas ao email da própria conta Resend. A chave e o segredo devem permanecer exclusivamente no backend. Gere o segredo uma única vez por ambiente com um gerador criptográfico e mantenha o mesmo valor entre as instâncias da API. Se houver alteração nas variáveis, reinicie o processo do backend.

| Método | Rota | Corpo da requisição | Resposta |
| --- | --- | --- | --- |
| POST | `/auth/password-recovery/request` | `{ email }` | HTTP 202 com `requestId`, `expiresIn` e `resendAfter` |
| POST | `/auth/password-recovery/verify` | `{ email, requestId, code }` | `resetToken` e `expiresIn` |
| POST | `/auth/password-recovery/reset` | `{ email, requestId, resetToken, password }` | `{ success: true }` |

O OTP de seis dígitos expira em 10 minutos e admite até cinco tentativas. Cada email pode solicitar um código por minuto, com limite de cinco pedidos por hora. Há também limites persistentes por endereço IP obtido do servidor. Após a validação, a autorização para redefinir a senha expira em cinco minutos e é consumida atomicamente antes da atualização no Firebase. Um novo código é necessário depois de uma falha da atualização.

As coleções internas `passwordRecoveryChallenges` e `passwordRecoveryRateLimits` devem estar protegidas contra leitura e escrita direta por clientes do Firestore. Os códigos e autorizações são armazenados como HMAC; os documentos possuem `purgeAt` para configuração de políticas TTL do Firestore e limpeza automática dos registros expirados. O código enviado nunca é retornado pela API. O email de recuperação tem uma resposta genérica mesmo quando a conta não existe ou a entrega falha. Falhas de entrega são registradas de forma resumida nos logs do backend, sem email ou código.

Os testes de recuperação cobrem expiração, concorrência, reutilização, limitação de tentativas, falhas de envio, alteração de conta, indisponibilidade do Firebase e montagem da requisição de email do Resend.
