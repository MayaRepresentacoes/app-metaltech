import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
  Image,
  Modal,
  Dimensions,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { salvarPedidoLocal } from '../services/syncService';
import { registrarVenda } from '../services/metaService';
import imagensProdutos from '../services/imagensProdutos';
import { Picker } from '@react-native-picker/picker';

const { width, height } = Dimensions.get('window');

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
  gold: '#E8B432',
};

const FAIXAS = [
  { min: 0, max: 1500.0, prazo: 35 },
  { min: 1500.01, max: 2000.0, prazo: 42 },
  { min: 2000.01, max: 2500.0, prazo: 56 },
  { min: 2500.01, max: 3000.0, prazo: 56 },
  { min: 3000.01, max: Infinity, prazo: 60 },
];

const OPCOES_PARCELAMENTO = [
  { id: 'av1', desc: 'À vista — 7 dias', dias: [7], politica: true },
  { id: 'av2', desc: 'À vista — 14 dias', dias: [14], politica: true },
  { id: 'av3', desc: '7/14 dias (2x)', dias: [7, 14], politica: true },
  { id: 'p1', desc: '28 dias (1x)', dias: [28], politica: true },
  { id: 'p2', desc: '14/28 dias (2x)', dias: [14, 28], politica: true },
  { id: 'p3', desc: '28/42 dias (2x)', dias: [28, 42], politica: true },
  { id: 'p4', desc: '30/45/60 dias (3x)', dias: [30, 45, 60], politica: true },
  { id: 'p5', desc: '28/42/56 dias (3x)', dias: [28, 42, 56], politica: true },
  {
    id: 'p6',
    desc: '28/35/42/56 dias (4x)',
    dias: [28, 35, 42, 56],
    politica: true,
  },
  {
    id: 'p7',
    desc: '30/45/60/75 dias (4x)',
    dias: [30, 45, 60, 75],
    politica: true,
  },
  {
    id: 'p8',
    desc: '28/42/56/70 dias (4x)',
    dias: [28, 42, 56, 70],
    politica: true,
  },
  {
    id: 'p9',
    desc: '28/42/56/70/84 dias (5x)',
    dias: [28, 42, 56, 70, 84],
    politica: true,
  },
  {
    id: 'p10',
    desc: '28/42/56/70/84/98 dias (6x)',
    dias: [28, 42, 56, 70, 84, 98],
    politica: true,
  },
  { id: 'fp1', desc: '60 dias (1x)', dias: [60], politica: false },
  {
    id: 'fp2',
    desc: '30/60/90 dias (3x)',
    dias: [30, 60, 90],
    politica: false,
  },
  {
    id: 'fp3',
    desc: '30/60/90/120 dias (4x)',
    dias: [30, 60, 90, 120],
    politica: false,
  },
  {
    id: 'fp4',
    desc: '60/90/120 dias (3x)',
    dias: [60, 90, 120],
    politica: false,
  },
  {
    id: 'fp5',
    desc: '60/90/120/150 dias (4x)',
    dias: [60, 90, 120, 150],
    politica: false,
  },
  {
    id: 'fp6',
    desc: '90/120/150/180 dias (4x)',
    dias: [90, 120, 150, 180],
    politica: false,
  },
  { id: 'fp7', desc: '120 dias (1x)', dias: [120], politica: false },
  {
    id: 'fp8',
    desc: '90/120/150/180/210 dias (5x)',
    dias: [90, 120, 150, 180, 210],
    politica: false,
  },
];

function getFaixa(total) {
  return (
    FAIXAS.find((f) => total >= f.min && total <= f.max) ||
    FAIXAS[FAIXAS.length - 1]
  );
}

function formatBRL(v) {
  return `R$ ${Number(v)
    .toFixed(2)
    .replace('.', ',')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function calcularVencimentos(dias) {
  const hoje = new Date();
  return dias.map((d) => {
    const dt = new Date(hoje);
    dt.setDate(hoje.getDate() + d);
    return dt.toLocaleDateString('pt-BR');
  });
}

function getInformativos(total) {
  const msgs = [];
  if (total < 700)
    msgs.push({
      tipo: 'error',
      texto: `⚠️ Mínimo para boleto: R$ 700,00 — falta ${formatBRL(700 - total)}`,
    });
  const idx = FAIXAS.findIndex((f) => total >= f.min && total <= f.max);
  if (idx !== -1 && idx < FAIXAS.length - 1) {
    const prox = FAIXAS[idx + 1];
    msgs.push({
      tipo: 'warning',
      texto: `💡 Falta ${formatBRL(prox.min - total)} para prazo de ${prox.prazo} dias`,
    });
  }
  return msgs;
}

async function gerarNumeroPedido() {
  const atual = await AsyncStorage.getItem('contadorPedidos');
  const proximo = atual ? parseInt(atual) + 1 : 1;
  await AsyncStorage.setItem('contadorPedidos', String(proximo));
  return String(proximo).padStart(4, '0');
}

const fmtCep = (t) => {
  const n = t.replace(/\D/g, '').slice(0, 8);
  return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n;
};

export default function CarrinhoScreen({ navigation }) {
  const [itens, setItens] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [tipoFinalizacao, setTipoFinalizacao] = useState('pedido');

  // Pagamento
  const [tipoPagamento, setTipoPagamento] = useState('parcela');
  const [parcelamentoId, setParcelamentoId] = useState('p5');
  const [pagEspecialTexto, setPagEspecialTexto] = useState('');

  // Observação geral
  const [observacaoGeral, setObservacaoGeral] = useState('');

  // Endereço de entrega
  const [entCep, setEntCep] = useState('');
  const [entLogradouro, setEntLogradouro] = useState('');
  const [entNumero, setEntNumero] = useState('');
  const [entComplemento, setEntComplemento] = useState('');
  const [entBairro, setEntBairro] = useState('');
  const [entCidade, setEntCidade] = useState('');
  const [entUf, setEntUf] = useState('');
  const [entRef, setEntRef] = useState('');
  const [entObs, setEntObs] = useState('');
  const [usarEndCliente, setUsarEndCliente] = useState(true);
  const [buscandoCep, setBuscandoCep] = useState(false);

  // Modal de imagem
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  // FRETE E DESCONTO
  const [frete, setFrete] = useState(0);
  const [tipoDesconto, setTipoDesconto] = useState('percentual');
  const [valorDesconto, setValorDesconto] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const carregar = async () => {
        try {
          const c = await AsyncStorage.getItem('carrinho');
          const cl = await AsyncStorage.getItem('clienteAtual');
          setItens(c ? JSON.parse(c) : []);
          if (cl) {
            const obj = JSON.parse(cl);
            setCliente(obj);
            preencherEnderecoCliente(obj);
          }
        } catch (e) {
          console.error(e);
        }
      };
      carregar();
    }, []),
  );

  const preencherEnderecoCliente = (c) => {
    setEntCep(c.cep || '');
    setEntLogradouro(c.logradouro || '');
    setEntNumero(c.numero || '');
    setEntComplemento(c.complemento || '');
    setEntBairro(c.bairro || '');
    setEntCidade(c.cidade || '');
    setEntUf(c.ufEntrega || c.uf || '');
    setEntRef('');
    setEntObs('');
    setUsarEndCliente(true);
  };

  const limparEnderecoEntrega = () => {
    setEntCep('');
    setEntLogradouro('');
    setEntNumero('');
    setEntComplemento('');
    setEntBairro('');
    setEntCidade('');
    setEntUf('');
    setEntRef('');
    setEntObs('');
    setUsarEndCliente(false);
  };

  const buscarCepEntrega = async () => {
    const cepLimpo = entCep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      Alert.alert('CEP inválido', 'Digite 8 dígitos.');
      return;
    }
    setBuscandoCep(true);
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await resp.json();
      if (data.erro) Alert.alert('CEP não encontrado');
      else {
        setEntLogradouro(data.logradouro || '');
        setEntBairro(data.bairro || '');
        setEntCidade(data.localidade || '');
        setEntUf(data.uf || '');
        setUsarEndCliente(false);
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível buscar o CEP.');
    } finally {
      setBuscandoCep(false);
    }
  };

  const subtotal = itens.reduce((acc, i) => acc + i.preco * i.quantidade, 0);
  const totalPecas = itens.reduce((acc, i) => acc + i.quantidade, 0);

  const calcularTotalFinal = () => {
    let base = subtotal;
    if (tipoDesconto === 'percentual' && valorDesconto !== 0) {
      base = base * (1 + valorDesconto / 100);
    } else if (tipoDesconto === 'fixo' && valorDesconto !== 0) {
      base = base + valorDesconto;
    }
    return base + frete;
  };
  const totalFinal = calcularTotalFinal();

  const getPrecoAjustadoItem = (item) => {
    if (tipoDesconto === 'percentual' && valorDesconto !== 0) {
      return item.preco * (1 + valorDesconto / 100);
    }
    if (tipoDesconto === 'fixo' && valorDesconto !== 0 && subtotal !== 0) {
      const proporcao = (item.preco * item.quantidade) / subtotal;
      const descontoItem = valorDesconto * proporcao;
      return item.preco + descontoItem / item.quantidade;
    }
    return item.preco;
  };

  const faixa = getFaixa(subtotal);
  const informativos = getInformativos(subtotal);
  const opcao =
    OPCOES_PARCELAMENTO.find((o) => o.id === parcelamentoId) ||
    OPCOES_PARCELAMENTO[7];
  const vencimentos =
    tipoPagamento === 'parcela' ? calcularVencimentos(opcao.dias) : [];

  const enderecoEntregaObj = {
    cep: entCep,
    logradouro: entLogradouro,
    numero: entNumero,
    complemento: entComplemento,
    bairro: entBairro,
    cidade: entCidade,
    uf: entUf,
    referencia: entRef,
    observacoes: entObs,
    completo: [
      entLogradouro,
      entNumero,
      entComplemento,
      entBairro,
      entCidade,
      entUf,
    ]
      .filter(Boolean)
      .join(', '),
  };

  const atualizarQuantidade = async (id, novaQtd) => {
    if (novaQtd < 0) return;
    if (novaQtd === 0) {
      const novosItens = itens.filter((item) => item.id !== id);
      await AsyncStorage.setItem('carrinho', JSON.stringify(novosItens));
      setItens(novosItens);
    } else {
      const novosItens = itens.map((item) =>
        item.id === id ? { ...item, quantidade: novaQtd } : item,
      );
      await AsyncStorage.setItem('carrinho', JSON.stringify(novosItens));
      setItens(novosItens);
    }
  };

  const removerItem = (id) => {
    atualizarQuantidade(id, 0);
  };

  const getDescricaoPagamento = () => {
    if (tipoPagamento === 'pix') return 'PIX';
    if (tipoPagamento === 'especial')
      return `Especial: ${pagEspecialTexto || 'A definir'}`;
    return opcao.desc;
  };

  const finalizarPedido = async () => {
    if (!cliente) {
      Alert.alert('Atenção', 'Selecione um cliente na aba Clientes.');
      return;
    }
    if (itens.length === 0) {
      Alert.alert('Atenção', 'O carrinho está vazio.');
      return;
    }
    if (subtotal < 700) {
      Alert.alert('Atenção', `Valor mínimo é R$ 700,00.`);
      return;
    }
    if (tipoPagamento === 'especial' && !pagEspecialTexto.trim()) {
      Alert.alert('Atenção', 'Descreva a condição do pagamento especial.');
      return;
    }
    if (!entLogradouro) {
      Alert.alert(
        '⚠️ Endereço de Entrega',
        'Nenhum endereço de entrega preenchido. Deseja continuar assim?',
        [
          { text: 'Preencher', style: 'cancel' },
          { text: 'Continuar', onPress: () => finalizar() },
        ],
      );
      return;
    }
    finalizar();
  };

  const finalizar = async () => {
    try {
      const numeroPedido = await gerarNumeroPedido();
      const isOrcamento = tipoFinalizacao === 'orcamento';
      const novoPedido = {
        id: numeroPedido,
        data: new Date().toLocaleDateString('pt-BR'),
        dataISO: new Date().toISOString(),
        tipo: tipoFinalizacao,
        statusOrcamento: isOrcamento ? 'aberto' : null,
        cliente,
        itens: itens.map((item) => ({
          ...item,
          precoAjustado: getPrecoAjustadoItem(item),
        })),
        subtotal,
        totalFinal,
        totalPecas,
        tipoPagamento,
        parcelamento: tipoPagamento === 'parcela' ? opcao : null,
        pagamentoEspecial:
          tipoPagamento === 'especial' ? pagEspecialTexto : null,
        isPix: tipoPagamento === 'pix',
        vencimentos,
        prazo: faixa.prazo,
        enderecoEntrega: enderecoEntregaObj,
        observacaoGeral,
        frete,
        desconto: {
          tipo: tipoDesconto,
          valor: valorDesconto,
        },
        pendente: true,
        sincronizado: false,
      };
      await salvarPedidoLocal(novoPedido);
      try {
        await registrarVenda(novoPedido);
      } catch {}
      await AsyncStorage.removeItem('carrinho');
      setItens([]);
      Alert.alert(
        isOrcamento ? '📝 Orçamento Gerado!' : '✅ Pedido Salvo!',
        `#${numeroPedido} salvo localmente.\n\nSubtotal: ${formatBRL(subtotal)}\nFrete: ${formatBRL(frete)}\n` +
          `${valorDesconto !== 0 ? `Ajuste (${tipoDesconto === 'percentual' ? '%' : 'R$'}): ${valorDesconto > 0 ? `+${valorDesconto}` : valorDesconto}\n` : ''}` +
          `Total final: ${formatBRL(totalFinal)}\nPagamento: ${getDescricaoPagamento()}\n\n📡 Transmita pelo Dashboard.`,
        [
          {
            text: 'Ver Pedidos',
            onPress: () => navigation.getParent()?.navigate('Pedidos'),
          },
          { text: 'OK' },
        ],
      );
    } catch (e) {
      Alert.alert('Erro', 'Falha ao finalizar.');
    }
  };

  const corInfo = (tipo) => {
    if (tipo === 'error')
      return { bg: '#FFF3CD', borda: C.error, texto: '#721C24' };
    if (tipo === 'warning')
      return { bg: '#FFF3CD', borda: C.warning, texto: '#856404' };
    return { bg: '#D4EDDA', borda: C.success, texto: '#155724' };
  };

  const renderItem = ({ item }) => {
    const imagem = imagensProdutos[item.id];
    const precoAjustado = getPrecoAjustadoItem(item);
    const temAjuste = precoAjustado !== item.preco;

    return (
      <View style={styles.itemCard}>
        <TouchableOpacity
          onPress={() => {
            if (imagem) {
              setSelectedImage(imagem);
              setModalVisible(true);
            }
          }}
          activeOpacity={0.8}
        >
          {imagem ? (
            <Image
              source={imagem}
              style={styles.itemImagem}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.itemImagem, styles.placeholderImagem]}>
              <Text style={{ color: C.gray, fontSize: 10 }}>Sem foto</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.itemInfo}>
          <Text style={styles.itemNome} numberOfLines={2}>
            {item.nome}
          </Text>
          <Text style={styles.itemCodigo}>{item.codigo || item.id}</Text>
          <View style={styles.precoRow}>
            <Text style={styles.itemPrecoOriginal}>
              {formatBRL(item.preco)} / un
            </Text>
            {temAjuste && (
              <Text style={styles.itemPrecoAjustado}>
                → {formatBRL(precoAjustado)} / un
              </Text>
            )}
          </View>
          <View style={styles.qtdRow}>
            <TouchableOpacity
              style={styles.qtdBtn}
              onPress={() => atualizarQuantidade(item.id, item.quantidade - 1)}
            >
              <Text style={styles.qtdBtnTexto}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qtdTexto}>{item.quantidade}</Text>
            <TouchableOpacity
              style={styles.qtdBtn}
              onPress={() => atualizarQuantidade(item.id, item.quantidade + 1)}
            >
              <Text style={styles.qtdBtnTexto}>+</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => removerItem(item.id)}
            >
              <Text style={styles.removeBtnTexto}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.itemTotal}>
          <Text style={styles.itemTotalTexto}>
            {formatBRL(
              (temAjuste ? precoAjustado : item.preco) * item.quantidade,
            )}
          </Text>
          {temAjuste && (
            <Text style={styles.itemTotalOriginal}>
              {formatBRL(item.preco * item.quantidade)}
            </Text>
          )}
        </View>
      </View>
    );
  };

  if (itens.length === 0) {
    return (
      <View style={styles.vazioContainer}>
        <Text style={styles.vazioIcon}>🛒</Text>
        <Text style={styles.vazioTitulo}>Carrinho vazio</Text>
        <Text style={styles.vazioSub}>Adicione produtos no Catálogo</Text>
        <TouchableOpacity
          style={styles.btnIrCatalogo}
          onPress={() => navigation.navigate('CatalogoTela')}
        >
          <Text style={styles.btnIrCatalogoTexto}>Ir ao Catálogo</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 30 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* AVISO OFFLINE */}
      <View style={styles.offlineBanner}>
        <Text style={styles.offlineBannerTexto}>
          📱 Modo offline — salvo localmente
        </Text>
        <Text style={styles.offlineBannerSub}>
          Transmita pelo Dashboard quando conectado
        </Text>
      </View>

      {/* CLIENTE */}
      {cliente ? (
        <View style={styles.clienteCard}>
          <Text style={styles.clienteNome}>👤 {cliente.nome}</Text>
          <Text style={styles.clienteSub}>
            {cliente.cnpj ? `${cliente.cnpj} · ` : ''}UF: {cliente.uf || '—'}
          </Text>
        </View>
      ) : (
        <View style={[styles.clienteCard, { borderLeftColor: C.error }]}>
          <Text style={[styles.clienteNome, { color: C.error }]}>
            ⚠️ Nenhum cliente selecionado
          </Text>
          <Text style={styles.clienteSub}>
            Vá na aba Clientes e selecione um cliente
          </Text>
        </View>
      )}

      {/* ITENS */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>🛒 ITENS DO PEDIDO</Text>
        <FlatList
          data={itens}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          scrollEnabled={false}
          contentContainerStyle={{ gap: 8 }}
        />
      </View>

      {/* RESUMO */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>📦 RESUMO</Text>
        <View style={styles.resumoRow}>
          <Text style={styles.resumoLabel}>Total de SKUs:</Text>
          <Text style={styles.resumoVal}>{itens.length} produto(s)</Text>
        </View>
        <View style={styles.resumoRow}>
          <Text style={styles.resumoLabel}>Total de peças:</Text>
          <Text style={styles.resumoVal}>{totalPecas} peça(s)</Text>
        </View>
        <View style={[styles.resumoRow, { marginTop: 4 }]}>
          <Text style={styles.resumoLabel}>Subtotal:</Text>
          <Text
            style={[
              styles.resumoVal,
              { color: C.primary, fontSize: 18, fontWeight: '800' },
            ]}
          >
            {formatBRL(subtotal)}
          </Text>
        </View>

        {/* FRETE E DESCONTO */}
        <View style={styles.freteDescontoContainer}>
          <Text style={styles.campoLabel}>🚚 Frete (R$)</Text>
          <TextInput
            style={styles.freteInput}
            keyboardType="numeric"
            placeholder="0,00"
            value={frete.toString()}
            onChangeText={(text) => {
              let val = text.replace(',', '.');
              let num = parseFloat(val);
              if (isNaN(num)) num = 0;
              setFrete(num);
            }}
          />

          <Text style={styles.campoLabel}>
            📊 DESCONTO (use - para desconto, + para acréscimo)
          </Text>
          <View style={styles.descontoRow}>
            <Picker
              selectedValue={tipoDesconto}
              onValueChange={(itemValue) => setTipoDesconto(itemValue)}
              style={styles.descontoPicker}
            >
              <Picker.Item label="Percentual (%)" value="percentual" />
              <Picker.Item label="Valor fixo (R$)" value="fixo" />
            </Picker>

            <TextInput
              style={styles.descontoInput}
              keyboardType="numeric"
              placeholder="Ex: -10 ou +5"
              value={valorDesconto.toString()}
              onChangeText={(text) => {
                let val = text.replace(',', '.');
                let num = parseFloat(val);
                if (isNaN(num)) num = 0;
                setValorDesconto(num);
              }}
            />
          </View>

          <View style={styles.totalFinalRow}>
            <Text style={styles.totalFinalLabel}>TOTAL FINAL:</Text>
            <Text style={styles.totalFinalValor}>{formatBRL(totalFinal)}</Text>
          </View>
          {tipoDesconto === 'percentual' && valorDesconto !== 0 && (
            <Text style={styles.ajusteNota}>
              {valorDesconto > 0
                ? `➕ Acréscimo de ${valorDesconto}% adicionado`
                : `➖ Desconto de ${Math.abs(valorDesconto)}% aplicado`}
            </Text>
          )}
          {tipoDesconto === 'fixo' && valorDesconto !== 0 && (
            <Text style={styles.ajusteNota}>
              {valorDesconto > 0
                ? `➕ Acréscimo de ${formatBRL(valorDesconto)} adicionado`
                : `➖ Desconto de ${formatBRL(Math.abs(valorDesconto))} aplicado`}
            </Text>
          )}
        </View>
      </View>

      {/* INFORMATIVOS */}
      {informativos.length > 0 && (
        <View style={styles.secao}>
          <Text style={styles.secaoTitulo}>💡 POLÍTICA COMERCIAL</Text>
          {informativos.map((inf, i) => {
            const cor = corInfo(inf.tipo);
            return (
              <View
                key={i}
                style={[
                  styles.infoBox,
                  { backgroundColor: cor.bg, borderLeftColor: cor.borda },
                ]}
              >
                <Text style={[styles.infoTexto, { color: cor.texto }]}>
                  {inf.texto}
                </Text>
              </View>
            );
          })}
          <View style={styles.prazoRow}>
            <Text style={styles.prazoLabel}>Prazo máximo:</Text>
            <View style={styles.prazoBadge}>
              <Text style={styles.prazoBadgeTexto}>{faixa.prazo} dias</Text>
            </View>
          </View>
        </View>
      )}

      {/* FORMAS DE PAGAMENTO */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>💳 FORMA DE PAGAMENTO</Text>

        <TouchableOpacity
          style={[
            styles.pagamentoCard,
            tipoPagamento === 'pix' && styles.pagamentoCardAtivo,
          ]}
          onPress={() => setTipoPagamento('pix')}
          activeOpacity={0.8}
        >
          <View style={styles.pagamentoCardTop}>
            <View
              style={[
                styles.radioCircle,
                tipoPagamento === 'pix' && styles.radioCircleAtivo,
              ]}
            >
              {tipoPagamento === 'pix' && <View style={styles.radioInner} />}
            </View>
            <Text style={styles.pagamentoIcone}>⚡</Text>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.pagamentoTitulo,
                  tipoPagamento === 'pix' && { color: C.primary },
                ]}
              >
                PIX
              </Text>
              <Text style={styles.pixNotaMobile}>
                Pagamento à vista via PIX (sem desconto de 3%)
              </Text>
            </View>
          </View>
          {tipoPagamento === 'pix' && (
            <View style={styles.pixSelecionadoInfo}>
              <Text style={styles.pixSelecionadoTexto}>
                ✅ PIX selecionado · Valor: {formatBRL(totalFinal)}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.grupoPagLabel}>── Parcelamento ──</Text>
        <Text style={styles.grupoPagHint}>Dentro da política comercial:</Text>
        {OPCOES_PARCELAMENTO.filter((o) => o.politica).map((op) => {
          const ativo = tipoPagamento === 'parcela' && op.id === parcelamentoId;
          return (
            <TouchableOpacity
              key={op.id}
              style={[styles.opcaoParcela, ativo && styles.opcaoParcelaAtiva]}
              onPress={() => {
                setTipoPagamento('parcela');
                setParcelamentoId(op.id);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.opcaoRow}>
                <View style={[styles.radio, ativo && styles.radioAtivo]} />
                <Text
                  style={[styles.opcaoTexto, ativo && styles.opcaoTextoAtivo]}
                >
                  {op.desc}
                </Text>
              </View>
              {ativo && (
                <View style={styles.vencsWrap}>
                  {calcularVencimentos(op.dias).map((v, i) => (
                    <Text key={i} style={styles.vencTexto}>
                      {i + 1}ª parcela:{' '}
                      <Text style={{ color: C.primary, fontWeight: '700' }}>
                        {v}
                      </Text>
                      <Text style={{ color: C.gray }}>
                        {' '}
                        — {formatBRL(totalFinal / op.dias.length)}
                      </Text>
                    </Text>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.grupoPagHint, { color: '#FFA000', marginTop: 8 }]}>
          ⚠️ Fora da política — Requer aprovação:
        </Text>
        {OPCOES_PARCELAMENTO.filter((o) => !o.politica).map((op) => {
          const ativo = tipoPagamento === 'parcela' && op.id === parcelamentoId;
          return (
            <TouchableOpacity
              key={op.id}
              style={[
                styles.opcaoParcela,
                styles.opcaoForaPolitica,
                ativo && styles.opcaoForaAtiva,
              ]}
              onPress={() => {
                setTipoPagamento('parcela');
                setParcelamentoId(op.id);
              }}
              activeOpacity={0.7}
            >
              <View style={styles.opcaoRow}>
                <View
                  style={[
                    styles.radio,
                    ativo && {
                      borderColor: '#FFA000',
                      backgroundColor: '#FFA000',
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.opcaoTexto,
                    ativo && { color: '#FFA000', fontWeight: '700' },
                  ]}
                >
                  {op.desc}
                </Text>
                <View style={styles.aprovBadge}>
                  <Text style={styles.aprovBadgeTexto}>Aprovação</Text>
                </View>
              </View>
              {ativo && (
                <View style={styles.vencsWrap}>
                  {calcularVencimentos(op.dias).map((v, i) => (
                    <Text key={i} style={styles.vencTexto}>
                      {i + 1}ª:{' '}
                      <Text style={{ color: '#FFA000', fontWeight: '700' }}>
                        {v}
                      </Text>
                      <Text style={{ color: C.gray }}>
                        {' '}
                        — {formatBRL(totalFinal / op.dias.length)}
                      </Text>
                    </Text>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.grupoPagHint, { color: C.error, marginTop: 8 }]}>
          🔒 Condição especial:
        </Text>
        <TouchableOpacity
          style={[
            styles.opcaoParcela,
            styles.opcaoEspecial,
            tipoPagamento === 'especial' && styles.opcaoEspecialAtiva,
          ]}
          onPress={() => setTipoPagamento('especial')}
          activeOpacity={0.7}
        >
          <View style={styles.opcaoRow}>
            <View
              style={[
                styles.radio,
                tipoPagamento === 'especial' && {
                  borderColor: C.error,
                  backgroundColor: C.error,
                },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.opcaoTexto,
                  tipoPagamento === 'especial' && {
                    color: C.error,
                    fontWeight: '700',
                  },
                ]}
              >
                ⚠️ Pagamento Especial / Acordo
              </Text>
              <Text style={styles.especialSub}>
                Preencher manualmente — requer aprovação da direção
              </Text>
            </View>
          </View>
          {tipoPagamento === 'especial' && (
            <>
              <TextInput
                style={styles.especialInput}
                placeholder="Descreva a condição de pagamento acordada com o cliente..."
                placeholderTextColor={C.gray}
                value={pagEspecialTexto}
                onChangeText={setPagEspecialTexto}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                blurOnSubmit={false}
              />
              <View style={styles.aprovacaoBox}>
                <Text style={styles.aprovacaoTexto}>
                  🔒 Esta condição será enviada para aprovação da direção antes
                  de ser confirmada.
                </Text>
              </View>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* ENDEREÇO DE ENTREGA */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>🚚 ENDEREÇO DE ENTREGA</Text>

        <View style={styles.entregaTipoRow}>
          <TouchableOpacity
            style={[
              styles.entregaTipoBtn,
              usarEndCliente && styles.entregaTipoBtnAtivo,
            ]}
            onPress={() => cliente && preencherEnderecoCliente(cliente)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.entregaTipoBtnTexto,
                usarEndCliente && styles.entregaTipoBtnTextoAtivo,
              ]}
            >
              👤 Mesmo do cliente
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.entregaTipoBtn,
              !usarEndCliente && styles.entregaTipoBtnAtivo,
            ]}
            onPress={limparEnderecoEntrega}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.entregaTipoBtnTexto,
                !usarEndCliente && styles.entregaTipoBtnTextoAtivo,
              ]}
            >
              📍 Outro endereço
            </Text>
          </TouchableOpacity>
        </View>

        {/* CEP */}
        <View style={styles.campoEWrap}>
          <Text style={styles.campoELabel}>CEP</Text>
          <View style={styles.cepRow}>
            <TextInput
              style={[styles.campoEInput, { flex: 1 }]}
              placeholder="00000-000"
              placeholderTextColor={C.gray}
              value={entCep}
              onChangeText={(t) => setEntCep(fmtCep(t))}
              keyboardType="numeric"
              maxLength={9}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[styles.btnBuscarCep, buscandoCep && { opacity: 0.6 }]}
              onPress={buscarCepEntrega}
              disabled={buscandoCep}
            >
              {buscandoCep ? (
                <ActivityIndicator size="small" color={C.white} />
              ) : (
                <Text style={styles.btnBuscarCepTexto}>🔍 Buscar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Logradouro */}
        <View style={styles.campoEWrap}>
          <Text style={styles.campoELabel}>Logradouro</Text>
          <TextInput
            style={styles.campoEInput}
            placeholder="Rua, Avenida..."
            placeholderTextColor={C.gray}
            value={entLogradouro}
            onChangeText={(t) => {
              setEntLogradouro(t);
              setUsarEndCliente(false);
            }}
            autoCapitalize="words"
            blurOnSubmit={false}
          />
        </View>

        {/* Número + Complemento */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={[styles.campoEWrap, { flex: 1 }]}>
            <Text style={styles.campoELabel}>Número</Text>
            <TextInput
              style={styles.campoEInput}
              placeholder="Nº"
              placeholderTextColor={C.gray}
              value={entNumero}
              onChangeText={(t) => {
                setEntNumero(t);
                setUsarEndCliente(false);
              }}
              keyboardType="numeric"
              blurOnSubmit={false}
            />
          </View>
          <View style={[styles.campoEWrap, { flex: 2 }]}>
            <Text style={styles.campoELabel}>Complemento</Text>
            <TextInput
              style={styles.campoEInput}
              placeholder="Galpão, Sala..."
              placeholderTextColor={C.gray}
              value={entComplemento}
              onChangeText={(t) => {
                setEntComplemento(t);
                setUsarEndCliente(false);
              }}
              blurOnSubmit={false}
            />
          </View>
        </View>

        {/* Bairro */}
        <View style={styles.campoEWrap}>
          <Text style={styles.campoELabel}>Bairro</Text>
          <TextInput
            style={styles.campoEInput}
            placeholder="Bairro"
            placeholderTextColor={C.gray}
            value={entBairro}
            onChangeText={(t) => {
              setEntBairro(t);
              setUsarEndCliente(false);
            }}
            autoCapitalize="words"
            blurOnSubmit={false}
          />
        </View>

        {/* Cidade + UF */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={[styles.campoEWrap, { flex: 2 }]}>
            <Text style={styles.campoELabel}>Cidade</Text>
            <TextInput
              style={styles.campoEInput}
              placeholder="Cidade"
              placeholderTextColor={C.gray}
              value={entCidade}
              onChangeText={(t) => {
                setEntCidade(t);
                setUsarEndCliente(false);
              }}
              autoCapitalize="words"
              blurOnSubmit={false}
            />
          </View>
          <View style={[styles.campoEWrap, { flex: 1 }]}>
            <Text style={styles.campoELabel}>UF</Text>
            <TextInput
              style={styles.campoEInput}
              placeholder="UF"
              placeholderTextColor={C.gray}
              value={entUf}
              onChangeText={(t) => {
                setEntUf(t.toUpperCase().slice(0, 2));
                setUsarEndCliente(false);
              }}
              autoCapitalize="characters"
              maxLength={2}
              blurOnSubmit={false}
            />
          </View>
        </View>

        {/* Ponto de Referência */}
        <View style={styles.campoEWrap}>
          <Text style={styles.campoELabel}>Ponto de Referência</Text>
          <TextInput
            style={styles.campoEInput}
            placeholder="Ex: Portão azul, próximo ao banco..."
            placeholderTextColor={C.gray}
            value={entRef}
            onChangeText={setEntRef}
            autoCapitalize="sentences"
            blurOnSubmit={false}
          />
        </View>

        {/* Obs entrega */}
        <View style={styles.campoEWrap}>
          <Text style={styles.campoELabel}>📝 Observações de Entrega</Text>
          <TextInput
            style={[
              styles.campoEInput,
              { height: 70, textAlignVertical: 'top', paddingTop: 10 },
            ]}
            placeholder="Ex: Ligar antes, entregar no depósito, não deixar com terceiros..."
            placeholderTextColor={C.gray}
            value={entObs}
            onChangeText={setEntObs}
            multiline
            numberOfLines={3}
            blurOnSubmit={false}
          />
        </View>

        {/* Preview */}
        {entLogradouro !== '' && (
          <View style={styles.entregaPreview}>
            <Text style={styles.entregaPreviewTitulo}>
              📍 Endereço confirmado:
            </Text>
            <Text style={styles.entregaPreviewTexto}>
              {entLogradouro}
              {entNumero ? `, ${entNumero}` : ''}
              {entComplemento ? ` - ${entComplemento}` : ''}
              {entBairro ? `\n${entBairro}` : ''}
              {entCidade ? ` — ${entCidade}` : ''}
              {entUf ? `/${entUf}` : ''}
              {entCep ? `  CEP: ${entCep}` : ''}
              {entRef ? `\n📌 Ref: ${entRef}` : ''}
              {entObs ? `\n📝 ${entObs}` : ''}
            </Text>
          </View>
        )}
      </View>

      {/* OBSERVAÇÃO GERAL */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>📝 OBSERVAÇÃO GERAL</Text>
        <Text style={styles.obsGeralHint}>
          Campo livre — aparece no PDF do pedido/orçamento
        </Text>
        <TextInput
          style={styles.obsGeralInput}
          placeholder="Anotações gerais sobre este pedido: prazo especial, condições combinadas, etc..."
          placeholderTextColor={C.gray}
          value={observacaoGeral}
          onChangeText={setObservacaoGeral}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          blurOnSubmit={false}
        />
      </View>

      {/* TIPO DE DOCUMENTO */}
      <View style={styles.secao}>
        <Text style={styles.secaoTitulo}>📋 TIPO DE DOCUMENTO</Text>
        <View style={styles.tipoRow}>
          <TouchableOpacity
            style={[
              styles.tipoBtn,
              tipoFinalizacao === 'pedido' && styles.tipoBtnAtivo,
            ]}
            onPress={() => setTipoFinalizacao('pedido')}
            activeOpacity={0.8}
          >
            <Text style={styles.tipoBtnIcone}>📋</Text>
            <Text
              style={[
                styles.tipoBtnTexto,
                tipoFinalizacao === 'pedido' && styles.tipoBtnTextoAtivo,
              ]}
            >
              Pedido
            </Text>
            <Text
              style={[
                styles.tipoBtnSub,
                tipoFinalizacao === 'pedido' && {
                  color: 'rgba(255,255,255,0.85)',
                },
              ]}
            >
              Venda confirmada
            </Text>
            {tipoFinalizacao === 'pedido' && (
              <View style={styles.tipoBtnCheck}>
                <Text style={styles.tipoBtnCheckTexto}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tipoBtn,
              tipoFinalizacao === 'orcamento' && styles.tipoBtnAtivoOrc,
            ]}
            onPress={() => setTipoFinalizacao('orcamento')}
            activeOpacity={0.8}
          >
            <Text style={styles.tipoBtnIcone}>📝</Text>
            <Text
              style={[
                styles.tipoBtnTexto,
                tipoFinalizacao === 'orcamento' && styles.tipoBtnTextoAtivo,
              ]}
            >
              Orçamento
            </Text>
            <Text
              style={[
                styles.tipoBtnSub,
                tipoFinalizacao === 'orcamento' && {
                  color: 'rgba(255,255,255,0.85)',
                },
              ]}
            >
              Aguarda aprovação
            </Text>
            {tipoFinalizacao === 'orcamento' && (
              <View
                style={[
                  styles.tipoBtnCheck,
                  { backgroundColor: 'rgba(255,255,255,0.3)' },
                ]}
              >
                <Text style={styles.tipoBtnCheckTexto}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        {tipoFinalizacao === 'orcamento' && (
          <View style={styles.orcamentoInfo}>
            <Text style={styles.orcamentoInfoTexto}>
              📝 Alertas em 2, 5 e 7 dias para acompanhar a resposta do cliente.
            </Text>
          </View>
        )}
      </View>

      {/* BOTÃO FINALIZAR */}
      <TouchableOpacity
        style={[
          styles.btnFinalizar,
          subtotal < 700 && styles.btnFinalizarDisabled,
          tipoFinalizacao === 'orcamento' &&
            subtotal >= 700 &&
            styles.btnFinalizarOrcamento,
        ]}
        onPress={finalizarPedido}
        activeOpacity={0.85}
      >
        <Text style={styles.btnFinalizarTexto}>
          {tipoFinalizacao === 'orcamento'
            ? '📝 Gerar Orçamento'
            : '✅ Finalizar Pedido'}
        </Text>
        <Text style={styles.btnFinalizarSub}>
          {formatBRL(totalFinal)} · {getDescricaoPagamento()}
        </Text>
      </TouchableOpacity>

      {/* MODAL DE IMAGEM */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
            {selectedImage && (
              <Image
                source={selectedImage}
                style={styles.fullImage}
                resizeMode="contain"
              />
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  vazioContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 40,
  },
  vazioIcon: { fontSize: 60 },
  vazioTitulo: { fontSize: 20, fontWeight: '700', color: C.secondary },
  vazioSub: { fontSize: 14, color: C.gray, textAlign: 'center' },
  btnIrCatalogo: {
    backgroundColor: C.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  btnIrCatalogoTexto: { color: C.white, fontWeight: '700', fontSize: 15 },

  offlineBanner: {
    backgroundColor: C.secondary,
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: C.warning,
  },
  offlineBannerTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: C.white,
    marginBottom: 2,
  },
  offlineBannerSub: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },

  clienteCard: {
    backgroundColor: '#E8F8F7',
    margin: 12,
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
  },
  clienteNome: { fontSize: 15, fontWeight: '700', color: C.secondary },
  clienteSub: { fontSize: 12, color: C.gray, marginTop: 2 },

  secao: {
    backgroundColor: C.white,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  secaoTitulo: {
    fontSize: 12,
    fontWeight: '800',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 6,
  },

  itemCard: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  itemImagem: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
    marginRight: 12,
  },
  placeholderImagem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemNome: {
    fontSize: 13,
    fontWeight: '600',
    color: C.secondary,
    marginBottom: 2,
  },
  itemCodigo: {
    fontSize: 10,
    color: C.primary,
    fontWeight: '700',
    marginBottom: 2,
  },
  precoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  itemPrecoOriginal: {
    fontSize: 12,
    color: C.gray,
    textDecorationLine: 'line-through',
  },
  itemPrecoAjustado: {
    fontSize: 12,
    color: C.primary,
    fontWeight: '600',
  },
  qtdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtdBtn: {
    backgroundColor: C.primary,
    width: 28,
    height: 28,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtdBtnTexto: {
    color: C.white,
    fontSize: 16,
    fontWeight: '700',
  },
  qtdTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: C.secondary,
    minWidth: 20,
    textAlign: 'center',
  },
  removeBtn: {
    backgroundColor: '#FFF0F0',
    width: 28,
    height: 28,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.error,
  },
  removeBtnTexto: {
    color: C.error,
    fontSize: 16,
    fontWeight: '700',
  },
  itemTotal: {
    marginLeft: 8,
    alignItems: 'flex-end',
  },
  itemTotalTexto: {
    fontSize: 14,
    fontWeight: '800',
    color: C.primary,
  },
  itemTotalOriginal: {
    fontSize: 10,
    color: C.gray,
    textDecorationLine: 'line-through',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    height: height * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: -40,
    right: 0,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 5,
  },
  closeButtonText: {
    color: C.white,
    fontSize: 24,
    fontWeight: '700',
  },
  fullImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#000',
  },

  resumoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F8F8',
  },
  resumoLabel: { fontSize: 13, color: C.gray },
  resumoVal: { fontSize: 14, fontWeight: '600', color: C.secondary },

  infoBox: {
    borderLeftWidth: 4,
    borderRadius: 7,
    padding: 10,
    marginBottom: 7,
  },
  infoTexto: { fontSize: 12.5, fontWeight: '500', lineHeight: 18 },
  prazoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  prazoLabel: { fontSize: 13, color: C.secondary, fontWeight: '600' },
  prazoBadge: {
    backgroundColor: C.primary,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  prazoBadgeTexto: { color: C.white, fontWeight: '800', fontSize: 13 },

  pagamentoCard: {
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#FAFAFA',
  },
  pagamentoCardAtivo: { borderColor: C.primary, backgroundColor: '#F0FBFA' },
  pagamentoCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pagamentoIcone: { fontSize: 22 },
  pagamentoTitulo: { fontSize: 15, fontWeight: '800', color: C.secondary },
  pixNotaMobile: {
    fontSize: 11,
    color: C.gray,
    marginTop: 2,
    fontStyle: 'italic',
  },
  pixSelecionadoInfo: {
    marginTop: 10,
    backgroundColor: '#E8F8F7',
    borderRadius: 8,
    padding: 8,
  },
  pixSelecionadoTexto: { fontSize: 13, fontWeight: '600', color: C.primary },

  grupoPagLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.gray,
    textAlign: 'center',
    marginVertical: 8,
  },
  grupoPagHint: {
    fontSize: 11,
    color: C.gray,
    marginBottom: 6,
    fontWeight: '600',
  },

  opcaoParcela: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
  },
  opcaoParcelaAtiva: { borderColor: C.primary, backgroundColor: '#F0FBFA' },
  opcaoForaPolitica: { borderColor: '#FFE0A0', backgroundColor: '#FFFBF0' },
  opcaoForaAtiva: { borderColor: '#FFA000', backgroundColor: '#FFF8E1' },
  opcaoEspecial: { borderColor: '#F5C6CB', backgroundColor: '#FFF5F5' },
  opcaoEspecialAtiva: { borderColor: C.error, backgroundColor: '#FFF0F0' },
  opcaoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#CCC',
    backgroundColor: C.white,
  },
  radioAtivo: { borderColor: C.primary, backgroundColor: C.primary },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CCC',
    backgroundColor: C.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleAtivo: { borderColor: C.primary },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.primary,
  },
  opcaoTexto: { fontSize: 13, color: C.gray, fontWeight: '500', flex: 1 },
  opcaoTextoAtivo: { color: C.primary, fontWeight: '700' },
  vencsWrap: { marginTop: 8, paddingLeft: 26 },
  vencTexto: { fontSize: 12, color: C.secondary, marginBottom: 3 },
  aprovBadge: {
    backgroundColor: '#FFA000',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  aprovBadgeTexto: { fontSize: 9, color: C.white, fontWeight: '800' },
  especialSub: { fontSize: 10, color: C.gray, fontStyle: 'italic' },
  especialInput: {
    marginTop: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#F5C6CB',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: C.secondary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  aprovacaoBox: {
    marginTop: 8,
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FFA000',
  },
  aprovacaoTexto: { fontSize: 11, color: '#856404', lineHeight: 16 },

  entregaTipoRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  entregaTipoBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    backgroundColor: C.white,
  },
  entregaTipoBtnAtivo: { borderColor: C.primary, backgroundColor: '#E8F8F7' },
  entregaTipoBtnTexto: { fontSize: 12, fontWeight: '700', color: C.gray },
  entregaTipoBtnTextoAtivo: { color: C.primary },
  campoEWrap: { marginBottom: 10 },
  campoELabel: {
    fontSize: 11,
    fontWeight: '600',
    color: C.secondary,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  campoEInput: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: C.secondary,
  },
  cepRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnBuscarCep: {
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  btnBuscarCepTexto: { color: C.white, fontWeight: '700', fontSize: 12 },
  entregaPreview: {
    backgroundColor: '#F0FFF4',
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: C.success + '80',
  },
  entregaPreviewTitulo: {
    fontSize: 11,
    fontWeight: '700',
    color: C.success,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  entregaPreviewTexto: { fontSize: 13, color: C.secondary, lineHeight: 20 },

  obsGeralHint: {
    fontSize: 11,
    color: C.gray,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  obsGeralInput: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: C.secondary,
    minHeight: 90,
    textAlignVertical: 'top',
  },

  tipoRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  tipoBtn: {
    flex: 1,
    borderWidth: 2,
    borderColor: C.border,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    backgroundColor: C.white,
    gap: 4,
    position: 'relative',
  },
  tipoBtnAtivo: { backgroundColor: C.primary, borderColor: C.primary },
  tipoBtnAtivoOrc: { backgroundColor: C.gold, borderColor: C.gold },
  tipoBtnIcone: { fontSize: 26, marginBottom: 2 },
  tipoBtnTexto: { fontSize: 15, fontWeight: '800', color: C.secondary },
  tipoBtnTextoAtivo: { color: C.white },
  tipoBtnSub: { fontSize: 11, color: C.gray, textAlign: 'center' },
  tipoBtnCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipoBtnCheckTexto: { color: C.white, fontWeight: '800', fontSize: 13 },
  orcamentoInfo: {
    backgroundColor: '#FFF8E1',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: C.gold + '60',
  },
  orcamentoInfoTexto: { fontSize: 12, color: '#856404', lineHeight: 17 },

  btnFinalizar: {
    backgroundColor: C.primary,
    marginHorizontal: 12,
    marginBottom: 12,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    elevation: 5,
    shadowColor: C.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  btnFinalizarDisabled: { backgroundColor: '#B2DED9', elevation: 0 },
  btnFinalizarOrcamento: { backgroundColor: C.gold, shadowColor: C.gold },
  btnFinalizarTexto: { color: C.white, fontSize: 17, fontWeight: '800' },
  btnFinalizarSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 3,
    textAlign: 'center',
  },

  // Estilos para frete e desconto
  freteDescontoContainer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: 12,
  },
  campoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: C.secondary,
    marginBottom: 5,
    marginTop: 8,
  },
  freteInput: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: C.secondary,
    marginBottom: 8,
  },
  descontoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  descontoPicker: {
    flex: 2,
    height: 50,
    backgroundColor: C.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  descontoInput: {
    flex: 1,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: C.secondary,
  },
  totalFinalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  totalFinalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: C.secondary,
  },
  totalFinalValor: {
    fontSize: 18,
    fontWeight: '800',
    color: C.primary,
  },
  ajusteNota: {
    fontSize: 11,
    color: C.gray,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },
});
