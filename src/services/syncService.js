import AsyncStorage from '@react-native-async-storage/async-storage';
import { salvarPedido } from './pedidoService';
import { salvarClienteFirebase, buscarClientes } from './clienteService';

const KEY_PEDIDOS_PENDENTES = 'pedidos_pendentes';
const KEY_CLIENTES_PENDENTES = 'clientes_pendentes';
const KEY_CLIENTES_CACHE = 'clientes_cache'; // ← cache offline
const KEY_ULTIMA_SYNC = 'ultima_sincronizacao';

// ─── CACHE DE CLIENTES (offline) ─────────────────────────────────────────────

export async function cachearClientesLocalmente(clientes) {
  try {
    await AsyncStorage.setItem(KEY_CLIENTES_CACHE, JSON.stringify(clientes));
  } catch (e) {
    console.error('Erro ao cachear clientes:', e);
  }
}

export async function getClientesCache() {
  try {
    const salvo = await AsyncStorage.getItem(KEY_CLIENTES_CACHE);
    return salvo ? JSON.parse(salvo) : [];
  } catch {
    return [];
  }
}

export async function getClientesOffline() {
  try {
    // Tenta buscar da nuvem e atualiza o cache
    const lista = await buscarClientes();
    if (lista.length > 0) {
      await cachearClientesLocalmente(lista);
      return lista;
    }
    // Fallback: retorna cache local
    return await getClientesCache();
  } catch {
    // Sem internet: retorna cache local
    return await getClientesCache();
  }
}

export async function salvarClienteNoCache(cliente) {
  try {
    const cache = await getClientesCache();
    const idx = cache.findIndex((c) => c.cnpj === cliente.cnpj);
    if (idx >= 0) cache[idx] = { ...cache[idx], ...cliente };
    else cache.unshift(cliente); // adiciona no início
    await AsyncStorage.setItem(KEY_CLIENTES_CACHE, JSON.stringify(cache));
  } catch (e) {
    console.error('Erro ao salvar cliente no cache:', e);
  }
}

// ─── PEDIDOS ──────────────────────────────────────────────────────────────────

export async function salvarPedidoLocal(pedido) {
  try {
    const salvos = await AsyncStorage.getItem('pedidos');
    const pedidos = salvos ? JSON.parse(salvos) : [];
    const jaExiste = pedidos.findIndex((p) => p.id === pedido.id);
    if (jaExiste >= 0) pedidos[jaExiste] = { ...pedido, pendente: true };
    else pedidos.push({ ...pedido, pendente: true });
    await AsyncStorage.setItem('pedidos', JSON.stringify(pedidos));

    const fila = await getPedidosPendentes();
    const jaFila = fila.findIndex((p) => p.id === pedido.id);
    if (jaFila >= 0) fila[jaFila] = { ...pedido, pendente: true };
    else fila.push({ ...pedido, pendente: true });
    await AsyncStorage.setItem(KEY_PEDIDOS_PENDENTES, JSON.stringify(fila));

    return true;
  } catch (e) {
    console.error('Erro ao salvar pedido local:', e);
    return false;
  }
}

export async function getPedidosPendentes() {
  try {
    const salvo = await AsyncStorage.getItem(KEY_PEDIDOS_PENDENTES);
    return salvo ? JSON.parse(salvo) : [];
  } catch {
    return [];
  }
}

export async function marcarPedidoTransmitido(pedidoId) {
  try {
    const fila = await getPedidosPendentes();
    const novaFila = fila.filter((p) => p.id !== pedidoId);
    await AsyncStorage.setItem(KEY_PEDIDOS_PENDENTES, JSON.stringify(novaFila));

    const salvos = await AsyncStorage.getItem('pedidos');
    const pedidos = salvos ? JSON.parse(salvos) : [];
    const atualizados = pedidos.map((p) =>
      p.id === pedidoId ? { ...p, pendente: false, sincronizado: true } : p,
    );
    await AsyncStorage.setItem('pedidos', JSON.stringify(atualizados));
  } catch (e) {
    console.error('Erro ao marcar pedido transmitido:', e);
  }
}

// ─── CLIENTES ─────────────────────────────────────────────────────────────────

export async function salvarClienteLocal(cliente) {
  try {
    await AsyncStorage.setItem('clienteAtual', JSON.stringify(cliente));

    // Salva no cache offline também
    await salvarClienteNoCache(cliente);

    const fila = await getClientesPendentes();
    const jaFila = fila.findIndex((c) => c.cnpj === cliente.cnpj);
    if (jaFila >= 0) fila[jaFila] = { ...cliente, pendente: true };
    else fila.push({ ...cliente, pendente: true });
    await AsyncStorage.setItem(KEY_CLIENTES_PENDENTES, JSON.stringify(fila));

    return true;
  } catch (e) {
    console.error('Erro ao salvar cliente local:', e);
    return false;
  }
}

export async function getClientesPendentes() {
  try {
    const salvo = await AsyncStorage.getItem(KEY_CLIENTES_PENDENTES);
    return salvo ? JSON.parse(salvo) : [];
  } catch {
    return [];
  }
}

export async function marcarClienteTransmitido(cnpj) {
  try {
    const fila = await getClientesPendentes();
    const novaFila = fila.filter((c) => c.cnpj !== cnpj);
    await AsyncStorage.setItem(
      KEY_CLIENTES_PENDENTES,
      JSON.stringify(novaFila),
    );
  } catch (e) {
    console.error('Erro ao marcar cliente transmitido:', e);
  }
}

// ─── TRANSMISSÃO PRINCIPAL ────────────────────────────────────────────────────

export async function transmitirTudo(onProgresso) {
  const resultado = {
    pedidosOk: 0,
    pedidosErro: 0,
    clientesOk: 0,
    clientesErro: 0,
    erros: [],
  };

  const pedidos = await getPedidosPendentes();
  const clientes = await getClientesPendentes();
  const total = pedidos.length + clientes.length;

  if (total === 0) return resultado;

  let progresso = 0;

  for (const pedido of pedidos) {
    try {
      await salvarPedido(pedido);
      await marcarPedidoTransmitido(pedido.id);
      resultado.pedidosOk++;
    } catch (e) {
      resultado.pedidosErro++;
      resultado.erros.push(`Pedido #${pedido.id}: ${e.message}`);
    }
    progresso++;
    onProgresso && onProgresso(progresso, total);
  }

  for (const cliente of clientes) {
    try {
      await salvarClienteFirebase(cliente);
      await marcarClienteTransmitido(cliente.cnpj);
      resultado.clientesOk++;
    } catch (e) {
      resultado.clientesErro++;
      resultado.erros.push(`Cliente ${cliente.nome}: ${e.message}`);
    }
    progresso++;
    onProgresso && onProgresso(progresso, total);
  }

  const agora = new Date().toLocaleString('pt-BR');
  await AsyncStorage.setItem(KEY_ULTIMA_SYNC, agora);

  return resultado;
}

export async function getUltimaSincronizacao() {
  try {
    return await AsyncStorage.getItem(KEY_ULTIMA_SYNC);
  } catch {
    return null;
  }
}

export async function getTotalPendentes() {
  const pedidos = await getPedidosPendentes();
  const clientes = await getClientesPendentes();
  return {
    pedidos: pedidos.length,
    clientes: clientes.length,
    total: pedidos.length + clientes.length,
  };
}
