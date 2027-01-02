# Validação da versão 1.2 — 01/01/2027

- TypeScript, build de produção e PWA: aprovados. 33 testes em 6 arquivos: aprovados.
- No navegador (Chromium, 390 px com toque): série marcada com carga digitada e com a sugerida, desmarcada, retomada após recarga, exercício feito sem anotar, pulado, conclusão como parcial, recado do aluno, resposta do personal, busca sem acento, edição de exercício, edição e publicação de treino, dois check-ins com foto e comparação.
- Visual Noite: o percurso foi repetido na tabela de séries, com série a mais, descanso com +15 e pular, retomada após recarga, registro parcial e recado respondido pelo personal.
- Telas do aluno e do personal sem rolagem horizontal em 320 e 390 px. Temas claro e escuro conferidos por captura.
- Não verificado: aparelho físico, Safari/iOS, e o som e a vibração do fim do descanso.

---
# Validação da versão 1.1 — 22/11/2026

- TypeScript, incluindo verificação de imports não utilizados: aprovado.
- Build de produção e geração do PWA: aprovados.
- 21 testes automatizados em 4 arquivos: aprovados. Cobrem sequência, validação de todos os dias, carga/repetições, cronômetro por horário absoluto, metas, versões de planos, idempotência, isolamento de rascunhos, dados corrompidos e rollback/limpeza de fotos.
- No navegador: carga preenchida na terceira série não marcou o exercício como feito; após recarga, carga e cronômetro foram recuperados. A execução retomada foi concluída e apareceu no histórico.
- No navegador: meta alterada para 4 treinos foi salva e refletida no dashboard; rascunho do editor recuperado após recarga e publicado com sucesso.
- Editor observado com viewport de 390 px, sem overflow horizontal (documento de 375 px mais barra de rolagem). Captura final em `outputs/ritmo-evolucao.jpg`.
- Dependências existentes foram reaproveitadas sem troca de versões. O projeto agora está na pasta Personal.

## Limites desta rodada

Não foi repetida a instalação em dispositivo físico nem a checagem offline da versão anterior. O aviso de atualização do PWA foi compilado, mas a troca entre duas versões instaladas não foi simulada. Falhas de armazenamento e de limpeza das fotos foram verificadas por testes automatizados com repositórios simulados. Não há backend, sincronização ou resolução de conflitos entre abas. Dados de teste no navegador não fazem parte dos arquivos do projeto.

---
# Validação da entrega

Executada em 17/11/2026.

## Checks automatizados

- Instalação das dependências pelo npm concluída; `package-lock.json` incluído.
- `npm run build`: passou, incluindo checagem TypeScript e geração do service worker.
- Bundle principal: aproximadamente 355 kB, 111 kB gzip. Relatórios carregados separadamente: aproximadamente 475 kB, 135 kB gzip.
- PWA: `manifest.webmanifest`, ícones PNG de 192/512 px, `sw.js`, Workbox e dez entradas de precache gerados.
- `npm test`: **5 testes passaram** — início da sequência, avanço parcial, retorno C→A/ignorar faltas, status por exercício/cardio, frequência semanal e desempate por horário. As primeiras verificações de sequência compartilham um caso de teste.

## Navegador

- Resposta HTTP 200 na prévia de produção.
- Login de aluno e personal, logout e troca de perfil.
- Home do aluno com sequência, meta semanal e seleção de dia.
- Execução de teste com três exercícios feitos, um pulado e cardio feito: registrada como parcial e exibida no calendário/lista.
- Dashboard do personal refletiu a execução do aluno.
- Editor: reordenação por seta e salvamento de nova versão, com retorno ao detalhe do aluno.
- Relatório: indicadores, barras de frequência, linha de carga e ranking renderizados.
- Progresso: upload do próprio ícone do app como imagem de teste, prévia, salvamento, galeria e comparador renderizados. Nenhuma foto pessoal foi utilizada.
- Persistência da imagem e do check-in confirmada após recarregar.
- Com o servidor local encerrado, a página de progresso recarregou pelo cache e a navegação para o treino do dia continuou funcionando.
- Layout de relatórios observado em largura de 390 px; sem overflow horizontal (largura do documento 375 px, incluindo espaço da barra de rolagem).

## Limites da validação

- Não foi feita instalação real em Android/iOS nem teste em um aparelho físico.
- O teste sem servidor confirma app shell/cache e leitura persistida; não simula todos os estados de conectividade, quota ou descarte de armazenamento pelo sistema.
- A escrita offline utiliza o mesmo adapter local testado, mas não houve uma segunda conclusão de treino com o servidor encerrado.
- As correções finais de desempate por horário e coerência do seed foram cobertas pelo build/testes; a sessão de navegador já tinha o seed anterior, criado antes da correção.
- Não houve auditoria completa de acessibilidade, segurança ou suíte E2E de todas as combinações do editor.
- A prévia deste chat contém dados de teste de execução, edição e check-in. Esses registros pertencem ao navegador e **não** são incluídos no projeto/ZIP; novos navegadores recebem apenas o seed.

## Ambiente de execução

O Windows desta sessão não tinha `npm` no PATH. Para validar, foi usado npm 10.9.2 obtido do registro oficial, apenas na pasta temporária `work/`. Isso não é uma dependência especial do projeto: em uma instalação normal do Node.js com npm, os comandos do README funcionam diretamente.



## Revisão de 25/11/2026

- Editor: desfazer a última remoção de exercício, redução de dias ou troca de modelo. Restaura o programa inteiro ao ponto anterior; disponível enquanto a tela permanece aberta.
- Editor: bloqueio dos controles durante publicação e proteção contra envio repetido.
- Cadastro: nome e e-mail normalizados; espaços e maiúsculas não burlam a verificação de e-mail duplicado.
- Inicialização: erro persistente com botão para tentar novamente, preservando os registros locais.
- Migração do nome Lucas Guarilha: falta de espaço para gravar não bloqueia a leitura dos dados existentes.

Validação: 24 testes aprovados, TypeScript com noUnusedLocals sem erros e build Vite/PWA concluído. Sem nova validação visual no navegador nesta revisão.
