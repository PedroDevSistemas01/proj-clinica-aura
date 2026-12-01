import { Platform } from 'react-native';

// Identidade visual da Clínica Aura.
// Centralizada aqui para que todas as telas usem os mesmos tons.
//
// A ideia: "aura" é um halo de luz em volta de algo. A paleta parte de um
// índigo profundo (a tinta da marca) e de um lilás claro (o halo), sobre um
// fundo de névoa fria. Os anéis do componente <Aura /> são o único elemento
// decorativo do app; todo o resto fica quieto para a informação aparecer.
export const cores = {
  fundo: '#EDEEF3', // névoa fria
  superficie: '#FFFFFF',
  primaria: '#3D2E7C', // índigo da marca
  primariaClara: '#ECE8F8',
  halo: '#C9BDF0', // lilás dos anéis
  texto: '#1E1A33', // tinta
  textoFraco: '#67647A',
  borda: '#E0DEEA',
  erro: '#B3261E',
  erroClaro: '#FBE9E7',
  sucesso: '#2E7D32',
  aviso: '#7A4F01', // aviso não bloqueante (ex.: serviço externo fora do ar)
  avisoClaro: '#FFF4DB',
};

export const espaco = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

// Raios com hierarquia: controle pequeno, cartão maior, pílula para ações
// curtas. Não é o mesmo raio em tudo.
export const raio = {
  controle: 10,
  cartao: 18,
  pilula: 999,
};

// Uma serifa só para a marca e os títulos grandes; o resto usa a fonte do
// sistema. Fontes de sistema evitam baixar arquivo e funcionam no Expo Go.
export const fonte = {
  marca: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
};
