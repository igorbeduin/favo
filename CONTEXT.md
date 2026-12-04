# Glossário do Domínio — Favo

Termos oficiais usados no produto, no código, nas issues e na documentação do **Favo**.

| Termo (PT-BR) | Identificador (EN) | Definição |
| --- | --- | --- |
| **Favo** / **Grupo** | `group` | Espaço de um grupo de amigos (ex.: mesa de Magic, clube do livro, turma do futebol). Pode ser **fechado** (`closed`) ou **aberto** (`open`). |
| **Grupo aberto (listagem pública)** | `is_public_listing` | Opt-in explícito de um grupo aberto para ter página pública indexável (SEO), exibindo apenas metadados seguros (nunca chat, arquivos ou locais privados). |
| **Amizade** | `friendship` | Vínculo mútuo entre dois usuários na **lista geral de amigos**, formado por pedido + aceite ou por link/QR de convite. |
| **Encontro** / **Sessão** | `meetup` | Evento marcado dentro de um grupo (data/hora, participantes, local ou votação de local, conversa dedicada, ata, notas e registros de módulos). |
| **Local conhecido** | `place` | Lugar salvo por um usuário ou grupo. Pode ser **público** (`public`, vinculado a um `provider_place_id` como Google Places) ou **privado** (`private`, ex.: casa de um amigo, com endereço restrito). |
| **Nota de local** | `place_note` | Anotação persistente sobre um lugar (ex.: "aqui tem o drink tal", "som muito alto"). Pode ter escopo de **grupo** (`group`) ou **pessoal privado** (`personal`). |
| **Proposta de local** | `place_proposal` | Sugestão de local feita por qualquer membro dentro de um encontro para votação. |
| **Votação multi-escolha** | `place_vote` | Mecânica onde cada participante pode votar em um ou mais locais propostos ("topo ir em mais de um"), com prazo opcional e desempate pelo organizador/admin. |
| **Conversa do grupo / do encontro** | `message` | Mensagens trocadas no canal geral do grupo (`meetup_id = null`) ou no contexto de um encontro específico (`meetup_id != null`), com suporte a anexos no R2 e **múltiplas mensagens fixadas** (`message_pin`). |
| **Ata / Nota geral da sessão** | `session_minutes` | Documento colaborativo do encontro (resumo, decisões de "reuniões", destaques) editável pelo grupo. |
| **Nota individual da sessão** | `session_note` | Registro de um participante sobre a sessão, com visibilidade escolhida pelo autor (`group` ou `private`). |
| **Módulo** / **Preset** | `group_module` / `preset` | Bloco funcional combinável ligável por grupo ou por encontro (ex.: partidas/decks de Magic, jogos de tabuleiro, avaliação de filmes, avaliação de livros, placares de esportes/e-sports, checklists de eventos). |
| **Mesclagem de grupos** | `group_merge` | Operação transacional que cria sempre um **3º grupo novo** consolidando membros, módulos, histórico de encontros, locais e estatísticas, mantendo os **dois grupos originais arquivados em modo só-leitura** (`archived_readonly`). |
