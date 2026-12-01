// src/services/mapaClinica.js
// Contas do mapa da clínica (Aula 12), separadas da tela para poder testar
// sem aparelho. Nada aqui fala com o GPS: a posição continua vindo de
// services/localizacao.js (Aula 6).

// Delta é o zoom, invertido: quanto MENOR, mais perto.
//   0.05  -> bairro
//   0.01  -> algumas quadras (o que a clínica usa)
//   0.002 -> a rua
export const DELTA_PADRAO = 0.01;

// Respiro nas bordas do fitToCoordinates: sem ele os dois marcadores ficam
// colados na borda da tela, ou fora dela.
export const BORDA_ENQUADRAMENTO = { top: 80, right: 80, bottom: 80, left: 80 };

// Duração da animação de "Ver a clínica" (animateToRegion), em ms.
export const DURACAO_ANIMACAO_MS = 600;

// Os quatro números da região: centro (latitude/longitude) e altura/largura
// da área visível, em graus. Vai no initialRegion do MapView, nunca na prop
// region controlada (ela prende a câmera e briga com o gesto do usuário).
export function regiaoDaClinica(coordenadas, delta = DELTA_PADRAO) {
  return {
    latitude: coordenadas.latitude,
    longitude: coordenadas.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

// URL que abre o app de mapas do PRÓPRIO aparelho com a clínica marcada.
// Decisão da Aula 12 (ADR 007): não traçar rota dentro do app. O app de mapas
// do aparelho já tem rota, trânsito e as preferências do usuário, sem chave
// nem cota nossa.
//   Android: esquema geo:  -> geo:0,0?q=lat,lng(Nome)
//   iOS:     esquema maps: -> maps:0,0?q=Nome@lat,lng
export function urlAppDeMapas(plataforma, coordenadas, nome) {
  const { latitude, longitude } = coordenadas;
  const nomeCodificado = encodeURIComponent(nome);
  if (plataforma === 'ios') {
    return `maps:0,0?q=${nomeCodificado}@${latitude},${longitude}`;
  }
  return `geo:0,0?q=${latitude},${longitude}(${nomeCodificado})`;
}

// Endereço da clínica em uma linha, para o painel de texto, o balão e o
// accessibilityLabel.
export function enderecoEmTexto(endereco) {
  return `${endereco.logradouro}, ${endereco.numero} - ${endereco.bairro}, ${endereco.cidade} - ${endereco.uf}, ${endereco.cep}`;
}

// ---------------------------------------------------------------------------
// Qual mapa desenhar (ADR 008).
//
// No Android o react-native-maps usa o Google Maps, que precisa da NOSSA
// chave no build e, em alguns aparelhos, nem no Expo Go carrega: sobra um
// retângulo cinza. Sem chave configurada, o Android usa o OpenStreetMap
// (Leaflet numa WebView), que não pede chave. O iOS usa o Apple Maps, sem
// chave, e fica no nativo.
//
// extra.mapas vem do app.config.js:
//   googleMapsConfigurado -> true se GOOGLE_MAPS_API_KEY existe no .env
//   provedor              -> MAPA_PROVEDOR do .env ('osm' | 'nativo'), opcional
export const PROVEDOR = { NATIVO: 'nativo', OSM: 'osm' };

export function escolherProvedorMapa(plataforma, mapas = {}) {
  const forcado = String(mapas.provedor ?? '').trim().toLowerCase();
  if (forcado === PROVEDOR.OSM || forcado === PROVEDOR.NATIVO) return forcado;
  if (plataforma === 'android' && !mapas.googleMapsConfigurado) return PROVEDOR.OSM;
  return PROVEDOR.NATIVO;
}

// O Leaflet não usa delta, usa nível de zoom: cada nível dobra a escala.
// A largura do mundo (360°) dividida pelo delta diz quantas "telas" cabem.
// delta 0.01 -> zoom 15 (algumas quadras); 0.05 -> 13 (bairro); 0.002 -> 17.
export function zoomDoDelta(delta) {
  const zoom = Math.round(Math.log2(360 / delta));
  return Math.min(19, Math.max(1, zoom));
}

// Texto seguro para entrar no HTML da WebView.
function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Página do mapa OpenStreetMap. Leaflet 1.9.4 (unpkg) + tiles do OSM; se o
// servidor de tiles do OSM recusar (política de uso), troca para os tiles do
// CARTO, que também desenham dados do OpenStreetMap e não pedem chave.
//
// A página expõe três funções, chamadas pela tela com injectJavaScript:
//   aura.posicionarUsuario(lat, lng)
//   aura.enquadrar([[lat, lng], ...], bordaPx)   -> fitToCoordinates
//   aura.irPara(lat, lng, zoom)                  -> animateToRegion
export function htmlMapaOsm({ clinica, zoom, nome, endereco, telefone, corClinica, corUsuario }) {
  const balao = `<strong>${escaparHtml(nome)}</strong><br>${escaparHtml(endereco)}<br>${escaparHtml(telefone)}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
  html, body, #mapa { height: 100%; margin: 0; background: #E5E3DF; }
  .leaflet-popup-content { font: 13px/1.4 sans-serif; }
</style>
</head>
<body>
<div id="mapa"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function () {
  var avisar = function (tipo) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(tipo);
  };
  if (!window.L) { avisar('sem-leaflet'); return; }

  var clinica = [${clinica.latitude}, ${clinica.longitude}];
  var mapa = L.map('mapa', { zoomControl: true }).setView(clinica, ${zoom});

  var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  });
  var carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png', {
    maxZoom: 19, subdomains: 'abcd',
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  });
  var falhas = 0;
  osm.on('tileerror', function () {
    falhas += 1;
    if (falhas === 3) { mapa.removeLayer(osm); carto.addTo(mapa); }
  });
  osm.addTo(mapa);

  // pinColor do react-native-maps -> círculo colorido (barato, como o pino padrão).
  L.circleMarker(clinica, {
    radius: 11, color: '#FFFFFF', weight: 3, fillColor: '${corClinica}', fillOpacity: 1
  }).addTo(mapa).bindPopup(${JSON.stringify(balao)}).openPopup();

  var usuario = null;
  window.aura = {
    posicionarUsuario: function (lat, lng) {
      if (!usuario) {
        usuario = L.circleMarker([lat, lng], {
          radius: 9, color: '#FFFFFF', weight: 3, fillColor: '${corUsuario}', fillOpacity: 1
        }).addTo(mapa).bindPopup('Você está aqui');
      } else {
        usuario.setLatLng([lat, lng]);
      }
    },
    enquadrar: function (pontos, borda) {
      mapa.fitBounds(L.latLngBounds(pontos), { padding: [borda, borda], animate: true });
    },
    irPara: function (lat, lng, zoom) {
      mapa.flyTo([lat, lng], zoom, { duration: 0.6 });
    }
  };
  avisar('pronto');
})();
</script>
</body>
</html>`;
}
