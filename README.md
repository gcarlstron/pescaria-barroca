# Pescaria Barroca

Site de uma página para organizar a pescaria no Camping Barroca (Juquitiba/SP): informações da viagem, licença de pesca, checklist, compras, acerto de contas e placar de peixes.

Todo o site está em `index.html` e é publicado pelo GitHub Pages.

## Onde ficam os dados

- **Sem grupo:** no próprio aparelho (localStorage).
- **Com grupo:** no Firebase Firestore (plano gratuito Spark). Quem abre o link do grupo (`...#grupo=<código>`) vê e edita as mesmas coisas, em tempo real. Sem sinal, o app guarda o que foi marcado e envia quando a internet voltar.

Em **Ajustes**:
- **Sincronizar com o grupo:** criar um grupo com os dados do aparelho, entrar com o link/código, copiar o link, sair.
- **Dados:** baixar configurações (sem marcações), baixar backup completo e importar arquivo.

## Ligar a sincronização (uma vez)

1. Em https://console.firebase.google.com crie um projeto (pode desligar o Google Analytics). Fique no plano **Spark**, sem cartão, que não cobra nada.
2. Em **Build → Firestore Database → Criar banco de dados**, escolha a região `southamerica-east1 (São Paulo)` e o **modo de produção**.
3. Na aba **Regras** do Firestore, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique.
4. Em **Configurações do projeto → Seus apps**, adicione um app **Web** (ícone `</>`), sem Hosting, e copie o objeto `firebaseConfig`.
5. Cole esse objeto em `FIREBASE_CONFIG`, no `index.html`, e publique.

Os valores do `firebaseConfig` identificam o projeto e podem ficar públicos; quem protege os dados são as regras.
