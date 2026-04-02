import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [clienteAtual, setClienteAtual] = useState(null);
  const [carrinho, setCarrinho] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidos, setPedidos] = useState([]);

  // Carregar dados salvos ao iniciar
  useEffect(() => {
    const loadData = async () => {
      const storedClientes = await AsyncStorage.getItem('clientes');
      const storedPedidos = await AsyncStorage.getItem('pedidos');
      const storedCliente = await AsyncStorage.getItem('clienteAtual');
      if (storedClientes) setClientes(JSON.parse(storedClientes));
      if (storedPedidos) setPedidos(JSON.parse(storedPedidos));
      if (storedCliente) setClienteAtual(JSON.parse(storedCliente));
    };
    loadData();
  }, []);

  // Salvar clientes sempre que mudar
  useEffect(() => {
    AsyncStorage.setItem('clientes', JSON.stringify(clientes));
  }, [clientes]);

  // Salvar pedidos
  useEffect(() => {
    AsyncStorage.setItem('pedidos', JSON.stringify(pedidos));
  }, [pedidos]);

  // Salvar cliente atual
  useEffect(() => {
    AsyncStorage.setItem('clienteAtual', JSON.stringify(clienteAtual));
  }, [clienteAtual]);

  const adicionarCliente = (cliente) => {
    cliente.id = Date.now().toString();
    setClientes([...clientes, cliente]);
  };

  const atualizarCliente = (id, novosDados) => {
    setClientes(
      clientes.map((c) => (c.id === id ? { ...c, ...novosDados } : c)),
    );
  };

  const removerCliente = (id) => {
    setClientes(clientes.filter((c) => c.id !== id));
    if (clienteAtual?.id === id) setClienteAtual(null);
  };

  const adicionarAoCarrinho = (produto) => {
    const existente = carrinho.find((item) => item.codigo === produto.codigo);
    if (existente) {
      setCarrinho(
        carrinho.map((item) =>
          item.codigo === produto.codigo
            ? { ...item, quantidade: item.quantidade + 1 }
            : item,
        ),
      );
    } else {
      setCarrinho([...carrinho, { ...produto, quantidade: 1 }]);
    }
  };

  const alterarQuantidade = (codigo, delta) => {
    setCarrinho(
      carrinho
        .map((item) =>
          item.codigo === codigo
            ? { ...item, quantidade: Math.max(0, item.quantidade + delta) }
            : item,
        )
        .filter((item) => item.quantidade > 0),
    );
  };

  const limparCarrinho = () => setCarrinho([]);

  const salvarPedido = (status = 'ORÇAMENTO') => {
    if (!clienteAtual) return null;
    const pedido = {
      id: Date.now().toString(),
      cliente: clienteAtual,
      itens: carrinho,
      data: new Date().toLocaleDateString('pt-BR'),
      total: carrinho.reduce(
        (acc, item) => acc + item.preco * item.quantidade,
        0,
      ),
      status,
    };
    setPedidos([...pedidos, pedido]);
    return pedido;
  };

  const converterPedido = (id) => {
    setPedidos(
      pedidos.map((p) => (p.id === id ? { ...p, status: 'PEDIDO' } : p)),
    );
  };

  const carregarPedido = (pedido) => {
    setClienteAtual(pedido.cliente);
    setCarrinho(pedido.itens);
  };

  return (
    <AppContext.Provider
      value={{
        clienteAtual,
        setClienteAtual,
        clientes,
        adicionarCliente,
        atualizarCliente,
        removerCliente,
        carrinho,
        adicionarAoCarrinho,
        alterarQuantidade,
        limparCarrinho,
        pedidos,
        salvarPedido,
        converterPedido,
        carregarPedido,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
