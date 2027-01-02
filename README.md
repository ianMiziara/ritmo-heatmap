# Ritmo — Personal + Alunos

MVP de acompanhamento de treinos em português do Brasil. React + TypeScript + Vite, React Router, Context, componentes próprios, Recharts, date-fns e vite-plugin-pwa. Dados de domínio em localStorage; fotos JPEG em IndexedDB via idb. Sem backend.

## Evolução de 01/01/2027 (v1.2)

- Visual "anilhas" em todas as telas: cada letra de treino tem a cor de uma anilha (`workoutColor` em `src/domain/plates.ts`), desenhada por `src/components/Plates.tsx`. Os campos de cor (`f-yellow`, `f-sky`…) redefinem as variáveis em `src/styles.css`.
- Navegação: menu de tela cheia no celular. No computador, o painel de cor (`Heading`) fica fixo à esquerda e o conteúdo rola à direita.
- Treino: barra carregada com as anilhas do peso, que entram e saem com um toque. O modo com barra de 20 kg é sugerido pelo nome do exercício, e a escolha fica salva no aparelho.
- Personal: painel e lista de alunos viraram uma tela só; `/personal/alunos` leva a ela.
- Treino: uma série por vez, com botões grandes de − e + para carga (2,5 kg) e repetições. Marcar a série grava a carga e as repetições sugeridas (ou digitadas) e inicia o descanso; a última série conclui o exercício. Digitar valores sem marcar continua não concluindo nada.
- A sugestão de cada série vem da última execução no mesmo plano. Em um plano novo, vale a carga definida pelo personal. Se a carga muda durante o treino, a série seguinte acompanha.
- Fim do descanso avisa com vibração e som curto, quando o aparelho permite e o app está aberto.
- Semana como uma barra com uma anilha por treino, calendário mensal em anilhas e sequência de semanas na meta (`src/domain/rhythm.ts`).
- Painel do personal: quem precisa de atenção primeiro, e treinos recentes com o recado do aluno.
- Fonte Archivo incluída no app (funciona offline) e tema do aparelho como padrão.

## Evolução de 22/11/2026

- Rascunhos automáticos do editor e da execução, com retomada após sair ou recarregar.
- Cronômetro de descanso por exercício, com acréscimo de 30 segundos e persistência do horário.
- Preenchimento de carga separado da decisão feito/pulei, com opção de desmarcar.
- Metas de 1 a 7 treinos por semana e alerta de 1 a 30 dias, configuráveis por aluno.
- Histórico detalhado com exercícios, séries, cargas e observações; acesso a vídeos cadastrados na biblioteca.
- Substituição de fotos com limpeza segura; editar peso/nota mantém as imagens existentes.
- Textos maiores, controles móveis revisados e aviso de atualização do PWA.

## Executar

Use Node.js 22 LTS ou mais recente, com npm instalado:

```sh
npm install
npm run dev
```

Abra a URL exibida pelo Vite. Para validar a versão de produção e o service worker:

```sh
npm test
npm run build
npm run preview
```

O service worker é gerado no build, não no servidor de desenvolvimento. Para instalar no celular, hospede `dist/` em HTTPS com fallback das rotas para `index.html`. `localhost` também é um contexto seguro para testes locais. Após carregar a versão de produção uma vez e aguardar a ativação do service worker, as telas e registros locais funcionam offline. A instalação depende do navegador: use o botão oferecido pelo app quando `beforeinstallprompt` estiver disponível ou a opção “Adicionar à Tela de Início” do navegador. Um aviso permite atualizar o app quando uma nova versão está disponível. Salve os check-ins com fotos antes de atualizar; os rascunhos de treino persistem no dispositivo.


## Fluxos

- Personal: dashboard → alunos → detalhe → criar/editar treino; biblioteca; relatórios; comentários em execuções; fotos por aluno.
- Aluno: próximo dia sugerido → feito/pulei → séries opcionais → cardio e esforço → concluir → histórico; relatório e progresso mensal.
- Editor: divisão AB–ABCDE ou 1–10 dias personalizados; grupos; exercícios; séries, reps, descanso, carga e notas; cardio; duplicação de outro aluno; arrastar e soltar ou botões acessíveis para reordenar.
- Fotos: frente/lado/costas, prévia, lado maior limitado a 1280 px, JPEG qualidade 0,8; até 25 MB por arquivo original. Um check-in por mês e aluno; novo envio no mesmo mês atualiza o registro. As imagens ficam em IndexedDB, nunca dentro do JSON de localStorage.

## Estrutura

```text
src/
  app/           Context, inicialização e layout
  components/    Elementos de interface compartilhados
  domain/        Modelos, contratos de repositórios e regras testadas
  data/          Implementações locais, preferências e seed
  features/      Login, aluno, personal, editor, histórico, relatórios, progresso
public/          Ícones PWA 192 e 512 px
```

As telas chamam repositórios, nunca localStorage/IndexedDB diretamente. Os repositórios de domínio são assíncronos. O DraftRepository em `src/data/drafts.ts` é síncrono e grava os pequenos rascunhos a cada ação, sem janela de debounce; `useDraft` informa falhas de quota. `src/data/local.ts` é o ponto de composição que exporta `repositories`. `AuthRepository`, `UserRepository`, `WorkoutRepository`, `ExerciseRepository`, `LogRepository`, `CheckinRepository` e `PhotoRepository` estão em `src/domain/repositories.ts`. O Context mantém uma cópia em memória e recarrega os dados após mutações, apresentando erros ao usuário. O adapter de fotos expõe `upload(file) → Promise<string>` e `resolve(url)`; IDs `local-photo:` são persistidos, e URLs temporárias de blobs são liberadas após uso.

## Decisões do MVP

1. Paleta esportiva: floresta `#173e2d`, lima `#c9f269` e superfícies claras. Tema segue o aparelho até o usuário escolher um. Componentes próprios e CSS responsivo; Tailwind/shadcn não são necessários para executar o projeto.
2. Meta individual de 1 a 7 execuções por semana, de segunda a domingo (padrão: 3). O relatório compara concluídos/parciais com uma referência proporcional da meta atual dividida por 7, por dia selecionado, agregada por semana ou mês. Alterar a meta muda essa referência também nos períodos históricos. É uma referência de frequência, não uma agenda de sessões marcadas.
3. Dias sem registros não viram faltas automaticamente. Vermelho representa apenas registros `nao_realizado` já existentes; a criação manual/agendada de faltas não faz parte do fluxo atual.
4. A sequência avança após execução concluída ou parcial. Faltas não avançam. O aluno pode escolher outro dia.
5. Todos os exercícios precisam ser marcados feito/pulei antes de concluir. Exercício pulado ou cardio obrigatório não realizado torna o treino parcial. Cardio opcional não impede conclusão.
6. Salvar um plano cria uma nova versão e desativa a anterior, preservando os planos referenciados pelos logs. Não é possível excluir exercícios usados nem registros pelo app nesta fase.
7. A carga mostrada é o máximo das séries registradas em cada execução, não volume total ou estimativa de força. A taxa de exercícios pulados considera apenas exercícios registrados. Cardio usa execuções com cardio previsto como denominador.
8. O alerta de inatividade é configurável por aluno, entre 1 e 30 dias (padrão: 5); alunos sem histórico também recebem alerta. Períodos de gráfico são limitados a 366 dias.
9. Não há sincronização entre dispositivos/abas. Fotos reais não são incluídas no seed. O progresso começa vazio.

## Trocar o mock por Supabase

1. **Auth:** implementar o contrato com Supabase Auth (`signInWithPassword`, sessão e `signOut`), observar renovação de sessão no Provider e substituir a senha compartilhada. Criar alunos por convite ou função administrativa no servidor; nunca colocar uma chave service-role no front-end.
2. **Tabelas:** `profiles` (id de Auth, nome, email, role, trainer_id), `exercises`, `workout_plans`, `workout_days`, `planned_exercises`, `workout_logs`, `exercise_logs`, `exercise_sets`, `progress_checkins`. Criar FKs, índices por student_id/data e restrição única `(student_id, month)`. Preservar versões dos planos e posições dos dias/exercícios. `measures` pode ser JSONB; normalizar fotos ou usar três chaves de objetos.
3. **Acesso:** habilitar RLS em todas as tabelas. Aluno lê seu plano/perfil/logs/check-ins, cria seus registros e não altera comentários do personal. Personal acessa somente alunos ligados ao seu trainer_id. Não confiar em proteção de rota para autorização. Implementar escopo também no servidor e Storage.
4. **Repositórios:** criar adapters Supabase com os mesmos contratos; substituir o objeto `repositories` no ponto de composição. `list()` deve retornar apenas os dados autorizados para a sessão. Regras de salvar/ativar plano e check-in devem ser transacionais, usando RPC quando necessário. Converter erros para mensagens úteis e atualizar os dados do Provider.
5. **Storage:** bucket privado para fotos, caminhos por usuário/check-in/ângulo. Manter compressão antes de enviar. `upload` retorna uma chave estável do objeto; `resolve` gera URL assinada curta. Criar políticas por aluno/personal vinculado, exclusão de fotos substituídas e tratamento de uploads incompletos. Não persistir URLs assinadas como referência definitiva.
6. **Offline real:** manter cache IndexedDB de dados autorizados e uma fila de mutações com IDs idempotentes; definir conflitos, retries, status de sincronização e limpeza segura ao sair. O adapter atual grava localmente e não contém essa fila.
7. **Migração:** definir importação opcional e validada dos dados locais. Aplicar políticas de retenção/exclusão e consentimento para fotos antes de uso real. Testar RLS separadamente com dois alunos e dois personal trainers.

## Limitações e pontos em aberto

- Autenticação e permissões são demonstrações de interface. Qualquer pessoa com acesso ao armazenamento deste navegador pode ler/alterar os dados. Não usar como segurança real nem para armazenar dados sensíveis em produção.
- Dados podem ser perdidos ao limpar o navegador; não há backup ou sincronização. Quota/erros de armazenamento exibem aviso. IndexedDB não é armazenamento permanente garantido.
- Rascunhos são isolados por usuário, aluno/plano e versão. Se o personal publicar outra versão, um rascunho de execução da versão anterior não é migrado automaticamente. Edição simultânea em várias abas não tem resolução de conflitos.
- O cronômetro é visual e usa horário absoluto para continuar após suspensão/recarga; não envia notificação nem garante alerta quando o aplicativo está fechado.
- Rascunhos não substituem backup: limpar o navegador apaga dados e fotos. Alterações de fotos ainda não têm rascunho persistente.
- Definir com o personal: agenda de faltas, regra de avanço quando o treino é parcial, medidas corporais a coletar, retenção de fotos e permissão para editar registros antigos.
- `avatarUrl`, medidas e URL de vídeo são previstos no modelo; não há editor de avatar ou medidas. A biblioteca permite cadastrar URL de vídeo HTTP/HTTPS, aberta na execução do aluno.
- Backend, push, alimentação, pagamentos e chat ficam para fases futuras.

## Referências técnicas

- [Vite PWA — estratégias de service worker](https://vite-pwa-org.netlify.app/guide/service-worker-strategies-and-behaviors)
- [React Router — BrowserRouter](https://reactrouter.com/api/declarative-routers/BrowserRouter)

Consulte `VALIDACAO.md` para os checks executados nesta entrega.


## Revisão de 25/11/2026

- Editor: desfazer a última remoção de exercício, redução de dias ou troca de modelo. Restaura o programa inteiro ao ponto anterior; disponível enquanto a tela permanece aberta.
- Editor: bloqueio dos controles durante publicação e proteção contra envio repetido.
- Cadastro: nome e e-mail normalizados; espaços e maiúsculas não burlam a verificação de e-mail duplicado.
- Inicialização: erro persistente com botão para tentar novamente, preservando os registros locais.
- Migração do nome Lucas Guarilha: falta de espaço para gravar não bloqueia a leitura dos dados existentes.

Validação: 24 testes aprovados, TypeScript com noUnusedLocals sem erros e build Vite/PWA concluído. Sem nova validação visual no navegador nesta revisão.
