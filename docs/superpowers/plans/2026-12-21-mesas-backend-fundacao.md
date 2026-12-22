# Fundação do backend de Mesas

> Executar em ciclos de TDD com Bun a partir de `apps/api`.

**Objetivo.** Criar, listar, consultar e editar mesas do mestre, com um sistema de fichas independente por mesa.

**Arquitetura.** `mesas.controller.ts` recebe requisições Elysia, usa `AuthService` e valida payloads de `mesas.schema.ts` com Zod. `mesas.service.ts` aplica as regras da mesa e persiste diretamente no Firestore. `apps/api/src/index.ts` registra o módulo.

**Spec.** [Mesas — experiência do mestre](../specs/2026-12-21-mesas-mestre-design.md).

## Entregas

1. **Criação e leitura.** Em `mesas.test.ts`, começar por requisições a `POST /mesas`, `GET /mesas` e `GET /mesas/:mesaId`. A criação exige perfil concluído, deriva o mestre do token e grava os dados e a estrutura de ficha na mesma operação. Mesa pública exige agenda. Mesa privada começa sem recrutamento público. A listagem é paginada e limitada às mesas do próprio mestre.
2. **Configuração.** Testar `PATCH /mesas/:mesaId` para alterar dados, agenda, visibilidade e recrutamento. A validação usa o estado resultante e uma mesa que se torna privada fecha as inscrições públicas. Apenas o mestre pode consultar ou editar a configuração nesta etapa.
3. **Evolução da ficha.** Testar `PUT /mesas/:mesaId/sistema` com a revisão atual do modelo. IDs de campos permanecem estáveis em renomeações e mudanças de ordem. Campos omitidos ficam arquivados. Trocas de tipo e reutilização de IDs arquivados exigem migração. Ajustes rápidos podem ser configurados em campos numéricos, com referência opcional a outro campo numérico para exibir o máximo.

Para cada entrega, executar o teste focado e confirmar a falha esperada antes da implementação. Em seguida, repetir o teste e rodar `bun test` e `pnpm exec tsc -p apps/api/tsconfig.json --noEmit`.

## Próximas etapas

Definir conteúdo e edições dos presets, implementar biblioteca e catálogo, depois recrutamento e vínculos. O vínculo ativo será pré-requisito para a API de fichas dos jogadores, incluindo ajuste de recursos, inventário e histórico. Descoberta pública e entrada por convite ou código aplicarão a elegibilidade etária quando forem implementadas.

Implementar upload e entrega das capas de mesas e sistemas via Cloudflare R2. Guardar a chave do objeto no Firestore e aplicar as permissões da mesa ou do sistema ao acessar a imagem.
