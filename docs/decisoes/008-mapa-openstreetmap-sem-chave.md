# Registro de Decisão Arquitetural

## Identificação

| Campo | Preencher |
| --- | --- |
| Número e título | 008 — OpenStreetMap no Android enquanto não houver chave do Google |
| Squad | proj-clinica-aura |
| Data | 01/12/2026 |
| Responsável pelo registro | Luiz |
| Situação | **Aceita** (complementa o ADR 003) |

## 1. Contexto

O ADR 003 escolheu o `react-native-maps`: Apple Maps no iOS e Google Maps no
Android. O roteiro da Aula 12 diz que, no Expo Go, o Android funciona sem
chave, porque o Expo Go traz uma. No celular Android da squad, com o Expo Go
do SDK 51, isso **não aconteceu**: o mapa apareceu como um retângulo cinza.
A nossa chave ainda não existe (exige cartão no Google Cloud). Resultado: a
tela "Como chegar" não mostrava mapa nenhum no Android.

## 2. Opções consideradas

| Opção | Exige chave? | Cota gratuita / limites | Termos de uso relevantes |
| --- | --- | --- | --- |
| Esperar a chave do Google | Sim | Cota mensal grátis, com faturamento habilitado | Chave restrita ao pacote; não vale no Expo Go |
| `UrlTile` do OSM dentro do `MapView` (Google) | Não para os tiles, mas o `MapView` do Google continua precisando de autorização | — | Sem autorização o Google não desenha nada, nem a camada do OSM |
| **Leaflet + tiles do OpenStreetMap numa WebView** (`react-native-webview`, que já vem no Expo Go) | Não | Sem cota formal; uso intenso é proibido pela política de tiles do OSM | Atribuição obrigatória ao OSM. Reserva: tiles do CARTO (dados do OSM, sem chave, atribuição ao CARTO) |

## 3. Decisão

**Escolher o mapa pela plataforma e pela configuração** (`escolherProvedorMapa`
em `src/services/mapaClinica.js`):

- iOS → `react-native-maps` (Apple Maps), sem chave;
- Android **com** `GOOGLE_MAPS_API_KEY` no `.env` → `react-native-maps` (Google);
- Android **sem** a chave → OpenStreetMap (`src/components/MapaOsm.js`);
- `MAPA_PROVEDOR=osm` ou `nativo` no `.env` força um dos dois.

O `MapaOsm` responde aos mesmos comandos do `MapView` (`fitToCoordinates`,
`animateToRegion`), então a tela não muda: mesma região inicial (delta 0.01
vira zoom 15), mesmo balão, mesmas cores de pino, mesmo enquadramento.

## 4. Consequências

| Pergunta | Resposta da squad |
| --- | --- |
| O que fica mais fácil com essa escolha? | O mapa aparece hoje, no Expo Go e no build, sem chave nem cartão. Quando a chave existir, o Android volta ao Google sozinho. |
| O que fica mais arriscado ou mais caro? | O mapa numa WebView é mais lento para abrir e menos fluido que o nativo. Depende de dois terceiros a mais: o unpkg, de onde vem a biblioteca Leaflet, e o servidor de tiles do OSM, que limita uso intenso. Para um app de produção com muitos usuários, o certo é a chave do Google ou um provedor de tiles contratado. |
| O que precisa ser providenciado antes (conta, chave, build)? | Nada. |
| Quem na squad fica responsável por essa providência? | — |
| Até quando ela precisa estar pronta? | — |

## 5. Plano B

- **Tiles do OSM recusados:** depois de 3 erros a página troca sozinha para os tiles do CARTO.
- **Sem internet:** a Leaflet nem carrega; a área do mapa mostra "Mapa indisponível sem internet" e o painel de texto continua completo.
- **Volta ao Google:** definir `GOOGLE_MAPS_API_KEY` (ou `MAPA_PROVEDOR=nativo`) e gerar um build novo.

## 6. Como saberemos que deu errado

- Área do mapa em branco com a internet funcionando: unpkg ou os tiles bloqueados.
- Aviso de uso excessivo do OpenStreetMap: hora de contratar tiles ou criar a chave do Google.
