import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_META = 'meta_mensal';
const KEY_VENDAS = 'historico_vendas';

export async function getMeta() {
  try {
    const salvo = await AsyncStorage.getItem(KEY_META);
    return salvo ? parseFloat(salvo) : 10000;
  } catch {
    return 10000;
  }
}

export async function setMeta(valor) {
  await AsyncStorage.setItem(KEY_META, String(valor));
}

export async function getHistoricoVendas() {
  try {
    const salvo = await AsyncStorage.getItem(KEY_VENDAS);
    return salvo ? JSON.parse(salvo) : [];
  } catch {
    return [];
  }
}

export async function registrarVenda(pedido) {
  try {
    const historico = await getHistoricoVendas();
    historico.push({
      id: pedido.id,
      total: pedido.total,
      cliente: pedido.cliente?.nome,
      data: pedido.data,
      mes: new Date().getMonth(),
      ano: new Date().getFullYear(),
    });
    await AsyncStorage.setItem(KEY_VENDAS, JSON.stringify(historico));
  } catch (e) {
    console.warn('Erro ao registrar venda:', e);
  }
}
