<div align="center">
  <img src="public/assets/ara428.webp" alt="ARA 428" width="620" />
  <h1>ARA 428 · Social Signals</h1>
  <p><strong>Os sinais importantes das suas redes, reunidos em um só painel.</strong></p>
  <p>Alertas de novos seguidores e curtidas · Instagram · TikTok · X</p>
  <img src="docs/ara428-demo.gif" alt="Demonstração do painel ARA 428" width="850" />
</div>

## Visão do produto

O ARA 428 reúne eventos sociais em uma linha do tempo ao vivo. Veja quem começou a seguir seu perfil ou curtiu seu conteúdo, filtre por tipo e rede e receba notificações do navegador. O histórico local mantém até 500 eventos.

> **Transparência sobre as integrações:** cada rede controla quais dados um aplicativo pode acessar. As APIs oficiais não oferecem um feed universal de novos seguidores e curtidas para qualquer conta. Esta versão inclui um painel funcional, persistência local, eventos de demonstração e uma API protegida para receber eventos normalizados de integrações autorizadas. A rede só aparece como fonte real quando um conector oficial autorizado enviar o evento.

## Prévia

![Painel ARA 428](docs/ara428-dashboard.png)

### Recursos

- Painel responsivo com contadores de seguidores e curtidas.
- Linha do tempo em tempo real via Server-Sent Events.
- Notificações nativas do navegador, mediante permissão.
- Filtros por seguidores, curtidas e atividade completa.
- Dados persistidos localmente em `data/events.json`.
- Ingestão de eventos autenticada por token Bearer.
- Modo de demonstração claramente identificado.
- Sem solicitação ou armazenamento de senhas das redes.

## Começar

**Requisito:** Node.js 20 ou superior. O projeto não precisa instalar pacotes de terceiros.

```bash
npm start
```

Abra `http://localhost:4280`. Use **Simular evento** para explorar alertas de demonstração e conceda permissão ao navegador para ver notificações na área de trabalho.

## Receber eventos de uma integração

Defina um segredo longo no ambiente do processo do servidor:

```bash
ARA428_INGEST_TOKEN="substitua-por-um-segredo-forte" npm start
```

A integração autorizada envia cada evento para o endpoint correspondente:

```http
POST /api/events/instagram
Authorization: Bearer SEU_TOKEN
Content-Type: application/json
```

```json
{
  "kind": "follow",
  "actor": "@novo_seguidor",
  "target": "@sua_conta"
}
```

`kind` aceita `follow` ou `like`; a rota também aceita `tiktok` e `x`. O token deve permanecer no servidor e nunca ser incluído no navegador ou em código público. Coloque o endpoint atrás de HTTPS ao integrá-lo a sistemas externos e encaminhe apenas eventos permitidos pelos termos e escopos da plataforma.

## Compatibilidade por rede

| Rede | Eventos no painel | Origem de dados reais |
|---|---|---|
| Instagram | Seguidor e curtida | Conector oficial e permissões aplicáveis à conta/app |
| TikTok | Seguidor e curtida | Conector oficial e permissões aplicáveis à conta/app |
| X | Seguidor e curtida | Conector oficial e permissões aplicáveis à conta/app |

O ARA 428 não contorna controles das plataformas, não faz scraping e não automatiza ações na conta. A disponibilidade de cada tipo de evento depende das APIs e autorizações concedidas no momento da integração.

## Estrutura

```text
ara-428/
├── server.js                 # API local, eventos SSE e ingestão autenticada
├── assets/grafico.svg        # Diagrama do fluxo de eventos
├── tests/server.test.js      # Testes (node:test, sem dependências)
├── data/events.json          # Histórico local criado na primeira execução
├── public/
│   ├── index.html            # Painel
│   ├── styles.css            # Interface responsiva
│   ├── app.js                # Eventos, filtros e notificações
│   └── assets/ara428.webp    # Logo do projeto
└── docs/                     # Prévia e GIF demonstrativo
```

## Arquitetura

![Diagrama do fluxo do ARA 428](assets/grafico.svg)

## Testes

```bash
npm test
```

Os testes (`node:test`, sem dependências) sobem o servidor numa porta livre com um token de teste e verificam o painel, o `GET /api/health`, o evento de demonstração marcado, a recusa `401` sem token, a ingestão com Bearer válido, o `400` para tipo inválido e a listagem de eventos. O CI (GitHub Actions, ubuntu-24.04) roda `node --check`, os testes e um smoke do servidor na porta 4280.

## Limitações

- **Sem conectores reais embutidos:** nenhuma rede é consultada diretamente; eventos reais só chegam se uma integração oficial autorizada os enviar para a API de ingestão. Sem isso, o painel mostra apenas a demonstração, claramente marcada.
- As APIs oficiais de Instagram, TikTok e X não oferecem um feed universal de novos seguidores e curtidas para qualquer conta — a disponibilidade depende das permissões concedidas ao app/conta.
- O histórico local guarda só os 500 eventos mais recentes, sem banco de dados nem sincronização entre máquinas.
- Não há HTTPS embutido: para receber eventos de fora da máquina, coloque o servidor atrás de um proxy com TLS.

## Privacidade

Os eventos recebidos são salvos no próprio diretório do projeto e limitados aos 500 mais recentes. Evite expor a porta do servidor diretamente à internet. O token protege a ingestão, mas uma implantação externa deve também usar HTTPS, gestão segura de segredos e controles de acesso adequados.

## Licença

MIT — consulte [`LICENSE`](LICENSE).

<div align="center"><sub>ARA 428 · Social Signals · v0.1.0</sub></div>
