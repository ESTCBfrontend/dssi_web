# Registo de alterações

Este ficheiro resume alterações relevantes para utilizadores e colaboradores. As entradas em «Por lançar» descrevem trabalho ainda não incluído numa versão publicada; as secções de versões registam entregas publicadas. Consulta [CONTRIBUTING.md](CONTRIBUTING.md#registo-de-alterações) para o processo de atualização.

## Por lançar

### Adicionado

- Gestão de clientes e contactos no Backoffice, com consulta, criação, edição e desativação de clientes. O catálogo Mock inclui exemplos ativos e inativos para experimentar a pesquisa, os formulários e a consulta de contactos e locais.
- Acesso com contas de teste configuradas no servidor a partir de uma preview protegida de develop na Vercel.

### Alterado

- A criação de ordens pesquisa clientes por nome ou NIF na API, com paginação e carregamento dos locais do cliente selecionado.

- A criação de ordens consulta o catálogo partilhado de clientes; os clientes Mock recém-criados surgem no seletor de cliente.
- Os logs HTTP da preview deixam de incluir endereços, corpos e cabeçalhos de autorização.

### Corrigido

- Permite abrir diretamente e recarregar páginas de ordens de serviço e clientes na Vercel.

### Limitações conhecidas

- A API permite desativar clientes, mas ainda não documenta reativação nem um código interno distinto do identificador. O Mock permite experimentar ambos.

## 0.3.1 — 2026-11-10

### Corrigido

- Atualiza o React Router para uma versão que corrige vulnerabilidades identificadas na dependência.

### Alterado

- Os logs HTTP de desenvolvimento apresentam endereços, corpos JSON e tokens para facilitar o diagnóstico das integrações.

### Adicionado

- Página de clientes e locais, com pesquisa de clientes e consulta dos locais associados.
- Adiciona ao Debug Menu acesso com um clique a contas de teste configuradas localmente para a API e a opção de terminar sessão.
- Integração com a API do backend para autenticação, consulta e criação de ordens e atribuição de técnicos.
- Histórico fictício das ações da sessão no detalhe de cada ordem de serviço.
- Análise fictícia de intervenções no detalhe da ordem, com validação ou pedido de correção fundamentado, apenas em memória.
- Interface para atribuir um técnico fictício a uma ordem nova no detalhe.
- Serviço mock provisório para consultar técnicos fictícios e atribuir um técnico a uma ordem nova.

### Limitações conhecidas

- O ambiente API predefinido é de testes e contém dados fictícios partilhados; a edição de ordens, as intervenções e o histórico ainda não estão ligados ao Backend.
- A sessão API é mantida em memória e termina ao recarregar; o botão para terminar sessão está limitado ao Debug Menu, indisponível na build de produção.
- O histórico, a análise de intervenções e os dados mock são simulações locais, descartadas ao recarregar; não constituem auditoria nem substituem permissões reais.
- A publicação requer configurar as rotas do servidor e autorizar a origem da aplicação no CORS do Backend.
- A validação completa de acessibilidade, comparação visual e diferentes tamanhos de ecrã em browsers reais permanece pendente.

## 0.3.0 — 2026-11-05

### Alterado

- Apresentação mais compacta e consistente dos indicadores de estado na aplicação.

### Adicionado

- Edição em memória de dados e planeamento de ordens fictícias, a partir do detalhe.
- Escolha da prioridade ao criar ordens fictícias, com Normal como valor inicial.
- Criação de ordens em memória com clientes e locais dos exemplos fictícios.
- Consulta das intervenções fictícias associadas a cada ordem no ecrã de detalhe, atualizada ao alterar os mocks.
- Padrões e tokens de animação Web para feedback de botões e ligações direcionais, com suporte a movimento reduzido.
- Consulta do detalhe de ordens de serviço a partir da listagem, com estados de carregamento, erro e ordem inexistente, ligada aos mocks.

### Limitações conhecidas

- A criação, edição e consulta usam dados fictícios em memória, perdidos ao recarregar; não estão ligadas ao Backend nem partilhadas com o Mobile.
- O fluxo integrado com persistência real, autenticação, permissões no Backend e histórico de alterações permanece por implementar.
- Os campos editáveis e as condições de edição por estado, assim como os contratos e modelos de dados, precisam de confirmação com o PO e o Backend.
- A validação completa de acessibilidade, comparação visual e diferentes tamanhos de ecrã em browsers reais permanece pendente.

## 0.2.0 — 2026-11-05

### Corrigido

- A listagem de ordens alinha os cabeçalhos com os dados e apresenta os estados em etiquetas compactas e legíveis.
- A listagem de ordens mantém as colunas legíveis em ecrãs estreitos, com deslocação horizontal acessível por teclado.
- O botão do Debug Menu fica sobre a página sem ocupar espaço no seu layout.
- O aviso de intervenção sem OS associada identifica o motivo e a OS fictícia necessária durante o desenvolvimento.
- O exemplo de OS cancelada identifica o cancelamento da ordem, sem o confundir com o de uma intervenção.

### Adicionado

- Gestão dos dados da listagem de ordens com TanStack Query, com cache separada por origem e cenário mock.
- Listagem de ordens de serviço com pesquisa, filtros, ordenação e paginação, ligada aos dados mock e aos seus cenários.
- Base de navegação Web com React Router e página para endereços desconhecidos.
- Exemplos JSON provisórios de intervenções associadas a ordens de serviço, incluindo várias intervenções, cancelamento e pendência de material.
- Carregamento e gestão de intervenções fictícias no Debug Menu, com validação da OS associada e prevenção de duplicados.
- Secções separadas para OS e intervenções no Debug Menu e logs para as operações mock de intervenções.
- Logs formatados dos exemplos fictícios adicionados em desenvolvimento e dos campos permitidos nos corpos HTTP.
- Logs técnicos legíveis na consola para a seleção de origem e as operações mock de ordens de serviço, com instrumentação preparada para futuros pedidos HTTP.
- Configuração reativa da origem de dados e menu de desenvolvimento para a selecionar temporariamente, com flag independente.
- Os exemplos mock de OS já presentes deixam de ser adicionados novamente e as notificações do menu substituem a anterior e desaparecem automaticamente.
- Serviço mock provisório em memória para ordens de serviço, com exemplos JSON por funcionalidade e controlos no Debug Menu para cenários, adição, limpeza e reposição de dados fictícios.
- Notificações para os resultados relevantes dos controlos mock e correção do fecho em cascata de diálogos sobrepostos.
- Orientações comuns para organizar e validar mocks e dados fictícios, com referências para colaboradores e agentes.
- Registo de alterações e orientações para o manter durante as tarefas e a preparação de versões.

### Limitações conhecidas

- A listagem de ordens utiliza dados fictícios; a integração com a API real, a criação e os detalhes de ordens ainda não estão disponíveis.
- Os modelos e estados de OS e intervenções são provisórios e devem ser revistos com o Backend e o PO.
- A validação em navegador real, incluindo acessibilidade e diferentes tamanhos de ecrã, ainda não está completa.

## 0.1.0 — 2026-11-03

Primeira entrega da base de componentes web. A aplicação ainda não inclui funcionalidades de negócio completas.

### Adicionado

- Biblioteca com 53 famílias de componentes React para formulários, navegação, dados, ficheiros, diálogos e notificações, com opções de composição e personalização por tokens CSS.
- Guia do catálogo, fichas individuais de utilização e comparação com os componentes mobile.
- Documentação de arquitetura, qualidade e colaboração, incluindo orientações para agentes de IA.

### Limitações conhecidas

- A validação em navegadores reais, incluindo acessibilidade, foco e responsividade, não está completa.
- Não existe ainda um provider global de tema; alguns recursos SVG têm cores fixas e podem exigir substituição para outros temas.

Consulta a [release v0.1.0](https://github.com/ESTCBfrontend/dssi_web/releases/tag/v0.1.0) para os detalhes da entrega.
