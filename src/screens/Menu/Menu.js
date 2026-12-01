import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { cores, espaco, fonte, raio } from '../../theme';
import Aura from '../../components/Aura';
import { limparToken } from '../../services/sessao';
import { desregistrarDispositivo, registrarDispositivo } from '../../services/push';
import { desregistrarTarefa, registrarTarefa } from '../../services/tarefaBackground';
import useSincronizacao from '../../hooks/useSincronizacao';

// Menu principal do app. A partir daqui a squad chega nas telas
// de Médicos e Pacientes, que consomem a API RESTful da clínica.
//
// Consultas é o trabalho do dia da recepção, então ganha destaque próprio.
// As outras opções ficam agrupadas pelo assunto, em listas.
const PRINCIPAL = {
  rota: 'Consultas',
  titulo: 'Consultas',
  descricao: 'Agendar, remarcar e cancelar, com lembrete uma hora antes',
};

const GRUPOS = [
  {
    titulo: 'Agenda',
    opcoes: [
      {
        rota: 'SincronizarAgenda',
        titulo: 'Conflitos da agenda',
        descricao: 'Verifica horários sobrepostos sem travar o app',
      },
      {
        rota: 'HistoricoSincronizacao',
        titulo: 'Sincronização',
        descricao: 'Quando a agenda foi atualizada pela última vez e o que mudou',
      },
    ],
  },
  {
    titulo: 'Cadastros',
    opcoes: [
      {
        rota: 'Medicos',
        titulo: 'Médicos',
        descricao: 'Listar, cadastrar, editar e excluir o corpo clínico',
      },
      {
        rota: 'Pacientes',
        titulo: 'Pacientes',
        descricao: 'Listar, cadastrar, editar e excluir pacientes',
      },
    ],
  },
  {
    titulo: 'A clínica',
    opcoes: [
      {
        rota: 'MapaClinica',
        titulo: 'Como chegar',
        descricao: 'Mapa, distância e rota até a clínica',
      },
      {
        rota: 'SobreClinica',
        titulo: 'Sobre a clínica',
        descricao: 'Endereço, telefone e localização da clínica',
      },
    ],
  },
];

export default function Menu({ navigation }) {
  // Aula 9: registra o dispositivo para push a cada abertura do app. O token
  // muda (reinstalação, troca de aparelho), então registrar uma vez só não
  // basta. Se o push estiver indisponível, o app segue normalmente.
  const [avisos, setAvisos] = useState(null);

  useEffect(() => {
    let ativo = true;
    registrarDispositivo().then((resultado) => {
      if (ativo) setAvisos(resultado);
    });
    // Aula 11: tarefa periódica (só tem efeito em development build e se o
    // usuário não a desligou na tela de Sincronização).
    registrarTarefa();
    return () => {
      ativo = false;
    };
  }, []);

  // Logout (Passo 5, item 23): apaga o token do cofre E volta para o Login.
  // As duas coisas, sempre — só navegar deixaria a sessão viva no cofre, e a
  // próxima pessoa que abrisse o aparelho entraria sem senha.
  // Aula 11: ao voltar para o app, sincroniza a agenda (respeitando o
  // intervalo mínimo). Funciona até no Expo Go.
  useSincronizacao();

  async function sair() {
    // Quem saiu não deve continuar recebendo avisos neste aparelho.
    await desregistrarDispositivo();
    // Sem sessão a tarefa não tem o que fazer: não gasta bateria à toa.
    await desregistrarTarefa();
    await limparToken();
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  }

  return (
    <SafeAreaView style={styles.tela} testID="tela-menu">
      {/* Rolagem: com várias opções, a lista não cabe em telas pequenas. */}
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Aura tamanho={300} style={styles.aura} />
        <View style={styles.cabecalho}>
          <Text style={styles.titulo}>Clínica Aura</Text>
          <Text style={styles.subtitulo}>Agendamento de consultas</Text>
        </View>

        <TouchableOpacity
          testID={`menu-${PRINCIPAL.rota}`}
          style={styles.destaque}
          activeOpacity={0.85}
          onPress={() => navigation.navigate(PRINCIPAL.rota)}
        >
          <Text style={styles.destaqueTitulo}>{PRINCIPAL.titulo}</Text>
          <Text style={styles.destaqueDescricao}>{PRINCIPAL.descricao}</Text>
          <View style={styles.destaqueAcao}>
            <Text style={styles.destaqueAcaoTexto}>Abrir agenda</Text>
          </View>
        </TouchableOpacity>

        {GRUPOS.map((grupo) => (
          <View key={grupo.titulo} style={styles.grupo}>
            <Text style={styles.grupoTitulo}>{grupo.titulo}</Text>
            <View style={styles.grupoLista}>
              {grupo.opcoes.map((opcao, i) => (
                <TouchableOpacity
                  key={opcao.rota}
                  testID={`menu-${opcao.rota}`}
                  style={[styles.linha, i > 0 && styles.linhaSeparada]}
                  onPress={() => navigation.navigate(opcao.rota)}
                >
                  <View style={styles.linhaTextos}>
                    <Text style={styles.linhaTitulo}>{opcao.titulo}</Text>
                    <Text style={styles.linhaDescricao}>{opcao.descricao}</Text>
                  </View>
                  <Text style={styles.seta}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.rodape}>
          {!!avisos && (
            <View style={styles.avisos}>
              <View
                style={[
                  styles.ponto,
                  { backgroundColor: avisos.registrado ? cores.sucesso : cores.textoFraco },
                ]}
              />
              <Text style={styles.avisosTexto}>
                {avisos.registrado
                  ? 'Avisos da clínica ativos neste aparelho.'
                  : `Avisos da clínica indisponíveis: ${avisos.motivo} O lembrete local continua valendo.`}
              </Text>
            </View>
          )}
          <TouchableOpacity style={styles.botaoSair} onPress={sair} testID="botao-sair">
            <Text style={styles.botaoSairTexto}>Sair</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  conteudo: {
    paddingHorizontal: espaco.lg,
    paddingBottom: espaco.lg,
    overflow: 'hidden',
  },
  aura: {
    top: -120,
    right: -150,
  },
  cabecalho: {
    paddingTop: espaco.xl + espaco.sm,
    paddingBottom: espaco.lg,
  },
  titulo: {
    fontFamily: fonte.marca,
    fontSize: 34,
    lineHeight: 40,
    color: cores.primaria,
    letterSpacing: -0.3,
  },
  subtitulo: {
    fontSize: 15,
    color: cores.textoFraco,
    marginTop: espaco.xs,
  },
  destaque: {
    backgroundColor: cores.primaria,
    borderRadius: raio.cartao,
    padding: espaco.lg,
  },
  destaqueTitulo: {
    fontFamily: fonte.marca,
    fontSize: 28,
    color: '#FFFFFF',
  },
  destaqueDescricao: {
    fontSize: 14,
    lineHeight: 20,
    color: cores.halo,
    marginTop: espaco.xs,
  },
  destaqueAcao: {
    alignSelf: 'flex-start',
    marginTop: espaco.md + 4,
    backgroundColor: '#FFFFFF',
    borderRadius: raio.pilula,
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.sm,
  },
  destaqueAcaoTexto: {
    color: cores.primaria,
    fontWeight: '600',
    fontSize: 14,
  },
  grupo: {
    marginTop: espaco.lg + 4,
  },
  grupoTitulo: {
    fontSize: 14,
    fontWeight: '600',
    color: cores.textoFraco,
    marginBottom: espaco.sm,
    marginLeft: espaco.xs,
  },
  grupoLista: {
    backgroundColor: cores.superficie,
    borderRadius: raio.controle + 4,
    overflow: 'hidden',
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: espaco.md - 2,
    paddingHorizontal: espaco.md,
  },
  linhaSeparada: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: cores.borda,
  },
  linhaTextos: {
    flex: 1,
    paddingRight: espaco.sm,
  },
  linhaTitulo: {
    fontSize: 16,
    fontWeight: '600',
    color: cores.texto,
  },
  linhaDescricao: {
    fontSize: 13,
    lineHeight: 18,
    color: cores.textoFraco,
    marginTop: 2,
  },
  seta: {
    fontSize: 26,
    lineHeight: 28,
    color: cores.halo,
  },
  rodape: {
    marginTop: espaco.xl,
  },
  avisos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: espaco.md,
    paddingHorizontal: espaco.sm,
  },
  ponto: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: espaco.sm,
  },
  avisosTexto: {
    flexShrink: 1,
    fontSize: 12,
    color: cores.textoFraco,
  },
  botaoSair: {
    alignSelf: 'center',
    paddingVertical: espaco.sm + 2,
    paddingHorizontal: espaco.lg,
  },
  botaoSairTexto: {
    color: cores.erro,
    fontWeight: '600',
    fontSize: 15,
  },
});
