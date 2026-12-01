// jest.setup.js - preparação comum a todos os testes (Aula 14).
//
// Bibliotecas com código nativo não rodam no Node. Aqui ficam os dublês que
// TODOS os testes usam; cada arquivo de teste pode trocar o comportamento
// (mockResolvedValue / mockRejectedValue) para provocar a falha que quiser.

// AsyncStorage em memória, fornecido pela própria biblioteca.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Cofre do token em memória (o real é o Keychain/Keystore do aparelho).
jest.mock('expo-secure-store', () => {
  const cofre = new Map();
  return {
    setItemAsync: jest.fn(async (k, v) => void cofre.set(k, v)),
    getItemAsync: jest.fn(async (k) => (cofre.has(k) ? cofre.get(k) : null)),
    deleteItemAsync: jest.fn(async (k) => void cofre.delete(k)),
    __limpar: () => cofre.clear(),
  };
});

// Notificações: por padrão, permissão concedida e agendamento que funciona.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  scheduleNotificationAsync: jest.fn(async () => 'notificacao-1'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponseAsync: jest.fn(async () => null),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[teste]' })),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationVisibility: { PRIVATE: 0 },
}));

// Emulador/teste: não é aparelho físico (o push devolve o motivo e segue).
jest.mock('expo-device', () => ({ isDevice: false }));

// Sistema de arquivos (fotos de perfil fora do cache): pasta permanente falsa.
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///documentos/',
  getInfoAsync: jest.fn(async () => ({ exists: true })),
  makeDirectoryAsync: jest.fn(async () => undefined),
  copyAsync: jest.fn(async () => undefined),
  deleteAsync: jest.fn(async () => undefined),
}));

// Mapa (Aula 12): o MapView é nativo. O dublê desenha Views comuns e guarda
// os métodos de câmera chamados pela tela (fitToCoordinates, animateToRegion)
// em __camera, para o teste conferir.
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  const camera = {
    fitToCoordinates: jest.fn(),
    animateToRegion: jest.fn(),
  };
  const MapView = React.forwardRef(function MapView(props, ref) {
    React.useImperativeHandle(ref, () => camera);
    return React.createElement(View, props, props.children);
  });
  const Marker = (props) => React.createElement(View, props, props.children);
  const Callout = (props) => React.createElement(View, props, props.children);
  return { __esModule: true, default: MapView, Marker, Callout, __camera: camera };
});

// WebView (mapa OpenStreetMap, ADR 008): nativa. O dublê é uma View que
// guarda os scripts injetados em __injetados.
jest.mock('react-native-webview', () => {
  const React = require('react');
  const { View } = require('react-native');
  const injetados = [];
  const WebView = React.forwardRef(function WebView(props, ref) {
    React.useImperativeHandle(ref, () => ({
      injectJavaScript: (js) => injetados.push(js),
    }));
    return React.createElement(View, props);
  });
  return { __esModule: true, WebView, default: WebView, __injetados: injetados };
});
