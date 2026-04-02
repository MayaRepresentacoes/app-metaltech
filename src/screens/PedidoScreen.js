import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  buscarPedidos,
  atualizarPedido,
  excluirPedidoFirebase,
} from '../services/pedidoService';
import imagensProdutos from '../services/imagensProdutos';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';

// ─── CORES ────────────────────────────────────────────────────────────────────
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

// ─── PARCELAMENTOS ────────────────────────────────────────────────────────────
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

const PIX_ID = 'pix';
const ESPECIAL_ID = 'especial';

const MOTIVOS_NAO_COMPRA = [
  'Preço alto',
  'Prazo não adequado',
  'Comprou do concorrente',
  'Falta de produto',
  'Cliente sem verba',
  'Aguardando aprovação interna',
  'Pedido adiado',
  'Sem interesse no momento',
  'Outro',
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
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

function getOpcaoPorId(id) {
  return OPCOES_PARCELAMENTO.find((o) => o.id === id) || null;
}

function getDiasAberto(dataISO, dataBR) {
  try {
    let dt;
    if (dataISO) dt = new Date(dataISO);
    else if (dataBR) {
      const p = dataBR.split('/');
      if (p.length === 3) dt = new Date(`${p[2]}-${p[1]}-${p[0]}`);
    }
    if (!dt || isNaN(dt)) return 0;
    return Math.floor((new Date() - dt) / (1000 * 60 * 60 * 24));
  } catch {
    return 0;
  }
}

function getAlertaOrcamento(dias) {
  if (dias >= 7)
    return {
      nivel: 3,
      cor: '#DC3545',
      texto: `⚠️ ${dias} dias em aberto — URGENTE!`,
      bg: '#FFF0F0',
    };
  if (dias >= 5)
    return {
      nivel: 2,
      cor: '#FFA000',
      texto: `🔔 ${dias} dias em aberto — Cobrar!`,
      bg: '#FFF8E1',
    };
  if (dias >= 2)
    return {
      nivel: 1,
      cor: '#1976D2',
      texto: `💬 ${dias} dias em aberto — Acompanhar`,
      bg: '#E3F2FD',
    };
  return null;
}

const fmtCep = (t) => {
  const n = t.replace(/\D/g, '').slice(0, 8);
  return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n;
};

// ─── Resolve o total correto do pedido (compatível com versões antigas e novas)
function getTotalPedido(pedido) {
  return pedido?.totalFinal ?? pedido?.total ?? 0;
}

// ─── Resolve o preço efetivo de um item (com ajuste de desconto/acréscimo)
function getPrecoEfetivoItem(item) {
  return item.precoAjustado && item.precoAjustado !== item.preco
    ? item.precoAjustado
    : item.preco;
}

// ─── HELPER BASE64 PARA PDF ───────────────────────────────────────────────────
async function getImgBase64(id) {
  const asset = imagensProdutos[id];
  if (!asset) return null;

  let uri = null;

  try {
    const assetObj = Asset.fromModule(asset);
    await assetObj.downloadAsync();
    uri = assetObj.localUri || assetObj.uri;
  } catch (err) {
    console.warn(`[getImgBase64] Asset.fromModule falhou para ${id}:`, err);
  }

  if (!uri) {
    try {
      const source = Image.resolveAssetSource(asset);
      uri = source?.uri;
    } catch (err) {
      console.warn(`[getImgBase64] resolveAssetSource falhou para ${id}:`, err);
    }
  }

  if (!uri) return null;

  try {
    const b64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
    return `data:image/jpeg;base64,${b64}`;
  } catch (err) {
    console.warn(`[getImgBase64] Erro ao ler arquivo ${id}:`, err);
    return null;
  }
}

// ─── GERAR HTML DO PDF ────────────────────────────────────────────────────────
function gerarHTML(pedido, opcaoParc, tipoPag, imagensBase64 = {}) {
  const isPix = tipoPag === PIX_ID;
  const isEspecial = tipoPag === ESPECIAL_ID;
  const isParcela = !isPix && !isEspecial;
  const totalDoc = getTotalPedido(pedido);
  const vencs = isParcela ? calcularVencimentos(opcaoParc?.dias || []) : [];
  const totalQtd = (pedido.itens || []).reduce((a, i) => a + i.quantidade, 0);
  const foraP = isParcela && opcaoParc && !opcaoParc.politica;
  const isOrc = pedido.tipo === 'orcamento';
  const cliente = pedido.cliente || {};
  const end = pedido.enderecoEntrega || {};
  const frete = pedido.frete || 0;
  const numParc = opcaoParc?.dias?.length || 1;

  const itensHTML = (pedido.itens || [])
    .map((item, idx) => {
      const precoEfetivo = getPrecoEfetivoItem(item);
      const imgSrc = imagensBase64[item.id];
      const imgTag = imgSrc
        ? `<img src="${imgSrc}" style="width:44px;height:44px;object-fit:contain;border-radius:4px;vertical-align:middle;margin-right:6px;background:#f5f5f5;" />`
        : `<span style="display:inline-block;width:44px;height:44px;background:#f0f0f0;border-radius:4px;vertical-align:middle;margin-right:6px;"></span>`;
      return `
      <tr style="background:${idx % 2 === 0 ? '#f9fbfc' : '#fff'}">
        <td class="td">${item.codigo || item.id}<\/td>
        <td class="td" style="text-align:left">
          <div style="display:flex;align-items:center">
            ${imgTag}
            <span>${item.nome}</span>
          </div>
        <\/td>
        <td class="td" style="text-align:center">${item.quantidade}<\/td>
        <td class="td" style="text-align:right">R$ ${Number(precoEfetivo).toFixed(2).replace('.', ',')}<\/td>
        <td class="td" style="text-align:right;font-weight:700;color:#18A7A0">
          R$ ${(item.quantidade * precoEfetivo).toFixed(2).replace('.', ',')}
        <\/td>
      <\/tr>`;
    })
    .join('');

  const freteRowHTML =
    frete > 0
      ? `
      <tr style="background:#f0f9ff">
        <td colspan="4" class="td" style="text-align:right;color:#1976D2;font-style:italic">🚚 Frete<\/td>
        <td class="td" style="text-align:right;font-weight:700;color:#1976D2">
          R$ ${Number(frete).toFixed(2).replace('.', ',')}
        <\/td>
      <\/tr>`
      : '';

  const vencsHTML = vencs
    .map(
      (v, i) => `
    <tr>
      <td style="padding:5px 10px;font-size:12px;color:#555">${i + 1}ª Parcela<\/td>
      <td style="padding:5px 10px;font-size:12px;font-weight:700;color:#18A7A0">${v}<\/td>
      <td style="padding:5px 10px;font-size:12px;color:#333;text-align:right">
        ${formatBRL(totalDoc / numParc)}
      <\/td>
    <\/tr>`,
    )
    .join('');

  const pixHTML = isPix
    ? `
    <div class="sec" style="border:2px solid #18A7A0;background:#F0FBFA">
      <div class="sec-title" style="color:#18A7A0">⚡ PAGAMENTO VIA PIX</div>
      <div class="row"><span class="lbl">Forma de pagamento:</span><span class="val">PIX</span></div>
      <div class="row"><span class="lbl">Valor total:</span><span class="val" style="font-size:16px;font-weight:800;color:#18A7A0">${formatBRL(totalDoc)}</span></div>
    </div>`
    : '';

  const especialHTML = isEspecial
    ? `
    <div class="sec" style="border:2px solid #FFA000;background:#FFF8E1">
      <div class="sec-title" style="color:#FFA000">⚠️ CONDIÇÃO ESPECIAL DE PAGAMENTO</div>
      <p style="font-size:13px;color:#333;margin-bottom:8px">${pedido.pagamentoEspecial || '—'}</p>
      <p style="font-size:11px;color:#856404;font-style:italic">* Sujeito à aprovação da direção da Metal Tech.</p>
    </div>`
    : '';

  const pagamentoHTML =
    isParcela && opcaoParc
      ? `
    <div class="sec">
      <div class="sec-title">📅 CONDIÇÃO DE PAGAMENTO ${foraP ? '⚠️ FORA DA POLÍTICA' : ''}</div>
      <div class="row" style="margin-bottom:12px">
        <span class="lbl">Prazo selecionado:</span>
        <span class="prazo-badge" style="${foraP ? 'background:#FFA000' : ''}">${opcaoParc.desc}</span>
      </div>
        <table>
          <thead><th>Parcela</th><th>Vencimento</th><th class="r">Valor</th></thead>
          <tbody>${vencsHTML}</tbody>
        </table>
      <div class="obs">⚠️ Frete CIF Metal Tech &nbsp;|&nbsp; Entrega DF: 3–5 dias úteis &nbsp;|&nbsp; GO: 5–7 dias úteis</div>
    </div>`
      : '';

  const endEntregaHTML = end.completo
    ? `
    <div class="sec">
      <div class="sec-title">🚚 ENDEREÇO DE ENTREGA</div>
      <div class="row"><span class="lbl">Endereço:</span><span class="val">${end.completo}</span></div>
      ${end.cep ? `<div class="row"><span class="lbl">CEP:</span><span class="val">${end.cep}</span></div>` : ''}
      ${end.referencia ? `<div class="row"><span class="lbl">Referência:</span><span class="val">${end.referencia}</span></div>` : ''}
      ${end.observacoes ? `<div class="row"><span class="lbl">Obs. entrega:</span><span class="val">${end.observacoes}</span></div>` : ''}
    </div>`
    : '';

  const obsHTML = pedido.observacaoGeral
    ? `
    <div class="sec" style="border-left:4px solid #18A7A0">
      <div class="sec-title">📝 OBSERVAÇÃO</div>
      <p style="font-size:13px;color:#333;line-height:1.6">${pedido.observacaoGeral}</p>
    </div>`
    : '';

  const orcBanner = isOrc
    ? `
    <div style="background:#FFF8E1;border:2px solid #E8B432;border-radius:8px;padding:14px;margin-bottom:16px;text-align:center">
      <p style="font-size:16px;font-weight:800;color:#856404;margin-bottom:4px">📝 ORÇAMENTO — SUJEITO A CONFIRMAÇÃO</p>
      <p style="font-size:11px;color:#856404">Válido por 7 dias. Preços sujeitos a alteração sem aviso prévio.</p>
      <p style="font-size:11px;color:#856404;margin-top:6px">Assinatura / Aprovação: ___________________________________</p>
    </div>`
    : '';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,sans-serif;padding:24px;color:#333;font-size:13px}
  .header{background:linear-gradient(135deg,${isOrc ? '#E8B432,#C8921A' : '#18A7A0,#0F7A74'});
    color:#fff;border-radius:10px;padding:20px 24px;margin-bottom:18px}
  .header h1{font-size:20px;letter-spacing:1.5px;margin-bottom:4px}
  .header p{font-size:11px;opacity:.85}
  .sec{background:#fff;border:1px solid #e0e0e0;border-radius:8px;
    padding:14px 16px;margin-bottom:14px}
  .sec-title{font-size:12px;font-weight:700;color:#18A7A0;text-transform:uppercase;
    letter-spacing:.8px;margin-bottom:10px;border-bottom:1px solid #f0f0f0;padding-bottom:6px}
  .row{display:flex;justify-content:space-between;margin-bottom:6px;align-items:flex-start}
  .lbl{color:#777;font-size:12px;min-width:130px}
  .val{font-weight:600;font-size:12px;color:#222;text-align:right}
  .cliente-block{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px}
  .cliente-item{display:flex;gap:6px;padding:4px 0;border-bottom:1px solid #f5f5f5}
  table{width:100%;border-collapse:collapse}
  th{background:#18A7A0;color:#fff;padding:8px;font-size:11px;text-align:left}
  th.r{text-align:right} th.c{text-align:center}
  .td{padding:6px 8px;font-size:11px;border-bottom:1px solid #f5f5f5}
  .total-row td{background:#e8f8f7;font-weight:700;padding:8px;font-size:13px}
  .prazo-badge{display:inline-block;background:#18A7A0;color:#fff;
    border-radius:20px;padding:3px 14px;font-size:12px;font-weight:700}
  .footer{text-align:center;font-size:10px;color:#aaa;margin-top:18px;
    border-top:1px solid #eee;padding-top:10px}
  .obs{background:#fff8e1;border-left:4px solid #FFA000;padding:10px 12px;
    border-radius:4px;font-size:11px;color:#5D4037;margin-top:10px}
  img { max-width: 44px; max-height: 44px; width: auto; height: auto; }
</style>
</head>
<body>

<div class="header">
  <h1>METAL TECH — ${isOrc ? 'ORÇAMENTO' : 'SOLICITAÇÃO DE PEDIDO'}</h1>
  <p><strong>${isOrc ? 'Orçamento' : 'Pedido'} #${pedido.id}</strong> &nbsp;|&nbsp;
     Data: ${pedido.data} &nbsp;|&nbsp; Emitido: ${new Date().toLocaleDateString('pt-BR')}</p>
</div>

${orcBanner}

<div class="sec">
  <div class="sec-title">👤 DADOS DO CLIENTE</div>
  <div class="cliente-block">
    <div class="cliente-item"><span class="lbl">Razão Social:</span><span class="val">${cliente.nome || '—'}</span></div>
    <div class="cliente-item"><span class="lbl">CNPJ:</span><span class="val">${cliente.cnpj || '—'}</span></div>
    <div class="cliente-item"><span class="lbl">Telefone:</span><span class="val">${cliente.telefone || cliente.telefone1 || '—'}</span></div>
    <div class="cliente-item"><span class="lbl">E-mail:</span><span class="val">${cliente.email || '—'}</span></div>
    <div class="cliente-item"><span class="lbl">Comprador:</span><span class="val">${cliente.nomeComprador || cliente.contato1 || '—'}</span></div>
    <div class="cliente-item"><span class="lbl">UF:</span><span class="val">${cliente.uf || '—'}</span></div>
  </div>
</div>

<div class="sec">
  <div class="sec-title">🛒 ITENS — ${(pedido.itens || []).length} SKU(s) · ${totalQtd} peça(s)</div>
  <table>
    <thead>
      <tr><th style="width:65px">Código</th><th>Descrição</th><th class="c" style="width:42px">Qtd</th><th class="r" style="width:80px">Unit.</th><th class="r" style="width:90px">Total</th></tr>
    </thead>
    <tbody>
      ${itensHTML}
      ${freteRowHTML}
      <tr class="total-row">
        <td colspan="4" style="text-align:right">TOTAL ${isOrc ? 'DO ORÇAMENTO' : 'DO PEDIDO'}</td>
        <td style="text-align:right;color:#18A7A0">${formatBRL(totalDoc)}<\/td>
      <\/tr>
    </tbody>
  </table>
</div>

${endEntregaHTML}
${pixHTML}
${especialHTML}
${pagamentoHTML}
${obsHTML}

<div class="footer">
  Metal Tech · Política Comercial 2026 · ${new Date().toLocaleDateString('pt-BR')}
</div>
</body>
</html>`;
}

// ─── SELETOR DE PAGAMENTO ─────────────────────────────────────────────────────
function SeletorPagamento({
  tipoPag,
  setTipoPag,
  opcaoId,
  setOpcaoId,
  pagEspecialTexto,
  setPagEspecialTexto,
  total,
}) {
  return (
    <>
      <Text style={styles.parcelaTitle}>Forma de pagamento:</Text>

      <TouchableOpacity
        style={[styles.pixCard, tipoPag === PIX_ID && styles.pixCardAtivo]}
        onPress={() => setTipoPag(PIX_ID)}
        activeOpacity={0.8}
      >
        <View style={styles.pixRow}>
          <Text style={styles.pixIcone}>⚡</Text>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.pixTitulo,
                tipoPag === PIX_ID && { color: '#18A7A0' },
              ]}
            >
              PIX
            </Text>
            <Text style={styles.pixSub}>
              Pagamento à vista via PIX (sem desconto de 3%)
            </Text>
          </View>
          <View
            style={[
              styles.radioCircle,
              tipoPag === PIX_ID && styles.radioCircleAtivoTeal,
            ]}
          >
            {tipoPag === PIX_ID && <View style={styles.radioInnerTeal} />}
          </View>
        </View>
        {tipoPag === PIX_ID && (
          <View style={styles.pixSelecionadoBox}>
            <Text style={styles.pixSelecionadoTexto}>
              Valor: {formatBRL(total)}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      <Text style={styles.grupoLabel}>── Dentro da Política Comercial ──</Text>
      {OPCOES_PARCELAMENTO.filter((o) => o.politica).map((op) => {
        const ativo = tipoPag === 'parcela' && op.id === opcaoId;
        return (
          <TouchableOpacity
            key={op.id}
            style={[styles.modalOpcao, ativo && styles.modalOpcaoAtiva]}
            onPress={() => {
              setTipoPag('parcela');
              setOpcaoId(op.id);
            }}
          >
            <View style={styles.modalOpcaoRow}>
              <View
                style={[
                  styles.radioCircle,
                  ativo && styles.radioCircleAtivoTeal,
                ]}
              >
                {ativo && <View style={styles.radioInnerTeal} />}
              </View>
              <Text
                style={[
                  styles.modalOpcaoTexto,
                  ativo && { color: '#18A7A0', fontWeight: '700' },
                ]}
              >
                {op.desc}
              </Text>
            </View>
            {ativo && (
              <View style={styles.vencsPreview}>
                {calcularVencimentos(op.dias).map((v, i) => (
                  <Text key={i} style={styles.vencTexto}>
                    {i + 1}ª:{' '}
                    <Text style={{ color: '#18A7A0', fontWeight: '700' }}>
                      {v}
                    </Text>
                    {'  '}
                    <Text style={{ color: '#555' }}>
                      {formatBRL(total / op.dias.length)}
                    </Text>
                  </Text>
                ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      <Text style={[styles.grupoLabel, { color: '#FFA000' }]}>
        ── Fora da Política ⚠️ ──
      </Text>
      {OPCOES_PARCELAMENTO.filter((o) => !o.politica).map((op) => {
        const ativo = tipoPag === 'parcela' && op.id === opcaoId;
        return (
          <TouchableOpacity
            key={op.id}
            style={[
              styles.modalOpcao,
              styles.modalOpcaoForaPolitica,
              ativo && styles.modalOpcaoForaAtiva,
            ]}
            onPress={() => {
              setTipoPag('parcela');
              setOpcaoId(op.id);
            }}
          >
            <View style={styles.modalOpcaoRow}>
              <View
                style={[
                  styles.radioCircle,
                  ativo && styles.radioCircleAtivoFora,
                ]}
              >
                {ativo && <View style={styles.radioInnerFora} />}
              </View>
              <Text
                style={[
                  styles.modalOpcaoTexto,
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
              <View style={styles.vencsPreview}>
                {calcularVencimentos(op.dias).map((v, i) => (
                  <Text key={i} style={styles.vencTexto}>
                    {i + 1}ª:{' '}
                    <Text style={{ color: '#FFA000', fontWeight: '700' }}>
                      {v}
                    </Text>
                    {'  '}
                    <Text style={{ color: '#555' }}>
                      {formatBRL(total / op.dias.length)}
                    </Text>
                  </Text>
                ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}

      <Text style={[styles.grupoLabel, { color: '#DC3545' }]}>
        ── Condição Especial 🔒 ──
      </Text>
      <TouchableOpacity
        style={[
          styles.modalOpcao,
          styles.modalOpcaoEspecial,
          tipoPag === ESPECIAL_ID && styles.modalOpcaoEspecialAtiva,
        ]}
        onPress={() => setTipoPag(ESPECIAL_ID)}
      >
        <View style={styles.modalOpcaoRow}>
          <View
            style={[
              styles.radioCircle,
              tipoPag === ESPECIAL_ID && { borderColor: '#DC3545' },
            ]}
          >
            {tipoPag === ESPECIAL_ID && (
              <View
                style={[styles.radioInnerTeal, { backgroundColor: '#DC3545' }]}
              />
            )}
          </View>
          <Text
            style={[
              styles.modalOpcaoTexto,
              tipoPag === ESPECIAL_ID && {
                color: '#DC3545',
                fontWeight: '700',
              },
            ]}
          >
            ⚠️ Pagamento Especial / Acordo
          </Text>
        </View>
        {tipoPag === ESPECIAL_ID && (
          <>
            <TextInput
              style={styles.especialInput}
              placeholder="Descreva a condição acordada..."
              placeholderTextColor="#AAA"
              value={pagEspecialTexto}
              onChangeText={setPagEspecialTexto}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              blurOnSubmit={false}
            />
            <Text style={styles.especialNota}>
              🔒 Requer aprovação da direção
            </Text>
          </>
        )}
      </TouchableOpacity>
    </>
  );
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
export default function PedidoScreen({ navigation }) {
  const [pedidos, setPedidos] = useState([]);
  const [expandido, setExpandido] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('pedidos');

  // Modal PDF
  const [modalPDF, setModalPDF] = useState(null);
  const [pdfTipoPag, setPdfTipoPag] = useState('parcela');
  const [pdfOpcaoId, setPdfOpcaoId] = useState('p5');
  const [pdfEspecialTexto, setPdfEspecialTexto] = useState('');

  // Modal Não Comprou
  const [modalNaoComprou, setModalNaoComprou] = useState(null);
  const [motivoSelecionado, setMotivoSelecionado] = useState('');
  const [obsNaoCompra, setObsNaoCompra] = useState('');

  // Modal Confirmar Endereço
  const [modalConfEnd, setModalConfEnd] = useState(null);
  const [confEndCep, setConfEndCep] = useState('');
  const [confEndLogr, setConfEndLogr] = useState('');
  const [confEndNum, setConfEndNum] = useState('');
  const [confEndComp, setConfEndComp] = useState('');
  const [confEndBairro, setConfEndBairro] = useState('');
  const [confEndCidade, setConfEndCidade] = useState('');
  const [confEndUf, setConfEndUf] = useState('');
  const [confEndRef, setConfEndRef] = useState('');
  const [confEndObs, setConfEndObs] = useState('');
  const [buscandoCepConf, setBuscandoCepConf] = useState(false);

  // Modal Editar Orçamento
  const [modalEditOrc, setModalEditOrc] = useState(null);
  const [editItens, setEditItens] = useState([]);
  const [editTipoPag, setEditTipoPag] = useState('parcela');
  const [editOpcaoId, setEditOpcaoId] = useState('p5');
  const [editEspecialTexto, setEditEspecialTexto] = useState('');
  const [editObs, setEditObs] = useState('');
  const [abaEditOrc, setAbaEditOrc] = useState('itens');
  const [catalogoProd, setCatalogoProd] = useState([]);
  const [buscaCatalogo, setBuscaCatalogo] = useState('');
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);

  // ── Carrega pedidos ───────────────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      const carregar = async () => {
        setCarregando(true);
        try {
          const lista = await buscarPedidos();
          if (lista.length > 0) {
            setPedidos(lista);
            setCarregando(false);
            return;
          }
        } catch {
          console.warn('Firebase offline');
        }
        const salvo = await AsyncStorage.getItem('pedidos');
        setPedidos(salvo ? JSON.parse(salvo).reverse() : []);
        setCarregando(false);
      };
      carregar();
    }, []),
  );

  const listaPedidos = pedidos.filter((p) => !p.tipo || p.tipo === 'pedido');
  const listaOrcamentos = pedidos.filter((p) => p.tipo === 'orcamento');
  const orcamentosAlerta = listaOrcamentos.filter((o) => {
    if (o.statusOrcamento === 'comprou' || o.statusOrcamento === 'nao_comprou')
      return false;
    return getDiasAberto(o.dataISO, o.data) >= 2;
  });

  const atualizarLocal = async (pedido, dados) => {
    try {
      if (pedido.firebaseId) await atualizarPedido(pedido.firebaseId, dados);
    } catch {}
    const salvo = await AsyncStorage.getItem('pedidos');
    const todos = salvo ? JSON.parse(salvo) : [];
    const atualizados = todos.map((p) =>
      p.id === pedido.id ? { ...p, ...dados } : p,
    );
    await AsyncStorage.setItem('pedidos', JSON.stringify(atualizados));
    setPedidos((prev) =>
      prev.map((p) => (p.id === pedido.id ? { ...p, ...dados } : p)),
    );
  };

  // ── PDF ───────────────────────────────────────────────────────────────────
  const abrirModalPDF = (pedido) => {
    const tp = pedido.isPix
      ? PIX_ID
      : pedido.tipoPagamento === 'especial'
        ? ESPECIAL_ID
        : 'parcela';
    setPdfTipoPag(tp);
    setPdfOpcaoId(pedido.parcelamento?.id || 'p5');
    setPdfEspecialTexto(pedido.pagamentoEspecial || '');
    setModalPDF(pedido);
  };

  const exportarPDF = async () => {
    if (pdfTipoPag === 'parcela' && !pdfOpcaoId) {
      Alert.alert('Atenção', 'Selecione uma forma de pagamento.');
      return;
    }
    if (pdfTipoPag === ESPECIAL_ID && !pdfEspecialTexto.trim()) {
      Alert.alert('Atenção', 'Descreva a condição especial.');
      return;
    }
    const opcao = pdfTipoPag === 'parcela' ? getOpcaoPorId(pdfOpcaoId) : null;
    const pedidoParaPDF = { ...modalPDF, pagamentoEspecial: pdfEspecialTexto };
    try {
      const imagensBase64 = {};
      if (modalPDF.itens && modalPDF.itens.length > 0) {
        await Promise.all(
          modalPDF.itens.map(async (item) => {
            const b64 = await getImgBase64(item.id);
            if (b64) imagensBase64[item.id] = b64;
          }),
        );
      }
      const html = gerarHTML(pedidoParaPDF, opcao, pdfTipoPag, imagensBase64);
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      setModalPDF(null);
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `${modalPDF.tipo === 'orcamento' ? 'Orçamento' : 'Pedido'} #${modalPDF.id}`,
        UTI: 'com.adobe.pdf',
      });
    } catch {
      Alert.alert('Erro', 'Não foi possível gerar o PDF.');
    }
  };

  // ── Confirmar endereço antes de marcar Comprou ────────────────────────────
  const abrirConfirmarEndereco = (orcamento) => {
    const end = orcamento.enderecoEntrega || {};
    setConfEndCep(end.cep || '');
    setConfEndLogr(end.logradouro || orcamento.cliente?.logradouro || '');
    setConfEndNum(end.numero || orcamento.cliente?.numero || '');
    setConfEndComp(end.complemento || orcamento.cliente?.complemento || '');
    setConfEndBairro(end.bairro || orcamento.cliente?.bairro || '');
    setConfEndCidade(end.cidade || orcamento.cliente?.cidade || '');
    setConfEndUf(end.uf || orcamento.cliente?.ufEntrega || '');
    setConfEndRef(end.referencia || '');
    setConfEndObs(end.observacoes || '');
    setModalConfEnd(orcamento);
  };

  const buscarCepConf = async () => {
    const cepLimpo = confEndCep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      Alert.alert('CEP inválido');
      return;
    }
    setBuscandoCepConf(true);
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await resp.json();
      if (!data.erro) {
        setConfEndLogr(data.logradouro || '');
        setConfEndBairro(data.bairro || '');
        setConfEndCidade(data.localidade || '');
        setConfEndUf(data.uf || '');
      }
    } catch {
    } finally {
      setBuscandoCepConf(false);
    }
  };

  const confirmarComprouComEndereco = async () => {
    const novoEndereco = {
      cep: confEndCep,
      logradouro: confEndLogr,
      numero: confEndNum,
      complemento: confEndComp,
      bairro: confEndBairro,
      cidade: confEndCidade,
      uf: confEndUf,
      referencia: confEndRef,
      observacoes: confEndObs,
      completo: [
        confEndLogr,
        confEndNum,
        confEndComp,
        confEndBairro,
        confEndCidade,
        confEndUf,
      ]
        .filter(Boolean)
        .join(', '),
    };
    const dados = {
      statusOrcamento: 'comprou',
      dataFechamento: new Date().toLocaleDateString('pt-BR'),
      enderecoEntrega: novoEndereco,
    };
    await atualizarLocal(modalConfEnd, dados);
    setModalConfEnd(null);
    Alert.alert(
      '🎉 Venda confirmada!',
      `Orçamento #${modalConfEnd.id} fechado com sucesso.`,
    );
  };

  // ── Não Comprou ───────────────────────────────────────────────────────────
  const abrirNaoComprou = (orcamento) => {
    setMotivoSelecionado('');
    setObsNaoCompra('');
    setModalNaoComprou(orcamento);
  };

  const confirmarNaoComprou = async () => {
    if (!motivoSelecionado) {
      Alert.alert('Atenção', 'Selecione o motivo.');
      return;
    }
    await atualizarLocal(modalNaoComprou, {
      statusOrcamento: 'nao_comprou',
      motivoNaoCompra: motivoSelecionado,
      obsNaoCompra,
      dataFechamento: new Date().toLocaleDateString('pt-BR'),
    });
    setModalNaoComprou(null);
    Alert.alert('📝 Registrado', `Motivo: ${motivoSelecionado}`);
  };

  // ── Editar Orçamento ──────────────────────────────────────────────────────
  const abrirEditarOrcamento = async (orcamento) => {
    setEditItens(orcamento.itens.map((i) => ({ ...i })));
    const tp = orcamento.isPix
      ? PIX_ID
      : orcamento.tipoPagamento === ESPECIAL_ID
        ? ESPECIAL_ID
        : 'parcela';
    setEditTipoPag(tp);
    setEditOpcaoId(orcamento.parcelamento?.id || 'p5');
    setEditEspecialTexto(orcamento.pagamentoEspecial || '');
    setEditObs(orcamento.observacaoGeral || '');
    setAbaEditOrc('itens');
    setBuscaCatalogo('');
    setModalEditOrc(orcamento);
    setLoadingCatalogo(true);
    try {
      const cat = await AsyncStorage.getItem('catalogo_produtos');
      setCatalogoProd(cat ? JSON.parse(cat) : []);
    } catch {
      setCatalogoProd([]);
    } finally {
      setLoadingCatalogo(false);
    }
  };

  const editarQtd = (id, delta) => {
    setEditItens((prev) =>
      prev
        .map((i) =>
          i.id !== id
            ? i
            : { ...i, quantidade: Math.max(0, i.quantidade + delta) },
        )
        .filter((i) => i.quantidade > 0),
    );
  };

  const editarQtdDigitada = (id, texto) => {
    const num = parseInt(texto.replace(/[^0-9]/g, ''), 10) || 0;
    setEditItens((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantidade: Math.max(0, num) } : i,
      ),
    );
  };

  const removerItemEdit = (id) => {
    setEditItens((prev) => prev.filter((i) => i.id !== id));
  };

  const adicionarProdutoEdit = (produto) => {
    setEditItens((prev) => {
      const existe = prev.find((i) => i.id === produto.id);
      if (existe) {
        return prev.map((i) =>
          i.id === produto.id ? { ...i, quantidade: i.quantidade + 1 } : i,
        );
      }
      return [...prev, { ...produto, quantidade: 1 }];
    });
  };

  const produtosFiltrados = catalogoProd.filter((p) => {
    if (!buscaCatalogo) return false;
    const t = buscaCatalogo.toLowerCase();
    return (
      p.nome?.toLowerCase().includes(t) || p.codigo?.toLowerCase().includes(t)
    );
  });

  const editTotal = editItens.reduce(
    (a, i) => a + getPrecoEfetivoItem(i) * i.quantidade,
    0,
  );

  const salvarEdicaoOrcamento = async () => {
    const itensFiltrados = editItens.filter((i) => i.quantidade > 0);
    if (itensFiltrados.length === 0) {
      Alert.alert('Atenção', 'Orçamento ficaria sem itens.');
      return;
    }
    if (editTipoPag === 'parcela' && !editOpcaoId) {
      Alert.alert('Atenção', 'Selecione o pagamento.');
      return;
    }
    if (editTipoPag === ESPECIAL_ID && !editEspecialTexto.trim()) {
      Alert.alert('Atenção', 'Descreva a condição especial.');
      return;
    }
    const opcao = editTipoPag === 'parcela' ? getOpcaoPorId(editOpcaoId) : null;
    const novoTotal = itensFiltrados.reduce(
      (a, i) => a + getPrecoEfetivoItem(i) * i.quantidade,
      0,
    );
    const frete = modalEditOrc.frete || 0;
    const novoTotalFinal = novoTotal + frete;
    const novaPecas = itensFiltrados.reduce((a, i) => a + i.quantidade, 0);
    const vencs = opcao ? calcularVencimentos(opcao.dias) : [];
    const dados = {
      itens: itensFiltrados,
      subtotal: novoTotal,
      totalFinal: novoTotalFinal,
      total: novoTotalFinal,
      totalPecas: novaPecas,
      tipoPagamento: editTipoPag,
      parcelamento: editTipoPag === 'parcela' ? opcao : null,
      pagamentoEspecial: editTipoPag === ESPECIAL_ID ? editEspecialTexto : null,
      isPix: editTipoPag === PIX_ID,
      vencimentos: vencs,
      observacaoGeral: editObs,
      editado: true,
      dataEdicao: new Date().toLocaleDateString('pt-BR'),
    };
    await atualizarLocal(modalEditOrc, dados);
    setModalEditOrc(null);
    Alert.alert('✅ Orçamento atualizado!', `#${modalEditOrc.id} salvo.`);
  };

  // ── Repetir ───────────────────────────────────────────────────────────────
  const repetirPedido = (pedido) => {
    Alert.alert('🔁 Repetir', `Carregar itens do #${pedido.id} no carrinho?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Repetir',
        onPress: async () => {
          const itensSemAjuste = pedido.itens.map((i) => ({
            ...i,
            precoAjustado: undefined,
          }));
          await AsyncStorage.setItem(
            'carrinho',
            JSON.stringify(itensSemAjuste),
          );
          Alert.alert(
            '✅ Itens carregados!',
            'Vá ao Catálogo → Carrinho para finalizar.',
          );
        },
      },
    ]);
  };

  // ── Excluir ───────────────────────────────────────────────────────────────
  const excluirPedido = (pedido) => {
    const isOrc = pedido.tipo === 'orcamento';
    Alert.alert(
      '🗑 Excluir',
      `Excluir ${isOrc ? 'orçamento' : 'pedido'} #${pedido.id}?\n\nEsta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              if (pedido.firebaseId)
                await excluirPedidoFirebase(pedido.firebaseId);
              const salvo = await AsyncStorage.getItem('pedidos');
              const todos = salvo ? JSON.parse(salvo) : [];
              const filtrados = todos.filter((p) => p.id !== pedido.id);
              await AsyncStorage.setItem('pedidos', JSON.stringify(filtrados));
              setPedidos((prev) =>
                prev.filter(
                  (p) =>
                    (p.firebaseId || p.id) !== (pedido.firebaseId || pedido.id),
                ),
              );
            } catch {
              Alert.alert('Erro', 'Não foi possível excluir.');
            }
          },
        },
      ],
    );
  };

  const listaAtiva = abaAtiva === 'pedidos' ? listaPedidos : listaOrcamentos;

  // ── NOVO: FUNÇÕES PARA RESUMO MENSAL ───────────────────────────────────────
  const getDateFromPedido = (pedido) => {
    if (!pedido.data) return null;
    const parts = pedido.data.split('/');
    if (parts.length !== 3) return null;
    return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
  };

  const getTotaisPorMes = () => {
    const hoje = new Date();
    const mesAtual = hoje.getMonth();
    const anoAtual = hoje.getFullYear();
    let mesAnterior = mesAtual - 1;
    let anoAnterior = anoAtual;
    if (mesAnterior < 0) {
      mesAnterior = 11;
      anoAnterior -= 1;
    }

    let totalAtual = 0;
    let qtdAtual = 0;
    let totalAnterior = 0;
    let qtdAnterior = 0;

    listaPedidos.forEach((pedido) => {
      const dt = getDateFromPedido(pedido);
      if (!dt) return;
      const mes = dt.getMonth();
      const ano = dt.getFullYear();
      const valor = getTotalPedido(pedido);

      if (ano === anoAtual && mes === mesAtual) {
        totalAtual += valor;
        qtdAtual++;
      } else if (ano === anoAnterior && mes === mesAnterior) {
        totalAnterior += valor;
        qtdAnterior++;
      }
    });

    return { totalAtual, qtdAtual, totalAnterior, qtdAnterior, mesAnterior, anoAnterior };
  };

  const { totalAtual, qtdAtual, totalAnterior, qtdAnterior, mesAnterior, anoAnterior } = getTotaisPorMes();
  const variacaoPercentual = totalAnterior > 0 ? ((totalAtual - totalAnterior) / totalAnterior) * 100 : totalAtual > 0 ? 100 : 0;
  const nomeMesAnterior = new Date(anoAnterior, mesAnterior, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const nomeMesAtual = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  // ── Render card ───────────────────────────────────────────────────────────
  const renderCard = ({ item }) => {
    const itemKey = item.firebaseId || item.id;
    const aberto = expandido === itemKey;
    const isPix = item.isPix || item.tipoPagamento === PIX_ID;
    const isEsp = item.tipoPagamento === ESPECIAL_ID;
    const isOrc = item.tipo === 'orcamento';
    const dias = isOrc ? getDiasAberto(item.dataISO, item.data) : 0;
    const alerta =
      isOrc &&
      item.statusOrcamento !== 'comprou' &&
      item.statusOrcamento !== 'nao_comprou'
        ? getAlertaOrcamento(dias)
        : null;

    const totalExibido = getTotalPedido(item);
    const temFrete = (item.frete || 0) > 0;

    const STATUS_ORC = {
      aberto: { txt: '🕐 Em aberto', cor: '#1976D2', bg: '#E3F2FD' },
      comprou: { txt: '✅ Comprou', cor: '#28A745', bg: '#D4EDDA' },
      nao_comprou: { txt: '❌ Não comprou', cor: '#DC3545', bg: '#FFF0F0' },
    };
    const orcStatus = isOrc
      ? STATUS_ORC[item.statusOrcamento || 'aberto'] || STATUS_ORC.aberto
      : null;

    const descPag = isPix
      ? '⚡ PIX'
      : isEsp
        ? '⚠️ Pagamento Especial'
        : item.parcelamento?.desc || '—';

    return (
      <View
        style={[
          styles.card,
          isOrc && styles.cardOrcamento,
          alerta && { borderColor: alerta.cor },
        ]}
      >
        <View
          style={[
            styles.cardTopBar,
            { backgroundColor: isOrc ? '#E8B432' : '#18A7A0' },
          ]}
        />

        <View style={styles.badgeRow}>
          <View style={[styles.numeroBadge, isOrc && styles.numeroBadgeOrc]}>
            <Text
              style={[styles.numeroBadgeTexto, isOrc && { color: '#856404' }]}
            >
              {isOrc ? '📝' : '📋'} #{item.id}
            </Text>
          </View>
          {isOrc && orcStatus && (
            <View
              style={[
                styles.orcStatusBadge,
                {
                  backgroundColor: orcStatus.bg,
                  borderColor: orcStatus.cor + '60',
                },
              ]}
            >
              <Text style={[styles.orcStatusTexto, { color: orcStatus.cor }]}>
                {orcStatus.txt}
              </Text>
            </View>
          )}
          {item.firebaseId && (
            <View style={styles.nuvemBadge}>
              <Text>☁️</Text>
            </View>
          )}
          {item.pendente && !item.sincronizado && (
            <View style={styles.pendenteBadge}>
              <Text style={{ fontSize: 10 }}>⏳</Text>
            </View>
          )}
          {item.editado && (
            <View style={styles.editadoBadge}>
              <Text style={styles.editadoTexto}>✏️ {item.dataEdicao}</Text>
            </View>
          )}
        </View>

        {alerta && (
          <View
            style={[
              styles.alertaPrazo,
              { backgroundColor: alerta.bg, borderColor: alerta.cor },
            ]}
          >
            <Text style={[styles.alertaPrazoTexto, { color: alerta.cor }]}>
              {alerta.texto}
            </Text>
          </View>
        )}

        <TouchableOpacity
          onPress={() => setExpandido(aberto ? null : itemKey)}
          activeOpacity={0.85}
        >
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.clienteNome} numberOfLines={1}>
                {item.cliente?.nome || 'Cliente'}
              </Text>
              <Text style={styles.dataTexto}>
                📅 {item.data} · {item.itens?.length || 0} SKU(s) ·{' '}
                {item.totalPecas || '?'} pç(s)
                {isOrc && dias > 0 ? ` · ${dias}d aberto` : ''}
              </Text>
              <Text
                style={[
                  styles.prazoTexto,
                  isEsp && { color: '#DC3545' },
                  isPix && { color: '#18A7A0' },
                ]}
              >
                {descPag}
                {!item.parcelamento?.politica && !isPix && !isEsp
                  ? ' ⚠️ Fora política'
                  : ''}
              </Text>
              {temFrete && (
                <Text style={styles.freteTexto}>
                  🚚 Frete: {formatBRL(item.frete)}
                </Text>
              )}
              {item.statusOrcamento === 'nao_comprou' &&
                item.motivoNaoCompra && (
                  <Text style={styles.motivoTexto}>
                    ❌ {item.motivoNaoCompra}
                  </Text>
                )}
              {item.observacaoGeral ? (
                <Text style={styles.obsCardTexto} numberOfLines={1}>
                  📝 {item.observacaoGeral}
                </Text>
              ) : null}
            </View>
            <View style={styles.totalWrap}>
              <Text style={[styles.totalTexto, isOrc && { color: '#C8921A' }]}>
                {formatBRL(totalExibido)}
              </Text>
              <Text style={styles.expandirTexto}>
                {aberto ? '▲ fechar' : '▼ detalhes'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {aberto && (
          <View style={styles.detalhes}>
            {item.itens?.map((i) => {
              const precoEfetivo = getPrecoEfetivoItem(i);
              return (
                <View key={i.id} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemCodigo}>{i.codigo || i.id}</Text>
                    <Text style={styles.itemNome} numberOfLines={2}>
                      {i.nome}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.itemQtd}>
                      {i.quantidade}x {formatBRL(precoEfetivo)}
                    </Text>
                    <Text style={styles.itemSubtotal}>
                      {formatBRL(precoEfetivo * i.quantidade)}
                    </Text>
                  </View>
                </View>
              );
            })}
            {temFrete && (
              <View style={styles.freteDetalheRow}>
                <Text style={styles.freteDetalheTxt}>🚚 Frete</Text>
                <Text style={styles.freteDetalheValor}>
                  {formatBRL(item.frete)}
                </Text>
              </View>
            )}
            {item.enderecoEntrega?.completo ? (
              <View style={styles.endEntregaBox}>
                <Text style={styles.endEntregaTitulo}>
                  🚚 Entrega: {item.enderecoEntrega.completo}
                </Text>
                {item.enderecoEntrega.referencia ? (
                  <Text style={styles.endEntregaSub}>
                    📌 {item.enderecoEntrega.referencia}
                  </Text>
                ) : null}
                {item.enderecoEntrega.observacoes ? (
                  <Text style={styles.endEntregaSub}>
                    📝 {item.enderecoEntrega.observacoes}
                  </Text>
                ) : null}
              </View>
            ) : null}
            <View style={styles.clienteDetalheBox}>
              <Text style={styles.clienteDetalheTexto}>
                CNPJ: {item.cliente?.cnpj || '—'} | UF:{' '}
                {item.cliente?.uf || '—'}
              </Text>
              {item.obsNaoCompra ? (
                <Text
                  style={[styles.clienteDetalheTexto, { color: '#856404' }]}
                >
                  Obs: {item.obsNaoCompra}
                </Text>
              ) : null}
            </View>
          </View>
        )}

        {isOrc &&
          (!item.statusOrcamento || item.statusOrcamento === 'aberto') && (
            <View style={styles.orcBotoesRow}>
              <TouchableOpacity
                style={styles.btnComprou}
                onPress={() => abrirConfirmarEndereco(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.btnComprouTexto}>✅ Comprou</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnNaoComprou}
                onPress={() => abrirNaoComprou(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.btnNaoComprouTexto}>❌ Não Comprou</Text>
              </TouchableOpacity>
            </View>
          )}

        <View style={styles.botoesRow}>
          <TouchableOpacity
            style={styles.btnPDF}
            onPress={() => abrirModalPDF(item)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnTexto}>📄 PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnRepetir}
            onPress={() => repetirPedido(item)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnTexto}>🔁 Repetir</Text>
          </TouchableOpacity>
          {isOrc && (
            <TouchableOpacity
              style={styles.btnEditar}
              onPress={() => abrirEditarOrcamento(item)}
              activeOpacity={0.8}
            >
              <Text style={styles.btnTexto}>✏️ Editar</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.btnExcluir}
            onPress={() => excluirPedido(item)}
            activeOpacity={0.8}
          >
            <Text style={styles.btnTexto}>🗑</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ── RENDER PRINCIPAL ──────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {carregando && (
        <View style={styles.carregandoBanner}>
          <Text style={styles.carregandoTexto}>☁️ Carregando da nuvem...</Text>
        </View>
      )}

      {/* ABAS */}
      <View style={styles.abasPrincipaisRow}>
        <TouchableOpacity
          style={[
            styles.abaPrincipal,
            abaAtiva === 'pedidos' && styles.abaPrincipalAtiva,
          ]}
          onPress={() => setAbaAtiva('pedidos')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.abaPrincipalTexto,
              abaAtiva === 'pedidos' && styles.abaPrincipalTextoAtivo,
            ]}
          >
            📋 Pedidos
          </Text>
          <View
            style={[
              styles.abaBadge,
              abaAtiva === 'pedidos' && styles.abaBadgeAtivo,
            ]}
          >
            <Text
              style={[
                styles.abaBadgeTexto,
                abaAtiva === 'pedidos' && { color: '#18A7A0' },
              ]}
            >
              {listaPedidos.length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.abaPrincipal,
            abaAtiva === 'orcamentos' && styles.abaPrincipalAtivaOrc,
          ]}
          onPress={() => setAbaAtiva('orcamentos')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.abaPrincipalTexto,
              abaAtiva === 'orcamentos' && styles.abaPrincipalTextoAtivoOrc,
            ]}
          >
            📝 Orçamentos
          </Text>
          <View
            style={[
              styles.abaBadge,
              abaAtiva === 'orcamentos' && styles.abaBadgeAtivoOrc,
              orcamentosAlerta.length > 0 && styles.abaBadgeAlerta,
            ]}
          >
            <Text
              style={[
                styles.abaBadgeTexto,
                abaAtiva === 'orcamentos' && { color: '#856404' },
                orcamentosAlerta.length > 0 && { color: '#DC3545' },
              ]}
            >
              {listaOrcamentos.length}
              {orcamentosAlerta.length > 0 ? ' 🔴' : ''}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {abaAtiva === 'orcamentos' && orcamentosAlerta.length > 0 && (
        <View style={styles.alertaBanner}>
          <Text style={styles.alertaBannerTexto}>
            🔴 {orcamentosAlerta.length} orçamento(s) precisam de
            acompanhamento!
          </Text>
        </View>
      )}

      {/* ── NOVO RESUMO MENSAL (APENAS NA ABA PEDIDOS) ── */}
      {abaAtiva === 'pedidos' && listaPedidos.length > 0 && (
        <View style={styles.resumoMensalContainer}>
          <View style={styles.resumoCard}>
            <Text style={styles.resumoTitle}>📊 FATURAMENTO</Text>
            <View style={styles.resumoRow}>
              <View style={styles.resumoItem}>
                <Text style={styles.resumoMes}>{nomeMesAtual}</Text>
                <Text style={styles.resumoValor}>{formatBRL(totalAtual)}</Text>
                <Text style={styles.resumoQtd}>{qtdAtual} pedido(s)</Text>
              </View>
              <View style={styles.resumoDivisor} />
              <View style={styles.resumoItem}>
                <Text style={styles.resumoMes}>{nomeMesAnterior}</Text>
                <Text style={styles.resumoValor}>{formatBRL(totalAnterior)}</Text>
                <Text style={styles.resumoQtd}>{qtdAnterior} pedido(s)</Text>
              </View>
            </View>
            <View style={styles.resumoVariacao}>
              <Ionicons
                name={variacaoPercentual >= 0 ? 'trending-up' : 'trending-down'}
                size={16}
                color={variacaoPercentual >= 0 ? C.success : C.error}
              />
              <Text
                style={[
                  styles.resumoVariacaoTexto,
                  { color: variacaoPercentual >= 0 ? C.success : C.error },
                ]}
              >
                {variacaoPercentual >= 0 ? '+' : ''}
                {variacaoPercentual.toFixed(1)}% em relação ao mês anterior
              </Text>
            </View>
          </View>
        </View>
      )}

      <FlatList
        data={listaAtiva}
        keyExtractor={(item) => item.firebaseId || item.id}
        contentContainerStyle={{ paddingBottom: 20, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !carregando ? (
            <View style={styles.vazioWrap}>
              <Text style={styles.vazioIcon}>
                {abaAtiva === 'pedidos' ? '📋' : '📝'}
              </Text>
              <Text style={styles.vazioTitulo}>
                {abaAtiva === 'pedidos'
                  ? 'Nenhum pedido ainda'
                  : 'Nenhum orçamento ainda'}
              </Text>
              <Text style={styles.vazioSub}>
                {abaAtiva === 'pedidos'
                  ? 'Finalize um pedido no Catálogo'
                  : 'Selecione "Orçamento" ao finalizar no Carrinho'}
              </Text>
            </View>
          ) : null
        }
        renderItem={renderCard}
      />

      {/* MODAIS (PDF, confirmar endereço, não comprou, editar orçamento) - mantidos idênticos ao original */}
      {/* MODAL PDF */}
      <Modal visible={!!modalPDF} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>
              {modalPDF?.tipo === 'orcamento'
                ? '📝 Emitir Orçamento'
                : '📄 Emitir PDF'}
            </Text>
            <Text style={styles.modalSub}>
              #{modalPDF?.id} · {modalPDF?.cliente?.nome}
              {'\n'}
              {formatBRL(getTotalPedido(modalPDF))}
              {(modalPDF?.frete || 0) > 0
                ? `  (inclui frete ${formatBRL(modalPDF.frete)})`
                : ''}
            </Text>
            <ScrollView
              style={{ maxHeight: 420 }}
              showsVerticalScrollIndicator={false}
            >
              <SeletorPagamento
                tipoPag={pdfTipoPag}
                setTipoPag={setPdfTipoPag}
                opcaoId={pdfOpcaoId}
                setOpcaoId={setPdfOpcaoId}
                pagEspecialTexto={pdfEspecialTexto}
                setPagEspecialTexto={setPdfEspecialTexto}
                total={getTotalPedido(modalPDF)}
              />
            </ScrollView>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalPDF(null)}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnGerarPDF}
                onPress={exportarPDF}
              >
                <Text style={styles.btnGerarPDFTexto}>📄 Gerar PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL CONFIRMAR ENDEREÇO */}
      <Modal visible={!!modalConfEnd} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '90%' }]}>
            <Text style={styles.modalTitulo}>
              📍 Confirmar Endereço de Entrega
            </Text>
            <Text style={styles.modalSub}>
              Orçamento #{modalConfEnd?.id} · {modalConfEnd?.cliente?.nome}
              {'\n'}
              Confirme ou edite o endereço antes de fechar como venda.
            </Text>
            <ScrollView
              style={{ maxHeight: 380 }}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.confEndLabel}>CEP</Text>
              <View style={styles.cepConfRow}>
                <TextInput
                  style={[styles.confEndInput, { flex: 1 }]}
                  placeholder="00000-000"
                  placeholderTextColor="#AAA"
                  value={confEndCep}
                  onChangeText={(t) => setConfEndCep(fmtCep(t))}
                  keyboardType="numeric"
                  maxLength={9}
                  blurOnSubmit={false}
                />
                <TouchableOpacity
                  style={[
                    styles.btnBuscarCepConf,
                    buscandoCepConf && { opacity: 0.6 },
                  ]}
                  onPress={buscarCepConf}
                  disabled={buscandoCepConf}
                >
                  {buscandoCepConf ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Text
                      style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}
                    >
                      🔍
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              <Text style={styles.confEndLabel}>Logradouro</Text>
              <TextInput
                style={styles.confEndInput}
                placeholder="Rua, Avenida..."
                placeholderTextColor="#AAA"
                value={confEndLogr}
                onChangeText={setConfEndLogr}
                blurOnSubmit={false}
              />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confEndLabel}>Número</Text>
                  <TextInput
                    style={styles.confEndInput}
                    placeholder="Nº"
                    placeholderTextColor="#AAA"
                    value={confEndNum}
                    onChangeText={setConfEndNum}
                    keyboardType="numeric"
                    blurOnSubmit={false}
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.confEndLabel}>Complemento</Text>
                  <TextInput
                    style={styles.confEndInput}
                    placeholder="Galpão, Sala..."
                    placeholderTextColor="#AAA"
                    value={confEndComp}
                    onChangeText={setConfEndComp}
                    blurOnSubmit={false}
                  />
                </View>
              </View>

              <Text style={styles.confEndLabel}>Bairro</Text>
              <TextInput
                style={styles.confEndInput}
                placeholder="Bairro"
                placeholderTextColor="#AAA"
                value={confEndBairro}
                onChangeText={setConfEndBairro}
                blurOnSubmit={false}
              />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.confEndLabel}>Cidade</Text>
                  <TextInput
                    style={styles.confEndInput}
                    placeholder="Cidade"
                    placeholderTextColor="#AAA"
                    value={confEndCidade}
                    onChangeText={setConfEndCidade}
                    blurOnSubmit={false}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confEndLabel}>UF</Text>
                  <TextInput
                    style={styles.confEndInput}
                    placeholder="UF"
                    placeholderTextColor="#AAA"
                    value={confEndUf}
                    onChangeText={(t) =>
                      setConfEndUf(t.toUpperCase().slice(0, 2))
                    }
                    maxLength={2}
                    blurOnSubmit={false}
                  />
                </View>
              </View>

              <Text style={styles.confEndLabel}>Referência</Text>
              <TextInput
                style={styles.confEndInput}
                placeholder="Ponto de referência..."
                placeholderTextColor="#AAA"
                value={confEndRef}
                onChangeText={setConfEndRef}
                blurOnSubmit={false}
              />

              <Text style={styles.confEndLabel}>Obs. de Entrega</Text>
              <TextInput
                style={[
                  styles.confEndInput,
                  { height: 70, textAlignVertical: 'top', paddingTop: 8 },
                ]}
                placeholder="Instruções para entrega..."
                placeholderTextColor="#AAA"
                value={confEndObs}
                onChangeText={setConfEndObs}
                multiline
                blurOnSubmit={false}
              />
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalConfEnd(null)}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnGerarPDF, { backgroundColor: '#28A745' }]}
                onPress={confirmarComprouComEndereco}
              >
                <Text style={styles.btnGerarPDFTexto}>✅ Confirmar Venda</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL NÃO COMPROU */}
      <Modal visible={!!modalNaoComprou} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <Text style={styles.modalTitulo}>
              ❌ Não Fechou — #{modalNaoComprou?.id}
            </Text>
            <Text style={styles.modalSub}>
              {modalNaoComprou?.cliente?.nome}
            </Text>
            <Text style={styles.motivoLabel}>Motivo: *</Text>
            <ScrollView
              style={{ maxHeight: 300 }}
              showsVerticalScrollIndicator={false}
            >
              {MOTIVOS_NAO_COMPRA.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.motivoOpcao,
                    motivoSelecionado === m && styles.motivoOpcaoAtiva,
                  ]}
                  onPress={() => setMotivoSelecionado(m)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      motivoSelecionado === m && { borderColor: '#DC3545' },
                    ]}
                  >
                    {motivoSelecionado === m && (
                      <View
                        style={[
                          styles.radioInnerTeal,
                          { backgroundColor: '#DC3545' },
                        ]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.motivoOpcaoTexto,
                      motivoSelecionado === m && {
                        color: '#DC3545',
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
              <Text style={[styles.motivoLabel, { marginTop: 12 }]}>
                Observações (opcional):
              </Text>
              <TextInput
                style={styles.obsInputModal}
                placeholder="Detalhe o motivo..."
                placeholderTextColor="#AAA"
                value={obsNaoCompra}
                onChangeText={setObsNaoCompra}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                blurOnSubmit={false}
              />
            </ScrollView>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalNaoComprou(null)}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnGerarPDF, { backgroundColor: '#DC3545' }]}
                onPress={confirmarNaoComprou}
              >
                <Text style={styles.btnGerarPDFTexto}>💾 Salvar Motivo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL EDITAR ORÇAMENTO */}
      <Modal visible={!!modalEditOrc} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '95%' }]}>
            <Text style={styles.modalTitulo}>
              ✏️ Editar Orçamento #{modalEditOrc?.id}
            </Text>
            <Text style={styles.modalSub}>{modalEditOrc?.cliente?.nome}</Text>

            <View style={styles.abasRow}>
              {['itens', 'pagamento', 'obs'].map((aba) => (
                <TouchableOpacity
                  key={aba}
                  style={[styles.aba, abaEditOrc === aba && styles.abaAtiva]}
                  onPress={() => setAbaEditOrc(aba)}
                >
                  <Text
                    style={[
                      styles.abaTexto,
                      abaEditOrc === aba && styles.abaTextoAtivo,
                    ]}
                  >
                    {aba === 'itens'
                      ? '🛒 Itens'
                      : aba === 'pagamento'
                        ? '💳 Pagto'
                        : '📝 Obs'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView
              style={{ maxHeight: 480 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {abaEditOrc === 'itens' && (
                <View>
                  <Text style={styles.editHint}>
                    Edite quantidades, remova ou adicione produtos do catálogo.
                  </Text>

                  {editItens.map((item) => {
                    const precoEfetivo = getPrecoEfetivoItem(item);
                    return (
                      <View key={item.id} style={styles.editItemCard}>
                        <View style={styles.editItemInfo}>
                          <Text style={styles.editItemCodigo}>
                            {item.codigo || item.id}
                          </Text>
                          <Text style={styles.editItemNome} numberOfLines={2}>
                            {item.nome}
                          </Text>
                          <Text style={styles.editItemPreco}>
                            {formatBRL(precoEfetivo)} / un
                          </Text>
                        </View>
                        <View style={styles.editQtdRow}>
                          <TouchableOpacity
                            style={styles.editBtnMenos}
                            onPress={() => editarQtd(item.id, -1)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.editBtnMenosTexto}>−</Text>
                          </TouchableOpacity>
                          <TextInput
                            style={styles.editQtdInput}
                            value={String(item.quantidade)}
                            onChangeText={(t) => editarQtdDigitada(item.id, t)}
                            keyboardType="number-pad"
                            maxLength={4}
                            selectTextOnFocus
                          />
                          <TouchableOpacity
                            style={styles.editBtnMais}
                            onPress={() => editarQtd(item.id, 1)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.editBtnMaisTexto}>+</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.editBtnRemover}
                            onPress={() => removerItemEdit(item.id)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.editBtnRemoverTexto}>🗑</Text>
                          </TouchableOpacity>
                          <Text style={styles.editSubtotal}>
                            {formatBRL(precoEfetivo * item.quantidade)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}

                  <View style={styles.editTotalBox}>
                    <Text style={styles.editTotalLabel}>
                      Total atual
                      {(modalEditOrc?.frete || 0) > 0
                        ? ` (+ frete ${formatBRL(modalEditOrc.frete)})`
                        : ''}
                      :
                    </Text>
                    <Text style={styles.editTotalValor}>
                      {formatBRL(editTotal + (modalEditOrc?.frete || 0))}
                    </Text>
                  </View>

                  <View style={styles.catalogoBuscaWrap}>
                    <Text style={styles.catalogoBuscaTitulo}>
                      🔍 Adicionar produto do catálogo:
                    </Text>
                    {loadingCatalogo ? (
                      <ActivityIndicator color="#18A7A0" />
                    ) : catalogoProd.length === 0 ? (
                      <Text style={styles.catalogoVazioTexto}>
                        ℹ️ Catálogo não disponível. Abra o Catálogo e volte aqui
                        para carregar os produtos.
                      </Text>
                    ) : (
                      <>
                        <View style={styles.catalogoBuscaHeader}>
                          <TextInput
                            style={[styles.catalogoBuscaInput, { flex: 1 }]}
                            placeholder="Digite nome ou código do produto..."
                            placeholderTextColor="#AAA"
                            value={buscaCatalogo}
                            onChangeText={setBuscaCatalogo}
                            blurOnSubmit={false}
                          />
                          <TouchableOpacity
                            style={styles.btnAbrirCatalogo}
                            onPress={() => {
                              navigation.navigate('Catalogo', {
                                modo: 'selecao',
                                onSelectProduct: (produto) => {
                                  if (
                                    produto.quantidade &&
                                    produto.quantidade > 0
                                  ) {
                                    for (let i = 0; i < produto.quantidade; i++)
                                      adicionarProdutoEdit(produto);
                                  } else {
                                    adicionarProdutoEdit(produto);
                                  }
                                  setBuscaCatalogo('');
                                },
                              });
                            }}
                          >
                            <Ionicons
                              name="grid-outline"
                              size={20}
                              color="#FFF"
                            />
                            <Text style={styles.btnAbrirCatalogoTexto}>
                              Catálogo
                            </Text>
                          </TouchableOpacity>
                        </View>
                        {buscaCatalogo.length > 0 && (
                          <View style={styles.catalogoResultados}>
                            {produtosFiltrados.length === 0 ? (
                              <Text style={styles.catalogoSemResult}>
                                Nenhum produto encontrado
                              </Text>
                            ) : (
                              produtosFiltrados.slice(0, 8).map((p) => {
                                const jaAdicionado = editItens.find(
                                  (i) => i.id === p.id,
                                );
                                return (
                                  <TouchableOpacity
                                    key={p.id}
                                    style={[
                                      styles.catalogoItem,
                                      jaAdicionado &&
                                        styles.catalogoItemAdicionado,
                                    ]}
                                    onPress={() => {
                                      adicionarProdutoEdit(p);
                                      setBuscaCatalogo('');
                                    }}
                                    activeOpacity={0.8}
                                  >
                                    <View style={{ flex: 1 }}>
                                      <Text style={styles.catalogoItemCodigo}>
                                        {p.codigo}
                                      </Text>
                                      <Text
                                        style={styles.catalogoItemNome}
                                        numberOfLines={1}
                                      >
                                        {p.nome}
                                      </Text>
                                    </View>
                                    <View
                                      style={{ alignItems: 'flex-end', gap: 3 }}
                                    >
                                      <Text style={styles.catalogoItemPreco}>
                                        {formatBRL(p.preco)}
                                      </Text>
                                      <View
                                        style={[
                                          styles.btnAdicionarProd,
                                          jaAdicionado && {
                                            backgroundColor: '#28A745',
                                          },
                                        ]}
                                      >
                                        <Text
                                          style={styles.btnAdicionarProdTexto}
                                        >
                                          {jaAdicionado ? '✓ +1' : '+ Add'}
                                        </Text>
                                      </View>
                                    </View>
                                  </TouchableOpacity>
                                );
                              })
                            )}
                          </View>
                        )}
                      </>
                    )}
                  </View>
                </View>
              )}

              {abaEditOrc === 'pagamento' && (
                <SeletorPagamento
                  tipoPag={editTipoPag}
                  setTipoPag={setEditTipoPag}
                  opcaoId={editOpcaoId}
                  setOpcaoId={setEditOpcaoId}
                  pagEspecialTexto={editEspecialTexto}
                  setPagEspecialTexto={setEditEspecialTexto}
                  total={editTotal + (modalEditOrc?.frete || 0)}
                />
              )}

              {abaEditOrc === 'obs' && (
                <View>
                  <Text style={styles.editHint}>
                    Campo livre — aparece no PDF do orçamento.
                  </Text>
                  <TextInput
                    style={styles.obsEditInput}
                    placeholder="Anotações gerais sobre este orçamento..."
                    placeholderTextColor="#AAA"
                    value={editObs}
                    onChangeText={setEditObs}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                    blurOnSubmit={false}
                  />
                </View>
              )}
            </ScrollView>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.btnCancelar}
                onPress={() => setModalEditOrc(null)}
              >
                <Text style={styles.btnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnGerarPDF}
                onPress={salvarEdicaoOrcamento}
              >
                <Text style={styles.btnGerarPDFTexto}>💾 Salvar Orçamento</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA', paddingHorizontal: 12 },
  carregandoBanner: {
    backgroundColor: '#E8F8F7',
    borderRadius: 10,
    padding: 10,
    marginVertical: 8,
    alignItems: 'center',
  },
  carregandoTexto: { fontSize: 13, color: '#18A7A0', fontWeight: '600' },

  abasPrincipaisRow: { flexDirection: 'row', gap: 10, marginVertical: 10 },
  abaPrincipal: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: '#E6E6E6',
    elevation: 2,
  },
  abaPrincipalAtiva: { borderColor: '#18A7A0', backgroundColor: '#E8F8F7' },
  abaPrincipalAtivaOrc: { borderColor: '#E8B432', backgroundColor: '#FFF8E1' },
  abaPrincipalTexto: { fontSize: 14, fontWeight: '700', color: '#6C757D' },
  abaPrincipalTextoAtivo: { color: '#18A7A0' },
  abaPrincipalTextoAtivoOrc: { color: '#856404' },
  abaBadge: {
    backgroundColor: '#E6E6E6',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 26,
    alignItems: 'center',
  },
  abaBadgeAtivo: { backgroundColor: '#18A7A030' },
  abaBadgeAtivoOrc: { backgroundColor: '#E8B43230' },
  abaBadgeAlerta: { backgroundColor: '#FFF0F0' },
  abaBadgeTexto: { fontSize: 11, fontWeight: '800', color: '#6C757D' },

  alertaBanner: {
    backgroundColor: '#FFF0F0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#DC3545',
  },
  alertaBannerTexto: { fontSize: 13, fontWeight: '700', color: '#DC3545' },

  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    overflow: 'hidden',
  },
  cardOrcamento: { borderColor: '#E8B43280' },
  cardTopBar: { height: 3, width: '100%' },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 10,
    paddingBottom: 4,
    flexWrap: 'wrap',
  },
  numeroBadge: {
    backgroundColor: '#E8F8F7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#18A7A0',
  },
  numeroBadgeOrc: { backgroundColor: '#FFF8E1', borderColor: '#E8B432' },
  numeroBadgeTexto: { fontSize: 11, fontWeight: '800', color: '#18A7A0' },
  orcStatusBadge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  orcStatusTexto: { fontSize: 10, fontWeight: '700' },
  nuvemBadge: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pendenteBadge: {
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  editadoBadge: {
    backgroundColor: '#FFF3CD',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#FFA000',
  },
  editadoTexto: { fontSize: 10, color: '#856404', fontWeight: '600' },

  alertaPrazo: {
    marginHorizontal: 10,
    marginBottom: 6,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
  },
  alertaPrazoTexto: { fontSize: 12, fontWeight: '700' },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  clienteNome: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3A3F44',
    marginBottom: 3,
  },
  dataTexto: { fontSize: 12, color: '#888', marginBottom: 2 },
  prazoTexto: { fontSize: 12, color: '#18A7A0', fontWeight: '600' },
  freteTexto: {
    fontSize: 11,
    color: '#1976D2',
    fontWeight: '600',
    marginTop: 1,
  },
  motivoTexto: {
    fontSize: 11,
    color: '#DC3545',
    fontWeight: '600',
    marginTop: 2,
  },
  obsCardTexto: {
    fontSize: 11,
    color: '#6C757D',
    fontStyle: 'italic',
    marginTop: 2,
  },
  totalWrap: { alignItems: 'flex-end', gap: 2 },
  totalTexto: { fontSize: 16, fontWeight: '800', color: '#18A7A0' },
  expandirTexto: { fontSize: 10, color: '#AAA' },

  detalhes: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 10,
    marginBottom: 8,
    marginHorizontal: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F8F8',
  },
  itemCodigo: { fontSize: 10, color: '#18A7A0', fontWeight: '700' },
  itemNome: { fontSize: 12, color: '#3A3F44' },
  itemQtd: { fontSize: 11, color: '#888' },
  itemSubtotal: { fontSize: 13, fontWeight: '700', color: '#3A3F44' },
  freteDetalheRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  freteDetalheTxt: { fontSize: 12, color: '#1976D2', fontStyle: 'italic' },
  freteDetalheValor: { fontSize: 12, fontWeight: '700', color: '#1976D2' },
  endEntregaBox: {
    backgroundColor: '#F0FFF4',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#28A74560',
  },
  endEntregaTitulo: { fontSize: 12, color: '#155724', fontWeight: '600' },
  endEntregaSub: { fontSize: 11, color: '#155724', marginTop: 2 },
  clienteDetalheBox: {
    backgroundColor: '#F8FFFE',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  clienteDetalheTexto: { fontSize: 11, color: '#555', marginBottom: 2 },

  orcBotoesRow: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 12,
    marginBottom: 8,
  },
  btnComprou: {
    flex: 1,
    backgroundColor: '#D4EDDA',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#28A74560',
  },
  btnComprouTexto: { color: '#28A745', fontWeight: '800', fontSize: 13 },
  btnNaoComprou: {
    flex: 1,
    backgroundColor: '#FFF0F0',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DC354560',
  },
  btnNaoComprouTexto: { color: '#DC3545', fontWeight: '800', fontSize: 13 },

  botoesRow: {
    flexDirection: 'row',
    gap: 5,
    marginHorizontal: 12,
    marginBottom: 12,
  },
  btnPDF: {
    flex: 1.2,
    backgroundColor: '#18A7A0',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnRepetir: {
    flex: 1.2,
    backgroundColor: '#1976D2',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnEditar: {
    flex: 1.2,
    backgroundColor: '#3A3F44',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnExcluir: {
    flex: 0.6,
    backgroundColor: '#DC3545',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnTexto: { color: '#FFF', fontWeight: '700', fontSize: 11 },

  vazioWrap: {
    alignItems: 'center',
    marginTop: 80,
    gap: 10,
    paddingHorizontal: 30,
  },
  vazioIcon: { fontSize: 52 },
  vazioTitulo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3A3F44',
    textAlign: 'center',
  },
  vazioSub: { fontSize: 13, color: '#AAA', textAlign: 'center' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '90%',
  },
  modalTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: '#3A3F44',
    marginBottom: 4,
  },
  modalSub: { fontSize: 12, color: '#888', marginBottom: 14, lineHeight: 18 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btnCancelar: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CCC',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnCancelarTexto: { color: '#666', fontWeight: '600', fontSize: 14 },
  btnGerarPDF: {
    flex: 2,
    backgroundColor: '#18A7A0',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnGerarPDFTexto: { color: '#FFF', fontWeight: '800', fontSize: 15 },

  confEndLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3A3F44',
    marginBottom: 5,
    marginTop: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  confEndInput: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#3A3F44',
    marginBottom: 0,
  },
  cepConfRow: { flexDirection: 'row', gap: 8 },
  btnBuscarCepConf: {
    backgroundColor: '#18A7A0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  motivoLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A3F44',
    marginBottom: 8,
    marginTop: 4,
  },
  motivoOpcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
  },
  motivoOpcaoAtiva: { borderColor: '#DC3545', backgroundColor: '#FFF0F0' },
  motivoOpcaoTexto: { fontSize: 13, color: '#555', flex: 1 },
  obsInputModal: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    padding: 12,
    fontSize: 14,
    color: '#3A3F44',
    minHeight: 70,
    marginBottom: 8,
  },

  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CCC',
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleAtivoTeal: { borderColor: '#18A7A0' },
  radioCircleAtivoFora: { borderColor: '#FFA000' },
  radioInnerTeal: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#18A7A0',
  },
  radioInnerFora: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFA000',
  },

  pixCard: {
    borderWidth: 2,
    borderColor: '#E6E6E6',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  pixCardAtivo: { borderColor: '#18A7A0', backgroundColor: '#F0FBFA' },
  pixRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pixIcone: { fontSize: 26 },
  pixTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: '#3A3F44',
    marginBottom: 2,
  },
  pixSub: { fontSize: 12, color: '#6C757D' },
  pixSelecionadoBox: {
    marginTop: 10,
    backgroundColor: '#E8F8F7',
    borderRadius: 8,
    padding: 8,
  },
  pixSelecionadoTexto: { fontSize: 13, fontWeight: '600', color: '#18A7A0' },
  parcelaTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3A3F44',
    marginBottom: 4,
  },
  grupoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#888',
    marginVertical: 8,
    textAlign: 'center',
  },
  modalOpcao: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
  },
  modalOpcaoAtiva: { borderColor: '#18A7A0', backgroundColor: '#F0FBFA' },
  modalOpcaoForaPolitica: {
    borderColor: '#FFE0A0',
    backgroundColor: '#FFFBF0',
  },
  modalOpcaoForaAtiva: { borderColor: '#FFA000', backgroundColor: '#FFF8E1' },
  modalOpcaoEspecial: { borderColor: '#F5C6CB', backgroundColor: '#FFF5F5' },
  modalOpcaoEspecialAtiva: {
    borderColor: '#DC3545',
    backgroundColor: '#FFF0F0',
  },
  modalOpcaoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  modalOpcaoTexto: { fontSize: 13, color: '#555', flex: 1 },
  aprovBadge: {
    backgroundColor: '#FFA000',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  aprovBadgeTexto: { fontSize: 9, color: '#FFF', fontWeight: '800' },
  vencsPreview: { marginTop: 8, paddingLeft: 26 },
  vencTexto: { fontSize: 12, color: '#555', marginBottom: 3 },
  especialInput: {
    marginTop: 10,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#F5C6CB',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#3A3F44',
    minHeight: 70,
    textAlignVertical: 'top',
  },
  especialNota: {
    fontSize: 11,
    color: '#DC3545',
    marginTop: 6,
    fontStyle: 'italic',
  },

  abasRow: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    marginBottom: 14,
    padding: 4,
  },
  aba: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  abaAtiva: { backgroundColor: '#18A7A0' },
  abaTexto: { fontSize: 13, fontWeight: '600', color: '#888' },
  abaTextoAtivo: { color: '#FFF', fontWeight: '700' },
  editHint: {
    fontSize: 12,
    color: '#888',
    marginBottom: 10,
    fontStyle: 'italic',
  },

  editItemCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E6E6E6',
  },
  editItemInfo: { marginBottom: 10 },
  editItemCodigo: {
    fontSize: 10,
    color: '#18A7A0',
    fontWeight: '800',
    marginBottom: 2,
  },
  editItemNome: {
    fontSize: 13,
    color: '#3A3F44',
    fontWeight: '600',
    marginBottom: 2,
  },
  editItemPreco: { fontSize: 12, color: '#6C757D' },
  editQtdRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editBtnMenos: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#E6E6E6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtnMenosTexto: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3A3F44',
    lineHeight: 26,
  },
  editQtdInput: {
    width: 56,
    height: 40,
    borderWidth: 2,
    borderColor: '#18A7A0',
    borderRadius: 10,
    fontSize: 18,
    fontWeight: '800',
    color: '#3A3F44',
    backgroundColor: '#FFF',
    textAlign: 'center',
    paddingVertical: 0,
  },
  editBtnMais: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#18A7A0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtnMaisTexto: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFF',
    lineHeight: 26,
  },
  editBtnRemover: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFF0F0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DC354560',
  },
  editBtnRemoverTexto: { fontSize: 16 },
  editSubtotal: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '800',
    color: '#18A7A0',
  },
  editTotalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#E8F8F7',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    marginBottom: 16,
  },
  editTotalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3A3F44',
    flex: 1,
    flexWrap: 'wrap',
  },
  editTotalValor: { fontSize: 20, fontWeight: '800', color: '#18A7A0' },

  catalogoBuscaWrap: {
    backgroundColor: '#F8F9FA',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E6E6E6',
  },
  catalogoBuscaTitulo: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3A3F44',
    marginBottom: 10,
  },
  catalogoVazioTexto: {
    fontSize: 12,
    color: '#6C757D',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  catalogoBuscaHeader: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  btnAbrirCatalogo: {
    backgroundColor: '#18A7A0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnAbrirCatalogoTexto: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  catalogoBuscaInput: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#18A7A0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#3A3F44',
    marginBottom: 8,
  },
  catalogoResultados: { gap: 6 },
  catalogoSemResult: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    padding: 10,
  },
  catalogoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E6E6E6',
  },
  catalogoItemAdicionado: {
    borderColor: '#28A745',
    backgroundColor: '#F0FFF4',
  },
  catalogoItemCodigo: { fontSize: 10, color: '#18A7A0', fontWeight: '700' },
  catalogoItemNome: { fontSize: 12, color: '#3A3F44' },
  catalogoItemPreco: { fontSize: 12, fontWeight: '700', color: '#3A3F44' },
  btnAdicionarProd: {
    backgroundColor: '#18A7A0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  btnAdicionarProdTexto: { color: '#FFF', fontSize: 11, fontWeight: '800' },

  obsEditInput: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#3A3F44',
    minHeight: 120,
    textAlignVertical: 'top',
  },

  // ── NOVOS ESTILOS PARA RESUMO MENSAL ──
  resumoMensalContainer: {
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  resumoCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 1,
    borderColor: '#E6E6E6',
  },
  resumoTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#18A7A0',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E6E6E6',
    paddingBottom: 6,
  },
  resumoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resumoItem: {
    flex: 1,
    alignItems: 'center',
  },
  resumoMes: {
    fontSize: 12,
    color: '#6C757D',
    fontWeight: '600',
    marginBottom: 4,
  },
  resumoValor: {
    fontSize: 18,
    fontWeight: '800',
    color: '#18A7A0',
    marginBottom: 2,
  },
  resumoQtd: {
    fontSize: 11,
    color: '#6C757D',
  },
  resumoDivisor: {
    width: 1,
    height: 40,
    backgroundColor: '#E6E6E6',
    marginHorizontal: 10,
  },
  resumoVariacao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E6E6E6',
    gap: 6,
  },
  resumoVariacaoTexto: {
    fontSize: 12,
    fontWeight: '600',
  },
});