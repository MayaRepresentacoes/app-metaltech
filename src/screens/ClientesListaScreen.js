import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { buscarClientes } from '../services/clienteService';
import { Ionicons } from '@expo/vector-icons';

const C = {
  primary: '#18A7A0',
  secondary: '#3A3F44',
  white: '#FFFFFF',
  gray: '#6C757D',
  bg: '#F8F9FA',
  border: '#E6E6E6',
};

export default function ClientesListaScreen({
  visible,
  onSelecionar,
  onFechar,
}) {
  const [clientes, setClientes] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (visible) carregar();
  }, [visible]);

  const carregar = async () => {
    setCarregando(true);
    setBusca('');
    try {
      const lista = await buscarClientes();
      setClientes(lista);
    } catch {
      setClientes([]);
    } finally {
      setCarregando(false);
    }
  };

  const filtrados = clientes.filter((c) => {
    const termo = busca.toLowerCase();
    return (
      c.nome?.toLowerCase().includes(termo) ||
      c.cnpj?.includes(termo) ||
      c.cidade?.toLowerCase().includes(termo)
    );
  });

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.box}>
          {/* HEADER */}
          <View style={styles.header}>
            <Text style={styles.titulo}>👥 Selecionar Cliente</Text>
            <TouchableOpacity onPress={onFechar} style={styles.btnFechar}>
              <Ionicons name="close" size={24} color={C.secondary} />
            </TouchableOpacity>
          </View>

          {/* BUSCA */}
          <View style={styles.buscaWrap}>
            <Ionicons
              name="search"
              size={18}
              color={C.gray}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.buscaInput}
              placeholder="Buscar por nome, CNPJ ou cidade..."
              placeholderTextColor={C.gray}
              value={busca}
              onChangeText={setBusca}
              autoFocus
            />
            {busca.length > 0 && (
              <TouchableOpacity onPress={() => setBusca('')}>
                <Ionicons name="close-circle" size={18} color={C.gray} />
              </TouchableOpacity>
            )}
          </View>

          {carregando ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={C.primary} />
              <Text style={styles.loadingTexto}>
                Buscando clientes na nuvem...
              </Text>
            </View>
          ) : (
            <FlatList
              data={filtrados}
              keyExtractor={(item) => item.firebaseId || item.cnpj}
              style={{ maxHeight: 420 }}
              ListEmptyComponent={
                <View style={styles.vazioWrap}>
                  <Ionicons name="people-outline" size={44} color={C.border} />
                  <Text style={styles.vazioTexto}>
                    {busca
                      ? 'Nenhum cliente encontrado'
                      : 'Nenhum cliente cadastrado'}
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.clienteCard}
                  onPress={() => onSelecionar(item)}
                  activeOpacity={0.8}
                >
                  <View style={styles.clienteInfo}>
                    <Text style={styles.clienteNome} numberOfLines={1}>
                      {item.nome}
                    </Text>
                    <Text style={styles.clienteCnpj}>
                      {item.cnpj}
                      {item.cidade
                        ? ` · ${item.cidade}/${item.ufEntrega || item.uf || ''}`
                        : ''}
                    </Text>
                    {item.telefone ? (
                      <Text style={styles.clienteTel}>📞 {item.telefone}</Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={C.primary}
                  />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.separador} />}
            />
          )}

          <Text style={styles.totalTexto}>
            {filtrados.length} cliente(s) encontrado(s)
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  box: {
    backgroundColor: C.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titulo: { fontSize: 17, fontWeight: '800', color: C.secondary },
  btnFechar: { padding: 4 },
  buscaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  buscaInput: { flex: 1, fontSize: 15, color: C.secondary },
  loadingWrap: { alignItems: 'center', padding: 40, gap: 12 },
  loadingTexto: { color: C.gray, fontSize: 14 },
  vazioWrap: { alignItems: 'center', padding: 40, gap: 10 },
  vazioTexto: { color: C.gray, fontSize: 14 },
  clienteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  clienteInfo: { flex: 1 },
  clienteNome: {
    fontSize: 15,
    fontWeight: '700',
    color: C.secondary,
    marginBottom: 2,
  },
  clienteCnpj: { fontSize: 12, color: C.gray },
  clienteTel: { fontSize: 11, color: C.primary, marginTop: 2 },
  separador: { height: 1, backgroundColor: C.border, marginHorizontal: 4 },
  totalTexto: {
    textAlign: 'center',
    fontSize: 11,
    color: C.gray,
    marginTop: 10,
  },
});
