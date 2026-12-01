// Integração — mapa OpenStreetMap no Android sem chave do Google (ADR 008).
// A configuração é trocada por um dublê que força o provedor 'osm'.
import React from 'react';
import { __injetados } from 'react-native-webview';
import { act, fireEvent, render, screen } from '../../test-utils';

import MapaClinica from './MapaClinica';
import { consultarPermissao, obterPosicaoAtual, obterUltimaPosicaoConhecida } from '../../services/localizacao';

jest.mock('../../config/ambiente', () => ({
  ...jest.requireActual('../../config/ambiente'),
  lerExtra: () => ({ mapas: { provedor: 'osm' } }),
}));

jest.mock('../../services/localizacao', () => ({
  ...jest.requireActual('../../services/localizacao'),
  consultarPermissao: jest.fn(),
  obterPosicaoAtual: jest.fn(),
  obterUltimaPosicaoConhecida: jest.fn(),
}));

jest.mock('../../services/localizacaoClinica', () => ({
  lerCoordenadasEmCache: jest.fn(() => Promise.resolve(null)),
}));

beforeEach(() => {
  jest.clearAllMocks();
  __injetados.length = 0;
  consultarPermissao.mockResolvedValue({ concedida: false, podePerguntar: true });
  obterUltimaPosicaoConhecida.mockResolvedValue(null);
});

describe('Como chegar com OpenStreetMap', () => {
  it('desenha o mapa numa WebView, com rótulo para o leitor de tela', async () => {
    await render(<MapaClinica />);

    const mapa = await screen.findByTestId('mapa-clinica');
    expect(mapa.props.accessibilityLabel).toMatch(/Mapa mostrando a localização da Clínica Aura/);
    const web = screen.getByTestId('mapa-osm-webview', { includeHiddenElements: true });
    expect(web.props.source.html).toContain('tile.openstreetmap.org');
    expect(screen.getByTestId('nota-plataforma')).toHaveTextContent(/OpenStreetMap/);
    // O painel de texto continua sendo a fonte da informação.
    expect(screen.getByTestId('endereco-clinica')).toHaveTextContent(/Rua Nove de Julho/);
  });

  it('"Onde estou?": marca o usuário e enquadra os dois pontos quando a página fica pronta', async () => {
    obterPosicaoAtual.mockResolvedValue({ latitude: -22.03, longitude: -47.9, precisao: 15 });
    await render(<MapaClinica />);
    const web = await screen.findByTestId('mapa-osm-webview', { includeHiddenElements: true });

    await fireEvent.press(screen.getByTestId('botao-onde-estou'));
    // Antes de a página avisar "pronto", os comandos esperam na fila.
    expect(__injetados).toHaveLength(0);

    await act(async () => web.props.onMessage({ nativeEvent: { data: 'pronto' } }));

    expect(__injetados.some((js) => js.includes('aura.posicionarUsuario(-22.03, -47.9)'))).toBe(true);
    expect(__injetados.some((js) => js.includes('aura.enquadrar([[-22.03,-47.9],'))).toBe(true);
  });

  it('"Ver a clínica": voa de volta para a clínica', async () => {
    await render(<MapaClinica />);
    const web = await screen.findByTestId('mapa-osm-webview', { includeHiddenElements: true });
    await act(async () => web.props.onMessage({ nativeEvent: { data: 'pronto' } }));

    await fireEvent.press(screen.getByTestId('botao-ver-clinica'));

    expect(__injetados.at(-1)).toMatch(/aura\.irPara\(-?\d+\.\d+, -?\d+\.\d+, 15\)/);
  });

  it('sem internet a biblioteca não carrega: aviso no lugar do mapa', async () => {
    await render(<MapaClinica />);
    const web = await screen.findByTestId('mapa-osm-webview', { includeHiddenElements: true });

    await act(async () => web.props.onMessage({ nativeEvent: { data: 'sem-leaflet' } }));

    expect(screen.getByText(/Mapa indisponível sem internet/)).toBeOnTheScreen();
    expect(screen.getByTestId('endereco-clinica')).toBeOnTheScreen();
  });
});
