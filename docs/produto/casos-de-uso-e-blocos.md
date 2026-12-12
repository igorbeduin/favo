# Favo: cenários de uso, exemplos de eventos e arquitetura modular

> **Status:** proposta, aguardando validação do dono (issue #44). Nada aqui está decidido até o dono validar os cenários (partes A e B), responder às perguntas (D.1) e aprovar a arquitetura de blocos (C), que substituiria os módulos do ADR 004.
>
> **Como foi feito:** conselho cego de subagentes em 12/12/2026. Cinco membros Opus 5.5 escreveram respostas independentes ao mesmo briefing neutro e depois revisaram as respostas anônimas dos outros. Um Opus 5.5 que não escreveu resposta fez a síntese, e um Fable 5.2 novo fez a revisão de estresse (parte G).

Data: 2026-12-12. Síntese das cinco respostas do conselho (A a E) e das revisões cruzadas de cada autor.

---

## 0. Resumo executivo

1. **Posicionamento.** Desde novembro de 2026, os eventos do WhatsApp aceitam convidados sem WhatsApp (respondem sem instalar nada), acompanhante, lembretes e endereço visível só depois da resposta. Desde agosto de 2026, as enquetes têm prazo e voto oculto. Convidar e confirmar presença deixaram de ser diferenciais. Para o Favo, são **paridade obrigatória**. O Favo só se justifica onde o WhatsApp não chega: decisões que viram o encontro (data, lugar, o quê), vagas e quórum, dinheiro, quem leva o quê, registro de resultados e memória do grupo.
2. **20 cenários-base**, organizados pelo problema de quem organiza, não por atividade. 10 são P1, 9 são P2 e 1 é P3. Todo critério de sucesso tem um ID (`S07-C3`), para ser classificado sozinho na etapa 3. Cada critério também tem um tipo: [U] usabilidade (vai para as sessões), [F] inspeção do dono ou [A] teste automatizado.
3. **35 exemplos de eventos.** Incluem todos os que o dono listou, mais casos de borda: encontro espontâneo, vários dias, crianças, evento entre dois grupos, fusão, subgrupo, evento sem tipo com sinuca.
4. **Arquitetura.** Um núcleo fixo, com público do encontro, coorganizadores, aviso de mudança, compartilhamento e lembrete a quem não respondeu. Em volta dele, **24 blocos genéricos**, ligáveis em qualquer encontro, e **pacotes** que só copiam uma lista de blocos. O que é específico de uma atividade (deck, comandante, artilheiro, chaveamento) vira modelo de campos de um bloco genérico, nunca um bloco novo.
5. **Dinheiro:** o app calcula, registra e gera o Pix "copia e cola" com o valor. **Nunca movimenta dinheiro.** Bolão com dinheiro fica fora.
6. **Dados:** desligar um bloco esconde os dados, não apaga. Apagar é outra ação, com lixeira de 30 dias. Dívidas em aberto e sorteios não revelados são protegidos. Na fusão de grupos, texto livre antigo (conversas, atas, fotos) não atravessa para o outro grupo. A fusão só vale ao fim de um prazo de aviso.
7. **Maior incerteza:** não existe pesquisa com usuários. As prioridades e os tempos nos critérios são metas para validar, não medidas.
8. **Ordem de construção:** núcleo e paridade → decisões → dinheiro → recorrência e vagas → migrar os módulos atuais para blocos genéricos → amigo oculto e surpresa antes de dezembro → offline, chegada, caronas.
9. **Revisão de estresse (parte G):** 26 apontamentos, sendo 21 aceitos, 4 aceitos em parte e 1 recusado. As maiores mudanças: todo bloco tem caminho de escopo de encontro, o convidado recebe um link pessoal, `participant_ref` inclui a pessoa avulsa só com nome, o canal de alcance fica visível e o texto para o WhatsApp vira o caminho principal de cobrança, a prévia do link leva só dados estáveis e os critérios ganharam tipos [U]/[F]/[A].

---

## Premissas de faixa (não medidas, a validar na etapa 2)

| Dimensão | Faixa assumida | Caso típico |
|---|---|---|
| Tamanho do grupo | núcleo de 4 a 15; grupo amplo de 15 a 40 (turma, pelada) | 6 a 12 |
| Pessoas num encontro | 2 a 80 (aniversário, Natal), até metade de fora do grupo | 4 a 12 |
| Frequência | de semanal (Magic, pelada, RPG) a anual (Natal, amigo oculto); espontâneo com 2 a 6 h de antecedência | 1 a 4 por mês |
| WhatsApp | todo grupo já tem um grupo de WhatsApp e vai mantê-lo como conversa principal | 100% |
| Quem organiza | 1 ou 2 pessoas fazem quase todo o trabalho | 1 |
| Resposta sem cobrança | de 20% a 40% não respondem sem lembrete (hipótese) | — |
| Acesso | celular. 65% da população acessa a internet só pelo celular (TIC Domicílios 2025). Quem chega pelo link do WhatsApp chega pelo navegador do celular. | — |
| Pix | meio natural de acerto: cerca de 154 milhões de pessoas físicas usavam Pix em outubro de 2026 (89% dos adultos) | — |

## Legenda

- **P1:** se falhar, o grupo volta ao WhatsApp. Testar primeiro.
- **P2:** importante para a maioria dos tipos de evento, ou diferencial frequente.
- **P3:** caso de borda ou de longo prazo.
- **Papel do cenário:** *paridade* (o WhatsApp já faz, e o Favo precisa ser pelo menos tão fácil), *diferencial* (motivo para usar o Favo) ou *transversal*.
- **IDs:** cada critério é `S<nn>-C<n>`, na ordem em que aparece. Exemplo: `S07-C3` é o terceiro critério de S07.
- **Tipo do critério:** todo critério é [U] (usabilidade, com participante: tarefa, tempo e toques), salvo os listados em D.3 como [F] (inspeção funcional que o dono faz sozinho, com duas contas) ou [A] (teste automatizado: sorteio, cálculo, concorrência, carga). Só os [U] entram nas sessões.
- **Prioridade por critério:** a prioridade do cenário vale para seus critérios, salvo os marcados "(P2)", que dependem de blocos de fase F2 ou F3.
- **(desenho):** marca critérios que fixam uma solução proposta. Se a necessidade for atendida de outro jeito, o critério conta como "suportado".
- **Critérios com prazo:** no teste, o prazo é configurado para 2 min (ou se usa o relógio de homologação), e o testador espera passar.
- **Tempos e toques** são metas sugeridas para o teste. O dono deve validá-los ou ajustá-los na etapa 2.
- **Quem é quem nos critérios:** "organizador" é quem puxa o encontro. "Membro" é alguém do grupo. "Convidado" é alguém de fora, sem conta. "Testador" é quem conduz o teste.

---

# A. Cenários-base

## S01. Marcar um encontro e saber quem vai — **P1 (paridade)**

**Narrativa.** Lucas quer juntar a turma para jogar sexta à noite. Ele já sabe dia, hora e lugar. Manda "bora sexta?" no grupo e recebe três "bora", um "talvez", uma figurinha e silêncio. Na quinta ainda não sabe se serão 3 ou 8 pessoas, e isso muda tudo: se cabe na casa dele, quanta cerveja comprar, se vale a pena. Ele queria chamar todo mundo de uma vez, ver numa olhada quem vai, quem talvez vai e quem nem viu, e cobrar só quem não respondeu, sem parecer chato. Do outro lado, Marina quer saber em dez segundos o que é, quando, onde e quem mais vai. Quer responder com um toque e mudar de ideia depois sem se explicar no grupo.

**Pessoas.** Organizador; membros que respondem rápido; membros que respondem tarde ou nunca; quem fica no "talvez".

**Antes / durante / depois.**
- *Antes:* criar o convite, espalhar, coletar respostas, cobrar quem não respondeu, fechar o número.
- *Durante:* abrir o endereço no app de mapa.
- *Depois:* registrar quem foi de verdade. Isso alimenta o histórico e a divisão de custos.

**O que é difícil hoje.** Respostas espalhadas em mensagens. O "talvez" eterno. Ninguém sabe quem não viu. Mudar a resposta exige mensagem pública. O endereço some no meio da conversa.

**Critérios de sucesso.**
- [ ] `S01-C1` Um organizador que nunca usou o app cria um encontro com título, data, hora e lugar em até 2 min, sem ajuda.
- [ ] `S01-C2` Um membro que recebe o link entende o que, quando, onde e quem vai sem rolar a tela, num celular de 6".
- [ ] `S01-C3` O membro responde "vou", "talvez" ou "não vou" com no máximo 2 toques depois de abrir o link.
- [ ] `S01-C4` O organizador vê, na mesma tela, quem vai, quem talvez vai, quem não vai e **quem não respondeu**.
- [ ] `S01-C5` O organizador lembra **apenas** quem não respondeu, sem escrever mensagem. Vê, por pessoa, se o lembrete chega por notificação, por e-mail ou se não há canal. Nesse caso, copia um texto pronto para o WhatsApp.
- [ ] `S01-C6` Quem disse "talvez" recebe, antes do prazo, um pedido para decidir, sem o organizador escrever nada.
- [ ] `S01-C7` Um membro muda a resposta de "vou" para "não vou", e o organizador percebe sem procurar.
- [ ] `S01-C8` O membro abre o lugar no app de mapa de sua escolha (Google Maps, Apple Maps ou Waze) com no máximo 2 toques.
- [ ] `S01-C9` O membro adiciona o encontro à agenda do celular com 1 toque.
- [ ] `S01-C10` Depois do encontro, o organizador marca quem compareceu de fato em até 1 min, para 14 pessoas.
- [ ] `S01-C11` Medida de referência, sem aprovação ou reprovação: o tempo para criar e compartilhar no Favo, comparado ao de criar um evento nativo do WhatsApp na mesma sessão (meta indicativa: até 1,5 vez).

## S02. Achar uma data que sirva para quase todo mundo — **P1 (diferencial)**

**Narrativa.** Pedro quer juntar a turma da faculdade, 14 pessoas, para um churrasco "em algum sábado de março". No grupo, cada um responde "pra mim dia 15 é ruim" ou "sábado só depois das 16h". As mensagens se perdem e ele monta uma tabela de cabeça. Três pessoas nunca respondem. Descobre tarde que a data escolhida não dá para a dona da chácara, sem a qual não há churrasco. Quando finalmente decide, metade já esqueceu e pergunta de novo qual foi a data.

**Pessoas.** Organizador; membros com agendas difíceis; quem nunca responde; uma pessoa indispensável (a dona da casa, o mestre do RPG, o dono dos jogos).

**Antes / durante / depois.**
- *Antes:* saber qual data serve para mais gente, contando quem só pode com esforço e quem é indispensável. Cobrar quem falta. Fechar e avisar a todos.
- *Durante:* não se aplica.
- *Depois:* quem não pode na data escolhida sabe que ficou de fora. Quem podia é convidado a confirmar.

**O que é difícil hoje.** A enquete do grupo encerra, mas o resultado não vira um compromisso com data. Não existe "posso se precisar". Ninguém marca quem é indispensável. Contar disponibilidade espalhada em mensagens é trabalho manual.

**Critérios de sucesso.**
- [ ] `S02-C1` O organizador propõe pelo menos 3 combinações de dia e hora em até 2 min.
- [ ] `S02-C2` Um membro marca "posso", "posso se precisar" ou "não posso" em cada opção em até 1 min, sem escrever texto. (desenho)
- [ ] `S02-C3` O organizador vê, numa só tela, a contagem por opção **e** os nomes de quem ainda não respondeu.
- [ ] `S02-C4` O organizador lembra só os que não responderam, com uma ação.
- [ ] `S02-C5` O organizador marca uma pessoa como indispensável, e as opções em que ela não pode ficam destacadas como inviáveis. (desenho)
- [ ] `S02-C6` O prazo é visível. Ao fim dele, o organizador fecha a data com 1 toque, inclusive desempatando, e o encontro passa a mostrar a data sem que ele redigite nada.
- [ ] `S02-C7` Ao fechar, quem marcou "posso" na data vencedora recebe um **pedido de confirmação**. Ninguém é marcado como "vou" sem agir. Quem só votou em opções perdedoras recebe "e agora, vai?".
- [ ] `S02-C8` Um encontro com data "a definir" existe e pode ser compartilhado antes de a data fechar.
- [ ] `S02-C9` O organizador propõe, no mesmo pedido, pares (data, lugar) definidos por ele, e o par vencedor grava data e lugar juntos no encontro. (desenho)

## S03. Escolher o lugar juntos — **P1 (diferencial)**

**Narrativa.** Carla e seis amigas saem para comer uma vez por mês. Toda vez, a conversa "onde vamos?" dura dois dias. Uma manda um link do Instagram, outra diz que é caro, outra que é longe, e no fim vão ao lugar de sempre. Duas já foram parar na filial errada da mesma rede. Carla queria que cada uma sugerisse e votasse até quinta, que ela desempatasse se precisasse e que, no dia, o endereço estivesse pronto para abrir no mapa. Também queria lembrar o que acharam de cada lugar: "a porção é pequena", "não aceita reserva", "a Bia é vegetariana e lá não tinha opção".

**Pessoas.** Organizadora; amigas que sugerem; quem tem restrição (comida, acessibilidade, distância, orçamento); quem só quer o endereço.

**Antes / durante / depois.**
- *Antes:* reunir sugestões, novas ou já frequentadas. Ver as observações antigas. Votar com prazo, desempatar, fixar o lugar e avisar.
- *Durante:* abrir a rota no app de mapa de cada uma. Se o lugar estiver fechado, escolher outro em minutos.
- *Depois:* registrar o que acharam, para a próxima escolha.

**O que é difícil hoje.** Sugestões viram links soltos. Ninguém lembra a opinião da última vez. Há filiais e nomes parecidos. A enquete encerra, mas o resultado não vira endereço nem rota.

**Critérios de sucesso.**
- [ ] `S03-C1` O organizador abre uma votação com 3 lugares, sendo 1 já conhecido pelo grupo, e um prazo, em até 3 min.
- [ ] `S03-C2` Um membro sugere um lugar novo informando só nome ou link de mapa, sem pedir ao organizador (se o organizador permitir sugestões).
- [ ] `S03-C3` Ao ver um lugar já conhecido, o membro lê as observações que o grupo deixou da última vez, sem procurar em outro lugar.
- [ ] `S03-C4` A votação mostra endereço suficiente para distinguir duas filiais da mesma rede.
- [ ] `S03-C5` Ao fim do prazo, o lugar vencedor vira o lugar do encontro e todos são avisados. Em empate, o organizador desempata, e o app mostra quem desempatou.
- [ ] `S03-C6` Durante o encontro, o organizador abre uma votação rápida de lugar, com prazo de 10 min, em até 1 min.
- [ ] `S03-C7` O testador cadastra um lugar que não existe em nenhum catálogo, só com nome e endereço digitados.
- [ ] `S03-C8` Depois do encontro, o membro deixa uma observação do grupo, que aparece na próxima votação, e uma observação pessoal. Logado com outra conta, o testador confirma que a pessoal é invisível.
- [ ] `S03-C9` O grupo responde "quais lugares mais frequentamos?" sem conversar.

## S04. Vagas, quórum e quem não responde — **P1 (diferencial)**

**Narrativa.** Carla organiza a pelada de domingo. A quadra comporta 14 pessoas e o aluguel é dividido. Com menos de 10 não vale a pena, e todo mundo precisa saber disso até sexta. Sempre tem quem diga "vou" e não apareça, quem nunca responda e quem só decida no sábado à noite. Ela passa a quarta mandando mensagem individual. A lista colada no grupo ("1. Igor 2. Pedro...") se corrompe quando duas pessoas editam ao mesmo tempo. Ela queria uma lista que fechasse nas 14, uma fila de espera que andasse sozinha quando alguém desiste e um jeito de cobrar resposta sem ser a chata.

**Pessoas.** Organizadora; confirmados; "talvez" crônicos; quem nunca responde; reservas da fila; quem desiste em cima da hora.

**Antes / durante / depois.**
- *Antes:* não passar do máximo, saber cedo se vai dar o mínimo, cobrar resposta sem constranger e preencher logo a vaga de quem desiste.
- *Durante:* marcar quem compareceu.
- *Depois:* histórico de presença, sem exposição humilhante.

**O que é difícil hoje.** Ninguém sabe quem é o próximo da fila. A desistência tardia não avisa ninguém. Cobrar é manual e constrangedor. Só se descobre a falta de quórum em cima da hora.

**Critérios de sucesso.**
- [ ] `S04-C1` O organizador define mínimo, máximo e prazo de resposta em até 2 min.
- [ ] `S04-C2` Atingido o máximo, a próxima pessoa que responde "vou" entra numa fila e vê sua posição. (desenho)
- [ ] `S04-C3` Quando um confirmado desiste, o primeiro da fila é promovido e avisado, sem ação do organizador.
- [ ] `S04-C4` Quem não respondeu recebe pelo menos um lembrete automático antes do prazo. O testador verifica que só os sem resposta o recebem. Quem não tem canal aparece para o organizador como "sem canal".
- [ ] `S04-C5` Se o mínimo não for atingido no prazo, o organizador e todos que responderam recebem o aviso "encontro não garantido", e o organizador cancela ou adia com 1 toque.
- [ ] `S04-C6` Depois do prazo, novas respostas exigem aprovação do organizador (se ele ligou essa opção).
- [ ] `S04-C7` O organizador copia com 1 toque um texto de cobrança para o WhatsApp com os nomes de quem falta responder. Esse é o caminho principal para quem não tem canal no app.
- [ ] `S04-C8` Um membro comum **não** vê quantas vezes outra pessoa faltou, a menos que o grupo tenha ligado isso (desligado por padrão).

## S05. O encontro de sempre (recorrente) — **P1 (diferencial)**

**Narrativa.** Júlia joga Magic com os mesmos cinco amigos toda quinta à noite, quase sempre na casa do Rafa. Toda semana alguém pergunta "vai ter hoje?". Quando o Rafa viaja, ninguém combina outra casa até quinta à tarde. Quando é feriado, ninguém lembra de avisar. O clube do livro se encontra na primeira quarta do mês, e a escolha do próximo livro e de quem recebe vira novela. Júlia queria que o encontro existisse sozinho toda semana e que ela só mexesse no que fugisse do normal.

**Pessoas.** Organizadora; anfitrião habitual ou rotativo; núcleo fiel; membros eventuais; quem some por semanas.

**Antes / durante / depois.**
- *Antes:* a próxima ocorrência aparece sozinha. Confirmação por ocorrência. Pular um feriado, trocar o anfitrião ou o lugar de uma data, exigir mínimo de pessoas.
- *Durante:* igual a um encontro avulso.
- *Depois:* cada sessão guarda o próprio registro, a série vira histórico ("encontro 87") e há continuidade (ranking da temporada, próximo livro).

**O que é difícil hoje.** Recriar o convite toda vez. Mudar uma ocorrência sem bagunçar as outras. O rodízio de anfitrião fica de cabeça. Não existe temporada.

**Critérios de sucesso.**
- [ ] `S05-C1` O organizador cria uma série semanal ou mensal ("primeira quarta do mês"), com lugar padrão, em até 3 min.
- [ ] `S05-C2` As próximas 4 ocorrências aparecem sem ninguém criá-las.
- [ ] `S05-C3` O organizador cancela ou muda **uma** ocorrência. As outras não mudam, e os membros são avisados só dessa.
- [ ] `S05-C4` O organizador define o anfitrião ou o lugar de uma ocorrência específica em menos de 1 min.
- [ ] `S05-C5` O organizador muda o horário "desta e das próximas" sem afetar as passadas.
- [ ] `S05-C6` Um membro responde a uma ocorrência sem abrir a série. Também pode responder "vou sempre, me avise se mudar" ou "não vou nas próximas 3" de uma vez.
- [ ] `S05-C7` Os recursos ligados à série, como o registro de partidas, vêm ativos em cada nova ocorrência.
- [ ] `S05-C8` O que foi registrado numa sessão fica naquela sessão e aparece no histórico da série.
- [ ] `S05-C9` O organizador encerra a série, e as ocorrências passadas continuam no histórico.

## S06. Mudou tudo: troca, adiamento ou cancelamento — **P1 (paridade)**

**Narrativa.** Choveu no sábado do piquenique. Bia precisa avisar 12 pessoas que mudou para o apartamento da Nina, às 16h em vez de 15h. Metade não lê o grupo antes de sair de casa, e duas já estão a caminho. Em outra semana, o bar marcado fechou para evento privado. A mudança foi avisada no grupo, mas uma pessoa chegou ao endereço antigo porque só olhou o convite original. Em outra, o encontro foi cancelado e alguém já tinha pago a reserva. Bia queria uma versão oficial, que todos recebessem sem ela mandar mensagem a cada um.

**Pessoas.** Organizador ou coorganizador; confirmados; quem já está a caminho; quem não lê mensagens; quem já pagou algo.

**Antes / durante / depois.**
- *Antes:* mudar data, hora ou lugar, adiar ou cancelar, dizer o motivo. Pedir reconfirmação se a mudança for grande.
- *Durante:* trocar de lugar com o grupo já reunido.
- *Depois:* o histórico mostra o lugar real ou o cancelamento. O dinheiro já pago tem destino claro.

**O que é difícil hoje.** A informação nova compete com a velha no chat. Não dá para saber quem viu. A confirmação para a data antiga vira uma verdade falsa. Ninguém sabe se recebe de volta o que pagou.

**Critérios de sucesso.**
- [ ] `S06-C1` O organizador muda lugar e horário de um encontro confirmado em até 1 min.
- [ ] `S06-C2` Confirmados e "talvez" recebem um aviso que diz **o que** mudou ("Lugar: Parque X → Casa da Nina").
- [ ] `S06-C3` Quem abre o convite depois da mudança vê **só** a informação atual, com destaque de que mudou e do que era antes.
- [ ] `S06-C4` Se a **data** mudou, as respostas anteriores passam a "a reconfirmar". Cada um reconfirma com 1 toque, e o organizador vê quem ainda não reconfirmou.
- [ ] `S06-C5` O organizador vê quem já abriu o encontro depois da mudança. Quem só leu o WhatsApp aparece como "sem dado", não como "ignorou".
- [ ] `S06-C6` O organizador cancela com motivo opcional. O aviso chega a todos que têm canal (notificação ou e-mail), inclusive aos convidados de fora que deram e-mail. O organizador vê a lista de quem não tem canal e copia um texto pronto para essas pessoas. O encontro sai de "próximos" e fica no histórico como cancelado.
- [ ] `S06-C7` Um encontro adiado sem nova data continua existindo e reaproveita respostas, votações, listas e despesas quando ganhar data.
- [ ] `S06-C8` Se havia valores pagos antes (reserva, ingresso, vaquinha), o cancelamento mostra quem pagou quanto, e o organizador registra cada devolução.
- [ ] `S06-C9` Um coorganizador, e não só quem criou, faz a mudança ou o cancelamento.
- [ ] `S06-C10` No histórico, o encontro aparece com o lugar final, não com o original.
- [ ] `S06-C11` Depois de mudar o lugar, o organizador copia um "aviso de mudança" pronto para colar no grupo. O testador confere que o cartão antigo, já colado no WhatsApp, não mostra o lugar antigo.

## S07. Dividir a conta, fazer vaquinha e receber por Pix — **P1 (diferencial)**

**Narrativa.** No churrasco, Diego pagou a carne (R$ 420), Lu pagou a bebida (R$ 260) e o aluguel da chácara é um valor fixo por pessoa. Quem não bebe não quer pagar cerveja, e dois amigos chegaram depois e só comeram. Duas semanas depois, metade ainda não pagou. Diego tem vergonha de cobrar, e ninguém lembra quem já mandou o Pix. Na pelada, a quadra custa R$ 400 por mês e o tesoureiro passa a primeira semana do mês cobrando no privado. No presente coletivo de aniversário, alguém precisa saber quanto falta para a meta. Ninguém quer que um app guarde o dinheiro. Querem saber quanto cada um deve a quem, pagar copiando um código e marcar como pago sem constrangimento.

**Pessoas.** Quem pagou (um ou vários); quem deve; quem não participou de um item; convidado de fora; homenageado que não paga; tesoureiro informal.

**Antes / durante / depois.**
- *Antes:* valor fixo por pessoa (ingresso, quadra, sinal), vaquinha com meta e prazo, mensalidade do grupo.
- *Durante:* lançar despesas na hora, inclusive sem sinal.
- *Depois:* quem deve a quem com o menor número de transferências, divisão só entre quem consumiu, código Pix com o valor, "paguei" e "recebi", lembrete neutro.

**O que é difícil hoje.** A conta é feita na calculadora e colada no chat. Exceções complicam. Cobrar constrange. A chave Pix é perguntada cinco vezes. Dívidas de encontros diferentes se misturam.

*Decisão de produto: ver C.1a.*

**Critérios de sucesso.**
- [ ] `S07-C1` Qualquer participante lança uma despesa (valor, quem pagou, entre quem divide) em até 1 min.
- [ ] `S07-C2` O testador exclui 2 pessoas de um item (bebida alcoólica), e o total de cada um é recalculado corretamente (conferir à mão).
- [ ] `S07-C3` Com várias despesas e vários pagadores, o app propõe no máximo n−1 transferências para n pessoas, e os saldos finais batem com a conta manual.
- [ ] `S07-C4` Cada devedor vê "você deve R$ X para Fulano" e copia, com 1 toque, o código Pix com o valor já preenchido, ou a chave.
- [ ] `S07-C5` Um membro que não deve nada a Fulano não consegue ver a chave Pix de Fulano.
- [ ] `S07-C6` O devedor marca "paguei" e o credor confirma "recebi". O saldo zera para os dois só depois da confirmação, ou quando o credor marca direto.
- [ ] `S07-C7` O credor lembra quem ainda deve com 1 toque, sem escrever a cobrança. O lembrete vai só ao devedor, não ao grupo.
- [ ] `S07-C8` O organizador define, antes do encontro, um valor fixo por pessoa e vê quem já pagou.
- [ ] `S07-C9` Uma vaquinha com meta de R$ 300 mostra quanto já foi prometido, quanto foi marcado como pago e quanto falta.
- [ ] `S07-C10` O tesoureiro cobra uma mensalidade fixa todo mês, e o grupo vê quem está em dia, sem recriar a cobrança.
- [ ] `S07-C11` Um convidado sem conta vê, pelo link pessoal que recebeu ao responder, quanto deve e para quem.
- [ ] `S07-C12` O homenageado fica fora da divisão e não vê a vaquinha do próprio presente.
- [ ] `S07-C13` Perguntado "por onde o dinheiro passa?", o participante responde que é pelo próprio banco.
- [ ] `S07-C14` O organizador escolhe se uma despesa ou cota é dividida entre os presentes ou entre os confirmados.
- [ ] `S07-C15` Ao cadastrar a chave Pix, a pessoa é avisada de que telefone, e-mail ou CPF usados como chave ficam visíveis a quem deve a ela, e o app recomenda a chave aleatória.

## S08. Gente de fora do grupo — **P1 (paridade, com o que o WhatsApp não cobre)**

**Narrativa.** Para o aniversário, Lara quer chamar os amigos do grupo, a família, o namorado de uma amiga e dois colegas de trabalho. Nenhum deles vai instalar nada só para dizer se vai. Ela quer mandar um link pelo WhatsApp: a pessoa abre no navegador, diz se vai e se leva alguém, e pronto. Só que ela não quer que um desconhecido veja as conversas do grupo, os outros encontros ou o telefone de todo mundo. Também não quer o endereço da casa dela circulando para quem nem confirmou. E, se houver rateio, o convidado precisa saber quanto pagar e o que levar.

**Pessoas.** Organizador; membro que leva acompanhante; convidado sem conta; crianças acompanhando os pais; convidado que depois quer entrar no grupo.

**Antes / durante / depois.**
- *Antes:* convite por link, resposta só com nome, acompanhantes (adultos e crianças em número), endereço só para confirmados, prazo.
- *Durante:* ver endereço e lista do que levar.
- *Depois:* ver quanto deve, ver as fotos, virar membro (opcional), pedir para apagar os dados. Os dados não ficam guardados para sempre.

**O que é difícil hoje.** Criar um grupo de WhatsApp para o evento expõe o telefone de todos. O WhatsApp já permite convidar e receber resposta de quem não tem o app, mas o convidado continua fora do resto: quanto deve, o que levar, a divisão da conta e as fotos.

*Decisão de produto: ver C.1a.*

**Critérios de sucesso.**
- [ ] `S08-C1` Um testador sem conta abre o link no navegador do celular e responde "vou, com 1 acompanhante" informando só o nome, em até 45 s, sem criar senha.
- [ ] `S08-C2` O convidado vê data, hora, lugar, o que levar e o custo, mas **não** vê a conversa do grupo, outros encontros, o histórico nem as notas.
- [ ] `S08-C3` O convidado não vê telefone nem e-mail de nenhum outro participante, exceto a chave Pix que o próprio credor escolheu mostrar a quem deve a ele.
- [ ] `S08-C4` Quando o organizador escolhe "endereço só para confirmados", quem abriu o link e não confirmou não vê o endereço exato.
- [ ] `S08-C5` Um membro informa "+2, sendo 1 criança" sem dar nome nem dados dos acompanhantes. O app não pede nome, foto nem data de nascimento de menores.
- [ ] `S08-C6` O organizador vê o total de pessoas, com acompanhantes, como um número único pronto para passar ao bar. Na lista, vê quem é membro e quem é de fora.
- [ ] `S08-C7` O organizador revoga o link. O link antigo passa a mostrar uma mensagem clara, e um link novo pode ser gerado.
- [ ] `S08-C8` No momento de responder, o convidado é informado de por quanto tempo seu nome fica guardado.
- [ ] `S08-C9` O convidado pede a remoção dos próprios dados pelo link pessoal, sem falar com ninguém.
- [ ] `S08-C10` O convidado vira membro do grupo em 1 passo, levando junto suas respostas e participações.
- [ ] `S08-C11` O organizador exige aprovação de convidados e limita acompanhantes por membro (se ligar essas opções).
- [ ] `S08-C12` Ao responder, o convidado recebe um link pessoal, com o aviso "guarde este link" e, se informar e-mail, também por e-mail. Só com ele altera a resposta, vê o próprio saldo e se autoexclui.
- [ ] `S08-C13` Com o link de convite, sem o link pessoal, o testador não vê o saldo nem altera a resposta de outro convidado.
- [ ] `S08-C14` Com "endereço só para confirmados" ligado, a aprovação pelo organizador vem ligada por padrão, e quem digitou um nome qualquer não vê o endereço antes de ser aprovado.

## S09. Conviver com o grupo de WhatsApp — **P1 (transversal)**

**Narrativa.** O grupo do Marcos vive no WhatsApp e ninguém vai abandoná-lo. Ele gostou de organizar num lugar mais arrumado, mas sabe que, se o aviso não aparecer no WhatsApp, metade não vê. E se a ferramenta exigir instalar algo antes de responder, metade nem responde. Ele quer colar no grupo um link que abra o resumo atualizado ("sexta 20h, bar X, 6 confirmados, faltam 2") e que leve direto ao lugar certo. Não quer dois lugares para conversar.

**Pessoas.** Organizador "ponte"; membros que só usam WhatsApp; membros que já usam o app; quem silencia o grupo.

**Antes / durante / depois.**
- *Antes:* compartilhar convite, votação e cobrança com prévia legível e texto pronto.
- *Durante:* compartilhar o endereço e as mudanças.
- *Depois:* compartilhar o resumo (resultados, quem deve quanto a quem).

**O que é difícil hoje.** Links genéricos caem na tela inicial. Exigir instalação no primeiro clique mata a adesão. Avisos duplicados (app e WhatsApp) irritam.

*Decisão de produto: ver C.1a.*

**Critérios de sucesso.**
- [ ] `S09-C1` A partir de qualquer encontro, votação, lista ou cobrança, o organizador compartilha no WhatsApp em até 3 toques. A prévia mostra só informação estável: título, o que se pede ("vote no lugar") e "toque para ver data, lugar e quem vai". Com endereço restrito, no máximo o bairro. Em encontro escondido de alguém, a prévia é genérica.
- [ ] `S09-C2` Um testador sem o app instalado toca no link e responde, vota ou marca um item pelo navegador. Se precisar se identificar, volta direto ao ponto onde estava.
- [ ] `S09-C3` A página aberta por um link compartilhado antes de uma mudança mostra o estado atual.
- [ ] `S09-C4` O organizador copia com 1 toque um texto de situação ("7 vão, 2 talvez, faltam: Ana, Léo").
- [ ] `S09-C5` O resumo pós-encontro (resultados, quem deve quanto a quem) pode ser copiado como texto.
- [ ] `S09-C6` O grupo usa o app inteiro com a conversa interna desligada, sem perder nenhuma função de organização.
- [ ] `S09-C7` Ao compartilhar, o WhatsApp abre com o texto pronto e só envia quando a pessoa toca em enviar.
- [ ] `S09-C8` O membro escolhe receber avisos por notificação, por e-mail, num resumo diário ou por nenhum canal.

## S10. Registrar o que acontece durante o encontro — **P1 (diferencial)**

**Narrativa.** Na mesa de Magic do Rafa sempre tem discussão sobre quem ganhou mais no mês, e com qual deck. Na pelada, alguém anota placar e artilheiro num papel que some. Num bar qualquer, Thiago e Caio jogam sinuca valendo a próxima rodada e querem anotar quem ganhou, mesmo que a saída seja "só um bar" e ninguém tenha planejado nada de jogo. Na noite de jogos, um jogo é cooperativo: todos ganham ou todos perdem. O registro tem de ser rápido, feito de pé com o celular numa mão, funcionar com sinal ruim e não depender de achar o jogo num catálogo.

**Pessoas.** Quem anota (geralmente uma pessoa); jogadores; quem só acompanha; convidado que jogou uma vez; quem contesta um resultado.

**Antes / durante / depois.**
- *Antes:* opcionalmente, sortear times, mesas ou quem começa.
- *Durante:* registrar partidas (quem jogou, vencedor, placar ou colocação, detalhe por pessoa como deck ou gols).
- *Depois:* corrigir, ver ranking por jogo, por pessoa e por período.

**O que é difícil hoje.** Ninguém quer abrir planilha no meio do jogo. Os dados ficam com uma pessoa e somem quando ela sai. Num encontro "não temático", registrar exige criar algo à parte. O convidado sem conta não entra no ranking.

**Critérios de sucesso.**
- [ ] `S10-C1` Num encontro criado como "bar", sem nada de jogo configurado, um participante acrescenta o registro de partida e lança "Thiago venceu Caio na sinuca" em até 45 s, sem sair do encontro e sem pedir licença ao organizador.
- [ ] `S10-C2` Um participante registra uma partida de 4 jogadores com vencedor em até 45 s (30 s a partir da segunda vez).
- [ ] `S10-C3` Registra uma partida de Magic com o deck de cada jogador. A busca ajuda, mas digitar à mão também funciona.
- [ ] `S10-C4` Registra um jogo de tabuleiro com colocações e pontos, e outro cooperativo (vitória ou derrota de todos).
- [ ] `S10-C5` Registra um jogo que não existe em nenhum catálogo, digitando só o nome.
- [ ] `S10-C6` Registra uma partida com um convidado sem conta, só com o nome.
- [ ] `S10-C7` Com o celular em modo avião, registra uma partida. Ao reconectar, ela aparece para os outros sem duplicar. (P2)
- [ ] `S10-C8` Corrige um resultado errado. O ranking se atualiza e fica visível quem corrigiu.
- [ ] `S10-C9` Qualquer membro vê o ranking do grupo filtrado por jogo e por período em até 3 toques. (P2)
- [ ] `S10-C10` Partindo do nome de um jogo, o testador encontra todos os encontros em que ele foi jogado.
- [ ] `S10-C11` O testador sorteia dois times equilibrados entre 10 presentes, ou mesas de 4, em até 30 s. (P2)

## S11. Quem leva o quê, e o que cada um precisa fazer — **P2**

**Narrativa.** Na ceia de Natal dos amigos, todo ano aparecem três farofas e nenhuma sobremesa. No piquenique, todo mundo leva refrigerante e ninguém leva gelo. Marina quer uma lista do que precisa (pratos, gelo, carvão, descartáveis, caixa de som) em que cada um pegue um item, sem dois pegarem o mesmo, e em que se veja o que falta. Às vezes não é um item para uma pessoa só, e sim algo que cada um precisa fazer: comprar o próprio ingresso do cinema, ler o livro do clube, trazer o próprio deck.

**Pessoas.** Organizadora ou anfitriã; quem pega item cedo; quem esquece; quem pega e desiste; convidados que também levam algo.

**Antes / durante / depois.**
- *Antes:* montar a lista (ou reaproveitar a do ano passado), cada um assume itens, ver o que falta, lembrete na véspera.
- *Durante:* marcar o que chegou.
- *Depois:* transformar o que foi comprado em despesa a dividir.

**O que é difícil hoje.** A lista no WhatsApp é editada copiando e colando a mensagem inteira, e as versões brigam. Ninguém vê o que falta.

**Critérios de sucesso.**
- [ ] `S11-C1` O organizador cria uma lista de 10 itens em até 3 min, inclusive colando texto de uma lista existente, ou copia a lista de um encontro anterior com 1 ação.
- [ ] `S11-C2` Um membro ou convidado assume um item com 1 toque, e o nome dele aparece ao lado do item para todos.
- [ ] `S11-C3` Dois participantes não conseguem assumir a mesma unidade de um item sem aviso, a não ser que o item aceite quantidade.
- [ ] `S11-C4` Itens sem responsável aparecem destacados, sem rolar a lista inteira.
- [ ] `S11-C5` Na véspera, o organizador recebe os itens sem dono, e cada pessoa é lembrada do que prometeu.
- [ ] `S11-C6` O organizador cria uma tarefa que **cada** confirmado precisa cumprir ("comprei meu ingresso", "li o livro") e vê quem já cumpriu.
- [ ] `S11-C7` Um item comprado vira despesa a dividir sem redigitar nome nem valor.
- [ ] `S11-C8` Um membro marca um item como trazido com o celular sem internet, e a marcação aparece para os outros quando a conexão volta.

## S12. Escolher o que vamos ver, ler ou jogar — **P2**

**Narrativa.** Na noite de filme, a turma perde 40 minutos rolando o catálogo. No clube do livro, a escolha do próximo livro leva um mês, ninguém lembra o que já foi lido nem quem indicou o quê. Na noite de jogos, metade quer um jogo longo e metade um rápido, e ninguém sabe quem tem qual jogo nem qual cabe para sete pessoas. Ana queria uma lista de sugestões do grupo, uma ficha mínima de cada uma (capa, duração, páginas, número de jogadores), votar entre algumas e saber na hora se o grupo já fez aquilo.

**Pessoas.** Quem sugere muito; quem só vota; quem tem o item físico; quem já viu, leu ou jogou.

**Antes / durante / depois.**
- *Antes:* sugestões com ficha mínima, votação com prazo.
- *Durante:* o escolhido fica no encontro, com uma pauta de discussão se for o clube do livro.
- *Depois:* notas individuais, média do grupo, o item passa para "já fizemos".

**O que é difícil hoje.** Sugestões viram links soltos. A enquete do WhatsApp não guarda a ficha nem o histórico. Ninguém sabe quem possui o quê.

**Critérios de sucesso.**
- [ ] `S12-C1` Um membro sugere um filme, livro ou jogo digitando parte do título, em até 30 s. Se a busca falhar ou não houver internet, cadastra só o título.
- [ ] `S12-C2` Ao sugerir, o app avisa se o grupo já viu, leu ou jogou o item, e quando.
- [ ] `S12-C3` O grupo vê a lista de sugestões pendentes e a lista do que já fez, com data.
- [ ] `S12-C4` A votação mostra a ficha mínima de cada opção sem sair dela, tem prazo e desempate pelo organizador.
- [ ] `S12-C5` Para jogos, o membro vê quem do grupo tem o item.
- [ ] `S12-C6` O vencedor aparece no encontro e, depois, na lista do que o grupo já fez.
- [ ] `S12-C7` Depois, cada participante dá nota de 0 a 5 e vê a média do grupo.
- [ ] `S12-C8` Observação, sem aprovação ou reprovação: a votação de "o quê" funciona do mesmo jeito que a de data e a de lugar, e o testador anota se o participante reconhece o padrão.

## S13. Guardar a memória do grupo — **P2**

**Narrativa.** O grupo da Sofia se encontra há quatro anos. Ninguém lembra em que bar foi o aniversário de 2024, qual foi o último livro do clube, quem ganhou o campeonato de Catan nem o que se decidiu na reunião sobre a viagem. As fotos estão espalhadas em doze celulares. A decisão está em algum lugar de uma conversa de 40 mil mensagens. Sofia queria um lugar onde o grupo visse tudo o que já fez, com fotos, observações e resultados, e onde ela tivesse anotações só dela ("emprestei o livro para a Ju").

**Pessoas.** Membros antigos; quem tira fotos; quem escreve resumos; recém-chegados curiosos.

**Antes / durante / depois.**
- *Antes:* retomar o que ficou combinado no último encontro.
- *Durante:* ata coletiva, pauta, anotações, fotos.
- *Depois:* linha do tempo, números simples, anotações privadas.

**O que é difícil hoje.** A busca no WhatsApp é por palavra e sem estrutura. Fotos se perdem. Nada liga data, lugar, pessoas e conteúdo.

**Critérios de sucesso.**
- [ ] `S13-C1` Um membro encontra o encontro de um mês específico do ano passado, por data, lugar ou título, em até 30 s.
- [ ] `S13-C2` Cada encontro passado mostra numa tela quem foi, onde, o que se decidiu, resultados e fotos.
- [ ] `S13-C3` Duas pessoas editam a ata do mesmo encontro ao mesmo tempo, e nenhum texto se perde.
- [ ] `S13-C4` Antes de salvar uma anotação, a pessoa sabe se ela é privada ou visível ao grupo. Logado com outra conta, o testador confirma que a privada não aparece.
- [ ] `S13-C5` Pendências da última ata ("próximo livro: X") aparecem no encontro seguinte da série.
- [ ] `S13-C6` Fotos de 5 pessoas diferentes ficam juntas no encontro, e uma foto anexada a um encontro passado aparece na linha do tempo.
- [ ] `S13-C7` O grupo vê o total de encontros e os 5 lugares mais frequentes, com contagem.
- [ ] `S13-C8` Encontros cancelados aparecem no histórico como cancelados, mas não contam nas estatísticas, nos rankings nem nos lugares mais frequentes.

## S14. Chegar num grupo que já existe — **P2**

**Narrativa.** Paula entrou na empresa e foi chamada para o grupo de board games, que existe há dois anos. Ela não sabe quando se encontram, onde, quanto costuma custar, quais jogos eles têm nem as regras da casa ("cada um leva um petisco"). Quer se situar sem fazer vinte perguntas e sem ler dois anos de mensagens. Também quer saber se vai ver o que o grupo fez antes de ela chegar.

**Pessoas.** Recém-chegada; quem convidou; administrador do grupo; membros antigos.

**Antes / durante / depois.**
- *Antes:* aceitar o convite ou pedir para entrar, ver o resumo do grupo, confirmar presença no próximo.
- *Durante:* passar a aparecer nos registros e rankings.
- *Depois:* ver o histórico antigo, se o grupo permitir.

**O que é difícil hoje.** A informação importante está enterrada no chat. Os combinados só existem na cabeça dos veteranos.

**Critérios de sucesso.**
- [ ] `S14-C1` A recém-chegada entra pelo convite e, em até 2 min, responde ao testador quando é o próximo encontro, onde é e qual a regra principal do grupo.
- [ ] `S14-C2` Ela encontra os combinados fixados do grupo sem rolar conversas, mesmo com a conversa interna desligada.
- [ ] `S14-C3` Ela vê os 3 lugares mais frequentes e, se houver, a lista de jogos do grupo e quem tem cada um.
- [ ] `S14-C4` O administrador define se novatos veem os registros anteriores à entrada. A recém-chegada é informada da regra ao entrar.
- [ ] `S14-C5` Ela confirma presença no próximo encontro sem ajuda.
- [ ] `S14-C6` Num grupo fechado, o pedido de entrada aparece para o administrador, que aprova com 1 ação.
- [ ] `S14-C7` Notas privadas de outros membros nunca aparecem para ela.

## S15. Festa com homenageado ou surpresa — **P2**

**Narrativa.** Os amigos do Gui querem fazer uma festa surpresa e comprar um presente juntos. O problema é que o Gui está no grupo. Hoje eles criam um grupo paralelo "sem o Gui", alguém esquece e manda no grupo principal, e a surpresa acaba. Em outro caso, a própria Lara organiza o aniversário dela num bar com limite de 50 pessoas, convida gente de três círculos que não se conhecem e precisa passar ao bar um número fechado até um prazo.

**Pessoas.** Homenageado (às vezes escondido); comissão organizadora de 2 ou 3 pessoas; quem coordena o presente; convidados de vários círculos.

**Antes / durante / depois.**
- *Antes:* combinar tudo sem que uma pessoa perceba nada. Vários organizadores. Vaquinha. Reservar com número. Combinar quem distrai o homenageado.
- *Durante:* lembrar o horário de chegada do homenageado. Lista de presença na porta.
- *Depois:* revelar o encontro ao homenageado. Fotos. Fechar a vaquinha.

**O que é difícil hoje.** O grupo paralelo vaza. Contar confirmados de várias fontes. A surpresa também vaza por contadores ("o grupo teve 13 encontros este mês") e por notificações.

**Critérios de sucesso.**
- [ ] `S15-C1` O organizador cria um encontro no grupo, escondido de um membro específico, em até 2 min.
- [ ] `S15-C2` Logado como o membro escondido, o testador não encontra **nenhum** vestígio do encontro: lista, avisos, busca, histórico, contagem de encontros, lugares mais frequentes, rankings, despesas, vaquinhas, página pública, lugares novos cadastrados para a festa, sugestões da lista do grupo, exportação para a agenda, prévia do link e lembretes de pagamento. Vale também se ele for administrador do grupo.
- [ ] `S15-C3` Depois da festa, o organizador revela o encontro com 1 ação, e o homenageado passa a ver fotos e registros.
- [ ] `S15-C4` Duas ou três pessoas têm os mesmos poderes de organização sobre o mesmo encontro.
- [ ] `S15-C5` Um aniversariante convida pessoas de 3 círculos para um único encontro, sem criar um grupo novo e sem expor o grupo principal.
- [ ] `S15-C6` O organizador vê a estimativa de presença (confirmados mais acompanhantes) como um número único, em até 2 toques.
- [ ] `S15-C7` Na porta, alguém marca a presença de 50 pessoas com busca por nome, sem travar.
- [ ] `S15-C8` O homenageado tem uma lista de presentes visível aos convidados. A marcação "já comprado" fica visível a todos, menos a ele.

## S16. Amigo oculto — **P2 (sazonal)**

**Narrativa.** A família e os amigos da Renata fazem amigo oculto no Natal. Todo ano alguém sorteia com papelzinho. Uma pessoa tira a si mesma, casais não querem se tirar e quem mora longe fica de fora do sorteio presencial. A lista de desejos de cada um vive num áudio, e ninguém lembra o valor combinado. Renata também participa, então ela mesma não pode saber quem tirou quem. Uma pessoa entra depois do sorteio, e outra desiste.

**Pessoas.** Organizadora que também participa; participantes; casais (restrição); quem mora longe; parentes de fora do grupo; quem entra ou sai depois.

**Antes / durante / depois.**
- *Antes:* participantes, restrições, valor, data da revelação, sorteio, cada um vê só quem tirou, listas de desejos, lembrete para comprar.
- *Durante:* revelação.
- *Depois:* guardar quem tirou quem, para não repetir no ano seguinte.

**O que é difícil hoje.** O sigilo depende de confiança. As restrições são feitas à mão. Refazer o sorteio quando alguém entra ou sai. Sites de sorteio ficam separados de tudo.

**Critérios de sucesso.**
- [ ] `S16-C1` O organizador cadastra 10 participantes, 2 restrições de par, valor sugerido e data da revelação, e sorteia em até 3 min.
- [ ] `S16-C2` Cada participante vê só quem tirou. O organizador participante não consegue ver nenhum outro par, nem pela interface nem pelos avisos.
- [ ] `S16-C3` Em 10 sorteios de teste, ninguém tira a si mesmo nem viola uma restrição.
- [ ] `S16-C4` Quando alguém entra ou sai depois do sorteio, o organizador ajusta o mínimo possível (padrão) ou, como exceção e com aviso, refaz o sorteio inteiro. Os afetados são avisados de que o resultado anterior não vale.
- [ ] `S16-C5` Cada participante edita a própria lista de desejos (texto, links, faixa de preço) a qualquer momento, e quem o tirou a vê. Para quem não tem conta (convidado, bebê, criança), a lista é mantida pelo próprio convidado no link pessoal ou por um organizador.
- [ ] `S16-C6` Um participante de fora do grupo participa pelo link, sem ver o resto do grupo.
- [ ] `S16-C7` Se o organizador ativar, o sorteio evita repetir os pares do ano anterior.
- [ ] `S16-C8` Depois da data de revelação, o resultado fica visível a todos no histórico, se o grupo quiser.
- [ ] `S16-C9` Com restrições impossíveis (3 pessoas, duas delas um casal), o app explica por que não dá e não sorteia.

## S17. No dia e no local, inclusive sem sinal — **P2**

**Narrativa.** O piquenique é num parque enorme. O show tem 30 mil pessoas. A loja de cards fica num subsolo sem sinal. A trilha não tem internet, e a chácara tem um Wi-Fi que cai. Lívia está atrasada e quer avisar "chego em 20 min" sem abrir uma conversa inteira. Quem chegou primeiro quer dizer "estamos perto do lago, toalha vermelha". Na trilha, o grupo quer saber se todos voltaram. E é justamente nesses lugares que alguém quer ver o endereço, conferir a lista, lançar o gasto do gelo ou anotar o placar.

**Pessoas.** Quem está a caminho; quem já chegou; quem se perde; quem anota no local; organizador.

**Antes / durante / depois.**
- *Antes:* instruções de chegada e ponto de encontro junto do endereço. O encontro do dia fica disponível no aparelho.
- *Durante:* "a caminho", "cheguei", "atrasado X min", "não vou mais". Consultar e registrar sem rede.
- *Depois:* "voltei" (trilha, viagem). Sincronizar sem perder nem duplicar.

**O que é difícil hoje.** A conversa vira "onde vocês estão?" várias vezes. Compartilhar localização em tempo real é invasivo. Sem sinal, nada carrega.

*Decisão de produto: ver C.1a.*

**Critérios de sucesso.**
- [ ] `S17-C1` O organizador adiciona instruções de chegada e um ponto de encontro (texto, foto ou pino) em até 1 min, e eles aparecem junto do endereço.
- [ ] `S17-C2` Um participante avisa "atrasado 20 min" ou "cheguei" com no máximo 3 toques, e o organizador vê o aviso quando houver conexão.
- [ ] `S17-C3` Numa trilha, o organizador vê quem marcou "voltei" e quem ainda não marcou.
- [ ] `S17-C4` Nenhuma localização em tempo real é compartilhada sem a pessoa ligar isso explicitamente e por tempo limitado.
- [ ] `S17-C5` Em modo avião, depois de ter aberto o encontro com conexão nas últimas 24 h, o testador vê data, hora, endereço, instruções, confirmados e lista do que levar.
- [ ] `S17-C6` Em modo avião, o testador registra uma despesa, uma partida e um item trazido. Ao reconectar, tudo aparece para outro membro sem duplicar.
- [ ] `S17-C7` O app mostra de forma clara o que ainda não foi enviado.
- [ ] `S17-C8` Se duas pessoas marcaram o mesmo item offline, o app resolve sem perder registro e mostra o resultado.
- [ ] `S17-C9` Uma ação que exige rede (votar, sortear) avisa isso antes de a pessoa preencher tudo.

## S18. "Bora hoje?" (encontro espontâneo) — **P2**

**Narrativa.** Sexta, 17h. Caio manda "alguém topa um bar hoje?". Não dá tempo de votar data nem lugar com prazo de três dias. Ele quer jogar a ideia em segundos, ver quem topa nas próximas horas e, se der três pessoas, fechar um lugar perto de todos. No meio da noite surge uma sinuca e, no fim, uma conta para dividir. Quem só vê a mensagem no dia seguinte não quer ter sido incomodado. E às vezes são só três amigos, sem grupo nenhum.

**Pessoas.** Quem puxou; quem está livre; quem silencia avisos de última hora.

**Antes / durante / depois.**
- *Antes:* lançar a ideia em segundos, sem saber ainda onde, e saber se junta gente suficiente.
- *Durante:* decidir o lugar em minutos e acrescentar o que surgir (sinuca, conta).
- *Depois:* a conta dividida. O encontro entra no histórico mesmo improvisado.

**O que é difícil hoje.** Ferramentas de organização pedem dados demais, então tudo fica no chat e nada fica registrado.

**Critérios de sucesso.**
- [ ] `S18-C1` O organizador cria um encontro para hoje, sem lugar definido, em até 30 s.
- [ ] `S18-C2` Os únicos campos obrigatórios são título (ou tipo) e dia.
- [ ] `S18-C3` O organizador abre uma escolha rápida de lugar com prazo de 30 a 60 min.
- [ ] `S18-C4` Depois de criado, o organizador ou um participante acrescenta registro de partida e divisão de conta.
- [ ] `S18-C5` Um membro que desligou avisos de encontros de última hora não recebe notificação.
- [ ] `S18-C6` O testador cria um encontro com 3 amigos sem criar nem escolher um grupo.

## S19. Sair do grupo e controlar meus dados — **P2**

**Narrativa.** Fernanda saiu do grupo depois de uma briga. Não quer mais ser marcada nem ver o que o grupo escreve, mas também não quer que os placares antigos fiquem quebrados. Outro membro quer apagar a conta e pergunta o que acontece com as fotos e as divisões de conta em que aparece. Um pai quer levar o filho de 10 anos ao piquenique sem cadastrar a criança.

**Pessoas.** Quem sai; quem fica; administrador; credor de uma dívida em aberto; menores como acompanhantes.

**Antes / durante / depois.**
- *Antes:* saber quem vê o quê de mim.
- *Durante:* não se aplica.
- *Depois:* sair, baixar meus dados, apagar a conta. O histórico do grupo continua coerente.

**O que é difícil hoje.** Ninguém sabe o que fica e o que some quando alguém sai.

**Critérios de sucesso.**
- [ ] `S19-C1` Antes de salvar uma anotação ou foto, a pessoa sabe quem vai poder vê-la.
- [ ] `S19-C2` Ao sair do grupo, a pessoa escolhe entre manter o nome nos registros passados ou ser pseudonimizada com um rótulo único ("ex-membro 2"), e deixa de receber avisos.
- [ ] `S19-C3` Ao pedir exclusão da conta, a pessoa lê o que será apagado (notas privadas, lista de desejos, chave Pix, fotos e arquivos que ela enviou) e o que será pseudonimizado com rótulo único (presenças, partidas, despesas, mensagens e trechos de ata), e baixa uma cópia antes.
- [ ] `S19-C4` Uma dívida em aberto continua visível ao credor depois da saída ou exclusão, com o nome pseudonimizado.
- [ ] `S19-C5` Uma criança entra só como "+1 criança", sem nome nem foto obrigatórios.
- [ ] `S19-C6` Um administrador remove um membro, e o membro é avisado.
- [ ] `S19-C7` Uma pessoa pede a remoção de uma foto em que aparece, mesmo enviada por outro membro.
- [ ] `S19-C8` Um membro removido continua acessando, em leitura, as próprias notas privadas daquele grupo, e elas entram na exportação.
- [ ] `S19-C9` Quando o último administrador tenta sair, o app pede que ele transfira o papel antes.

## S20. Grupos que se juntam, se misturam ou se dividem — **P3**

**Narrativa.** O grupo de Magic da loja e o da faculdade começaram a jogar juntos e viraram, na prática, um só. Cada um tinha seu ranking, seus lugares e suas observações. Em outro caso, dois grupos querem fazer **um** churrasco juntos sem se fundir. E, do grupo grande da faculdade, cinco pessoas criaram uma tradição de cinema mensal e querem um grupo menor sem perder o vínculo com o maior.

**Pessoas.** Administradores de cada grupo; pessoas nos dois; pessoas em só um, que talvez não queiram a fusão.

**Antes / durante / depois.**
- *Antes:* decidir juntar. Ver o que acontece com rankings, lugares, histórico, dívidas e encontros futuros. Avisar os membros.
- *Depois:* um grupo novo com o histórico estruturado junto. Os antigos ficam só para leitura.

**O que é difícil hoje.** Não há como. Cada grupo de WhatsApp é uma ilha.

**Critérios de sucesso.**
- [ ] `S20-C1` Um administrador de cada grupo aprova a fusão. Nenhum grupo é fundido por decisão de um lado só.
- [ ] `S20-C2` Antes de confirmar, o administrador vê o que será juntado (membros, encontros, lugares, rankings), o que não será (notas privadas, conversas antigas, dívidas ligadas aos encontros de origem) e quem passará a ver o quê. Também aceita explicitamente que os registros estruturados de cada grupo ficarão visíveis aos membros do outro.
- [ ] `S20-C3` Todos os membros são avisados antes da fusão, com prazo, e quem estava em só um grupo pode optar por não entrar no novo. Quem não entra aparece no novo grupo com rótulo pseudonimizado. A fusão só vale ao fim do prazo e pode ser cancelada até lá.
- [ ] `S20-C4` Depois da fusão, o ranking do grupo novo soma as partidas dos dois, sem contar duas vezes quem estava nos dois. Os rankings também podem ser vistos separados por origem.
- [ ] `S20-C5` Um lugar que existia nos dois grupos aparece uma vez (ou o app pede confirmação para unir), com as observações dos dois, identificadas pela origem.
- [ ] `S20-C6` Conversas, atas e fotos antigas do grupo A continuam visíveis só para quem era de A, a menos que os administradores dos dois grupos as abram, com aviso a todos.
- [ ] `S20-C7` Os encontros futuros dos dois grupos aparecem no novo grupo, com as respostas já dadas. Os grupos antigos ficam só para leitura e apontam para o novo.
- [ ] `S20-C8` Um encontro feito por dois grupos sem fusão é visível para membros dos dois e invisível para quem não está em nenhum.
- [ ] `S20-C9` Um administrador cria um subgrupo a partir de membros de um grupo existente em até 2 min, com vínculo visível ao grupo de origem.

### Resumo de prioridade

| Prioridade | Cenários | Papel |
|---|---|---|
| P1 | S01 marcar e saber quem vai; S06 mudança; S08 convidados | paridade (tão fácil quanto o WhatsApp) |
| P1 | S02 data; S03 lugar; S04 vagas e quórum; S05 recorrente; S07 dinheiro; S10 registrar durante | diferencial |
| P1 | S09 WhatsApp | transversal |
| P2 | S11 quem leva o quê; S12 o que fazer; S13 memória; S14 recém-chegado; S15 homenageado e surpresa; S16 amigo oculto; S17 no dia e sem sinal; S18 espontâneo; S19 sair e meus dados | — |
| P3 | S20 fusão, evento entre grupos, subgrupo | — |

Dentro dos cenários P1, os critérios marcados (P2) dependem de blocos de fase F2 ou F3 e não entram na primeira rodada. Em S04, S05 e S10, a primeira rodada também serve para diagnosticar o que o app já faz hoje.

---

# B. Exemplos de eventos

O primeiro cenário listado é o principal. A coluna "Blocos sugeridos" usa as chaves da parte C. Colchetes indicam o modelo ou o modo do bloco. "Núcleo" quer dizer que não há bloco a ligar. A coluna parte do pacote correspondente de C.5, com as diferenças anotadas. `places` vem ligado em todo grupo e não é listado. S01, S06 e S09 valem para todos os eventos, e as linhas indicam onde testá-los.

| # | Evento | Cenários | O que é específico | Blocos sugeridos |
|---|---|---|---|---|
| E01 | **Magic: The Gathering semanal** (Commander, casa de alguém ou loja) | S05, S10, S04, S17, S13, S14 | Recorrente. Mesas de 4 em "cada um por si", várias partidas por noite. Deck e comandante de cada jogador. Ranking por temporada. Anfitrião rotativo. Loja em subsolo sem sinal. Às vezes há vaga limitada na mesa da loja. | `recurrence`, `capacity`, `match_results`[commander], `leaderboard`, `team_draw`[mesas], `backlog`[decks] |
| E02 | **Draft ou pré-release de Magic em loja** | S04, S07, S10 | Vagas em múltiplos de 8. Valor fixo por pessoa pago à loja (boosters). Rodadas suíças 1x1. Premiação. | `capacity`, `collection`[valor fixo], `match_results`[bracket suíço], `leaderboard` |
| E03 | **Jogos de tabuleiro** | S12, S10, S11, S02, S14 | Escolher o jogo pelo número de confirmados e pela duração. Quem tem qual jogo e quem leva. Pontos por jogador. Jogos cooperativos (todos ganham ou perdem). Ordem de quem começa. | `backlog`[jogos], `poll`, `match_results`[board_game_scores, cooperativo], `leaderboard`, `team_draw`[ordem], `checklist`, `ratings` |
| E04 | **Noite de jogos** (cartas, jogos de festa, videogame) | S10, S11, S05, S12 | Vários jogos na mesma noite. Resultados informais e ranking da noite. Comida dividida. Anfitrião em rodízio. | `recurrence`, `poll`, `match_results`, `leaderboard`, `checklist`, `expense_split` |
| E05 | **Esporte presencial: pelada semanal** | S04, S05, S07, S10, S06, S14 | Mínimo de 10 e máximo de 14, com fila. Mensalidade da quadra. Regra comum: quem confirmou e faltou sem avisar paga (divisão por confirmados, não por presentes). Sorteio de times equilibrados. Placar e artilheiro. Chuva cancela. Mensalistas e avulsos. | `recurrence`, `capacity`, `collection`[mensalidade], `team_draw`, `match_results`[team_score, artilheiro], `leaderboard`, `carpool` |
| E06 | **Esporte presencial: vôlei de praia, beach tennis, corrida** | S04, S17, S06 | Depende do clima. Ponto sem endereço formal ("perto do posto 6"). Duplas rotativas. Na corrida, tempo pessoal em vez de partida. | `capacity`, `arrival`, `team_draw`, `match_results`[tempos] |
| E07 | **E-sports** (LAN, FIFA na casa de alguém, campeonato entre amigos) | S10, S11, S07 | Chaveamento ou pontos corridos. Equipes. Jogo e personagem por partida. Quem leva console, controles e cabos. Inscrição paga. Parte pode ser remota. | `team_draw`, `match_results`[bracket, personagem], `leaderboard`, `checklist`, `collection`[inscrição] |
| E08 | **Assistir final de campeonato ou Copa num bar**, com palpites | S03, S04, S10, S18 | Horário fixo pelo jogo. O bar lota, então a reserva precisa de número. Palpites de placar só por diversão: bolão com dinheiro fica fora. Conta do bar. | `place_poll`, `capacity`, `poll`[palpite], `leaderboard`, `expense_split` |
| E09 | **Cinema** (sessão no shopping) | S02, S12, S11, S07 | Filme e sessão escolhidos juntos. Ou cada um compra o próprio ingresso (tarefa por pessoa), ou uma pessoa compra para todos (adiantamento). Lugares lado a lado. Nota depois. | `date_poll`, `poll`, `backlog`[filmes], `checklist`[por pessoa], `expense_split`, `ratings` |
| E10 | **Noite de filme em casa** | S12, S11, S13, S01, S09 | Escolher o filme numa lista de pendentes do grupo. Pipoca e bebida. Anfitrião rotativo. Nota e comentário. "O que já vimos". | `backlog`[filmes], `poll`, `checklist`, `ratings` |
| E11 | **Clube do livro mensal** | S05, S12, S13, S14, S11 | Livro escolhido com 1 ou 2 meses de antecedência. Meta de leitura ("li"). Pauta de perguntas. Ata. Pendências que passam para o próximo encontro. Novatos entram no meio. | `recurrence`, `backlog`[livros], `poll`, `agenda`[pauta], `minutes`, `ratings`, `checklist`[por pessoa] |
| E12 | **Aniversário em bar** (o aniversariante organiza) | S15, S08, S04, S07, S01, S09 | Convidados de vários círculos que não se conhecem. Limite e prazo exigidos pelo bar. Rateio do open bar ou cada um paga o seu. Bolo por vaquinha escondida do próprio aniversariante, que é o organizador. | pacote `birthday` + `expense_split` (rateio do open bar); `collection` com `hidden_from` |
| E13 | **Festa surpresa** | S15, S08, S07, S17 | O homenageado é membro do grupo e não pode ver nada. Vaquinha do presente. Quem distrai o homenageado. Horário de chegada antes dele. Revelação depois. | público "todos exceto X" (núcleo), `guests`, `collection`, `checklist`, `arrival`, `media` |
| E14 | **Aniversário infantil** (filho de alguém do grupo) | S08, S15, S19 | Pais de outras crianças como convidados de fora. Crianças só como número. Fotos com crianças com visibilidade restrita. Lista de presentes. | `guests`, `checklist`, `wishlist`, `media` |
| E15 | **Bar / happy hour** | S03, S07, S06, S10, S01, S09 | Lugar decidido em cima da hora. Muda de bar no meio da noite. Pessoas chegam em horários diferentes. Conta com consumo desigual e quem não bebe. | `place_poll`, `expense_split` |
| E16 | **Saída sem tipo em que rola uma sinuca** (encontro personalizado) | S10, S07, S18 | Começa sem nenhum bloco. No meio da noite, um participante acrescenta o registro de resultado sem pedir licença. **Teste-chave do requisito 3.** | núcleo + `match_results` e `expense_split` acrescentados na hora |
| E17 | **"Alguém topa um bar hoje?"** | S18, S03, S10, S07 | Criado com 2 a 6 h de antecedência, sem lugar. Mínimo de 3 pessoas. Votação de lugar com prazo curto. Pode não ter grupo. | núcleo + `place_poll`[rápido], `match_results`, `expense_split` na hora |
| E18 | **Restaurante** (jantar do grupo) | S03, S04, S07, S02, S01, S09 | Reserva com número fechado até um prazo. Restrições alimentares. Taxa de serviço. Divisão igual ou por consumo. Nota do lugar. | `place_poll`, `capacity`, `expense_split`, `ratings` |
| E19 | **Piquenique** | S11, S06, S17, S07 | Chuva pode mudar ou adiar (plano B). Ponto exato dentro do parque. Lista do que levar é o centro. Crianças. Sinal fraco. | `checklist`, `arrival`, `expense_split`, `media` |
| E20 | **Churrasco** (casa de alguém ou chácara) | S02, S07, S11, S08 | Compras feitas por 2 ou 3 pessoas com valores diferentes. Quem não bebe paga menos. Aluguel com valor fixo. Endereço privado só para confirmados. Caronas. | `date_poll`, `checklist`, `expense_split`, `collection`, `guests`, `carpool` |
| E21 | **Reunião** (planejar viagem, comissão de formatura, república) | S02, S13 | Pauta, decisões registradas, encarregados com prazo. Pode ser presencial ou por chamada. | `date_poll`, `agenda`[pauta], `minutes`, `checklist`, `poll` |
| E22 | **Festa de Natal / confraternização de fim de ano** | S02, S11, S07, S16, S08 | Data disputada em dezembro. Cada um leva um prato. Amigo oculto no mesmo dia. Cônjuges e filhos de fora do grupo. | `date_poll`, `place_poll`, `checklist`, `expense_split`, `guests`, `secret_draw`, `wishlist`, `media` |
| E23 | **Amigo oculto** (avulso, inclusive à distância) | S16, S08 | Sorteio semanas antes, revelação presencial. Restrições de par. Valor sugerido. Parentes de fora. Desistências. | `secret_draw`, `wishlist`, `guests` |
| E24 | **Viagem ou fim de semana em casa alugada** | S02, S07, S11, S17 | **Vários dias: testa o limite do modelo "um encontro".** Presença por dia (ver D-Q11). Sinal e saldo pagos em etapas. Quartos. Caronas. Programação por dia. Muitas fotos. | `date_poll`, `collection`, `expense_split`, `carpool`, `checklist`, `agenda`[programação], `media`, `arrival` |
| E25 | **Show ou festival** | S07, S04, S17, S11 | Ingresso comprado meses antes, por lotes. Uma pessoa compra para várias, ou cada um compra o seu. Reembolso se alguém desiste. Ponto de encontro na multidão. | `collection`, `checklist`[por pessoa], `arrival`, `carpool` |
| E26 | **Trilha ou cachoeira** | S17, S06, S11 | Sem sinal. Confirmar que todos voltaram. Horário de saída rígido. Caronas. Clima. | `arrival`, `carpool`, `checklist` |
| E27 | **Campanha de RPG de mesa** | S05, S02, S13 | Elenco fixo. Sem o mestre não há sessão (pessoa indispensável). Resumo da sessão anterior. Notas privadas dos jogadores. Não há vencedor. | `recurrence`, `date_poll`[indispensável], `capacity`[mínimo], `minutes`, `personal_notes` |
| E28 | **Quiz ou trivia no bar** | S04, S10 | Equipes com limite de pessoas. Pontuação e colocação. | `capacity`, `team_draw`, `match_results`, `leaderboard` |
| E29 | **Karaokê** | S07, S12 | Sala alugada por hora (cota). Horário de fim. Voto de melhor apresentação. | `collection`, `poll` |
| E30 | **Chá de casa nova ou chá de bebê** | S15, S08 | Lista de presentes com "já comprado" escondido do homenageado. Convidados de vários círculos. Visitas espalhadas no dia. | `wishlist`, `guests`, `media`, `checklist` |
| E31 | **Festa junina ou festa temática da turma** | S11, S07, S08 | Cada um leva um prato típico. Fantasia. Concurso de melhor fantasia. Convidados. | `checklist`, `poll`, `expense_split`, `guests` |
| E32 | **Evento entre dois grupos** (churrasco da turma com o time de futebol) | S20, S08 | Membros de dois grupos, sem fusão. Quem vê o quê. A quais estatísticas as partidas pertencem. | núcleo (público com membros de dois grupos), `guests`, `expense_split` |
| E33 | **Almoço de domingo em família estendida** | S08, S19, S11 | Menores de idade. Pessoas sem smartphone. Quem leva o quê. | `checklist`, `guests` |
| E34 | **Fusão de dois grupos de Magic** (loja e faculdade) | S20, S10, S13 | Rankings, lugares e observações dos dois lados. Pessoas nos dois grupos. Séries de quinta e encontros futuros nos dois. | núcleo (fusão), `leaderboard`, `places` |
| E35 | **Subgrupo de cinema mensal** (cinco pessoas da turma grande) | S20, S05, S12 | Grupo menor com vínculo visível ao maior. Série mensal. Lista própria de filmes. | pacote `cinema` + `recurrence` |

---

# C. Arquitetura modular

## C.1 Princípios

1. **O núcleo não é bloco.** O que todo encontro precisa existe sempre e não se desliga.
2. **Um bloco corresponde a uma pergunta que a pessoa entende**, por exemplo "vamos dividir a conta?" ou "vamos registrar partidas?". Tem dados próprios e um contrato pequeno com o núcleo. Lê do núcleo e das dependências declaradas, e nunca altera dados de outro bloco.
3. **Nenhum bloco é de uma atividade.** O que é específico de Magic, futebol, tabuleiro ou e-sports (deck, comandante, artilheiro, personagem, chaveamento) vira modelo de campos ou formato de um bloco genérico. Por isso qualquer bloco serve em qualquer encontro, inclusive no bar com sinuca.
4. **Se ligar um bloco sempre exige ligar outro, os dois viram um só.** Por isso o Pix não é bloco (não tem uso sozinho) e a escolha do "o quê" é um modo de `poll`.
5. **Blocos com regras de visibilidade opostas não se fundem**, mesmo que a mecânica seja parecida. O sorteio secreto (ninguém vê os pares, nem o organizador) e o sorteio de times (todos veem) são blocos separados.
6. **Catálogos externos, Pix, offline e o motor de votação são capacidades de plataforma**, não blocos. Não se ligam nem se desligam por encontro.
7. **Escopos:** `group` (vive no grupo e atravessa encontros), `series` (vale para as ocorrências de uma série) e `event` (vive num encontro). Dados de participante (`wishlist`) pertencem a um `participant_ref` e são referenciados pelo encontro. **Todo bloco tem um caminho de escopo `event`:** blocos de grupo (`backlog`, `leaderboard`) também existem na versão local de um encontro ("lista deste encontro", "ranking da noite"), e o conteúdo sobe para o grupo quando o grupo tiver o bloco. Num encontro sem grupo, o catálogo é o pessoal do organizador.
8. **Pacotes são atalhos que copiam uma lista de blocos e uma configuração.** Não são tipos de encontro. Depois de aplicado, o encontro é igual a qualquer outro.

## C.1a Decisões de produto transversais (vindas da parte A)

- **Dinheiro (S07).** O app **calcula, registra e facilita**, mas **não movimenta dinheiro**. Não há custódia, intermediação nem confirmação automática de pagamento. A partir da chave que o próprio recebedor cadastrou, o app gera no aparelho um "copia e cola" ou QR estático **com o valor preenchido**. O QR estático aceita valor fixo e pode ser reutilizado, então não é preciso integrar com banco. A chave de uma pessoa só aparece para quem deve a ela.
- **Convidados (S08).** O convidado sem conta é uma figura de primeira classe, com dados mínimos: nome ou apelido e, se quiser, e-mail para avisos (com a explicação de para que serve). **Dois níveis de link:** o link de convite é compartilhável e só permite ver o resumo e responder. Ao responder, o convidado recebe um **link pessoal**, e só ele permite alterar a resposta, ver o próprio saldo e se autoexcluir. O convidado só vê aquele encontro. Crianças entram só como número. Os dados são pseudonimizados com rótulo único 90 dias depois do encontro, salvo se ele criar conta ou tiver saldo aberto.
- **WhatsApp (S09).** O app complementa o WhatsApp. Não lê nem posta nos grupos (não há caminho oficial e estável para um app de terceiros fazer isso). Gera textos e links que funcionam no navegador. A conversa interna é opcional. Para quem não tem canal no app, o texto pronto para o WhatsApp é o **caminho principal** de cobrança e aviso, e o lembrete automático é complementar.
- **Offline (S17).** Limitado e explícito: ver a linha "Offline" de C.3.

## C.2 Núcleo fixo (sempre presente)

| Chave | O que faz | Dados |
|---|---|---|
| `account` | Conta, perfil, amizades (por pedido ou código), preferências de aviso, chave Pix opcional | nome, e-mail, foto, amizades, preferências, chave Pix (cifrada, nunca em URL, só exibida dentro de uma cobrança a quem deve), nome e cidade do recebedor para o código Pix |
| `group_core` | Grupo aberto ou fechado, papéis (admin, membro), página pública opcional, **combinados e avisos fixados** (existem mesmo com a conversa desligada), blocos padrão, configurações de privacidade: novatos veem o histórico anterior?, presença individual visível?, participantes podem ligar blocos de registro? | grupo, vínculos, papéis, combinados, avisos fixados, `default_blocks`, configurações |
| `event_core` | Título, descrição, data e hora ou "a definir", **fim opcional** (vários dias), lugar ou "a definir" (texto, coordenadas ou referência a `places`), estado (proposto, marcado, adiado, cancelado, realizado) com motivo, **organizadores** (um ou mais, com os mesmos poderes), **público** (grupo todo, membros escolhidos, todos exceto X, só por link, ou membros de dois grupos), **grupo opcional** (ver D-Q9), log de mudanças com "visto por" | `event{id, group_id?, title, starts_at?, ends_at?, place_ref?, status, status_reason, audience{mode, member_ids[], excluded_ids[], reveal_at?}, bundle_origin}`, `event_role`, `event_change{field, old, new, at, by}`, `change_seen` |
| `attendance` | Vou / talvez / não vou / sem resposta. **Prazo de resposta** e **limite de acompanhantes por membro**. "A reconfirmar" depois de mudança de data. Acompanhantes em número (adultos e crianças). Resposta padrão de série ("vou sempre", "não vou nas próximas N"). Presença real marcada depois. | `rsvp{event_id, participant_ref, answer, answered_at, needs_reconfirm, plus_adults, plus_children}`, `checkin`, `rsvp_settings{deadline, max_plus_per_member}` |
| `participant_ref` | Identidade de quem participa, com id estável e três tipos: **membro**, **convidado por link** e **pessoa avulsa só com nome**, criada por qualquer participante (o jogador da sinuca, o avulso da pelada). O organizador liga a mesma pessoa avulsa entre encontros de uma série, e ela pode virar membro levando o histórico. Na pseudonimização, o nome vira um rótulo único ("Convidado 3 de Fulano", "ex-membro 2"), nunca um rótulo compartilhado. | `participant{id, kind (member, guest ou adhoc), account_id?, display_name, created_by, linked_to?}` |
| `notifications` | Push e e-mail. Preferências por pessoa e por grupo. Horário de silêncio. Resumo diário. **Lembrete automático só para quem não respondeu**, com cadência configurável por encontro. Pedido de decisão a quem está em "talvez". Silenciar encontros de última hora. Mostra ao organizador, por pessoa, o canal de alcance (notificação, e-mail ou "sem canal: avise pelo WhatsApp"). | preferências, regras de lembrete por encontro, fila de envios |
| `share` | Dois níveis de link: **link de convite** compartilhável (ver o resumo e responder) e **link pessoal** do convidado, entregue ao responder. A **prévia** do link leva só informação estável (título e "toque para ver data, lugar e quem vai"). Com endereço restrito, no máximo o bairro. Em encontro com público restrito, prévia genérica. **A página aberta** sempre mostra o estado atual. Textos prontos (situação, cobrança, aviso de mudança, resumo pós-encontro). Exportação para a agenda (.ics). Revogação e troca do link. | `share_token{event_id, token_hash, scope, revoked_at?}` |
| `history` | Linha do tempo do grupo e da pessoa, busca, números derivados (total de encontros, lugares mais frequentes, presença). Respeita o público de cada encontro e ignora cancelados. | derivado (índices) |

Justificativas de fronteira:
- **Presença é núcleo**, porque quase todos os cenários dependem dela. Um encontro "aberto, sem confirmação" seria um modo dela, não um bloco (D-Q14).
- **Público e coorganizadores são núcleo**, porque a visibilidade precisa ser aplicada da mesma forma em todas as superfícies (lista, avisos, busca, estatísticas, ranking, página pública). Se fosse um bloco, os agregados poderiam escapar ao filtro, e a surpresa vazaria.
- **O lembrete a quem não respondeu é núcleo**, porque é paridade com o WhatsApp e todo encontro precisa dele. A cadência é configurável por encontro. Como muita gente chega pelo navegador e convidados podem não ter e-mail, o canal de alcance fica visível por pessoa, e o texto pronto para o WhatsApp é o caminho principal para quem não tem canal.

## C.3 Capacidades de plataforma (não são blocos)

| Capacidade | Decisão |
|---|---|
| **Motor de votação** | `date_poll`, `place_poll` e `poll` são três blocos para a pessoa e **um só componente no código**: mesma interação, prazo, desempate, lembrete a quem não votou. |
| **`catalog_lookup`** | Adaptadores de autocompletar para Scryfall, BoardGameGeek, TMDB e Open Library, usados por `backlog`, `match_results`, `poll`, `ratings` e `wishlist`. Digitação livre **sempre** possível. Guarda só o id externo e um nome em cache. |
| **Pix** | Cada pessoa cadastra, se quiser, a própria chave no perfil. `expense_split` e `collection` geram no aparelho o "copia e cola"/QR estático com o valor. A chave só aparece para quem deve àquela pessoa naquele encontro. "Paguei" pelo devedor e "recebi" pelo credor. O app nunca recebe, guarda nem movimenta dinheiro. O código leva a chave em texto e, pelo formato BR Code, também nome e cidade do recebedor (conferir no manual). Ao cadastrar, o app recomenda a chave aleatória e avisa que telefone, e-mail ou CPF ficam visíveis a quem deve. Antes de publicar, testar o CRC do código contra o vetor de referência do manual do Banco Central. |
| **Offline** | Cache de leitura do encontro aberto recentemente. Fila de escrita para presença, `match_results`, `expense_split`, `checklist`, `personal_notes` e `arrival`. Ids gerados no aparelho e envios idempotentes: registros novos nunca colidem. Edição concorrente de campo: última escrita vence, com histórico visível. Exceção: em `expense_split`, um conflito de valor não é resolvido em silêncio. As duas versões aparecem, e quem lançou escolhe. Votações, sorteios, convites e mudanças de data ou lugar exigem rede. |
| **Filtro de público** | Aplicado no núcleo a toda leitura, inclusive agregados (contagens, lugares mais frequentes, rankings, médias, busca, avisos, exportação .ics, prévia do link). Vale também **por bloco**: `hidden_from[]` na configuração do anexo esconde um bloco de pessoas que veem o encontro (a vaquinha do presente escondida do homenageado, mesmo que ele seja o organizador). Vale inclusive contra administradores do grupo e organizadores excluídos. |
| **Registro de blocos** | Tabela única de anexos (ver C.6). Todo bloco implementa o mesmo contrato: ligar, desligar, apagar, fusão, exportação de dados pessoais. |

## C.4 Catálogo de blocos (24)

Fases: **F1** = necessário para os cenários P1. **F2** = P2, inclusive a migração dos módulos atuais para o contrato genérico. **F3** = depois.
Onde se pendura: **G** = grupo, **E** = encontro, **S** = série, **P** = pessoa.

### Decidir

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `date_poll` | Propõe datas e horários. Cada um marca "posso / posso se precisar / não posso". Pessoas indispensáveis. Prazo, desempate. Ao fechar, grava a data no encontro e **pede confirmação** a quem podia (não marca "vou" sozinho). Pode ser combinada com `place_poll` num só pedido. | opções, votos por pessoa e nível, indispensáveis, prazo, vencedora | E | núcleo (`event_core`, `attendance`) | F1 |
| `place_poll` | Votação de lugar com sugestões abertas (se o organizador permitir), escolha múltipla, prazo, desempate com autor visível. Modo rápido durante o encontro (prazo em minutos). Grava o vencedor no encontro. | opções (referência a `places` ou texto), votos, prazo, desempate | E | `places` (opcional: sem ele, as opções são texto) | F1 |
| `poll` | Enquete genérica: o que assistir, ler ou jogar, melhor fantasia, levar sobremesa? Opções em texto, de catálogo ou do `backlog`. Escolha única ou múltipla, voto anônimo opcional, prazo, desempate. Modo **palpite**: o organizador informa a resposta certa depois, e os acertos podem alimentar o `leaderboard`. **Sem dinheiro.** O vencedor pode ir para o encontro e para `ratings`. | `poll{question, mode, deadline, anonymous}`, `poll_option{label, catalog_ref?, backlog_item_id?}`, `poll_vote`, `poll_answer` | G+E | `backlog`, `leaderboard` (ambas opcionais) | F1 |
| `places` | Lugares conhecidos: nome, endereço, coordenadas, id externo, links para Google Maps, Apple Maps e Waze, observações do grupo, observações privadas, contagem de visitas. Ligado por padrão em todo grupo novo. | `place`, `place_note{group_id?, author_id, visibility, text}`, visitas | G (catálogo; num encontro sem grupo, o catálogo é o pessoal do organizador) + referência no E | — | F1 |

### Comparecer

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `capacity` | Limite de vagas. **Mínimo para acontecer** com prazo e aviso "não garantido". Fila de espera com promoção automática. Depois do prazo de resposta (núcleo), novas respostas exigem aprovação, se o organizador ligar isso. | limite, mínimo, prazo, fila ordenada, log de promoções | E (padrão no G) | `attendance` | F1 |
| `recurrence` | Série semanal, quinzenal, mensal ou "toda 1ª quarta" (tipo RRULE). Lugar e blocos padrão da série. Exceções por ocorrência (pular, mover, trocar anfitrião). "Desta e das próximas". Rodízio de anfitrião. Antecedência de abertura. | regra, lugar padrão, blocos padrão, exceções, rodízio | S (no G) → gera E | `event_core` | F1 |
| `guests` | Convite por link a quem não é membro. Resposta só com nome (contato opcional). Pergunta opcional ao confirmar (restrição alimentar). Endereço só para confirmados (opcional). Visão restrita ao encontro. Participação em divisão de conta, lista e amigo oculto. Revogação. Autoexclusão pelo link. Pseudonimização com rótulo único 90 dias depois do encontro ("Convidado 3 de Fulano"), salvo se ele criar conta ou tiver saldo aberto (aí só depois da quitação ou do perdão, com aviso), informada na hora da resposta. Conversão em membro. Aprovação de convidados (ligada por padrão com endereço só para confirmados). **Link pessoal** entregue ao responder. Convidados não ligam blocos. | `guest{participant_id, display_name, contact?, personal_token_hash, invited_by, approved?, expires_at}` | E | `share`, `attendance` | F1 |
| `arrival` | Instruções de chegada e ponto de encontro (texto, foto, pino). Status por pessoa: "a caminho / cheguei / atrasado X min / não vou mais / voltei". Sem localização contínua. Localização ao vivo só por ativação explícita e temporária. | `arrival_info`, `arrival_status{participant_ref, status, minutes_late?, at}` | E | `attendance` | F3 |
| `carpool` | Caronas: quem oferece, quantas vagas, de onde sai, quem vai com quem. | ofertas, vagas, passageiros, ponto de saída | E | `attendance` | F3 |

### Levar e pagar

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `checklist` | Dois modos. **Compartilhado:** cada item tem responsável, quantidade e estado (quem leva o quê). **Por pessoa:** cada confirmado cumpre ("comprei o ingresso", "li o livro"). Itens sem dono destacados. Lembrete na véspera. Copiar de outro encontro. Converter item em despesa. | `checklist{mode}`, `item{label, qty, assignee?, state}`, `item_person_status` | E (modelo salvo no G) | `attendance` (modo por pessoa); `expense_split` (opcional, item → despesa) | F1 |
| `expense_split` | Despesas depois do fato: um ou vários pagadores. Divisão igual, por item, por pesos ou com exclusões. Inclui convidados. Menor número de transferências (n−1). Pix com valor, "paguei/recebi", lembrete privado ao devedor. Resumo compartilhável. Histórico de quem editou cada despesa. Opção "dividir entre presentes ou confirmados". | `expense{payer, amount_cents, description, photo?}`, `expense_share{person, weight}`, `settlement{from, to, amount_cents, status}` | E (resumo opcional "saldo do grupo" no G, ver D-Q3) | `attendance`; Pix (capacidade) | F1 |
| `collection` | Arrecadação antecipada em três modos: **valor fixo por pessoa** (ingresso, quadra, sinal), **vaquinha** com meta opcional (presente, bolo) e **mensalidade** recorrente do grupo (quadra do mês, com situação por pessoa e por mês). Recebedor, prazo, status por pessoa, devoluções registradas se o encontro for cancelado. Não aceita "prêmio". A cota por encontro isenta quem está em dia com a mensalidade (mensalistas e avulsos). | `collection{mode, amount_cents?, goal_cents?, period?, due_at, recipient}`, `collection_entry{person, period?, amount_cents, status, refunded_at?}` | G+E (mensalidade no G) | Pix (capacidade); `recurrence` (opcional, mensalidade) | F1 |

### Jogar e registrar

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `match_results` | Registro genérico de partidas. Participantes individuais ou times, membros ou convidados. Formatos: vencedor único, colocações e pontos, placar por time, cooperativo, tempos ou marcas, **chaveamento** (eliminatória ou suíço, que gera os confrontos). **Atributo por participante** definido por modelo (deck, comandante, personagem, gols), com biblioteca pessoal opcional para reaproveitar. Várias partidas por encontro. Correção com autoria. Funciona offline. Modelos prontos: `free`, `commander`, `one_vs_one`, `board_game_scores`, `team_score`, `bracket`. | `match{template, game_ref?, format, played_at}`, `match_entry{participant_ref, team?, rank?, score?, attributes{}}`, correções | E | `catalog_lookup`, `backlog`, `team_draw` (todas opcionais) | F1 |
| `leaderboard` | Ranking e estatísticas derivadas (vitórias, % de vitória, colocação média, artilharia, confrontos diretos) por jogo, atributo, período, temporada e origem (depois de fusão). Calcula retroativamente quando é ligado. | só configuração (temporadas, métrica, filtros); o resto é derivado | G, ou E ("ranking da noite"; num encontro sem grupo, só E) | pelo menos uma fonte: `match_results` ou `poll`[palpite] | F2 |
| `team_draw` | Monta times ou mesas entre confirmados ou presentes: manual, aleatório ou equilibrado por nível (nível visível só aos organizadores). Modo **mesas** (grupos de N, por exemplo mesas de 4 no Commander). Modo **ordem** (quem começa). Ajuste manual. **Resultado público.** | times ou mesas gerados, nível opcional por pessoa | E | `attendance` | F2 |
| `ratings` | Nota de 0 a 5 e comentário curto sobre qualquer alvo: item do `backlog`, lugar, o próprio encontro, prato ou texto livre. Média do grupo e notas individuais. | `rated_item{target_kind, target_ref?, label}`, `rating{person, score, comment}` | E (agregado no G) | `backlog`, `places` (ambas opcionais) | F2 |
| `backlog` | Lista do grupo de coisas para ver, ler, jogar ou visitar: tipo (filme, livro, jogo, deck, série, lugar, outro), quem sugeriu, **quem possui** o item físico, estado (pendente, escolhido, feito, com data e encontro). Avisa "o grupo já fez isso". Alimenta `poll`. | `backlog_item{kind, label, catalog_ref?, suggested_by, owners[], status, done_event_id?}` | G, ou E ("lista deste encontro", que sobe para o grupo quando o grupo tiver o bloco; sem grupo, lista pessoal do organizador) | `catalog_lookup` (opcional) | F2 |

### Lembrar e conversar

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `minutes` | Ata colaborativa com versões e autores. Decisões marcadas. Pendências que reaparecem no próximo encontro da série. | documento, revisões, `action_item{text, owner?, carried_to?}` | E (consolidado no G) | — | F2 |
| `personal_notes` | Anotação individual por encontro, privada ou visível ao grupo, com a visibilidade mostrada antes de salvar. | nota, autor, visibilidade | E | — | F2 |
| `agenda` | Itens ordenados em dois modos. **Pauta:** perguntas ou tópicos, com "discutido" e responsável. **Programação:** itens por horário ou dia (viagem, festival). | `agenda_item{order, time?, text, owner?, done}` | E | — | F3 |
| `media` | Fotos e arquivos do encontro, de várias pessoas, visíveis a quem tem acesso ao encontro. Visibilidade restrita opcional (fotos com crianças). | arquivo, autor, legenda, visibilidade | E (agregado no G) | — | F2 |
| `chat` | Conversa do grupo ou do encontro, com anexos e várias mensagens fixadas. **Opcional.** Proposta: desligado por padrão em grupos que declaram já ter grupo de WhatsApp (D-Q1). | mensagens, anexos, fixações | G+E | — | F2 (já existe) |

### Presentes e sorteio secreto

| Chave | O que faz | Dados | Pendura em | Depende de | Fase |
|---|---|---|---|---|---|
| `secret_draw` | Sorteio secreto com restrições (pares proibidos, não repetir o ano anterior), valor sugerido, data de revelação, ajuste mínimo quando alguém entra ou sai (sorteio completo só como exceção, com aviso), restrições impossíveis explicadas sem sortear, participantes de fora por link. **Pares invisíveis até para o organizador** pela interface. A política de privacidade diz que o operador técnico tem acesso ao banco de dados e como esse acesso é limitado. | participantes, restrições, atribuições (cifradas ou isoladas, legíveis só pelo próprio sorteador), data de revelação, histórico de anos | E | `wishlist` (opcional) | F2 (antes da próxima temporada de fim de ano) |
| `wishlist` | Lista de desejos de um participante (`participant_ref`): membro, convidado por link ou homenageado em texto livre gerido por um organizador (um bebê, uma criança). Texto, links, faixa de preço. Visível a quem o sorteou ou aos convidados. Marcação "já comprado" visível a todos menos ao dono. A lista da conta é só a origem de onde se copia. | `wish{owner_ref, event_id?, label, url?, price_range?, reserved_by?}` | E (ancorada no encontro, copiada da conta quando houver) | — | F2 |

**Contagem:** 24 chaves. `places` e `backlog` são catálogos de grupo com versão local no encontro, e `wishlist` pertence a um participante. `leaderboard` só guarda configuração. Avaliou-se tratá-lo como visão de `match_results` (23 blocos), mas ele continua bloco porque responde a uma pergunta própria ("vamos ter ranking?"), tem configuração de grupo (temporadas) e pode vir de duas fontes. Um encontro típico liga de 0 a 5 blocos.

**Mapa dos módulos atuais para os blocos (para a etapa 3 e para a migração):** "quadro de vencedores" → `leaderboard`. "Partidas de Magic", "jogos de tabuleiro" e "placar de esportes/e-sports" → modelos de `match_results`. "Avaliação de filmes" → `ratings` + `backlog`. "Clube do livro" → pacote `book_club`. "Checklist e divisão de itens" → `checklist` (e a parte de dinheiro → `expense_split`). "Ata colaborativa" e "notas de sessão" → `minutes` e `personal_notes`. "Presets" → pacotes. "Autocompletar de catálogos" → `catalog_lookup`. A migração dos **dados** já gravados tem tabela própria no passo 5 de C.7.

## C.5 Pacotes predefinidos (atalhos)

`places` vem ligado em todo grupo novo, e o lembrete a quem não respondeu é núcleo, então nenhum dos dois aparece nas listas. Cada pacote também escolhe uma ilustração e a configuração indicada entre colchetes. Na tela de criação aparecem no máximo 8 a 10 pacotes, e os demais ficam em "mais". Pacotes com mais de 5 blocos ligam os 5 primeiros da lista e mostram os outros como sugestão.

| Pacote | Blocos |
|---|---|
| `custom` | (nenhum) |
| `magic` | `recurrence`, `capacity`, `match_results`[commander], `leaderboard`, `team_draw`[mesas], `backlog`[decks] |
| `magic_store_event` | `capacity`, `collection`[valor fixo], `match_results`[bracket suíço], `leaderboard` |
| `board_games` | `backlog`[jogos], `poll`, `match_results`[board_game_scores], `leaderboard`, `team_draw`[ordem], `checklist`, `ratings` |
| `game_night` | `recurrence`, `poll`, `match_results`[free], `leaderboard`, `checklist`, `expense_split` |
| `sports` | `recurrence`, `capacity`[mínimo e máximo], `collection`[mensalidade], `team_draw`, `match_results`[team_score], `leaderboard`, `carpool` |
| `esports` | `team_draw`, `match_results`[bracket], `leaderboard`, `checklist`, `collection`[inscrição] |
| `cinema` | `date_poll`, `poll`, `backlog`[filmes], `checklist`[por pessoa], `expense_split`, `ratings` |
| `movie_night` | `backlog`[filmes], `poll`, `checklist`, `ratings` |
| `book_club` | `recurrence`, `backlog`[livros], `poll`, `agenda`[pauta], `minutes`, `ratings`, `checklist`[por pessoa] |
| `birthday` | `guests`[endereço só para confirmados], `capacity`, `collection`, `checklist`, `media`, `arrival` |
| `surprise_party` | lista de `birthday` + público "todos exceto X" (núcleo) |
| `kids_party` | `guests`, `checklist`, `wishlist`, `media`[restrito] |
| `bar` | `place_poll`, `expense_split` |
| `restaurant` | `place_poll`, `capacity`, `expense_split`, `ratings` |
| `picnic` | `checklist`, `arrival`, `expense_split`, `media` |
| `barbecue` | `date_poll`, `checklist`, `expense_split`, `collection`, `guests`, `carpool` |
| `meeting` | `date_poll`, `agenda`[pauta], `minutes`, `checklist`, `poll` |
| `christmas_party` | `date_poll`, `place_poll`, `checklist`, `expense_split`, `guests`, `secret_draw`, `wishlist`, `media` |
| `secret_santa` | `secret_draw`, `wishlist`, `guests` |
| `trip` | `date_poll`, `collection`, `expense_split`, `carpool`, `checklist`, `agenda`[programação], `media`, `arrival` |
| `outdoor` (trilha, show) | `arrival`, `carpool`, `checklist`, `collection` |
| `rpg` | `recurrence`, `date_poll`[indispensável], `capacity`[mínimo], `minutes`, `personal_notes` |
| `guesses` | `poll`[palpite], `leaderboard` (sem dinheiro) |
| `housewarming` | `wishlist`, `guests`, `media`, `checklist` |

## C.6 Regras

### Modelo de dados

Uma tabela única de anexos:
`block_attachments(scope_type: group|series|event, scope_id, block_key, config_json, state: active|hidden|purged, enabled_by, enabled_at, disabled_at)`.
Todo dado de um bloco aponta para o `scope_id` em que foi criado. "Ligado ou desligado" (`state`) é independente de "tem dados". `config_json` inclui `hidden_from[]`, aplicado pelo filtro de público. `wishlist` fica fora da tabela: é dado de participante, referenciado pelo encontro.

### Ligar

1. **Grupo:** os blocos ligados no grupo são o **padrão** para encontros criados depois. Encontros já criados não mudam. O app oferece "aplicar também aos próximos já marcados".
2. **Série:** blocos ligados na série valem para as próximas ocorrências. Blocos ligados numa ocorrência valem só nela. Mudar o padrão do grupo pergunta se deve aplicar às ocorrências futuras da série.
3. **Encontro:** qualquer bloco de escopo E pode ser ligado num único encontro, a qualquer momento (antes, durante ou depois), mesmo que o grupo não o use. O grupo não muda. Isso cobre a sinuca no bar.
4. **Dependências obrigatórias** são ligadas junto, com aviso ("Ranking precisa de Partidas; os dois foram ligados"). Dependências opcionais nunca se ligam sozinhas.
5. **Bloco de grupo alimentado por encontro:** se um encontro registra `match_results` num grupo sem `leaderboard`, as partidas ficam guardadas, e o ranking as conta quando for ligado.
6. **Pacote:** **na criação** de um encontro, o pacote escolhido **substitui** os padrões do grupo para os blocos de escopo E (ainda não há dados, então nada se perde). Num encontro **já existente**, aplicar um pacote é **união**: liga os blocos que faltam e preenche configuração só onde ainda não houver, sem desligar nem sobrescrever. Blocos de escopo G ou S do pacote entram na versão local do encontro, e o app oferece ao administrador "ligar também no grupo". `recurrence` só entra se o organizador escolher "repetir". Pacotes podem ser combinados (`bar` + `match_results`). Mudar um pacote no futuro não altera grupos nem encontros já criados. O encontro guarda `bundle_origin` só como rótulo para ícone e sugestões.
7. **Configuração mínima:** criar um encontro nunca exige escolher blocos. O padrão do grupo resolve. O "+" para acrescentar blocos fica disponível durante todo o ciclo. O app pode sugerir blocos pelo contexto (título com "sinuca" → sugerir `match_results`).

### Quem pode

8. Padrões do grupo: administradores. Blocos do encontro: organizadores e coorganizadores. Em grupos abertos, a configuração fica com os administradores. Quem organiza um encontro sem ser administrador usa a versão local dos blocos de grupo naquele encontro.
9. **Blocos de registro:** cada grupo tem a opção "qualquer participante pode ligar blocos de registro num encontro de que participa" (`match_results`, `poll`, `expense_split`, `checklist`, `personal_notes`, `media`, `ratings`). Ela vem **ligada por padrão**. Com ela desligada, membros só sugerem. Desligar blocos continua restrito aos organizadores. Convidados por link não ligam blocos. Um bloco ligado por um participante não dispara aviso ao grupo até o primeiro registro.
10. Dentro de um bloco já ligado, cada bloco tem uma permissão simples: "qualquer participante" ou "só organizador" pode adicionar registros.

### Desligar e apagar

11. **Desligar não apaga.** O bloco vai para `hidden`: some das telas de edição e dos avisos, os dados ficam guardados em leitura no histórico e voltam intactos se for religado. O aviso de desligamento diz isso e mostra o que existe ("3 partidas, 2 despesas").
12. **Apagar é outra ação** (`purged`), só do organizador (encontro) ou do administrador (grupo), com confirmação que diz quantos registros e de quantas pessoas. Os dados vão para uma **lixeira de 30 dias**, restauráveis, e depois são excluídos de vez.
13. **Dados privados de terceiros** (notas privadas, observações privadas de lugares, listas de desejos) nunca são lidos nem apagados por organizadores. Só o autor apaga, ou a exclusão da conta dele.
14. **Dependentes:** dentro do mesmo escopo, desligar uma dependência desliga os dependentes, com aviso, também sem apagar. Desligar `match_results` num encontro esconde o ranking da noite. O `leaderboard` do grupo só some se não restar nenhuma fonte.
15. **Estados protegidos:**
    - (a) `expense_split` ou `collection` com saldo aberto: o bloco pode sair da visão geral, mas devedor e credor continuam vendo o saldo até zerar ou até o credor perdoar explicitamente. Não se apaga com saldo aberto.
    - (b) `secret_draw` sorteado e não revelado: desligar mantém o sigilo para todos, inclusive o organizador. Apagar anula o sorteio e avisa os participantes, com confirmação dupla.
    - (c) Votação aberta: fechar ou descartar antes de desligar.
    - (d) Ampliar o público de "todos exceto X" para incluir X **é revelar**, e pede confirmação explícita ("Fulano passará a ver este encontro").
16. **Encontro cancelado** mantém todos os blocos e dados (por exemplo, para devolver dinheiro).
16a. **Excluir um encontro ou um grupo** segue as mesmas proteções: lixeira de 30 dias e bloqueio enquanto houver saldo aberto.

### Agregados e visibilidade

17. Agregados (`leaderboard`, lugares mais frequentes, total de encontros, frequência, médias de `ratings`, busca) **ignoram encontros cancelados** e, para cada pessoa, **ignoram encontros cujo público a exclui**, até a revelação. Contam dados de encontros em que o bloco foi desligado depois. Dados apagados saem na hora. Lugares e itens de lista criados dentro de um encontro escondido herdam o público dele até a revelação.
18. Presença individual ("quem mais falta") fica desligada por padrão. Se o grupo ligar, é visível só aos organizadores.

### Fusão de grupos (A + B → C; A e B ficam só para leitura)

19. **Consentimento:** exige o aceite de um administrador de cada grupo. Antes de efetivar, todos os membros de A e B são avisados, com prazo (proposta: 7 dias), do que passará a ser visível a quem. Quem estava em só um grupo pode optar por não entrar em C. A fusão só é **efetivada ao fim do prazo**. Até lá, C fica "em preparação", sem atividade nova, e a fusão pode ser cancelada. Depois de efetivada, não há desfazer. Quem opta por não entrar aparece em C com rótulo pseudonimizado.
20. **Pré-visualização obrigatória** do que será juntado e do que não será, com os conflitos de configuração. Ela pede aceite explícito de que os registros estruturados de A ficarão visíveis aos membros de B, e vice-versa.
21. **Membros:** união. Quem está em A e B vira uma pessoa só. Administradores de A e B viram administradores de C, ajustável.
22. **Blocos padrão de C:** união dos de A e B. Em configurações de privacidade conflitantes, **vale a mais restritiva** (se A esconde o histórico de novatos, C também esconde para quem entrar em C depois; os membros de A e B na fusão são cobertos pelo aceite da regra 20). As demais o administrador revisa na tela de fusão. Modelos conflitantes de `match_results` ficam como dois modelos, nomeados pela origem.
23. **Encontros passados:** C os **referencia** com etiqueta de origem, sem cópia nem alteração. Isso mantém A e B íntegros.
24. **Encontros futuros:** são **movidos** para C, quando a fusão é efetivada, com as respostas de presença, porque A e B ficam só para leitura. **Séries** continuam ativas em C, e o administrador decide se encerra alguma.
25. **Registros estruturados** (encontros, presença, partidas, lugares, avaliações, estatísticas) passam a ser vistos em C. **Texto livre** (conversa, atas, notas visíveis ao grupo, fotos) continua visível só para quem era membro do grupo de origem. Abrir esse texto para todos exige decisão dos administradores dos dois grupos, com aviso aos membros. Por campo: conversa, atas, notas visíveis ao grupo, fotos, comentários de avaliação e observações de lugar ficam com a origem. Nomes de itens, descrições de despesas e rótulos de lista atravessam.
26. **`places`:** lugares com o mesmo id externo, ou endereço normalizado, ou coordenadas próximas com nome parecido, são **sugeridos** para unificação. Nunca são unidos sem confirmação. As observações do grupo de cada lado ficam visíveis só a quem era daquele grupo (regra 25). As observações privadas continuam do autor.
27. **`backlog`:** itens com o mesmo id de catálogo são unificados. "Feito" vence "pendente".
28. **`leaderboard`:** recalculado em C sobre a união, sem contar duas vezes, com filtro por origem. As temporadas de A e B continuam consultáveis com o nome de origem.
29. **Dinheiro:** saldos **não** se compensam entre grupos. Cada dívida continua ligada ao encontro de origem. Marcar "paguei" e "recebi" continua possível em A e B (exceção explícita à regra de só leitura). Chaves Pix nunca são copiadas, porque são do perfil.
30. **`secret_draw` em andamento** não bloqueia a fusão: o sorteio vive no próprio encontro, que mantém participantes e sigilo.
31. **Encontros com público restrito** continuam escondidos das mesmas pessoas em C.
32. **Convidados sem conta** continuam ligados só aos encontros em que estiveram. Os dados deles não ficam visíveis aos membros do outro grupo.

### Evento entre dois grupos, sem fusão

33. O encontro pertence ao grupo do organizador. Os membros do outro grupo entram pelo público ("membros de dois grupos") como participantes com conta e veem só esse encontro. As partidas contam no grupo do organizador. A pergunta D-Q10 confirma essa escolha.

### Saída de membro, exclusão de conta e convidados

34. **Quem sai** de um grupo escolhe entre manter o nome nos registros passados ou ser pseudonimizado com rótulo único ("ex-membro 2"). Continua acessando, em leitura, as próprias notas privadas daquele grupo, e elas entram na exportação. Para de receber avisos. Saldos em aberto continuam visíveis aos envolvidos. **Papéis pendentes:** os encontros futuros que a pessoa organiza passam a um coorganizador ou administrador, os itens assumidos voltam a "sem dono", a arrecadação em que ela recebe pede novo recebedor, as caronas oferecidas são canceladas com aviso e o sorteio secreto aplica o ajuste mínimo. O último administrador precisa transferir o papel antes de sair.
35. **Exclusão de conta:** notas privadas, lista de desejos, chave Pix e as fotos e arquivos enviados pela pessoa são apagados. Presenças, partidas, despesas quitadas, mensagens e trechos de ata ficam **pseudonimizados** com rótulo único, para não quebrar rankings e saldos. Num grupo pequeno todos podem reconhecer o rótulo, então a base legal e o prazo de guarda devem constar da política de privacidade (revisão jurídica). Despesas em aberto ficam com nome pseudonimizado e o valor visível ao credor. A pessoa baixa uma cópia antes.
36. **Remoção por administrador:** o membro removido é avisado, mantém o acesso às próprias notas privadas, e os papéis pendentes são redistribuídos como na regra 34.
36a. **Fotos:** qualquer pessoa pode pedir a remoção de uma foto em que aparece. Fotos com crianças ficam restritas por padrão, e o responsável pode removê-las.
37. **Convidados:** pseudonimizados com rótulo único 90 dias depois do encontro, salvo se criarem conta ou tiverem saldo aberto (nesse caso, só depois da quitação ou do perdão, com aviso). Podem se autoexcluir pelo link pessoal.
38. **Crianças** nunca têm conta nem registro próprio, só contagem em `attendance`.

## C.7 Ordem de construção para um desenvolvedor só

| Passo | O que entra | Cenários que sustenta | Fase |
|---|---|---|---|
| 1 | Núcleo completo: público (também por bloco), coorganizadores, "visto por", encontro com fim opcional, grupo opcional (se D-Q9 for "sim"; é decisão bloqueante antes deste passo), `participant_ref` com os três tipos, link de convite e link pessoal, prévia estável, canal de alcance por pessoa, textos prontos, .ics, lembrete só para quem não respondeu, combinados fixados. Registro de blocos (`block_attachments`). | S01, S06, S09, S18 | F1 |
| 2 | Motor de votação único com `date_poll`, `place_poll` e `poll`. `places`. `guests`. | S02, S03, S08 | F1 |
| 3 | `expense_split` + `collection` + capacidade Pix. | S07 | F1 |
| 4 | `recurrence` com resposta padrão de série. `capacity` com quórum e fila. | S04, S05 | F1 |
| 5 | Migrar os módulos atuais para `match_results` (modelos), `leaderboard`, `ratings`, `backlog`, `checklist` (dois modos), `minutes`, `personal_notes`, `media`, `chat`, garantindo que qualquer um se ligue num encontro avulso e que participantes liguem blocos de registro. Inclui uma tabela de migração dos dados já gravados por módulo atual, com teste de ida e volta num grupo real. | S10, S11, S12, S13 | F1 (`match_results`, `checklist`) e F2 |
| 6 | `secret_draw`, `wishlist`, revelação de público restrito. | S15, S16 | F2 |
| 7 | Offline limitado, `arrival`, `team_draw`, formato de chaveamento, `carpool`, `agenda`. | S17, S10-C11 | F2 e F3 |

Regra de corte: um passo só começa quando os critérios P1 do passo anterior passaram no teste da etapa 3, ou viraram issues priorizadas.

## C.8 Diagrama de dependências

```mermaid
flowchart LR
  subgraph core["Núcleo (sempre ligado)"]
    event_core
    attendance
    notifications
    share
    history
  end
  subgraph platform["Capacidades de plataforma"]
    vote_engine["motor de votação"]
    catalog_lookup
    pix["Pix (copia e cola com valor)"]
    offline
  end

  event_core --> date_poll
  event_core --> recurrence
  attendance --> date_poll
  attendance --> capacity
  attendance --> guests
  share --> guests
  attendance --> arrival
  attendance --> carpool
  attendance --> team_draw
  attendance --> expense_split
  attendance -. modo por pessoa .-> checklist

  vote_engine --> date_poll
  vote_engine --> place_poll
  vote_engine --> poll

  places -.-> place_poll
  places -.-> ratings
  backlog -.-> poll
  backlog -.-> ratings
  backlog -.-> match_results
  catalog_lookup -.-> backlog
  catalog_lookup -.-> match_results
  catalog_lookup -.-> wishlist

  match_results -. fonte .-> leaderboard
  poll -. modo palpite .-> leaderboard
  team_draw -.-> match_results

  pix --> expense_split
  pix --> collection
  recurrence -. mensalidade .-> collection
  checklist -. item vira despesa .-> expense_split

  wishlist -.-> secret_draw
```

Seta cheia: dependência obrigatória. Seta tracejada: integração opcional. `leaderboard` exige pelo menos uma das duas fontes tracejadas. Blocos sem seta (`minutes`, `personal_notes`, `agenda`, `media`, `chat`) só dependem do núcleo.

---

# D. Perguntas em aberto, riscos e método para a etapa 3

## D.1 Perguntas para o dono

Cada pergunta traz a proposta deste documento. A proposta vale até o dono decidir.

| # | Pergunta | Proposta |
|---|---|---|
| D-Q1 | **Conversa interna:** ligada ou desligada por padrão em grupos novos? | Bloco opcional, desligado por padrão em grupos que declaram já ter grupo de WhatsApp. Combinados e avisos fixados ficam no núcleo, então nada essencial se perde. |
| D-Q2 | **Limite do dinheiro:** "calcula, registra e gera o Pix com valor; nunca movimenta" está certo? | Sim. Nada de custódia, intermediação, confirmação automática nem bolão com dinheiro. |
| D-Q3 | **Saldo entre encontros:** as dívidas se acumulam (útil na pelada semanal) ou cada encontro fecha o próprio acerto (útil no churrasco)? | Cada encontro fecha sozinho. O grupo pode ligar um resumo "saldo do grupo" que só soma, sem compensar automaticamente. |
| D-Q4 | **Chave Pix:** guardar no perfil (mais prático) ou o recebedor colar só no momento da cobrança, sem armazenar (mais conservador)? | Guardar no perfil, por opção da pessoa, cifrada e visível só a quem deve. Oferecer também "colar na hora". |
| D-Q5 | **Identidade do convidado:** basta nome + link (risco de alguém responder por outro) ou um login curto por e-mail com código? Os 90 dias de retenção servem? | Link de convite com nome, link pessoal entregue ao responder, revogação, aprovação ligada por padrão quando o endereço é restrito, e 90 dias. Login curto só se o teste mostrar respostas falsas. |
| D-Q6 | **Menores:** o app aceita contas de menores? Fotos de crianças? | Contas só para 18+. Crianças só como "+N criança" de um adulto. Fotos com crianças com visibilidade restrita. Isso reduz o tratamento de dados de menores, mas fotos com crianças continuam sendo dados de menores. Antes de lançar, verificar o ECA Digital (Lei 15.211/2025), que, segundo a revisão de estresse, exigiria verificação de idade confiável em vez de autodeclaração, e o enunciado da ANPD sobre bases legais para dados de crianças. Nenhum dos dois foi lido pelo conselho. |
| D-Q7 | **Novatos:** por padrão, veem o histórico anterior à entrada? | Registros estruturados sim (encontros, lugares, rankings). Texto livre (atas, notas do grupo, fotos) por escolha do grupo. |
| D-Q8 | **"Quem mais falta":** mostrar ao grupo, só ao organizador ou a ninguém? | Desligado por padrão. Se ligado, só organizadores veem. |
| D-Q9 | **Encontro sem grupo (decisão bloqueante, antes do passo 1 de C.7):** deve existir encontro avulso ("três amigos num bar hoje", aniversário com vários círculos)? | Sim, e o encontro pode virar grupo depois. A resposta muda o esquema de `places`, `backlog`, `leaderboard` e das permissões, por isso vem antes de construir o núcleo. |
| D-Q10 | **Encontro entre dois grupos:** a qual grupo pertencem partidas e estatísticas? | Ao grupo do organizador. Os membros do outro grupo participam com conta e veem só esse encontro. |
| D-Q11 | **Vários dias** (viagem, chácara): um encontro com data de fim basta, ou é preciso outra estrutura (programação por dia, despesas por dia)? | Um encontro com fim opcional mais `agenda`[programação]. Medir com E24 antes de criar outra estrutura. Incluir presença por dia como opção. |
| D-Q12 | **"Talvez"** deve virar "sem resposta" perto do prazo? | Opção do organizador em `capacity`, desligada por padrão. O pedido de decisão (`S01-C6`) vem antes. |
| D-Q13 | **Login com menos atrito:** só e-mail e senha, ou link mágico por e-mail para membros que respondem pouco? | Adicionar link mágico. Medir no teste a taxa de abandono no login. |
| D-Q14 | **Encontro aberto sem confirmação** ("estaremos no bar a partir das 18h, apareçam") existe nos seus grupos? | Se existir, é um modo da presença no núcleo, não um bloco. |
| D-Q15 | **Fusão:** efetivar só ao fim do prazo de aviso, sem desfazer depois, ou permitir desfazer já efetivada? | Efetivar ao fim do prazo, com cancelamento possível até lá. Desfazer depois de haver atividade nova em C não tem destino claro para os dados novos. |
| D-Q16 | **Prioridade do registro de resultados (S10):** P1 (como aqui) ou P2? | P1, porque é o teste direto do requisito 3 e um dos poucos motivos para trocar de app. Confirmar na validação. |
| D-Q17 | **Vocabulário na tela:** as chaves são técnicas. Que nomes as pessoas reconhecem ("Placar" ou "Partidas"? "Vaquinha" ou "Cota"?)? | Validar nos testes, com 2 opções por termo. |
| D-Q18 | **Plataforma no teste:** web móvel, iOS e Android por igual, ou web móvel primeiro? | Web móvel primeiro para convidado, resposta e voto, porque é por onde chega quem toca no link do WhatsApp. |
| D-Q19 | **Faixas assumidas:** os tamanhos e frequências da tabela inicial batem com os seus grupos? Algum passa de 40? | A validar na etapa 2. Acima de 40, moderação e ações em lote sobem de prioridade. |
| D-Q20 | **Modelos de partida:** quais formatos de `match_results` primeiro? | `commander`, `team_score`, `board_game_scores`, `free`. `bracket` depois. |
| D-Q21 | **Pacotes:** a tabela C.5 substitui os presets atuais? Algum sai (por exemplo, `meeting`)? | Manter todos. São só listas, e o custo de mantê-los é baixo. |
| D-Q22 | **Monetização futura:** existe ambição? | Se existir, revisar LGPD (base legal), Pix (cobrar taxa em pagamentos vira atividade regulada) e termos comerciais dos catálogos antes. |
| D-Q23 | **Agente de pequeno porte:** o regime simplificado da ANPD para pequenos agentes de tratamento se aplica ao Favo? | Verificar antes de lançar. Não verificado pelo conselho. |

## D.2 Riscos

| Risco | Efeito | Mitigação |
|---|---|---|
| **WhatsApp cobre o básico** (eventos com convidados sem WhatsApp, acompanhante, lembretes, endereço só após confirmar, enquetes com prazo) e segue lançando recursos | Confirmar e convidar deixam de ser motivo para trocar. Se o WhatsApp lançar divisão de conta ou recorrência com quórum, a diferenciação encolhe mais. | Tratar S01 e S08 como paridade e medi-las lado a lado com o WhatsApp. Concentrar o esforço em decisões que viram o encontro, quórum, dinheiro, registro e memória. Acompanhar o blog do WhatsApp a cada etapa. |
| **Lembretes não alcançam quem não instala o app** (convidados sem e-mail, membros só pelo navegador) | O diferencial de cobrança (S04) não funciona para quem mais precisa | Canal de alcance visível por pessoa. Texto pronto para o WhatsApp como caminho principal. E-mail opcional ao convidado, explicando para quê. |
| **Prévia do link congelada no WhatsApp** no momento do envio | O cartão antigo mostra data e lugar velhos (a falha de S06), ou vaza endereço e surpresa | Prévia só com informação estável. Aviso de mudança pronto para colar. Critério `S06-C11`. O comportamento de cache foi relatado por fontes de terceiros e não foi verificado na documentação oficial. |
| **Efeito rede:** o app só funciona se a maioria do grupo usar | O organizador abandona | Responder, votar, marcar item e ver a própria conta pelo navegador, sem instalar. Textos prontos para o WhatsApp. |
| **Configuração tediosa** (24 blocos) | Criar um encontro vira preencher formulário | Nada obrigatório na criação (S18-C1). Padrões do grupo, pacotes, "+" contextual e sugestões pelo título. Blocos raros em "mais". |
| **Escopo grande para um desenvolvedor** | Nada fica bom | Ordem de C.7 com regra de corte. Motor de votação único. Modelos de partida em vez de blocos por jogo. Contrato comum de bloco. |
| **Cansaço de notificações** | As pessoas silenciam tudo, inclusive mudanças críticas | Avisos imediatos só para mudança, cancelamento e o que exige ação da pessoa. Resumo diário. No máximo 1 cobrança automática de dinheiro. Silenciar encontros de última hora. |
| **Dinheiro gera conflito** | Erro de cálculo ou cobrança mal feita estraga amizades. Disputas de "eu paguei". | Conta auditável. Credor confirma o recebimento. Histórico de edições. Texto de cobrança neutro e privado. |
| **Pix e regulação** | Chave exposta ou adulterada. Código gerado que os bancos rejeitam. | Chave só para quem deve, nunca em URL, com recomendação de chave aleatória (o código leva a chave em texto). Testar o CRC contra o vetor de referência do Banco Central. Se um parecer jurídico apontar obrigações, reduzir a "copiar a chave". |
| **Apostas** | Bolão com dinheiro vira ferramenta de aposta, com risco legal e de remoção das lojas | Nenhum bloco registra entrada nem prêmio. Palpites só por diversão em `poll`. |
| **LGPD** | O operador é controlador dos dados de membros e convidados | Coleta mínima, retenção de 90 dias para convidados, autoexclusão, exportação, notas privadas inacessíveis a organizadores, crianças só como número, política de privacidade em português, registro de tratamento. Pseudonimização, e não anonimização, em grupos pequenos, com base legal e prazo declarados. Verificar o ECA Digital e o regime de pequeno porte da ANPD. Declarar o acesso do operador técnico aos dados. |
| **Vazamento social** (surpresa, amigo oculto, notas privadas), inclusive por dados derivados (contador, lugares mais frequentes, ranking) | Perda de confiança imediata | Filtro de público no núcleo aplicado a todos os agregados. Testes automatizados de visibilidade para público restrito e `secret_draw`. S15-C2 e S16-C2 em toda rodada. |
| **Conflitos offline** | Partidas duplicadas, itens marcados duas vezes | Ids no aparelho, envios idempotentes, offline só para criação e marcações simples, conflito visível. |
| **Fusão mal feita** | Dados misturados, texto privado exposto | Pré-visualização, aceite dos dois lados, aviso aos membros, texto livre preso à origem, efetivação só ao fim do prazo de aviso, com cancelamento até lá. |
| **Catálogos externos** (limites, termos, indisponibilidade) | Autocompletar falha | Digitação livre sempre. Cache mínimo. Verificar os termos de uso de cada API antes de lançar. |
| **"Quem viu" mal interpretado** | Quem só leu no WhatsApp parece ter ignorado | Mostrar "sem dado", não "não viu". |
| **Cenários sem pesquisa com usuários** | O produto fica calibrado só para o grupo do dono | Validar os cenários com 3 a 5 organizadores de grupos diferentes antes da etapa 3 (entrevista curta: "como foi o último encontro que você organizou?"). Incluir na etapa 3 pessoas de fora do círculo do dono. |

## D.3 Método para a etapa 3 (testes de usabilidade)

1. **Antes de testar, validar os cenários.** Na etapa 2, o dono revisa os 20 cenários, os tempos-meta e as faixas. Se possível, faz entrevistas curtas com 3 a 5 organizadores de outros grupos.
2. **Unidade de classificação: o critério, não o cenário.** Cada `Sxx-Cy` recebe uma de três classes: "suportado", "suportado mas a interação é ruim" ou "não suportado (vira issue)". Anotar tempo, número de toques e onde a pessoa travou. Cada critério não atendido vira uma issue com o ID no título.
2a. **Tipos de critério.** Só os [U] entram nas sessões, com no máximo 12 por sessão. Os [F] o dono verifica sozinho, com duas contas e relógio de homologação. Os [A] viram testes automatizados.
   - **[F] inspeção funcional:** S01-C11 (medida de referência), S03-C8 (a parte da invisibilidade), S06-C11, S07-C5, S08-C5, S08-C13, S09-C3, S13-C4 (a parte da invisibilidade), S15-C2, S16-C2, S17-C4, S19-C4, S20-C6, S20-C8.
   - **[A] teste automatizado:** S07-C2, S07-C3, S13-C3, S15-C7, S16-C3, S16-C9, S17-C8.
   - Todos os demais são [U].
3. **Rodadas pequenas e repetidas.** Cerca de 5 participantes por rodada, repetindo depois de cada correção. Como há papéis distintos (organizador, membro, convidado sem conta), usar 3 a 4 pessoas por papel quando forem dois papéis, e cerca de 3 por papel quando forem três ou mais.
4. **Quem testa.** Em cada rodada, pelo menos uma pessoa que nunca viu o app no papel de convidado sem conta e uma que resiste a instalar apps. Os critérios assumem testadores que nunca viram o app.
5. **Onde testar.** Fluxos de convidado, resposta e voto na web móvel, a partir de um link colado no WhatsApp. Fluxos de organizador nos aplicativos nativos e na web.
6. **Comparação com o WhatsApp.** Para S01 e S08, medir o mesmo fluxo no evento nativo do WhatsApp na mesma sessão (`S01-C11`).
7. **Ordem sugerida.** Cada sessão cobre no máximo 12 critérios [U], então os critérios de uma rodada se dividem entre sessões. Os critérios marcados (P2) ficam para depois.
   - Rodada 1, diferenciais P1: S03 → S02 → S07 → S10 (com o caso do bar com sinuca, E16) → S04 → S05.
   - Rodada 2, paridade e transversais P1: S08 → S09 → S01 (com a comparação) → S06.
   - Rodada 3, P2: S18 → S11 → S12 → S16 → S15 → S13 → S14 → S17 → S19.
   - Rodada 4, P3: S20.
8. **Critérios de visibilidade com duas contas** (S03-C8, S13-C4, S15-C2, S16-C2, S08-C2/C3, S08-C13): os que são [F] o dono verifica fora das sessões, com contas de teste. S08-C2/C3, que são [U], usam contas de teste preparadas antes da sessão.
9. **Testes que exigem modo avião** (S10-C7, S11-C8, S17-C5 a C8): abrir o encontro com conexão antes e só então desligar a rede.
10. **Critérios com prazo** (S01-C6, S02-C6, S03-C5, S04-C4, S04-C5, S11-C5, S16-C8): no teste, configurar prazos de 2 min ou usar o relógio de homologação.

---

# E. Mapa de concordância e divergências

## E.1 Onde as cinco respostas concordaram desde o início

- Cenários organizados pelo **problema de quem organiza** (decidir data, lugar, quem vai, pagar, levar, registrar, lembrar), não pela atividade. A atividade só aparece nos exemplos de eventos.
- **Núcleo pequeno e fixo** (encontro, presença, mudança com aviso, compartilhamento, histórico) e todo o resto em blocos.
- **Blocos genéricos com modelos.** Os módulos atuais "Magic", "board games", "sports/e-sports" e "winners board" viram um bloco de partidas com formatos, mais ranking e adaptadores de catálogo.
- **Pacotes são cópias, não vínculos.** Aplicar é união, nunca remove.
- **Desligar não apaga.** Apagar é ação separada. Dívidas em aberto e sorteios não revelados são protegidos.
- **Dinheiro:** calcular e registrar, sem custódia. O pagamento acontece no banco de cada um.
- **WhatsApp é o canal de distribuição**, não concorrente de conversa. O `chat` é opcional.
- **Convidado por link com dados mínimos**, crianças só como número, e a LGPD se aplica ao operador do serviço, mesmo com a exceção de uso particular do art. 4º, I.
- Não existe pesquisa com usuários, então prioridades e tempos são julgamento. Todas as respostas registraram confiança de 72/100 na primeira rodada e de 76/100 na segunda.

## E.2 Onde convergiram depois da revisão cruzada

| Ponto | Origem | Quem adotou ou corrigiu a própria posição |
|---|---|---|
| A base do WhatsApp é a de novembro de 2026 (convidados sem WhatsApp, acompanhante, endereço após confirmar) e a de agosto de 2026 (enquetes com prazo). Confirmar presença é paridade, não diferencial. | B, D, E | A e C (citavam só o post de 2024) |
| Encontro espontâneo como cenário próprio (criar em 30 s, só título e dia). | D | A, B, C, E |
| Status no dia e ponto de encontro (`arrival`), sem localização contínua. | C, D | A, B, E |
| `checklist` com modo por pessoa. | B | A, C, D, E |
| Um só bloco de arrecadação antecipada (valor fixo, vaquinha, mensalidade, devoluções). | A, C, D | B (tinha 3 blocos), E (usava `expense_split`) |
| Texto livre antigo não atravessa a fusão. Só os registros estruturados passam. | C | A e B (expunham as conversas antigas) |
| Aviso prévio aos membros antes da fusão, com prazo para sair. Vale a configuração mais restritiva. | D, E | A, B, C |
| Encontros futuros são movidos na fusão. Séries continuam. | A | B; D (encerrava as séries) |
| Público do encontro no núcleo, com encontros escondidos fora dos agregados até a revelação. | D | B, C, E. A mantém o filtro no núcleo, mas também um bloco `hidden_from` para a interface. |
| Coorganizadores no núcleo. | D | A, B, C |
| Bolão com dinheiro fica fora. | A, E | B (tinha `pool_bets`), C, D |
| IDs por critério. | B | A, D, E |
| Lixeira de 30 dias. Encontros cancelados fora das estatísticas. | A, C | B, D, E |
| Retenção de 90 dias para dados de convidado, informada na resposta. Revogação do link. | B, C, D | A, E |
| Tabela única `block_attachments` com `active/hidden/purged`. | E | A, C |
| Um só motor de votação. Exportação .ics no núcleo. | A, C | B, D, E |
| Qualquer participante liga blocos de registro, por opção do grupo ligada por padrão. | B, C | A, D, E |
| Cenário de sair do grupo e apagar meus dados. | C, E | A, B, D |
| Método de teste: cerca de 5 por rodada, 3 a 4 por papel, classificação por critério. | C | A, B, D, E |

## E.3 Onde não houve acordo: decisão e posições minoritárias

| # | Divergência | Decisão aqui (e por quê) | Posição minoritária mantida | O que precisaria ser verdade para a minoria estar certa |
|---|---|---|---|---|
| 1 | **Prioridade do registro de resultados** | P1 (com C e D na revisão). É o teste direto do requisito 3 (sinuca no bar) e, com a presença virando paridade, é um dos poucos motivos para trocar de app. | P2 (A, B, E). | Entrevistas mostrarem que os grupos valorizam dinheiro e escolha de data muito acima do registro, e que o caso do bar pode ser testado numa rodada P2 sem atrasar o diagnóstico. |
| 2 | **Memória do grupo (S13)** | P2. A memória é parte do argumento de diferenciação. | P3 (C, que manteve S10 em P3). | Os testes mostrarem que ninguém consulta o histórico nos primeiros meses de uso. |
| 3 | **Pix como bloco ou capacidade** | Capacidade de plataforma (com B e C na revisão). Não tem uso sozinho, e um bloco que sempre exige outro viola o princípio 4. | Bloco ligável (`pix_collect`, `pix_payment`, `payment_collection`: A, D, E). | Organizadores quererem esconder o Pix em encontros específicos (grupos que pagam em dinheiro), ou um parecer exigir consentimento por encontro para exibir a chave. |
| 4 | **Lembretes como bloco ou núcleo** | Núcleo, com cadência configurável por encontro (com B e E). É paridade com o WhatsApp e todo encontro precisa dele. | Bloco `reminders` (A, C, D). | Muitos encontros quererem zero lembretes e a configuração no núcleo ficar confusa. Mesmo assim, bastaria um "sem lembretes". |
| 5 | **Sorteio secreto e sorteio de times num só bloco** | Separados (A, B, C, E). Visibilidade oposta: pares secretos até para o organizador, times públicos. Um bloco só aumenta o risco de vazamento. | Um bloco `draw` com modos (D manteve). | A implementação isolar o armazenamento por modo, com testes de visibilidade, e os testes mostrarem que as pessoas procuram um único "sortear". Mesmo assim, a entrada na interface pode ser única sem fundir os blocos. |
| 6 | **Chaveamento como bloco ou formato** | Formato de `match_results` (C, D, E). Menos blocos, mesma função. | Bloco `bracket` (A, B). | Torneios com rodadas suíças, sementes e premiação ficarem frequentes (E02, E07) e exigirem estado próprio que o formato não comporta. |
| 7 | **Deck e personagem como bloco** | Atributo por participante, com biblioteca pessoal opcional (A, C, D, E). | Bloco genérico `loadouts` (B manteve). | As pessoas quererem gerir uma coleção de decks e ver estatísticas por deck independentes das partidas. |
| 8 | **Extensão específica de Magic** | Rejeitada: viola o requisito 3 e o próprio princípio de C. | `mtg_details` (C não retirou). | Magic precisar de algo que um atributo genérico não modela (identidade de cor calculada pelas cartas, imagens por jogador via Scryfall) e a demanda justificar uma extensão. |
| 9 | **Escolher o "o quê": bloco próprio ou modo de `poll`** | `poll` com opções vindas do `backlog` (A, B, C, D). | `content_poll` separado, que depende de `backlog` e `poll` (E). | A escolha a partir do `backlog` precisar de fluxo próprio (marcar como feito, ficha mínima) que não cabe em `poll`. |
| 10 | **Fechar a data marca presença?** | Não: pede confirmação a quem podia (C, D, B). Evita confirmação falsa. | Pré-marcar "provável presença" (E). | Os testes mostrarem que pedidos de confirmação são ignorados e que a pré-marcação dá números mais próximos do real sem gerar faltas. |
| 11 | **Sorteio em andamento bloqueia a fusão?** | Não (B, C, D). O sorteio vive no próprio encontro e mantém sigilo e participantes. | Bloqueia (A, E). | A fusão alterar a lista de participantes ou o público de encontros com sorteio em andamento. |
| 12 | **Data e lugar num só cenário** | Cenários separados (S02, S03), com o fluxo combinado como critério (`S02-C9`). Assim a etapa 3 classifica cada um. | Um cenário só (D). | Os testes mostrarem que data e lugar quase sempre se decidem juntos e que separá-los confunde quem testa. |
| 13 | **Offline e status no dia** | Um cenário (S17) com IDs separados (A, C, D, E). | Dois cenários (B), porque falham por motivos diferentes. | A classificação por critério não for suficiente para separar as causas nas issues. |
| 14 | **Encontro sem grupo** | O núcleo já admite grupo opcional (B, D). O dono confirma em D-Q9. | Só pergunta em aberto (A, C, E). | O dono decidir que todo encontro pertence a um grupo. Então o campo vira obrigatório e S18-C6 sai. |
| 15 | **Conversa desligada por padrão** | Desligada em grupos que declaram usar WhatsApp (C, D). Confirmar em D-Q1. | Só pergunta (A, B, E). | Os testes mostrarem que os membros instalam o app e conversam nele. Então `chat` volta a ser padrão, e S09 cai de prioridade. |
| 16 | **Esconder encontro: bloco ou núcleo** | Núcleo (`audience`) com a ação "revelar". | `hidden_from` como bloco de interface, com o filtro no núcleo (A). | A interface de esconder precisar de configuração própria rica (vários homenageados, revelação programada) que pese no núcleo. |
| 17 | **Avisos fixados** | Núcleo (D, E na revisão). | Bloco `announcements` (E manteve, só para avisos de encontro). | Avisos fixados por encontro serem raros e a maioria dos grupos não os usar. |
| 18 | **Estatísticas do grupo como bloco** | Derivadas do núcleo, com configurações de visibilidade no grupo. | Bloco `group_stats` (C). | Os grupos quererem desligar as estatísticas por completo. Mesmo assim, uma configuração resolveria. |
| 19 | **Quantidade de blocos** | 24. | D (~20), E (21), A (25), C (26). | Os testes mostrarem que os organizadores só usam pacotes e nunca mexem em blocos soltos. Então colapsar para cerca de 15: um bloco de decisão (as três votações), `collection` dentro de `expense_split`, `arrival` no núcleo, `team_draw` como opção de `match_results`. |
| 20 | **Pacote do encontro soma ou substitui o padrão do grupo** | Na criação, o pacote substitui os padrões do grupo para blocos de escopo E. Num encontro já existente, soma. Mudou depois da revisão de estresse (M8): a união sempre gerava encontros com cerca de 12 blocos, e na criação ainda não há dados a perder. | Soma sempre (A, B, D, E, na primeira versão deste documento). | Os organizadores esperarem ver os padrões do grupo em todo encontro novo, por exemplo o registro de partidas num aniversário criado no grupo de Magic. |

## E.4 Fatos verificados e não verificados

- **Verificados por pelo menos dois membros:** os posts do WhatsApp de abril de 2025, agosto de 2026 e novembro de 2026. QR estático com valor fixo e reutilizável. 154 milhões de usuários de Pix. 98% de uso do WhatsApp (FGV/AtlasIntel, 2023). Método de 5 usuários por rodada (NN/g). Partiful ("No app needed").
- **Fonte secundária:** geração do payload Pix no aparelho, sem API (Tabnews). O manual do Banco Central não foi lido por ninguém, e um comentário no próprio artigo contesta o detalhe do CRC.
- **Não verificado:** inexistência de API oficial para postar em grupos pessoais do WhatsApp (afirmado como premissa). Termos de uso atuais da API do WhatsApp Business. Leitura jurídica da LGPD (interpretação dos membros, não parecer). Cache da prévia de links no WhatsApp (relatado pela revisão de estresse com base em fontes de terceiros). ECA Digital e regime de pequeno porte da ANPD (citados pela revisão de estresse, não lidos). Campos de nome e cidade do payload Pix (de memória do formato BR Code).
- **Descartado:** um resumo da Wikipédia sobre Pix, que o próprio autor considerou confuso sobre QR estático e dinâmico. Números de 2020 e de 2024 sobre WhatsApp e acesso móvel, superados por fontes mais recentes.

---

# F. Fontes

Só URLs que os membros relataram ter aberto. Cada uma aparece uma vez.

- WhatsApp, eventos com convidados sem WhatsApp, acompanhante, lembretes e endereço após confirmar (5 nov. 2026): https://blog.whatsapp.com/whatsapp-events-brings-people-together-beyond-the-group-chat
- WhatsApp, enquetes com prazo e voto oculto, @all, grupos a partir de grupos (4 ago. 2026): https://blog.whatsapp.com/your-group-chats-upgraded-introducing-better-polls-all-and-more
- WhatsApp, eventos com "talvez", acompanhante, data de fim e evento fixado (9 abr. 2025): https://blog.whatsapp.com/new-feature-roundup-updates-to-group-chats-events-calls-channels-and-more
- WhatsApp, eventos em grupos e comunidades (2024): https://blog.whatsapp.com/new-to-communities-events-and-replies-in-announcement-groups
- 98% dos entrevistados usam WhatsApp, 80,1% diariamente (FGV ECMI + AtlasIntel, 2023): https://macmagazine.com.br/post/2024/01/16/whatsapp-e-usado-por-98-dos-brasileiros-tiktok-por-48/
- TIC Domicílios 2025: 65% acessam a internet só pelo celular: https://www.mobiletime.com.br/noticias/09/12/2025/tic-domicilios-2025/
- 154 milhões de pessoas físicas usando Pix em outubro de 2026 (89% dos adultos): https://agenciagov.ebc.com.br/noticias/202611/pix-celebra-6-anos-como-motor-de-inclusao-e-eficiencia-financeira-em-todo-o-brasil
- QR Pix estático (valor fixo, reutilizável) e dinâmico (uso único): https://blog.nubank.com.br/pix-qr-code-estatico-dinamico/
- Payload Pix "copia e cola": campo de valor opcional, geração offline (fonte secundária): https://www.tabnews.com.br/usrbinenv/entendendo-o-payload-do-pix-copia-e-cola-e-gerando-um-qr-code-estatico
- LGPD, Lei 13.709/2018 (arts. 4º I, 5º VI, 6º, 7º, 14, 16, 18): https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
- iCalendar, RFC 5545 (VEVENT, participantes, status de resposta): https://www.rfc-editor.org/rfc/rfc5545
- Splitwise (divisão de despesas sem movimentar dinheiro): https://www.splitwise.com/
- Splitwise na App Store (divisões desiguais, simplificação de dívidas, lançamento offline): https://apps.apple.com/app/splitwise-bill-splitter/id458023433
- Partiful (convite por link, "No app needed"): https://partiful.com/
- Nielsen Norman Group, testar com 5 usuários por rodada: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/

---

# G. Revisão de estresse

A revisão apontou 26 problemas. Cada um foi julgado no mérito: 21 aceitos, 4 aceitos em parte e 1 recusado. As afirmações jurídicas, as do Pix e as do cache do WhatsApp vieram da revisão e não foram verificadas aqui. Por isso entram como pontos a conferir, não como fatos.

| ID | Problema | Decisão | Motivo |
|---|---|---|---|
| H1 | Blocos de grupo, série ou pessoa não se ligam a qualquer encontro | aceito | Contradizia o requisito 3. `backlog` e `leaderboard` ganharam versão local no encontro, a regra 6 diz o que acontece com blocos G e S de um pacote, e `wishlist` saiu da tabela de anexos (C.1 item 7, C.4, C.6). |
| H2 | `wishlist` exige conta, mas bebê, criança e convidado não têm | aceito | O dono passou a ser um `participant_ref`, inclusive o homenageado mantido por um organizador (C.4, `S16-C5`). |
| H3 | Modelo de identidade do convidado contraditório | aceito | Um link compartilhado não pode dar acesso a saldo e autoexclusão. Agora há link de convite e link pessoal, além de `S08-C12` a `S08-C14`. |
| H4 | `participant_ref` indefinido para pessoa avulsa | aceito | O jogador da sinuca e o avulso da pelada precisam de id estável. `participant_ref` foi definido no núcleo com três tipos e pseudonimização por rótulo único. |
| H5 | Lembretes não alcançam quem não instala o app | aceito | É consequência das próprias premissas do documento. O canal de alcance fica visível por pessoa, o texto para o WhatsApp vira caminho principal e `S06-C6` foi reescrito. |
| H6 | A prévia do link não mostra o estado atual e vaza dados | aceito | Mesmo sem conferir o cache na documentação oficial, uma prévia só com dados estáveis é segura nos dois casos. Foram ajustados `share`, S09 e `S06-C11`, e o risco entrou em D.2. |
| H7 | Critérios fora do alcance de um teste de usabilidade, em volume inviável | aceito | Os critérios ganharam os tipos [U], [F] e [A], com no máximo 12 [U] por sessão, preparo dos prazos e reescrita de S01-C11, S07-C3, S07-C13, S09-C7 e S12-C8. O tipo padrão é [U], e as exceções estão listadas em D.3. |
| M1 | S01 e S09 sem exemplo de evento, S14 e S20 com um só | aceito | A contagem procede. S01, S09 e S14 foram acrescentados a linhas da tabela, e E34 (fusão) e E35 (subgrupo) foram criados. |
| M2 | Prioridades e fases se contradizem, e D-Q9 vem tarde | aceito em parte | Aceitos a prioridade por critério, as marcas (P2) e D-Q9 como bloqueio antes do passo 1. Recusada a saída de S04, S05 e S10 do P1: são os diferenciais, e tirá-los deixaria a primeira rodada só com paridade. `S02-C5` usa só `date_poll` (F1) e continua P1. |
| M3 | Requisito 1 cumprido só em parte | aceito em parte | As decisões de produto foram para C.1a, as notas de processo saíram dos títulos e as listas "Antes" mais prescritivas foram reescritas como necessidade. Os critérios que fixam desenho foram marcados "(desenho)" em vez de reescritos um a um, para preservar os IDs. |
| M4 | Não há visibilidade por bloco | aceito | `S07-C12` e `S15-C8` exigem isso. Foi criado `hidden_from[]` no anexo, aplicado pelo filtro de público, inclusive contra administradores. |
| M5 | Surpresa vaza por canais não listados | aceito | Lugares, lista do grupo, .ics, prévia, lembretes de Pix e administrador entraram em `S15-C2` e no filtro, e há uma regra de herança de público. |
| M6 | Prazo, limite de acompanhantes e aprovação no bloco errado | aceito | O prazo de resposta é comportamento do núcleo. Prazo e limite foram para `attendance`, e a aprovação para `guests`. |
| M7 | Dependência de `leaderboard` inconsistente e regra 14 misturando escopos | aceito em parte | Aceitos a dependência de "pelo menos uma fonte" e a regra 14 por escopo. Recusada a conversão em visão: o ranking responde a uma pergunta própria, tem configuração de grupo e duas fontes. |
| M8 | União de pacote com padrões do grupo sobrecarrega o encontro | aceito | Na criação ainda não há dados, então substituir não perde nada. A regra 6 mudou, a decisão 20 de E.3 foi revista e C.5 limita a 8 a 10 pacotes visíveis e 5 blocos ligados por pacote. |
| M9 | Lacunas em sair, remover e excluir | aceito | Os seis itens procedem. Entraram as regras 16a, 34, 35, 36, 36a e 37, além de `S19-C7` a `S19-C9`. A base legal da pseudonimização foi marcada para revisão jurídica. |
| M10 | Regras de fusão em conflito | aceito | O desfazer em 7 dias não tinha destino para os dados novos. A fusão agora só vale ao fim do prazo, com aceite explícito, texto livre definido por campo e quem não entra pseudonimizado (regras 19 a 26, D-Q15). |
| M11 | Detalhes do Pix | aceito | Nome e cidade do recebedor foram guardados para o código, com o aviso e a recomendação de chave aleatória (`S07-C15`). `S08-C3` foi ajustado, e entraram "presentes ou confirmados" (`S07-C14`) e a isenção de mensalista. Os campos do payload ainda precisam ser conferidos no manual. |
| M12 | Enquadramento jurídico de menores incompleto | aceito | "Evita a exigência" era forte demais. D-Q6, D-Q23, D.2 e a regra 36a foram ajustados. O ECA Digital e o regime de pequeno porte ficam como pontos a verificar, sem leitura própria. |
| L1 | Tabela B diverge de C.5 | aceito em parte | Foram corrigidos E12, E15 e E18, os nomes de modelos e a nota de que a coluna parte do pacote. A coluna inteira não foi regenerada, porque as diferenças por evento são informação útil. |
| L2 | Casos de borda do amigo oculto | aceito | Entraram `S16-C9` (restrições impossíveis), o ajuste mínimo como padrão e o acesso do operador declarado na política. |
| L3 | Qualquer participante liga `poll` e `expense_split` | aceito | Convidados não ligam blocos, e o aviso só sai no primeiro registro (regra 9). |
| L4 | Última escrita vence em campos de dinheiro | aceito | Um valor de despesa não pode mudar em silêncio. A exceção foi registrada em C.3. |
| L5 | Vários dias e enquete conjunta subespecificados | aceito | `S02-C9` usa pares (data, lugar), e D-Q11 e E24 incluem presença por dia. |
| L6 | Falta migrar dados já gravados | aceito | O passo 5 de C.7 ganhou uma tabela de migração com teste de ida e volta. |
| L7 | Formato com mais que as quatro partes pedidas | recusado | As partes E e F (e agora G) foram exigidas pela instrução desta etapa. Na versão entregue ao dono, podem virar apêndice sem mudar o conteúdo. |
