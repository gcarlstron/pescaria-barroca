# Pescaria Barroca

Site para organizar a pescaria no Camping Barroca (Juquitiba/SP): informações da viagem, licença de pesca, checklist do grupo e pessoal, compras, acerto de contas e placar de peixes.

Publicado pelo GitHub Pages: https://gcarlstron.github.io/pescaria-barroca/

Sem framework e sem etapa de build: HTML, CSS e módulos JavaScript nativos (ES modules).

## Onde ficam os dados

- **Sem grupo:** no próprio aparelho (localStorage).
- **Com grupo:** no Firebase Firestore (plano gratuito Spark). Quem abre o link do grupo (`...#grupo=<código>`) vê e edita as mesmas coisas, em tempo real. Sem sinal, o app guarda o que foi marcado e envia quando a internet voltar.
- **Offline:** um service worker (`sw.js`) guarda o site no aparelho, então ele abre mesmo sem internet.

## Arquitetura

```
index.html                 casca da página (cabeçalho, abas, aviso, modal)
css/
  tokens.css               cores e tema claro/escuro
  base.css                 layout, tipografia, botões, formulários, estrutura do app
  components.css           roteiro, checklist, compras, pessoas, acerto
js/
  main.js                  monta o app e liga as peças (único lugar que conhece as implementações)
  config/firebase.js       projeto Firebase
  core/                    utilitários puros (formatação, números, texto) e acesso seguro ao localStorage
  domain/                  regras de negócio puras, sem tela e sem banco
    model.js               formato dos dados
    defaults.js            modelo inicial (checklist, compras, pessoas, roteiro)
    finance.js             rateio, cotas e quem paga quem
    checklist.js           itens do grupo × pessoais, progresso
    trip.js                datas, horários, contagem regressiva
    license.js, fishing.js licença e placar/piracema
    transfer.js            arquivos de configurações e backup
    share.js               textos para o WhatsApp
  data/                    onde os dados ficam
    Repository.js          contrato comum
    LocalRepository.js     aparelho
    FirestoreRepository.js grupo (Firestore, com cache offline)
    groupLink.js           código e link do grupo
  state/
    AppStore.js            dados + status; repassa as gravações ao repositório em uso
    GroupSession.js        entrar, criar e sair de grupo (troca o repositório)
    UiPrefs.js             preferências de tela deste aparelho
  ui/
    App.js                 desenha a tela e repassa os eventos para a aba ativa
    FieldBinder.js         campos editáveis genéricos (data-f="prefixo.campo")
    View.js                contrato das abas e componentes
    views/                 uma aba por arquivo, cada uma com suas ações e formulários
    components/            cartões reaproveitados (licença, sincronização, dados, grupo vazio)
tests/                     testes do domínio (node --test)
```

Princípios usados:
- **Responsabilidade única:** cada módulo cuida de uma coisa (regra, armazenamento, estado ou tela).
- **Aberto para extensão:** uma aba nova é um arquivo em `ui/views/` registrado em `ui/views/index.js`; o `App` não muda.
- **Substituição:** `LocalRepository` e `FirestoreRepository` seguem o mesmo contrato e são trocados sem a tela perceber.
- **Inversão de dependência:** o `AppStore` e a tela dependem do contrato `Repository`; só o `main.js` escolhe a implementação.

## Rodar e testar

```
npm start    # servidor local em http://localhost:8080 (precisa do Python)
npm test     # testes do domínio (Node 20+)
```

Ao criar um arquivo novo em `js/` ou `css/`, acrescente o caminho na lista `SHELL` do `sw.js` (um teste confere isso).

## Ligar a sincronização em outro projeto Firebase

1. Em https://console.firebase.google.com crie um projeto e fique no plano **Spark** (sem cartão, não cobra nada).
2. Em **Firestore Database → Criar banco de dados**, escolha `southamerica-east1 (São Paulo)` e o **modo de produção**.
3. Na aba **Regras**, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique.
4. Em **Configurações do projeto → Seus apps**, adicione um app **Web** e copie o `firebaseConfig` para `js/config/firebase.js`.

Os valores do `firebaseConfig` identificam o projeto e podem ficar públicos; quem protege os dados são as regras.
