import React from 'react';
import { StyleSheet, View } from 'react-native';

import { cores } from '../theme';

// Anéis concêntricos em lilás: o "halo" que dá nome à clínica.
// É puramente decorativo (sem toque, escondido dos leitores de tela) e fica
// atrás do conteúdo, posicionado por quem usa (prop style).
const ANEIS = [1, 0.74, 0.5, 0.28];

export default function Aura({ tamanho = 320, cor = cores.halo, style }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: tamanho, height: tamanho }, styles.base, style]}
    >
      {ANEIS.map((escala, i) => {
        const d = tamanho * escala;
        return (
          <View
            key={escala}
            style={[
              styles.anel,
              {
                width: d,
                height: d,
                borderRadius: d / 2,
                borderColor: cor,
                // Os anéis de dentro ficam mais fortes, como luz que se apaga
                // para fora.
                opacity: 0.35 + i * 0.2,
                backgroundColor: i === ANEIS.length - 1 ? cor : 'transparent',
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  anel: {
    position: 'absolute',
    borderWidth: 1.5,
  },
});
