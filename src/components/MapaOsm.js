// src/components/MapaOsm.js
// Mapa OpenStreetMap (Leaflet numa WebView), usado no Android quando não há
// chave do Google Maps (ADR 008).
//
// Mesma "conversa" do MapView do react-native-maps: a tela chama
// fitToCoordinates e animateToRegion pela ref, sem saber qual mapa está
// desenhado. Os comandos que chegam antes de a página carregar ficam numa
// fila e são enviados quando ela avisa "pronto".

import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { htmlMapaOsm, zoomDoDelta } from '../services/mapaClinica';
import { cores, espaco } from '../theme';

// Endereço fictício da página: o servidor de tiles do OSM exige um Referer.
const BASE_URL = 'https://clinicaaura.app/mapa';

function MapaOsm(
  {
    clinica,
    usuario,
    regiaoInicial,
    nome,
    endereco,
    telefone,
    corClinica,
    corUsuario,
    style,
    testID,
    ...acessibilidade // accessible, accessibilityRole, accessibilityLabel
  },
  ref
) {
  const webRef = useRef(null);
  const pronto = useRef(false);
  const fila = useRef([]);
  const [falhou, setFalhou] = React.useState(false);

  // O HTML só muda se a clínica mudar: posição do usuário e câmera vão por
  // comando, para a página não recarregar a cada leitura do GPS.
  const html = useMemo(
    () =>
      htmlMapaOsm({
        clinica,
        zoom: zoomDoDelta(regiaoInicial.latitudeDelta),
        nome,
        endereco,
        telefone,
        corClinica,
        corUsuario,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clinica.latitude, clinica.longitude, nome, endereco, telefone]
  );

  function executar(js) {
    if (pronto.current && webRef.current) {
      webRef.current.injectJavaScript(`${js}; true;`);
    } else {
      fila.current.push(js);
    }
  }

  useImperativeHandle(ref, () => ({
    fitToCoordinates(pontos, opcoes = {}) {
      const lista = JSON.stringify(pontos.map((p) => [p.latitude, p.longitude]));
      const borda = Math.min(48, opcoes.edgePadding?.top ?? 40);
      executar(`window.aura && aura.enquadrar(${lista}, ${borda})`);
    },
    animateToRegion(regiao) {
      executar(
        `window.aura && aura.irPara(${regiao.latitude}, ${regiao.longitude}, ${zoomDoDelta(
          regiao.latitudeDelta
        )})`
      );
    },
  }));

  useEffect(() => {
    if (usuario) {
      executar(`window.aura && aura.posicionarUsuario(${usuario.latitude}, ${usuario.longitude})`);
    }
  }, [usuario]);

  function aoReceber(evento) {
    const tipo = evento?.nativeEvent?.data;
    if (tipo === 'pronto') {
      pronto.current = true;
      const pendentes = fila.current;
      fila.current = [];
      pendentes.forEach(executar);
    } else if (tipo === 'sem-leaflet') {
      setFalhou(true);
    }
  }

  return (
    <View style={style} testID={testID} {...acessibilidade}>
      <WebView
        ref={webRef}
        style={StyleSheet.absoluteFill}
        originWhitelist={['*']}
        source={{ html, baseUrl: BASE_URL }}
        onMessage={aoReceber}
        onError={() => setFalhou(true)}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        // O leitor de tela lê o rótulo do contêiner, não o HTML por dentro.
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID="mapa-osm-webview"
      />
      {falhou && (
        // Sem internet a biblioteca do mapa nem carrega: aviso, e o painel
        // de texto embaixo continua com tudo.
        <View style={estilos.aviso} pointerEvents="none">
          <Text style={estilos.avisoTexto}>
            Mapa indisponível sem internet. O endereço está logo abaixo.
          </Text>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: espaco.md,
  },
  avisoTexto: {
    color: cores.textoFraco,
    textAlign: 'center',
  },
});

export default forwardRef(MapaOsm);
