// Unidade — contas do mapa da clínica (Aula 12).
import {
  DELTA_PADRAO,
  escolherProvedorMapa,
  htmlMapaOsm,
  zoomDoDelta,
  enderecoEmTexto,
  regiaoDaClinica,
  urlAppDeMapas,
} from './mapaClinica';

const PONTO = { latitude: -22.0164652, longitude: -47.8924433 };

describe('regiaoDaClinica', () => {
  it('centra na clínica com delta de algumas quadras (0.01)', () => {
    expect(regiaoDaClinica(PONTO)).toEqual({
      latitude: -22.0164652,
      longitude: -47.8924433,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
    expect(DELTA_PADRAO).toBe(0.01);
  });

  it('aceita outro delta: menor é mais perto', () => {
    expect(regiaoDaClinica(PONTO, 0.002).latitudeDelta).toBe(0.002);
  });
});

describe('urlAppDeMapas', () => {
  it('Android usa o esquema geo: com o nome codificado', () => {
    expect(urlAppDeMapas('android', PONTO, 'Clínica Aura')).toBe(
      'geo:0,0?q=-22.0164652,-47.8924433(Cl%C3%ADnica%20Aura)'
    );
  });

  it('iOS usa o esquema maps: com o nome codificado', () => {
    expect(urlAppDeMapas('ios', PONTO, 'Clínica Aura')).toBe(
      'maps:0,0?q=Cl%C3%ADnica%20Aura@-22.0164652,-47.8924433'
    );
  });

  it('nome com caracteres especiais não quebra a URL', () => {
    const url = urlAppDeMapas('android', PONTO, 'Clínica (Centro) & Cia');
    expect(url).not.toMatch(/[ &]/);
    expect(url).toContain('%26');
  });
});

describe('enderecoEmTexto', () => {
  it('junta o endereço em uma linha', () => {
    expect(
      enderecoEmTexto({
        logradouro: 'Rua Nove de Julho',
        numero: '1500',
        bairro: 'Centro',
        cidade: 'São Carlos',
        uf: 'SP',
        cep: '13560-042',
      })
    ).toBe('Rua Nove de Julho, 1500 - Centro, São Carlos - SP, 13560-042');
  });
});

describe('escolherProvedorMapa (ADR 008)', () => {
  it('Android sem chave do Google usa OpenStreetMap', () => {
    expect(escolherProvedorMapa('android', {})).toBe('osm');
    expect(escolherProvedorMapa('android', { googleMapsConfigurado: false })).toBe('osm');
  });

  it('Android com chave usa o mapa nativo (Google)', () => {
    expect(escolherProvedorMapa('android', { googleMapsConfigurado: true })).toBe('nativo');
  });

  it('iOS usa o nativo (Apple Maps, sem chave)', () => {
    expect(escolherProvedorMapa('ios', undefined)).toBe('nativo');
  });

  it('MAPA_PROVEDOR força a escolha', () => {
    expect(escolherProvedorMapa('ios', { provedor: 'OSM' })).toBe('osm');
    expect(escolherProvedorMapa('android', { provedor: 'nativo' })).toBe('nativo');
    expect(escolherProvedorMapa('android', { provedor: 'outro' })).toBe('osm');
  });
});

describe('zoomDoDelta', () => {
  it('converte o delta do react-native-maps no zoom do Leaflet', () => {
    expect(zoomDoDelta(0.05)).toBe(13);
    expect(zoomDoDelta(0.01)).toBe(15);
    expect(zoomDoDelta(0.002)).toBe(17);
    expect(zoomDoDelta(1e-9)).toBe(19);
  });
});

describe('htmlMapaOsm', () => {
  const html = htmlMapaOsm({
    clinica: PONTO,
    zoom: 15,
    nome: 'Clínica <Aura>',
    endereco: "Rua D'Ouro, 1",
    telefone: '(16) 3333-0000',
    corClinica: '#3D2E7C',
    corUsuario: '#E07A1C',
  });

  it('centra na clínica com o zoom pedido e usa tiles do OpenStreetMap', () => {
    expect(html).toContain('[-22.0164652, -47.8924433]');
    expect(html).toContain('setView(clinica, 15)');
    expect(html).toContain('tile.openstreetmap.org');
  });

  it('escapa o texto do balão (nada de HTML vindo dos dados)', () => {
    expect(html).toContain('Clínica &lt;Aura&gt;');
    expect(html).toContain('Rua D&#39;Ouro, 1');
    expect(html).not.toContain('<Aura>');
  });
});
