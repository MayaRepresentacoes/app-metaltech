import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { buscarPedidos } from '../services/pedidoService';
import { getMeta, setMeta } from '../services/metaService';
import {
  transmitirTudo,
  getTotalPendentes,
  getUltimaSincronizacao,
} from '../services/syncService';

const C = {
  primary: '#18A7A0',
  primaryDark: '#0F7A74',
  secondary: '#3A3F44',
  white: '#FFFFFF',
  gray: '#6C757D',
  bg: '#F8F9FA',
  border: '#E6E6E6',
  success: '#28A745',
  error: '#DC3545',
  warning: '#FFC107',
};

function formatBRL(v) {
  return `R$ ${Number(v)
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export default function DashboardScreen() {
  const [pedidos, setPedidos] = useState([]);
  const [meta, setMetaState] = useState(10000);
  const [modalMeta, setModalMeta] = useState(false);
  const [novaMetaTexto, setNovaMetaTexto] = useState('');

  // ── Transmissão offline ───────────────────────────────────────────────────
  const [pendentes, setPendentes] = useState({
    pedidos: 0,
    clientes: 0,
    total: 0,
  });
  const [ultimaSync, setUltimaSync] = useState(null);
  const [transmitindo, setTransmitindo] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [progressoTotal, setProgressoTotal] = useState(0);
  const [resultadoSync, setResultadoSync] = useState(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animação pulsante quando há pendentes
  useEffect(() => {
    if (pendentes.total > 0 && !transmitindo) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.04,
            duration: 700,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [pendentes.total, transmitindo]);

  useFocusEffect(
    useCallback(() => {
      const carregar = async () => {
        // Pedidos
        try {
          const lista = await buscarPedidos();
          setPedidos(lista);
        } catch {
          const salvo = await AsyncStorage.getItem('pedidos');
          setPedidos(salvo ? JSON.parse(salvo) : []);
        }
        // Meta
        const m = await getMeta();
        setMetaState(m);
        // Pendentes e última sync
        const pend = await getTotalPendentes();
        setPendentes(pend);
        const sync = await getUltimaSincronizacao();
        setUltimaSync(sync);
      };
      carregar();
    }, []),
  );

  // ── Transmitir dados ──────────────────────────────────────────────────────
  const handleTransmitir = async () => {
    if (pendentes.total === 0) {
      Alert.alert(
        '✅ Tudo sincronizado',
        'Não há dados pendentes de transmissão.',
      );
      return;
    }
    Alert.alert(
      '📡 Transmitir Dados',
      `Serão enviados:\n• ${pendentes.pedidos} pedido(s)\n• ${pendentes.clientes} cliente(s)\n\nCertifique-se de ter conexão com a internet.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Transmitir',
          onPress: async () => {
            setTransmitindo(true);
            setProgresso(0);
            setProgressoTotal(pendentes.total);
            setResultadoSync(null);
            try {
              const resultado = await transmitirTudo((atual, total) => {
                setProgresso(atual);
                setProgressoTotal(total);
              });
              setResultadoSync(resultado);

              // Atualiza contadores
              const novoPend = await getTotalPendentes();
              setPendentes(novoPend);
              const novaSync = await getUltimaSincronizacao();
              setUltimaSync(novaSync);

              // Recarrega pedidos
              try {
                const lista = await buscarPedidos();
                setPedidos(lista);
              } catch {
                const salvo = await AsyncStorage.getItem('pedidos');
                setPedidos(salvo ? JSON.parse(salvo) : []);
              }

              const erros = resultado.pedidosErro + resultado.clientesErro;
              if (erros === 0) {
                Alert.alert(
                  '✅ Transmissão concluída!',
                  `Enviado com sucesso:\n• ${resultado.pedidosOk} pedido(s)\n• ${resultado.clientesOk} cliente(s)`,
                );
              } else {
                Alert.alert(
                  '⚠️ Transmissão parcial',
                  `Enviados: ${resultado.pedidosOk + resultado.clientesOk}\nErros: ${erros}\n\nTente novamente mais tarde.`,
                );
              }
            } catch (e) {
              Alert.alert(
                '❌ Erro',
                'Falha na transmissão. Verifique a conexão e tente novamente.',
              );
            } finally {
              setTransmitindo(false);
            }
          },
        },
      ],
    );
  };

  // ── Cálculos do dashboard (apenas pedidos e orçamentos convertidos) ─────
  const hoje = new Date();
  const mes = hoje.getMonth();
  const ano = hoje.getFullYear();

  // Filtra apenas pedidos (tipo !== 'orcamento') e orçamentos convertidos (status 'comprou')
  const ordens = pedidos.filter((p) => {
    // Se não tem campo tipo, considera como pedido (antigo)
    if (!p.tipo) return true;
    // Se é orçamento, só inclui se foi convertido em venda
    if (p.tipo === 'orcamento') return p.statusOrcamento === 'comprou';
    // Caso contrário, é pedido comum
    return true;
  });

  const pedidosMes = ordens.filter((p) => {
    if (!p.data) return false;
    const partes = p.data.split('/');
    if (partes.length < 3) return false;
    return parseInt(partes[1]) - 1 === mes && parseInt(partes[2]) === ano;
  });

  const totalMes = pedidosMes.reduce((a, p) => a + (p.total || 0), 0);
  const ticketMedio = pedidosMes.length > 0 ? totalMes / pedidosMes.length : 0;
  const percMeta = Math.min((totalMes / meta) * 100, 100);
  const clientesMes = [
    ...new Set(pedidosMes.map((p) => p.cliente?.cnpj).filter(Boolean)),
  ];

  // Top 5 produtos (considerando apenas ordens)
  const contagem = {};
  pedidosMes.forEach((p) => {
    (p.itens || []).forEach((i) => {
      if (contagem[i.id]) {
        contagem[i.id].qtd += i.quantidade;
        contagem[i.id].total += i.preco * i.quantidade;
      } else {
        contagem[i.id] = {
          nome: i.nome,
          codigo: i.codigo || i.id,
          qtd: i.quantidade,
          total: i.preco * i.quantidade,
        };
      }
    });
  });
  const top5 = Object.values(contagem)
    .sort((a, b) => b.qtd - a.qtd)
    .slice(0, 5);

  // Clientes sem pedido há 30+ dias (apenas ordens)
  const ultimoPorCliente = {};
  ordens.forEach((p) => {
    const cnpj = p.cliente?.cnpj;
    if (!cnpj || !p.data) return;
    const parts = p.data.split('/');
    if (parts.length < 3) return;
    const dt = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    if (!ultimoPorCliente[cnpj] || dt > ultimoPorCliente[cnpj].dt) {
      ultimoPorCliente[cnpj] = { nome: p.cliente?.nome, dt };
    }
  });
  const inativos = Object.values(ultimoPorCliente)
    .filter((c) => Math.floor((hoje - c.dt) / (1000 * 60 * 60 * 24)) >= 30)
    .map((c) => ({
      ...c,
      dias: Math.floor((hoje - c.dt) / (1000 * 60 * 60 * 24)),
    }));

  // Últimos 3 pedidos (apenas ordens) – ordenados por data mais recente
  const ultimos3 = [...ordens]
    .sort((a, b) => {
      const getDate = (p) => {
        if (!p.data) return new Date(0);
        const parts = p.data.split('/');
        return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      };
      return getDate(b) - getDate(a);
    })
    .slice(0, 3);

  const nomeMes = hoje.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  const corBarra =
    percMeta >= 100 ? C.success : percMeta >= 70 ? C.warning : C.primary;
  const percProgresso =
    progressoTotal > 0 ? (progresso / progressoTotal) * 100 : 0;

  const salvarMeta = async () => {
    const val = parseFloat(novaMetaTexto.replace(/\./g, '').replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      Alert.alert('Inválido', 'Digite um valor válido para a meta.');
      return;
    }
    await setMeta(val);
    setMetaState(val);
    setModalMeta(false);
    setNovaMetaTexto('');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
    >
      {/* ── HERO ── */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroSub}>Resumo de</Text>
            <Text style={styles.heroTitulo} numberOfLines={1}>
              {nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1)}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.btnMeta}
            onPress={() => {
              setNovaMetaTexto(String(meta));
              setModalMeta(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="flag-outline" size={16} color={C.white} />
            <Text style={styles.btnMetaTexto}>Definir Meta</Text>
          </TouchableOpacity>
        </View>

        {/* Barra de meta */}
        <View style={styles.metaWrap}>
          <View style={styles.metaTextoRow}>
            <Text style={styles.metaLabel}>Meta: {formatBRL(meta)}</Text>
            <Text style={styles.metaPerc}>{percMeta.toFixed(0)}%</Text>
          </View>
          <View style={styles.metaBarra}>
            <View
              style={[
                styles.metaBarraInner,
                {
                  width: `${percMeta}%`,
                  backgroundColor: corBarra,
                },
              ]}
            />
          </View>
          <Text style={styles.metaFalta}>
            {percMeta >= 100
              ? `🎉 Meta batida! +${formatBRL(totalMes - meta)}`
              : `Falta ${formatBRL(meta - totalMes)} para bater a meta`}
          </Text>
        </View>
      </View>

      {/* ══════════════════════════════════════════════════════
          BLOCO DE TRANSMISSÃO
      ══════════════════════════════════════════════════════ */}
      <View style={styles.secao}>
        <View style={styles.secaoTituloRow}>
          <Ionicons name="cloud-upload-outline" size={18} color={C.primary} />
          <Text style={styles.secaoTitulo}>📡 TRANSMISSÃO DE DADOS</Text>
        </View>

        {/* Status de pendentes */}
        <View style={styles.syncStatusRow}>
          <View style={styles.syncItem}>
            <View
              style={[
                styles.syncDot,
                {
                  backgroundColor: pendentes.pedidos > 0 ? C.error : C.success,
                },
              ]}
            />
            <Text style={styles.syncItemTexto}>
              {pendentes.pedidos > 0
                ? `${pendentes.pedidos} pedido(s) pendente(s)`
                : 'Pedidos sincronizados ✓'}
            </Text>
          </View>
          <View style={styles.syncItem}>
            <View
              style={[
                styles.syncDot,
                {
                  backgroundColor: pendentes.clientes > 0 ? C.error : C.success,
                },
              ]}
            />
            <Text style={styles.syncItemTexto}>
              {pendentes.clientes > 0
                ? `${pendentes.clientes} cliente(s) pendente(s)`
                : 'Clientes sincronizados ✓'}
            </Text>
          </View>
        </View>

        {/* Última sincronização */}
        <View style={styles.syncUltimaRow}>
          <Ionicons name="time-outline" size={14} color={C.gray} />
          <Text style={styles.syncUltimaTexto}>
            {ultimaSync
              ? `Última transmissão: ${ultimaSync}`
              : 'Nenhuma transmissão realizada ainda'}
          </Text>
        </View>

        {/* Barra de progresso durante transmissão */}
        {transmitindo && (
          <View style={styles.progressoWrap}>
            <View style={styles.progressoBarra}>
              <Animated.View
                style={[styles.progressoInner, { width: `${percProgresso}%` }]}
              />
            </View>
            <Text style={styles.progressoTexto}>
              Transmitindo... {progresso}/{progressoTotal}
            </Text>
          </View>
        )}

        {/* Resultado */}
        {resultadoSync && !transmitindo && (
          <View
            style={[
              styles.resultadoBox,
              resultadoSync.pedidosErro + resultadoSync.clientesErro > 0
                ? styles.resultadoBoxAviso
                : styles.resultadoBoxOk,
            ]}
          >
            <Text style={styles.resultadoTexto}>
              {resultadoSync.pedidosErro + resultadoSync.clientesErro === 0
                ? `✅ ${resultadoSync.pedidosOk} pedido(s) e ${resultadoSync.clientesOk} cliente(s) transmitidos!`
                : `⚠️ ${resultadoSync.pedidosOk + resultadoSync.clientesOk} enviados · ${resultadoSync.pedidosErro + resultadoSync.clientesErro} com erro`}
            </Text>
          </View>
        )}

        {/* BOTÃO TRANSMISSÃO */}
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.btnTransmitir,
              pendentes.total === 0 && styles.btnTransmitirOk,
              transmitindo && styles.btnTransmitirLoading,
            ]}
            onPress={handleTransmitir}
            disabled={transmitindo}
            activeOpacity={0.85}
          >
            <Ionicons
              name={
                transmitindo
                  ? 'sync-outline'
                  : pendentes.total > 0
                    ? 'cloud-upload'
                    : 'checkmark-circle'
              }
              size={24}
              color={C.white}
            />
            <View>
              <Text style={styles.btnTransmitirTexto}>
                {transmitindo
                  ? 'Transmitindo...'
                  : pendentes.total > 0
                    ? `📡 Transmitir Agora (${pendentes.total})`
                    : '✅ Tudo Sincronizado'}
              </Text>
              {pendentes.total > 0 && !transmitindo && (
                <Text style={styles.btnTransmitirSub}>
                  {pendentes.pedidos} pedido(s) · {pendentes.clientes}{' '}
                  cliente(s) aguardando
                </Text>
              )}
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* ── CARDS DE RESUMO ── */}
      <View style={styles.cardsRow}>
        <View style={[styles.card, { borderTopColor: C.primary }]}>
          <Text style={styles.cardValor}>{formatBRL(totalMes)}</Text>
          <Text style={styles.cardLabel}>💰 Faturado no mês</Text>
        </View>
        <View style={[styles.card, { borderTopColor: '#1976D2' }]}>
          <Text style={[styles.cardValor, { color: '#1976D2' }]}>
            {pedidosMes.length}
          </Text>
          <Text style={styles.cardLabel}>📋 Pedidos no mês</Text>
        </View>
      </View>

      <View style={styles.cardsRow}>
        <View style={[styles.card, { borderTopColor: C.success }]}>
          <Text style={[styles.cardValor, { color: C.success }]}>
            {formatBRL(ticketMedio)}
          </Text>
          <Text style={styles.cardLabel}>🎯 Ticket médio</Text>
        </View>
        <View style={[styles.card, { borderTopColor: C.warning }]}>
          <Text style={[styles.cardValor, { color: '#856404' }]}>
            {clientesMes.length}
          </Text>
          <Text style={styles.cardLabel}>👥 Clientes ativos</Text>
        </View>
      </View>

      {/* ── TOP 5 PRODUTOS ── */}
      {top5.length > 0 && (
        <View style={styles.secao}>
          <View style={styles.secaoTituloRow}>
            <Ionicons name="trophy-outline" size={16} color={C.primary} />
            <Text style={styles.secaoTitulo}>🏆 TOP PRODUTOS DO MÊS</Text>
          </View>
          {top5.map((p, idx) => (
            <View key={idx} style={styles.topItem}>
              <View
                style={[
                  styles.topPos,
                  {
                    backgroundColor:
                      idx === 0
                        ? '#FFD700'
                        : idx === 1
                          ? '#C0C0C0'
                          : idx === 2
                            ? '#CD7F32'
                            : C.border,
                  },
                ]}
              >
                <Text style={styles.topPosTexto}>{idx + 1}º</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.topCodigo}>{p.codigo}</Text>
                <Text style={styles.topNome} numberOfLines={1}>
                  {p.nome}
                </Text>
              </View>
              <Text style={styles.topQtd}>{p.qtd} un</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── CLIENTES INATIVOS ── */}
      {inativos.length > 0 && (
        <View style={styles.secao}>
          <View style={styles.secaoTituloRow}>
            <Ionicons name="warning-outline" size={16} color={C.error} />
            <Text style={[styles.secaoTitulo, { color: C.error }]}>
              ⚠️ CLIENTES SEM PEDIDO (+30 DIAS)
            </Text>
          </View>
          {inativos.map((c, i) => (
            <View key={i} style={styles.inativoItem}>
              <Ionicons name="person-outline" size={16} color={C.error} />
              <Text style={styles.inativoNome} numberOfLines={1}>
                {c.nome}
              </Text>
              <View style={styles.inativoDiasBadge}>
                <Text style={styles.inativoDias}>{c.dias}d</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ── ÚLTIMOS PEDIDOS ── */}
      {ultimos3.length > 0 && (
        <View style={styles.secao}>
          <View style={styles.secaoTituloRow}>
            <Ionicons name="receipt-outline" size={16} color={C.primary} />
            <Text style={styles.secaoTitulo}>📋 ÚLTIMOS PEDIDOS</Text>
          </View>
          {ultimos3.map((p, i) => (
            <View key={i} style={styles.ultimoItem}>
              <View style={{ flex: 1 }}>
                <View style={styles.ultimoNomeRow}>
                  <Text style={styles.ultimoNome} numberOfLines={1}>
                    {p.cliente?.nome || 'Cliente'}
                  </Text>
                  {p.pendente && !p.sincronizado && (
                    <View style={styles.pendenteBadge}>
                      <Text style={styles.pendenteBadgeTexto}>⏳ Pendente</Text>
                    </View>
                  )}
                  {p.sincronizado && (
                    <View style={styles.sincBadge}>
                      <Text style={styles.sincBadgeTexto}>☁️ Sync</Text>
                    </View>
                  )}
                  {p.firebaseId && !p.pendente && (
                    <View style={styles.sincBadge}>
                      <Text style={styles.sincBadgeTexto}>☁️ Nuvem</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.ultimoData}>
                  📅 {p.data} · Pedido #{p.id}
                </Text>
              </View>
              <Text style={styles.ultimoTotal}>{formatBRL(p.total)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── EMPTY STATE ── */}
      {pedidos.length === 0 && (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitulo}>Nenhum dado ainda</Text>
          <Text style={styles.emptySub}>
            Finalize pedidos para ver seu dashboard
          </Text>
        </View>
      )}

      {/* ── MODAL META ── */}
      <Modal visible={modalMeta} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>🎯 Definir Meta Mensal</Text>
            <Text style={styles.modalSub}>
              Quanto você quer faturar em {nomeMes}?
            </Text>
            <View style={styles.metaInputWrap}>
              <Text style={styles.metaInputPrefixo}>R$</Text>
              <TextInput
                style={styles.metaInput}
                value={novaMetaTexto}
                onChangeText={setNovaMetaTexto}
                keyboardType="numeric"
                placeholder="10000"
                placeholderTextColor={C.gray}
                autoFocus
              />
            </View>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalMeta(false)}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnSalvarMeta}
                onPress={salvarMeta}
              >
                <Text style={styles.btnSalvarMetaTexto}>💾 Salvar Meta</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ─── STYLES (mantidos exatamente iguais) ─────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // HERO
  hero: { backgroundColor: C.primary, padding: 22, paddingTop: 28 },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  heroSub: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  heroTitulo: { color: C.white, fontSize: 22, fontWeight: '800' },
  btnMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  btnMetaTexto: { color: C.white, fontWeight: '700', fontSize: 13 },
  metaWrap: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 14,
  },
  metaTextoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metaLabel: { color: C.white, fontSize: 13, fontWeight: '600' },
  metaPerc: { color: C.white, fontSize: 13, fontWeight: '800' },
  metaBarra: {
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  metaBarraInner: { height: '100%', borderRadius: 6 },
  metaFalta: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },

  // SECAO GENÉRICA
  secao: {
    backgroundColor: C.white,
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  secaoTituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  secaoTitulo: {
    fontSize: 12,
    fontWeight: '800',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // TRANSMISSÃO
  syncStatusRow: { gap: 8, marginBottom: 10 },
  syncItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  syncDot: { width: 10, height: 10, borderRadius: 5 },
  syncItemTexto: { fontSize: 13, color: C.secondary, fontWeight: '500' },
  syncUltimaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  syncUltimaTexto: {
    fontSize: 11,
    color: C.gray,
    fontStyle: 'italic',
    flex: 1,
  },

  progressoWrap: { marginBottom: 12 },
  progressoBarra: {
    height: 8,
    backgroundColor: C.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressoInner: {
    height: '100%',
    backgroundColor: C.primary,
    borderRadius: 4,
  },
  progressoTexto: { fontSize: 12, color: C.gray, textAlign: 'center' },

  resultadoBox: { borderRadius: 10, padding: 12, marginBottom: 12 },
  resultadoBoxOk: {
    backgroundColor: '#D4EDDA',
    borderWidth: 1,
    borderColor: '#C3E6CB',
  },
  resultadoBoxAviso: {
    backgroundColor: '#FFF3CD',
    borderWidth: 1,
    borderColor: '#FFEEBA',
  },
  resultadoTexto: { fontSize: 13, fontWeight: '600', color: C.secondary },

  btnTransmitir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    elevation: 4,
    shadowColor: C.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  btnTransmitirOk: { backgroundColor: C.success },
  btnTransmitirLoading: { backgroundColor: C.gray },
  btnTransmitirTexto: { color: C.white, fontSize: 16, fontWeight: '800' },
  btnTransmitirSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginTop: 2,
  },

  // CARDS
  cardsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 12,
    marginTop: 12,
  },
  card: {
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    borderTopWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  cardValor: {
    fontSize: 17,
    fontWeight: '800',
    color: C.primary,
    marginBottom: 4,
  },
  cardLabel: { fontSize: 11, color: C.gray },

  // TOP PRODUTOS
  topItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  topPos: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topPosTexto: { fontSize: 11, fontWeight: '800', color: C.secondary },
  topCodigo: { fontSize: 10, color: C.primary, fontWeight: '700' },
  topNome: { fontSize: 12, color: C.secondary },
  topQtd: { fontSize: 13, fontWeight: '700', color: C.primary },

  // INATIVOS
  inativoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  inativoNome: { flex: 1, fontSize: 13, color: C.secondary },
  inativoDiasBadge: {
    backgroundColor: '#FFF0F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  inativoDias: { fontSize: 12, fontWeight: '700', color: C.error },

  // ÚLTIMOS PEDIDOS
  ultimoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  ultimoNomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
    flexWrap: 'wrap',
  },
  ultimoNome: { fontSize: 13, fontWeight: '600', color: C.secondary },
  ultimoData: { fontSize: 11, color: C.gray },
  ultimoTotal: { fontSize: 14, fontWeight: '800', color: C.primary },
  pendenteBadge: {
    backgroundColor: '#FFF3CD',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FFC107',
  },
  pendenteBadgeTexto: { fontSize: 9, color: '#856404', fontWeight: '700' },
  sincBadge: {
    backgroundColor: '#E3F2FD',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#1976D2',
  },
  sincBadgeTexto: { fontSize: 9, color: '#1976D2', fontWeight: '700' },

  // EMPTY
  emptyWrap: { alignItems: 'center', marginTop: 60, gap: 10 },
  emptyIcon: { fontSize: 52 },
  emptyTitulo: { fontSize: 18, fontWeight: '700', color: C.secondary },
  emptySub: {
    fontSize: 13,
    color: C.gray,
    textAlign: 'center',
    paddingHorizontal: 30,
  },

  // MODAL META
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 24,
    width: '100%',
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: '800',
    color: C.secondary,
    marginBottom: 6,
  },
  modalSub: { fontSize: 13, color: C.gray, marginBottom: 16 },
  metaInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderWidth: 2,
    borderColor: C.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  metaInputPrefixo: {
    fontSize: 18,
    fontWeight: '700',
    color: C.primary,
    marginRight: 8,
  },
  metaInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: C.secondary,
    paddingVertical: 14,
  },
  modalBtns: { flexDirection: 'row', gap: 10 },
  btnCancelar: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnCancelarTexto: { color: C.gray, fontWeight: '600', fontSize: 14 },
  btnSalvarMeta: {
    flex: 2,
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnSalvarMetaTexto: { color: C.white, fontWeight: '800', fontSize: 15 },
});
