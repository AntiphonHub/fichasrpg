# Mesas — experiência do mestre

Rascunho para revisão de produto.

O motor de fichas, o catálogo e a adoção de sistemas na mesa estão detalhados na [spec de Fichas e Sistemas Modulares](2026-12-21-fichas-sistemas-modulares-design.md).

## Objetivo

Uma pessoa com conta pode criar uma mesa e se torna mestre daquela mesa. Em outra mesa, a mesma pessoa pode participar como jogadora. Para o mestre, a feature cobre a preparação da mesa, o recrutamento e a condução das sessões, com acesso a fichas, inventários, histórico de rolagens, NPCs, monstros e combates. Quem cria um sistema de fichas pode optar por compartilhá-lo com a comunidade para que outros mestres o usem ou adaptem.

A próxima spec detalha a experiência do jogador, incluindo como cria sua ficha, edita valores, gerencia itens e faz rolagens. Fórmulas entre campos, regras automatizadas de cada sistema, mapas 3D e sincronização do VTT pertencem a etapas futuras.

## Fluxo proposto

```text
Mesas → Criar mesa → Informações da mesa → Sistema de fichas → Salvar
Mesa → Visão geral · Jogadores · Rolagens · NPCs e monstros · Combates
Visão geral → Configurações da mesa · Agenda · Recrutamento
```

### Criar e configurar a mesa

1. Em **Mesas**, o mestre vê as mesas que criou e pode iniciar uma nova. O formulário pede nome, descrição ou sinopse, visibilidade e sistema de fichas. O mestre pode adicionar uma imagem de capa.
2. Para uma mesa pública, o mestre informa data de início e horário das sessões. A proposta é registrar o fuso horário e permitir indicar sessão única ou recorrência semanal, com espaço para observações. A agenda é opcional em mesas privadas.
3. O mestre declara se a mesa usa conteúdo gerado com IA, escolhe se aceita participantes menores de 18 anos e pode preencher o campo **Trigger Warning (avisos de conteúdo)**. Os avisos aparecem no anúncio público e nos fluxos de solicitação ou convite, antes de participar e respeitando a política de visibilidade por idade.
4. Ao salvar, o mestre vai ao painel da mesa. Pode editar as informações e a agenda, abrir ou fechar o recrutamento e controlar a visibilidade. Fechar inscrições preserva o acesso dos integrantes.

**Proposta de publicação.** Uma mesa pública com inscrições abertas aparece na Home autenticada com nome, sinopse, sistema, agenda e avisos. O mestre pode preparar uma mesa pública com inscrições fechadas e abri-las quando estiver pronta. A Home para visitantes sem conta fica como decisão futura.

### Escolher e adaptar o sistema de fichas

O catálogo deverá comportar fichas-base para D&D 5e, Call of Cthulhu, Tormenta 20, Vampire: The Masquerade, Ordem Paranormal e Assimilação. As edições e os campos exatos de cada preset precisam de definição própria. O mestre pode usar ou adaptar um preset ou um modelo da comunidade, criar do zero ou partir de um sistema que já salvou.

| Abordagem considerada | Consequência |
| --- | --- |
| Referência compartilhada entre mesas | Uma edição no modelo pode alterar as fichas de várias mesas. Centraliza atualizações, mas exige decidir quando propagá-las. |
| Configuração independente por mesa, derivada de um modelo | Cada mestre adapta os campos para sua mesa. Uma atualização do modelo exige adoção explícita. É a abordagem proposta. |

Um sistema reúne seções e definições de campos. O mestre pode criar, renomear, reordenar e remover seções e campos, configurar o tipo de cada campo e atribuir um valor padrão. Texto, número e caixa de seleção são tipos iniciais propostos. O modelo descreve os campos e a ficha guarda os valores daquele personagem. O mestre pode salvar uma configuração personalizada em sua biblioteca para reutilizar em outra mesa.

O mestre pode evoluir a estrutura da ficha durante a campanha, mesmo depois de os jogadores preencherem suas fichas. Campos podem ser adicionados, renomeados, reordenados ou arquivados. Identificadores estáveis preservam os valores existentes, inclusive os dos campos arquivados. Troca de tipo ou de sistema com fichas existentes fica para um fluxo de migração a ser especificado.

### Compartilhar sistemas com a comunidade

- **Meus sistemas.** O mestre pode adicionar uma imagem de capa ao modelo e escolhe entre mantê-lo na biblioteca privada ou publicá-lo no catálogo da comunidade. A proposta é começar privado, permitir publicar ao salvar ou depois e oferecer a opção de retirar a publicação.
- **Comunidade.** Ao escolher o sistema de uma mesa, o mestre pode navegar pelos modelos publicados e conferir nome, descrição, autor pelo `@`, sistemas usados como base e uma prévia das seções e dos campos. A publicação inclui o modelo de ficha e seus valores padrão. Dados da campanha e valores preenchidos pelos jogadores são privados.
- **Copiar para usar na mesa.** Ao escolher um preset ou modelo publicado, o mestre copia a estrutura para sua mesa e pode adaptar os campos. Por exemplo, ele pode clonar Ordem Paranormal, remover campos que a campanha dispensa e adicionar os seus.
- **Sistemas usados como base.** Campo de créditos do modelo, visível na biblioteca e na página do sistema publicado. Ao clonar um sistema, sua origem entra automaticamente nesse campo. Na adaptação do exemplo, o campo exibe **Ordem Paranormal**. Para um modelo da comunidade, exibe também o `@` do autor. O campo aceita múltiplas referências e preserva os créditos quando os campos da ficha são alterados ou removidos. Um sistema criado do zero pode ficar sem referências.
- **Republicar uma adaptação.** Esta é a ação de editar uma cópia e publicar um novo modelo no catálogo para outras mesas usarem. A permissão para fazer isso fica em aberto. Um mestre já pode copiar e adaptar um modelo para uso na própria mesa.
- **Atualizar ou retirar.** O autor pode editar o próprio modelo e publicar as mudanças para novas seleções. Mesas que já o usam conservam sua cópia. Retirar do catálogo impede novas seleções públicas e preserva as cópias existentes e o crédito de origem. A visibilidade do modelo é independente da visibilidade da mesa.

### Recrutar e gerenciar jogadores

| Via de entrada | O que o mestre faz | Resultado proposto |
| --- | --- | --- |
| Solicitação em mesa pública | Abre inscrições, consulta os pedidos e aprova ou recusa cada um. | Aprovar cria o vínculo de participante. Um pedido pendente aparece uma vez por conta. |
| Código de mesa privada | Gera, copia e, se necessário, revoga ou substitui o código. Aprova ou recusa os pedidos recebidos. | Um código ativo permite enviar uma solicitação. O vínculo e o acesso à mesa só surgem após a aprovação do mestre. Revogar o código impede novas solicitações por ele e preserva vínculos já aprovados. |
| Link de mesa privada | Gera um link compartilhável, pode substituí-lo ou revogá-lo e decide os pedidos recebidos. | O link mostra o resumo e os avisos a uma conta autenticada e elegível. A pessoa envia uma solicitação e recebe acesso com a aprovação do mestre. |
| Convite privado por `@` | Informa o `@` exato de uma conta e pode cancelar um convite pendente. | Apenas a conta convidada pode aceitar o convite. O vínculo surge no aceite. |

A área **Jogadores** reúne integrantes, pedidos e convites. Pedidos pelo anúncio público e pelo código privado usam a mesma fila, com a origem visível para o mestre. Para cada integrante, o mestre pode abrir a ficha, consultar o inventário, acessar as rolagens daquele jogador e remover o acesso à mesa. A proposta é manter o histórico da mesa ao remover um integrante. Uma pessoa que já participa da mesa continua com um único vínculo se também receber convite ou usar código. Se a mesa deixar de ser pública, ela sai da Home e deixa de aceitar novas solicitações públicas. Pedidos anteriores continuam disponíveis para decisão do mestre, inclusive se o código que os originou for revogado.

A solicitação por código pressupõe uma conta autenticada. O `@` identifica a pessoa para o mestre, e o convite fica associado ao identificador da conta.

Uma notificação de convite fica disponível para a pessoa convidada. O mestre recebe notificações de aceite, recusa e novos pedidos. O jogador recebe a decisão sobre seu pedido ou o cancelamento de um convite pendente. Cada conta pode consultar suas notificações e marcar uma como lida.

### Avisos de conteúdo e acesso por idade

Para o Brasil, a ANPD orienta medidas proporcionais ao risco. Temas sensíveis exigem avaliar natureza, intensidade, faixa etária e interações do aplicativo. Para conteúdo legalmente proibido a menores, como conteúdo pornográfico, o ECA Digital exige impedir o acesso e usar verificação confiável de idade, vedada a autodeclaração. O enquadramento do aplicativo e do conteúdo criado pelos mestres precisa de avaliação própria. [ECA Digital, art. 9º](https://planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15211.htm) · [Decreto nº 12.880/2026, arts. 12 e 14 a 16](https://planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d12880.htm) · [Guia da ANPD sobre aferição de idade](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-sobre-mecanismos-de-afericao-de-idade-e-estende-prazo-para-plataformas-se-adaptarem-a-implantacao-dessas-solucoes)

O formulário de criação e edição apresenta dois controles independentes:

- **Permitir participantes menores de 18 anos.** O mestre escolhe se a mesa aceita menores ou é **Somente 18+**. A API aplica a elegibilidade na Home, nos links, nos códigos, nos convites e no acesso de participantes existentes. A aprovação do mestre só concede acesso a uma conta elegível. A escolha continua sujeita à política da plataforma e ao conteúdo permitido para cada faixa etária.
- **Trigger Warning (avisos de conteúdo).** Campo de texto opcional para descrever temas como gore, terror ou violência gráfica. Aparece no anúncio público e antes de solicitar acesso por anúncio ou código ou de aceitar um convite. O aviso fica disponível também para adultos, que podem decidir se querem participar. Preencher o campo não altera a elegibilidade da mesa.

Na primeira versão, a API calcula a idade pela data de nascimento declarada no cadastro. Para mesas **Somente 18+**, a conta precisa ter completado 18 anos na data do acesso. Contas sem data de nascimento ficam inelegíveis. O mestre recebe apenas o resultado da elegibilidade, sem acesso à data de nascimento do participante.

A data declarada serve para aplicar a preferência etária do mestre dentro da política de conteúdo da plataforma. Conteúdo sujeito à verificação confiável de idade fica fora dessa primeira versão. A verificação facial ou documental fica para uma etapa posterior, com o método a definir.

### Gerenciar fichas e inventários durante a sessão

- Em **Jogadores**, o mestre abre a ficha de um personagem e vê as seções e campos configurados para a mesa. A listagem identifica quem ainda está sem ficha. Ações de recursos e inventário ficam na própria ficha, com gravação imediata de cada alteração confirmada.
- **Recursos com ajuste rápido.** Ao configurar ou evoluir o sistema da mesa, o mestre pode escolher quais campos numéricos da ficha terão ajuste rápido, como PV, Sanidade, PM ou um recurso criado para a campanha. Cada recurso pode ter um campo numérico associado para exibir seu máximo. Na ficha, o ajuste permite definir o valor atual ou aumentar e diminuir o valor existente. A operação grava no campo escolhido do personagem e mantém seu valor quando o campo é renomeado ou reordenado. Limites para valores negativos ou acima do máximo ficam para decisão por sistema.
- **Quem pode ajustar.** O mestre pode ajustar esses recursos nas fichas dos jogadores da mesa. Cada jogador pode ajustar os recursos das próprias fichas nessa mesa. A API verifica o vínculo com a mesa, a permissão sobre a ficha e se o campo está habilitado para ajuste rápido. O fluxo de interface do jogador será detalhado na próxima spec.
- **Inventário.** O mestre pode adicionar um item informando nome e quantidade, com descrição opcional. Também pode alterar a quantidade de um item existente ou removê-lo da ficha. A proposta é que reduzir a quantidade a zero remova a entrada da lista e preserve o registro da mudança. Itens com o mesmo nome podem ser entradas distintas, por exemplo, se tiverem descrições diferentes.
- **Histórico.** A proposta é mostrar as alterações recentes na ficha, com autor, horário e o que mudou. O histórico registra o recurso e seus valores anterior e novo, identificando quem fez a alteração, além de inclusões, remoções e alterações de quantidade no inventário. Alterações na ficha exigem autorização da API e são gravadas junto com seu registro. Ajustes relativos de recursos e de quantidade partem do valor atual para preservar alterações simultâneas.
- **Combate.** A proposta é que os ajustes em PV de um personagem jogador durante o combate atualizem o campo da ficha. NPCs e monstros mantêm valores próprios no encontro, de forma que duas instâncias do mesmo monstro possam ter PV diferentes.

### Consultar rolagens

- **Rolagens** mostra o histórico da mesa por ordem de ocorrência, com autor, horário, expressão e resultado. O mestre pode filtrar por jogador. A origem das rolagens e a existência de modos secretos serão definidas com o fluxo de jogador e de sessão.

### Preparar NPCs, monstros e combates

Em **NPCs e monstros**, o mestre cria entradas reutilizáveis da mesa com nome, tipo, descrição e anotações. Fichas completas para NPCs e monstros podem ser definidas junto aos campos exigidos pelos sistemas. Para o primeiro combate manual, o mestre pode preencher os dados de cada combatente ao montar o encontro.

Em **Combates**, o mestre cria um encontro, dá um nome e adiciona jogadores, NPCs ou monstros. A proposta é aceitar várias instâncias do mesmo monstro, cada uma com iniciativa, vida atual e anotações próprias. O mestre organiza a ordem, inicia e avança os turnos, ajusta os valores manualmente e encerra o combate. A vida atual de cada instância de NPC ou monstro pertence ao encontro. A persistência permite retomar um combate em andamento.

## Permissões e dados

- O papel é associado à mesa. Somente seu mestre pode editar configurações e modelos da mesa, decidir solicitações, gerenciar convites e códigos, remover integrantes e operar NPCs, monstros e combates.
- A consulta de descoberta entrega apenas os campos de apresentação da mesa pública. O catálogo da comunidade entrega apenas modelos publicados e os dados públicos de autoria. Somente o dono do modelo pode editar, publicar ou retirar sua publicação. Dados de integrantes, fichas, inventários, rolagens e preparação de combate exigem autorização na API. As permissões dos jogadores serão detalhadas na próxima spec.
- Modelo reutilizável, configuração da mesa, ficha preenchida e combatente em um encontro têm ciclos de vida independentes. A configuração da mesa guarda a origem do preset ou modelo quando houver. Um vínculo de jogador é único por mesa e conta. Aprovação, aceite e uso de código precisam respeitar essa regra mesmo quando acontecem ao mesmo tempo.
- A rota `/mesas` e a Home autenticada já existem. O frontend segue o TanStack Router, com telas em `features/mesas`, TanStack Query para dados remotos, React Hook Form e Zod. Na API, módulos com controller e service usam a autenticação Firebase existente e persistem no Firestore.

### Imagens de capa

As capas de mesas e de sistemas de fichas ficam no **Cloudflare R2**. Ao criar uma mesa com capa, a API envia a imagem e grava a chave do objeto e a URL da capa no registro da mesa no Firestore. O acesso à capa segue a visibilidade do registro: capas de mesas privadas e de sistemas privados exigem autorização. As capas de mesas com restrição etária seguem a mesma regra de elegibilidade do anúncio.

## Critérios de aceite do mestre

1. Criar uma mesa com um preset, um preset adaptado, um sistema novo ou um sistema próprio salvo e abrir seu painel após salvar.
2. Alterar o nome de um campo de uma mesa com fichas preenchidas e continuar vendo os valores nas fichas. Reutilizar o mesmo preset em outra mesa com seus campos originais.
3. Publicar uma mesa com agenda e avisos na Home, aprovar uma solicitação e ver o jogador na lista. Ao fechar inscrições, o jogador mantém acesso e a mesa para de receber novas solicitações pela Home.
4. Convidar uma pessoa por `@` ou gerar um código para uma mesa privada. Ao usar o código, uma conta fica pendente, sem acesso à mesa até a aprovação. A mesma conta aparece uma vez entre os jogadores. Um código revogado deixa de aceitar novos pedidos e a mesa privada fica fora da Home.
5. Abrir ficha, inventário e histórico de rolagens de um integrante a partir do painel. Uma conta sem autorização recebe resposta de acesso negado ao consultar esses dados diretamente.
6. Preparar um combate com dois exemplares do mesmo monstro, alterar a vida de um deles, recarregar a mesa e retomar o encontro com os valores e o turno registrados.
7. Salvar um sistema privado e verificar que outra conta fica sem acesso. Publicá-lo, encontrá-lo pelo catálogo com outra conta e adaptá-lo em outra mesa com o crédito de origem.
8. Atualizar e depois retirar um sistema publicado do catálogo. As mesas que o adotaram continuam usando suas cópias, e o sistema retirado fica indisponível para novas seleções públicas.
9. Clonar o preset de Ordem Paranormal, editar e remover campos e salvar a adaptação. O campo **Sistemas usados como base** continua exibindo Ordem Paranormal na biblioteca e no catálogo se a adaptação for publicada.
10. Configurar uma mesa como **Somente 18+** e preencher o aviso com «gore». Uma conta cuja data de nascimento declarada indique 18 anos completos vê o aviso antes de solicitar participação ou aceitar um convite. Contas cuja data indique menos de 18 anos ou esteja ausente ficam sem acesso por link, código ou convite. Alterar somente o aviso mantém a regra de idade escolhida.
11. Habilitar ajustes rápidos para PV, Sanidade e um recurso personalizado. O mestre abre a ficha de um jogador com 18 PV, tira 4 PV e vê 14 PV após recarregar. O jogador ajusta a Sanidade na própria ficha. As alterações registram seus respectivos autores, o recurso e os valores anterior e novo. A API recusa um jogador que tente alterar a ficha de outro e contas sem acesso à mesa.
12. Na ficha do jogador, adicionar duas tochas, remover uma unidade e depois remover a entrada restante. Ao recarregar, a entrada foi removida e o histórico mostra as mudanças de quantidade.

## Ordem proposta de implementação

1. Criação, configuração da mesa e editor dos modelos de fichas.
2. Biblioteca de sistemas, publicação e catálogo da comunidade.
3. Recrutamento, Home, convites, códigos e gestão de integrantes.
4. Consulta de ficha e rolagens, ajustes rápidos de recursos e gestão de inventário pelo mestre. A criação da ficha pelo jogador, sua interface para ajustar recursos e o contrato das rolagens dependem da próxima spec.
5. Cadastro de NPCs e monstros e condução manual de combates.

## Decisões para revisão

- Confirmar a política de conteúdo para o público adolescente no Brasil e definir o método de verificação confiável de idade na etapa posterior.
- Definir se os recursos podem ter regras de limite por campo, incluindo valores negativos ou acima do máximo, e quais outros campos da ficha podem ser editados diretamente pelo mestre.
- Definir se um mestre pode publicar no catálogo sua versão adaptada do sistema de outro autor com crédito, ou se o autor precisa permitir a republicação.
