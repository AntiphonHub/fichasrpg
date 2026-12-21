<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Fichas RPG

Nome provisório de uma aplicação web e desktop para mestres e jogadores gerenciarem campanhas e fichas de diferentes sistemas de RPG.

## Contexto do produto

- O mestre gerencia campanhas e pode criar campos nas fichas e definir seus valores. Presets de sistemas como D&D, Tormenta, Call of Cthulhu e Ordem Paranormal fornecem uma base editável e extensível.
- Fórmulas e automações entre campos estão previstas para o futuro. O foco atual é a criação de campos e a definição de valores.
- O VTT é um cenário 3D com miniaturas 2D que possuem frente, costas e variações de estado, como armado e caído.
- O VTT terá iluminação, skybox volumétrico, ciclo de dia e noite e outros efeitos visuais.
- Inicialmente, mapas serão importados como modelos 3D. O formato entre FBX, GLB e OBJ ainda está em aberto. Também será possível importar imagens de personagens.
- Somente o mestre controla o tabletop. Mestre e jogadores participarão de sessões multiplayer em tempo real.
- O desktop será um bundle da aplicação web com Tauri. O funcionamento inicial será online, sem sincronização offline.

## Arquitetura do frontend

- Organize o código por funcionalidade em `apps/web/src/features/<feature>/`. Cada feature pode conter `screens/`, `components/`, `schemas/`, `types/`, `stores/`, `contexts/` e `hooks/`, conforme necessário.
- Use `apps/web/src/routes/` para definir as rotas do TanStack Router, apontar para a screen da feature e conectar a screen aos eventos e dados necessários, como chamadas à API.
- Mantenha a apresentação na page e nos componentes da feature. A rota pode coordenar queries, mutations, navegação e callbacks.
- Use TanStack Query para buscar e atualizar dados remotos, React Hook Form para formulários e Zod para validação de dados.
- Use Motion para animações de entrada.

Estrutura ilustrativa

```text
apps/web/src/
  routes/
    campaigns.tsx
  features/
    campaigns/
      screens/
        campaigns-screen.tsx
      components/
      hooks/
```

## Arquitetura do backend

- Organize o backend em `apps/api/src/modules/<module_name>/`.
- Cada módulo terá um controller para as rotas e um service para a lógica e o acesso ao Firebase.
- Use Firebase para persistência. Não crie uma camada de repository nesta etapa.
- Mantenha a inicialização da aplicação em `apps/api/src/` e registre os controllers nela.

Estrutura ilustrativa

```text
apps/api/src/
  index.ts
  modules/
    campaigns/
      campaigns.controller.ts
      campaigns.service.ts
```

## Orientações de trabalho

- Respeite o escopo atual ao implementar funcionalidades. Formatos de mapas e detalhes do multiplayer ainda exigem decisões específicas.
- Preserve os arquivos gerados pelo TanStack Router conforme a configuração do projeto.
- Consulte as instruções locais de cada workspace antes de alterá-lo.

@RTK.md
