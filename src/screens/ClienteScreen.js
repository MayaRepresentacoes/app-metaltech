import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  FlatList,
  Modal,
  Linking,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {
  salvarClienteLocal,
  getClientesOffline,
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
  warning: '#FFA000',
  gold: '#E8B432',
};

const TIPOS = [
  { id: 'loja', label: 'Loja', icon: 'storefront-outline' },
  { id: 'obra', label: 'Obra', icon: 'construct-outline' },
  { id: 'distribuidor', label: 'Distribuidor', icon: 'business-outline' },
];

const STATUS_OPTS = [
  { id: 'ativo', label: 'Ativo', cor: '#28A745' },
  { id: 'inativo', label: 'Parado', cor: '#DC3545' },
  { id: 'potencial', label: 'Potencial', cor: '#E8B432' },
];

const CIDADES_DF_GO = [
  'Asa Norte',
  'Asa Sul',
  'Plano Piloto',
  'Taguatinga',
  'Ceilândia',
  'Samambaia',
  'Gama',
  'Guará',
  'Águas Claras',
  'Sobradinho',
  'Planaltina',
  'Recanto das Emas',
  'Santa Maria',
  'São Sebastião',
  'Vicente Pires',
  'Sudoeste',
  'Lago Norte',
  'Lago Sul',
  'Park Way',
  'Riacho Fundo',
  'Núcleo Bandeirante',
  'Brazlândia',
  'Itapoã',
  'Sol Nascente',
  'Luziânia',
  'Valparaíso',
  'Novo Gama',
  'Cidade Ocidental',
  'Formosa',
  'Planaltina-GO',
  'Águas Lindas',
  'Sto. Antônio do Descoberto',
  'Anápolis',
  'Goiânia',
  'Aparecida de Goiânia',
  'Trindade-GO',
  'Senador Canedo',
  'Outras',
];

// ─── CAMPO (fora do componente — evita fechar teclado) ────────────────────────
const Campo = ({
  icon,
  label,
  value,
  onChange,
  keyboardType = 'default',
  placeholder,
  obrigatorio = false,
  autoCapitalize = 'none',
  multiline = false,
}) => (
  <View style={styles.campoWrap}>
    <Text style={styles.campoLabel}>
      {label}
      {obrigatorio && <Text style={{ color: C.error }}> *</Text>}
    </Text>
    <View
      style={[
        styles.inputWrap,
        multiline && { alignItems: 'flex-start', paddingVertical: 8 },
      ]}
    >
      <Ionicons
        name={icon}
        size={18}
        color={C.gray}
        style={[styles.inputIcon, multiline && { marginTop: 2 }]}
      />
      <TextInput
        style={[
          styles.input,
          multiline && { height: 80, textAlignVertical: 'top' },
        ]}
        placeholder={placeholder || label}
        placeholderTextColor={C.gray}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        blurOnSubmit={false}
      />
    </View>
  </View>
);

const Secao = ({ icon, titulo, children }) => (
  <View style={styles.card}>
    <View style={styles.cardTitulo}>
      <Ionicons name={icon} size={18} color={C.primary} />
      <Text style={styles.cardTituloTexto}>{titulo}</Text>
    </View>
    {children}
  </View>
);

// ─── FORMULÁRIO ───────────────────────────────────────────────────────────────
function FormularioCliente({ clienteEdicao, onSalvar, onCancelar }) {
  const [nome, setNome] = useState(clienteEdicao?.nome || '');
  const [cnpj, setCnpj] = useState(clienteEdicao?.cnpj || '');
  const [tipo, setTipo] = useState(clienteEdicao?.tipo || 'loja');
  const [status, setStatus] = useState(clienteEdicao?.status || 'ativo');
  const [foto, setFoto] = useState(clienteEdicao?.foto || '');
  const [contato1, setContato1] = useState(clienteEdicao?.contato1 || '');
  const [telefone1, setTelefone1] = useState(
    clienteEdicao?.telefone1 || clienteEdicao?.telefone || '',
  );
  const [contato2, setContato2] = useState(clienteEdicao?.contato2 || '');
  const [telefone2, setTelefone2] = useState(clienteEdicao?.telefone2 || '');
  const [email, setEmail] = useState(clienteEdicao?.email || '');
  const [uf, setUf] = useState(clienteEdicao?.uf || 'DF');
  const [cep, setCep] = useState(clienteEdicao?.cep || '');
  const [logradouro, setLogradouro] = useState(clienteEdicao?.logradouro || '');
  const [numero, setNumero] = useState(clienteEdicao?.numero || '');
  const [complemento, setComplemento] = useState(
    clienteEdicao?.complemento || '',
  );
  const [bairro, setBairro] = useState(clienteEdicao?.bairro || '');
  const [cidade, setCidade] = useState(clienteEdicao?.cidade || '');
  const [ufEntrega, setUfEntrega] = useState(clienteEdicao?.ufEntrega || '');
  const [latitude, setLatitude] = useState(clienteEdicao?.latitude || '');
  const [longitude, setLongitude] = useState(clienteEdicao?.longitude || '');
  const [dataAbertura, setDataAbertura] = useState(
    clienteEdicao?.dataAbertura || '',
  );
  const [situacaoRfb, setSituacaoRfb] = useState(
    clienteEdicao?.situacaoRfb || '',
  );
  const [naturezaJuridica, setNaturezaJuridica] = useState(
    clienteEdicao?.naturezaJuridica || '',
  );
  const [atividadePrincipal, setAtividadePrincipal] = useState(
    clienteEdicao?.atividadePrincipal || '',
  );
  const [capitalSocial, setCapitalSocial] = useState(
    clienteEdicao?.capitalSocial || '',
  );
  const [portEmpresa, setPortEmpresa] = useState(
    clienteEdicao?.portEmpresa || '',
  );
  const [inscricaoEstadual, setInscricaoEstadual] = useState(
    clienteEdicao?.inscricaoEstadual || '',
  ); // ← NOVO
  const [observacoes, setObservacoes] = useState(
    clienteEdicao?.observacoes || '',
  );
  const [lembrete, setLembrete] = useState(clienteEdicao?.lembrete || '');
  const [proximaVisita, setProximaVisita] = useState(
    clienteEdicao?.proximaVisita || '',
  );

  const [buscandoCep, setBuscandoCep] = useState(false);
  const [buscandoCnpj, setBuscandoCnpj] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [capturandoGps, setCapturandoGps] = useState(false);
  const [novaCidade, setNovaCidade] = useState('');
  const [modalNovaCidade, setModalNovaCidade] = useState(false);
  const [cidadesCustom, setCidadesCustom] = useState([]);

  // Carrega cidades customizadas
  useEffect(() => {
    AsyncStorage.getItem('cidades_custom').then((s) => {
      if (s) setCidadesCustom(JSON.parse(s));
    });
  }, []);

  const todasCidades = [...CIDADES_DF_GO, ...cidadesCustom];

  // ── Formatos ──────────────────────────────────────────────────────────────
  const fmtCnpj = (t) => {
    const n = t.replace(/\D/g, '').slice(0, 14);
    if (n.length <= 2) return n;
    if (n.length <= 5) return `${n.slice(0, 2)}.${n.slice(2)}`;
    if (n.length <= 8) return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5)}`;
    if (n.length <= 12)
      return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8)}`;
    return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
  };

  const fmtTel = (t) => {
    const n = t.replace(/\D/g, '').slice(0, 11);
    if (n.length <= 2) return `(${n}`;
    if (n.length <= 7) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  };

  const fmtCep = (t) => {
    const n = t.replace(/\D/g, '').slice(0, 8);
    return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n;
  };

  const fmtData = (t) => {
    const n = t.replace(/\D/g, '').slice(0, 8);
    if (n.length <= 2) return n;
    if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`;
    return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
  };

  // ── Busca CNPJ (BrasilAPI) ────────────────────────────────────────────────
  const buscarCNPJ = async () => {
    const cnpjLimpo = cnpj.replace(/\D/g, '');
    if (cnpjLimpo.length !== 14) {
      Alert.alert('CNPJ inválido', 'Digite um CNPJ com 14 dígitos.');
      return;
    }
    setBuscandoCnpj(true);
    try {
      const resp = await fetch(
        `https://brasilapi.com.br/api/cnpj/v1/${cnpjLimpo}`,
      );
      if (!resp.ok) throw new Error('CNPJ não encontrado');
      const data = await resp.json();

      // Preenche os campos automaticamente
      setNome(data.razao_social || '');
      setEmail(data.email || '');

      // Endereço
      setLogradouro(data.logradouro || '');
      setNumero(data.numero || '');
      setComplemento(data.complemento || '');
      setBairro(data.bairro || '');
      setCidade(data.municipio || '');
      setUfEntrega(data.uf || '');
      if (data.cep) setCep(fmtCep(data.cep));

      // Dados comerciais
      if (data.data_inicio_atividade) {
        const partes = data.data_inicio_atividade.split('-');
        if (partes.length === 3) {
          setDataAbertura(`${partes[2]}/${partes[1]}/${partes[0]}`);
        }
      }
      setSituacaoRfb(data.descricao_situacao_cadastral || '');
      setNaturezaJuridica(data.natureza_juridica || '');
      setCapitalSocial(
        data.capital_social
          ? `R$ ${Number(data.capital_social).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
          : '',
      );
      setPortEmpresa(data.porte || '');
      if (data.cnae_fiscal_descricao) {
        setAtividadePrincipal(data.cnae_fiscal_descricao);
      }

      // ── Inscrição Estadual ─────────────────────────────────────────────
      // A BrasilAPI retorna array inscricoes_estaduais (pode estar vazio ou ausente)
      if (data.inscricoes_estaduais && data.inscricoes_estaduais.length > 0) {
        setInscricaoEstadual(
          data.inscricoes_estaduais[0]?.inscricao_estadual || '',
        );
      } else {
        setInscricaoEstadual(''); // Deixa em branco se não houver
      }

      // Telefone se não preenchido
      if (!telefone1 && data.ddd_telefone_1) {
        const tel = data.ddd_telefone_1.replace(/\D/g, '');
        setTelefone1(fmtTel(tel));
      }

      Alert.alert(
        '✅ CNPJ encontrado!',
        `${data.razao_social}\nSituação: ${data.descricao_situacao_cadastral || '—'}\nAbertura: ${dataAbertura || '—'}`,
      );
    } catch (e) {
      Alert.alert(
        '❌ CNPJ não encontrado',
        'Verifique o número ou preencha os dados manualmente.',
      );
    } finally {
      setBuscandoCnpj(false);
    }
  };

  // ── Busca CEP ─────────────────────────────────────────────────────────────
  const buscarCep = async () => {
    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      Alert.alert('CEP inválido', 'Digite um CEP com 8 dígitos.');
      return;
    }
    setBuscandoCep(true);
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await resp.json();
      if (data.erro)
        Alert.alert('CEP não encontrado', 'Verifique o CEP digitado.');
      else {
        setLogradouro(data.logradouro || '');
        setBairro(data.bairro || '');
        setCidade(data.localidade || '');
        setUfEntrega(data.uf || '');
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível buscar o CEP.');
    } finally {
      setBuscandoCep(false);
    }
  };

  // ── GPS ───────────────────────────────────────────────────────────────────
  const capturarGPS = async () => {
    setCapturandoGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Ative a localização.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude: lat, longitude: lng } = loc.coords;
      if (!logradouro) {
        try {
          const addr = await Location.reverseGeocodeAsync({
            latitude: lat,
            longitude: lng,
          });
          if (addr?.length > 0) {
            const a = addr[0];
            const end = [a.street, a.streetNumber, a.district]
              .filter(Boolean)
              .join(', ');
            if (end) setLogradouro(end);
            if (a.city) setCidade(a.city);
            if (a.region) setUfEntrega(a.region.slice(0, 2).toUpperCase());
          }
        } catch {}
      }
      setLatitude(lat.toString());
      setLongitude(lng.toString());
      Alert.alert(
        '📍 GPS Capturado!',
        `Lat: ${lat.toFixed(5)}\nLng: ${lng.toFixed(5)}`,
      );
    } catch {
      Alert.alert('Erro', 'Não foi possível capturar a localização.');
    } finally {
      setCapturandoGps(false);
    }
  };

  // ── Foto ──────────────────────────────────────────────────────────────────
  const selecionarFoto = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos da galeria.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled && result.assets?.[0]?.uri)
        setFoto(result.assets[0].uri);
    } catch {
      Alert.alert('Erro', 'Não foi possível selecionar a foto.');
    }
  };

  const tirarFoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão negada', 'Precisamos da câmera.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled && result.assets?.[0]?.uri)
        setFoto(result.assets[0].uri);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir a câmera.');
    }
  };

  // ── Adicionar nova cidade ─────────────────────────────────────────────────
  const adicionarCidade = async () => {
    const c = novaCidade.trim();
    if (!c) return;
    const novas = [...cidadesCustom, c];
    setCidadesCustom(novas);
    await AsyncStorage.setItem('cidades_custom', JSON.stringify(novas));
    setCidade(c);
    setNovaCidade('');
    setModalNovaCidade(false);
  };

  // ── Salvar ────────────────────────────────────────────────────────────────
  const salvar = async () => {
    if (!nome) {
      Alert.alert('Obrigatório', 'Preencha o Nome / Razão Social.');
      return;
    }
    if (!cnpj) {
      Alert.alert('Obrigatório', 'Preencha o CNPJ.');
      return;
    }
    if (!contato1) {
      Alert.alert('Obrigatório', 'Preencha o Nome do Contato Principal.');
      return;
    }
    if (!telefone1) {
      Alert.alert('Obrigatório', 'Preencha o Telefone do Contato Principal.');
      return;
    }
    if (!email) {
      Alert.alert('Obrigatório', 'Preencha o E-mail.');
      return;
    }

    setSalvando(true);
    const cliente = {
      ...(clienteEdicao || {}),
      nome,
      cnpj,
      tipo,
      status,
      foto,
      email,
      contato1,
      telefone1,
      telefone: telefone1,
      nomeComprador: contato1,
      telefoneComprador: telefone1,
      contato2,
      telefone2,
      uf,
      cep,
      logradouro,
      numero,
      complemento,
      bairro,
      cidade,
      ufEntrega,
      endereco: [logradouro, numero, complemento, bairro]
        .filter(Boolean)
        .join(', '),
      latitude,
      longitude,
      dataAbertura,
      situacaoRfb,
      naturezaJuridica,
      atividadePrincipal,
      capitalSocial,
      portEmpresa,
      inscricaoEstadual, // ← NOVO
      observacoes,
      lembrete,
      proximaVisita,
      pendente: true,
      sincronizado: false,
    };
    try {
      await salvarClienteLocal(cliente);
      onSalvar(cliente);
    } catch {
      Alert.alert('Erro', 'Falha ao salvar cliente.');
    } finally {
      setSalvando(false);
    }
  };

  const temGPS = !!(latitude && longitude);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 8 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        showsVerticalScrollIndicator={false}
      >
        {/* FOTO */}
        <Secao icon="camera-outline" titulo="Foto">
          <View style={styles.fotoRow}>
            {foto ? (
              <Image source={{ uri: foto }} style={styles.fotoPreview} />
            ) : (
              <View style={styles.fotoPlaceholder}>
                <Ionicons name="business" size={32} color={C.gray} />
              </View>
            )}
            <View style={styles.fotoBtns}>
              <TouchableOpacity
                style={styles.fotoBtn}
                onPress={selecionarFoto}
                activeOpacity={0.8}
              >
                <Ionicons name="images-outline" size={16} color={C.primary} />
                <Text style={styles.fotoBtnTexto}>Galeria</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fotoBtn, { borderColor: C.secondary }]}
                onPress={tirarFoto}
                activeOpacity={0.8}
              >
                <Ionicons name="camera-outline" size={16} color={C.secondary} />
                <Text style={[styles.fotoBtnTexto, { color: C.secondary }]}>
                  Câmera
                </Text>
              </TouchableOpacity>
              {foto !== '' && (
                <TouchableOpacity
                  style={[styles.fotoBtn, { borderColor: C.error }]}
                  onPress={() => setFoto('')}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color={C.error} />
                  <Text style={[styles.fotoBtnTexto, { color: C.error }]}>
                    Remover
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Secao>

        {/* DADOS DA EMPRESA */}
        <Secao icon="business-outline" titulo="Dados da Empresa">
          {/* CNPJ com busca automática */}
          <View style={styles.campoWrap}>
            <Text style={styles.campoLabel}>
              CNPJ <Text style={{ color: C.error }}>*</Text>
            </Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="card-outline"
                size={18}
                color={C.gray}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="00.000.000/0000-00"
                placeholderTextColor={C.gray}
                value={cnpj}
                onChangeText={(t) => setCnpj(fmtCnpj(t))}
                keyboardType="numeric"
                maxLength={18}
                blurOnSubmit={false}
              />
              <TouchableOpacity
                style={[styles.btnBuscarCnpj, buscandoCnpj && { opacity: 0.6 }]}
                onPress={buscarCNPJ}
                disabled={buscandoCnpj}
              >
                {buscandoCnpj ? (
                  <ActivityIndicator size="small" color={C.white} />
                ) : (
                  <>
                    <Ionicons name="search-outline" size={14} color={C.white} />
                    <Text style={styles.btnBuscarCnpjTexto}>Buscar</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
            <Text style={styles.campoHint}>
              💡 Digite o CNPJ e toque em Buscar para preencher automaticamente
            </Text>
          </View>

          <Campo
            icon="storefront-outline"
            label="Nome / Razão Social"
            value={nome}
            onChange={setNome}
            autoCapitalize="words"
            placeholder="Nome da empresa"
            obrigatorio
          />

          {/* Situação na Receita Federal */}
          {situacaoRfb ? (
            <View
              style={[
                styles.rfbBadge,
                situacaoRfb.toLowerCase().includes('ativa')
                  ? styles.rfbBadgeAtiva
                  : styles.rfbBadgeInativa,
              ]}
            >
              <Ionicons
                name={
                  situacaoRfb.toLowerCase().includes('ativa')
                    ? 'checkmark-circle-outline'
                    : 'warning-outline'
                }
                size={14}
                color={
                  situacaoRfb.toLowerCase().includes('ativa')
                    ? C.success
                    : C.error
                }
              />
              <Text
                style={[
                  styles.rfbBadgeTexto,
                  {
                    color: situacaoRfb.toLowerCase().includes('ativa')
                      ? C.success
                      : C.error,
                  },
                ]}
              >
                Receita Federal: {situacaoRfb}
              </Text>
            </View>
          ) : null}

          {/* Tipo */}
          <Text style={styles.campoLabel}>Tipo de Cliente</Text>
          <View style={styles.chipRow}>
            {TIPOS.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[styles.chip, tipo === t.id && styles.chipAtivo]}
                onPress={() => setTipo(t.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={t.icon}
                  size={14}
                  color={tipo === t.id ? C.white : C.primary}
                />
                <Text
                  style={[
                    styles.chipTexto,
                    tipo === t.id && styles.chipTextoAtivo,
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Status */}
          <Text style={styles.campoLabel}>Status</Text>
          <View style={styles.chipRow}>
            {STATUS_OPTS.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.chip,
                  status === s.id && {
                    backgroundColor: s.cor,
                    borderColor: s.cor,
                  },
                ]}
                onPress={() => setStatus(s.id)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: status === s.id ? C.white : s.cor },
                  ]}
                />
                <Text
                  style={[
                    styles.chipTexto,
                    status === s.id && styles.chipTextoAtivo,
                    status !== s.id && { color: s.cor },
                  ]}
                >
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* UF */}
          <Text style={styles.campoLabel}>UF (Representação)</Text>
          <View style={styles.pickerWrap}>
            <Ionicons
              name="location-outline"
              size={18}
              color={C.gray}
              style={styles.inputIcon}
            />
            <Picker
              selectedValue={uf}
              onValueChange={setUf}
              style={styles.picker}
              dropdownIconColor={C.secondary}
            >
              <Picker.Item label="Distrito Federal — DF" value="DF" />
              <Picker.Item label="Goiás — GO" value="GO" />
            </Picker>
          </View>
        </Secao>

        {/* INFORMAÇÕES COMERCIAIS */}
        <Secao icon="bar-chart-outline" titulo="Informações Comerciais">
          <Campo
            icon="calendar-outline"
            label="Data de Abertura"
            value={dataAbertura}
            onChange={(t) => setDataAbertura(fmtData(t))}
            keyboardType="numeric"
            placeholder="DD/MM/AAAA"
          />
          <Campo
            icon="briefcase-outline"
            label="Atividade Principal (CNAE)"
            value={atividadePrincipal}
            onChange={setAtividadePrincipal}
            autoCapitalize="words"
            placeholder="Ex: Comércio de materiais hidráulicos"
          />
          <Campo
            icon="business-outline"
            label="Natureza Jurídica"
            value={naturezaJuridica}
            onChange={setNaturezaJuridica}
            autoCapitalize="words"
            placeholder="Ex: Sociedade Empresária Limitada"
          />

          {/* ── Inscrição Estadual ── */}
          <Campo
            icon="receipt-outline"
            label="Inscrição Estadual"
            value={inscricaoEstadual}
            onChange={setInscricaoEstadual}
            placeholder="Preenchido automaticamente ou manual"
            keyboardType="default"
          />

          <View style={styles.linhaRow}>
            <View style={[styles.campoWrap, { flex: 1, marginRight: 8 }]}>
              <Campo
                icon="cash-outline"
                label="Capital Social"
                value={capitalSocial}
                onChange={setCapitalSocial}
                placeholder="R$ 0,00"
              />
            </View>
            <View style={[styles.campoWrap, { flex: 1 }]}>
              <Campo
                icon="people-outline"
                label="Porte da Empresa"
                value={portEmpresa}
                onChange={setPortEmpresa}
                autoCapitalize="words"
                placeholder="Ex: ME, EPP"
              />
            </View>
          </View>
        </Secao>

        {/* CONTATOS */}
        <Secao icon="call-outline" titulo="Contatos">
          <Text style={styles.contatoLabel}>Contato Principal *</Text>
          <View style={styles.contatoRow}>
            <View style={[styles.campoWrap, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.campoLabel}>Nome *</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nome"
                  placeholderTextColor={C.gray}
                  value={contato1}
                  onChangeText={setContato1}
                  autoCapitalize="words"
                  blurOnSubmit={false}
                />
              </View>
            </View>
            <View style={[styles.campoWrap, { flex: 1 }]}>
              <Text style={styles.campoLabel}>Telefone *</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="(00) 00000-0000"
                  placeholderTextColor={C.gray}
                  value={telefone1}
                  onChangeText={(t) => setTelefone1(fmtTel(t))}
                  keyboardType="numeric"
                  blurOnSubmit={false}
                />
              </View>
            </View>
          </View>

          <Campo
            icon="mail-outline"
            label="E-mail"
            value={email}
            onChange={setEmail}
            keyboardType="email-address"
            placeholder="email@empresa.com.br"
            obrigatorio
          />

          <Text style={styles.contatoLabel}>Contato Secundário</Text>
          <View style={styles.contatoRow}>
            <View style={[styles.campoWrap, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.campoLabel}>Nome</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nome"
                  placeholderTextColor={C.gray}
                  value={contato2}
                  onChangeText={setContato2}
                  autoCapitalize="words"
                  blurOnSubmit={false}
                />
              </View>
            </View>
            <View style={[styles.campoWrap, { flex: 1 }]}>
              <Text style={styles.campoLabel}>Telefone</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="(00) 00000-0000"
                  placeholderTextColor={C.gray}
                  value={telefone2}
                  onChangeText={(t) => setTelefone2(fmtTel(t))}
                  keyboardType="numeric"
                  blurOnSubmit={false}
                />
              </View>
            </View>
          </View>
        </Secao>

        {/* ENDEREÇO */}
        <Secao icon="location-outline" titulo="Endereço">
          <View style={styles.campoWrap}>
            <Text style={styles.campoLabel}>CEP</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="map-outline"
                size={18}
                color={C.gray}
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="00000-000"
                placeholderTextColor={C.gray}
                value={cep}
                onChangeText={(t) => setCep(fmtCep(t))}
                keyboardType="numeric"
                maxLength={9}
                blurOnSubmit={false}
              />
              <TouchableOpacity
                style={[styles.btnBuscarCep, buscandoCep && { opacity: 0.6 }]}
                onPress={buscarCep}
                disabled={buscandoCep}
              >
                {buscandoCep ? (
                  <ActivityIndicator size="small" color={C.white} />
                ) : (
                  <Text style={styles.btnBuscarCepTexto}>🔍</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <Campo
            icon="home-outline"
            label="Logradouro"
            value={logradouro}
            onChange={setLogradouro}
            autoCapitalize="words"
            placeholder="Rua, Avenida..."
          />

          <View style={styles.linhaRow}>
            <View style={[styles.campoWrap, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.campoLabel}>Número</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="keypad-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Nº"
                  placeholderTextColor={C.gray}
                  value={numero}
                  onChangeText={setNumero}
                  keyboardType="numeric"
                  blurOnSubmit={false}
                />
              </View>
            </View>
            <View style={[styles.campoWrap, { flex: 2 }]}>
              <Text style={styles.campoLabel}>Complemento</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="layers-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Apto, Sala..."
                  placeholderTextColor={C.gray}
                  value={complemento}
                  onChangeText={setComplemento}
                  autoCapitalize="words"
                  blurOnSubmit={false}
                />
              </View>
            </View>
          </View>

          <Campo
            icon="grid-outline"
            label="Bairro"
            value={bairro}
            onChange={setBairro}
            autoCapitalize="words"
            placeholder="Bairro"
          />

          <View style={styles.linhaRow}>
            <View style={[styles.campoWrap, { flex: 2, marginRight: 8 }]}>
              <Text style={styles.campoLabel}>Cidade</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="business-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Cidade"
                  placeholderTextColor={C.gray}
                  value={cidade}
                  onChangeText={setCidade}
                  autoCapitalize="words"
                  blurOnSubmit={false}
                />
              </View>
            </View>
            <View style={[styles.campoWrap, { flex: 1 }]}>
              <Text style={styles.campoLabel}>UF</Text>
              <View style={styles.inputWrap}>
                <Ionicons
                  name="flag-outline"
                  size={18}
                  color={C.gray}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="UF"
                  placeholderTextColor={C.gray}
                  value={ufEntrega}
                  onChangeText={(t) =>
                    setUfEntrega(t.toUpperCase().slice(0, 2))
                  }
                  autoCapitalize="characters"
                  maxLength={2}
                  blurOnSubmit={false}
                />
              </View>
            </View>
          </View>

          {/* Chips cidades */}
          <View style={styles.cidadeHeaderRow}>
            <Text style={[styles.campoLabel, { marginTop: 0, flex: 1 }]}>
              Selecionar cidade:
            </Text>
            <TouchableOpacity
              style={styles.btnNovaCidade}
              onPress={() => setModalNovaCidade(true)}
            >
              <Ionicons name="add-circle-outline" size={16} color={C.primary} />
              <Text style={styles.btnNovaCidadeTexto}>Adicionar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.cidadesScroll}
          >
            {todasCidades.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.cidadeChip,
                  cidade === c && styles.cidadeChipAtivo,
                ]}
                onPress={() => setCidade(cidade === c ? '' : c)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.cidadeChipTexto,
                    cidade === c && styles.cidadeChipTextoAtivo,
                  ]}
                >
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* GPS */}
          <TouchableOpacity
            style={[styles.btnGPS, temGPS && styles.btnGPSAtivo]}
            onPress={capturarGPS}
            disabled={capturandoGps}
            activeOpacity={0.8}
          >
            <Ionicons
              name={
                capturandoGps
                  ? 'location-outline'
                  : temGPS
                    ? 'location'
                    : 'add-circle-outline'
              }
              size={18}
              color={temGPS ? C.success : C.primary}
            />
            <Text style={[styles.btnGPSTexto, temGPS && { color: C.success }]}>
              {capturandoGps
                ? 'Capturando...'
                : temGPS
                  ? `📍 ${parseFloat(latitude).toFixed(4)}, ${parseFloat(longitude).toFixed(4)} — Atualizar`
                  : '📍 Capturar localização GPS'}
            </Text>
          </TouchableOpacity>

          {logradouro !== '' && (
            <View style={styles.enderecoPreview}>
              <Ionicons name="checkmark-circle" size={16} color={C.success} />
              <Text style={styles.enderecoPreviewTexto}>
                {logradouro}
                {numero ? `, ${numero}` : ''}
                {complemento ? ` - ${complemento}` : ''}
                {bairro ? `\n${bairro}` : ''}
                {cidade ? ` — ${cidade}` : ''}
                {ufEntrega ? `/${ufEntrega}` : ''}
                {cep ? `  CEP: ${cep}` : ''}
              </Text>
            </View>
          )}
        </Secao>

        {/* LEMBRETES */}
        <Secao icon="notifications-outline" titulo="Lembretes">
          <Campo
            icon="calendar-outline"
            label="Próxima Visita"
            value={proximaVisita}
            onChange={setProximaVisita}
            keyboardType="numeric"
            placeholder="dd/mm/aaaa"
          />
          <Campo
            icon="alert-circle-outline"
            label="Lembrete"
            value={lembrete}
            onChange={setLembrete}
            autoCapitalize="sentences"
            placeholder="Ex: Ligar antes de visitar..."
            multiline
          />
        </Secao>

        {/* OBSERVAÇÕES */}
        <Secao icon="document-text-outline" titulo="Observações">
          <Campo
            icon="chatbox-ellipses-outline"
            label="Observações gerais"
            value={observacoes}
            onChange={setObservacoes}
            autoCapitalize="sentences"
            placeholder="Anotações sobre o cliente, pedidos, preferências..."
            multiline
          />
        </Secao>

        {/* BOTÕES */}
        <View style={styles.formBtnsRow}>
          <TouchableOpacity
            style={styles.btnCancelarForm}
            onPress={onCancelar}
            activeOpacity={0.8}
          >
            <Ionicons name="close-outline" size={20} color={C.secondary} />
            <Text style={styles.btnCancelarFormTexto}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnSalvar, salvando && { opacity: 0.7 }]}
            onPress={salvar}
            disabled={salvando}
            activeOpacity={0.85}
          >
            {salvando ? (
              <ActivityIndicator size="small" color={C.white} />
            ) : (
              <Ionicons name="save-outline" size={20} color={C.white} />
            )}
            <Text style={styles.btnSalvarTexto}>
              {salvando
                ? 'Salvando...'
                : clienteEdicao
                  ? 'Atualizar'
                  : 'Salvar'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.obrigatorioHint}>* Campos obrigatórios</Text>
        <Text style={styles.syncHint}>
          📡 Transmita pelo Dashboard quando conectado
        </Text>
      </ScrollView>

      {/* Modal Nova Cidade */}
      <Modal visible={modalNovaCidade} transparent animationType="fade">
        <View style={styles.modalOverlayCenter}>
          <View style={styles.modalBoxCenter}>
            <Text style={styles.modalCentroTitulo}>Adicionar Nova Cidade</Text>
            <View style={styles.inputWrap}>
              <Ionicons
                name="location-outline"
                size={18}
                color={C.gray}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Nome da cidade"
                placeholderTextColor={C.gray}
                value={novaCidade}
                onChangeText={setNovaCidade}
                autoCapitalize="words"
                autoFocus
                blurOnSubmit={false}
              />
            </View>
            <View style={styles.modalCentroBtns}>
              <TouchableOpacity
                style={styles.btnCancelarForm}
                onPress={() => {
                  setModalNovaCidade(false);
                  setNovaCidade('');
                }}
              >
                <Text style={styles.btnCancelarFormTexto}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnSalvar, { flex: 1 }]}
                onPress={adicionarCidade}
              >
                <Text style={styles.btnSalvarTexto}>Adicionar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
export default function ClienteScreen({ navigation }) {
  const [clientes, setClientes] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [busca, setBusca] = useState('');
  const [clienteAtual, setClienteAtual] = useState(null);
  const [modalForm, setModalForm] = useState(false);
  const [clienteEdicao, setClienteEdicao] = useState(null);
  const [modalExportar, setModalExportar] = useState(null);
  const [modalLocaliz, setModalLocaliz] = useState(null);

  useFocusEffect(
    useCallback(() => {
      const carregar = async () => {
        setCarregando(true);
        try {
          const lista = await getClientesOffline();
          setClientes(lista);
        } catch {
          setClientes([]);
        } finally {
          setCarregando(false);
        }
        const salvo = await AsyncStorage.getItem('clienteAtual');
        if (salvo) setClienteAtual(JSON.parse(salvo));
      };
      carregar();
    }, []),
  );

  const clientesFiltrados = clientes.filter((c) => {
    const t = busca.toLowerCase();
    return (
      c.nome?.toLowerCase().includes(t) ||
      c.cnpj?.includes(t) ||
      c.cidade?.toLowerCase().includes(t) ||
      c.telefone1?.includes(t) ||
      c.telefone?.includes(t)
    );
  });

  const selecionarParaPedido = async (cliente) => {
    await AsyncStorage.setItem('clienteAtual', JSON.stringify(cliente));
    setClienteAtual(cliente);
    Alert.alert(
      '✅ Cliente selecionado!',
      `${cliente.nome}\nAgora vá ao Catálogo para montar o pedido.`,
      [
        {
          text: 'Ir ao Catálogo',
          onPress: () => navigation.navigate('Catalogo'),
        },
        { text: 'OK' },
      ],
    );
  };

  const abrirFormNovo = () => {
    setClienteEdicao(null);
    setModalForm(true);
  };
  const abrirFormEdicao = (cliente) => {
    setClienteEdicao(cliente);
    setModalForm(true);
  };

  const onSalvarCliente = async (cliente) => {
    setModalForm(false);
    const lista = await getClientesOffline();
    setClientes(lista);
    Alert.alert(
      '✅ Cliente salvo!',
      `${cliente.nome} salvo localmente.\n\nDeseja selecioná-lo para o pedido?`,
      [
        { text: 'Selecionar', onPress: () => selecionarParaPedido(cliente) },
        { text: 'Agora não' },
      ],
    );
  };

  // ── Exportar informações ──────────────────────────────────────────────────
  const exportarDadosCompletos = async (cliente) => {
    const texto = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 DADOS COMPLETOS — ${cliente.nome}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🏢 EMPRESA
- Razão Social: ${cliente.nome || '—'}
- CNPJ: ${cliente.cnpj || '—'}
- Inscrição Estadual: ${cliente.inscricaoEstadual || '—'}
- Tipo: ${cliente.tipo || '—'}
- Status: ${cliente.status || '—'}
- Situação Receita: ${cliente.situacaoRfb || '—'}
- Natureza Jurídica: ${cliente.naturezaJuridica || '—'}
- Atividade Principal: ${cliente.atividadePrincipal || '—'}
- Capital Social: ${cliente.capitalSocial || '—'}
- Porte: ${cliente.portEmpresa || '—'}
- Data de Abertura: ${cliente.dataAbertura || '—'}

📞 CONTATOS
- Contato 1: ${cliente.contato1 || '—'} | ${cliente.telefone1 || cliente.telefone || '—'}
- Contato 2: ${cliente.contato2 || '—'} | ${cliente.telefone2 || '—'}
- E-mail: ${cliente.email || '—'}

📍 ENDEREÇO
- ${cliente.logradouro || '—'}${cliente.numero ? ', ' + cliente.numero : ''}${cliente.complemento ? ' - ' + cliente.complemento : ''}
- Bairro: ${cliente.bairro || '—'}
- ${cliente.cidade || '—'}/${cliente.ufEntrega || '—'}
- CEP: ${cliente.cep || '—'}
${cliente.latitude && cliente.longitude ? `• GPS: ${cliente.latitude}, ${cliente.longitude}` : ''}

📝 OBSERVAÇÕES
${cliente.observacoes || '—'}
${cliente.lembrete ? `\n🔔 Lembrete: ${cliente.lembrete}` : ''}
${cliente.proximaVisita ? `\n📅 Próxima visita: ${cliente.proximaVisita}` : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Metal Tech · ${new Date().toLocaleDateString('pt-BR')}
`.trim();
    await Share.share({ message: texto, title: `Dados de ${cliente.nome}` });
  };

  const exportarDadosBasicos = async (cliente) => {
    const texto = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 DADOS BÁSICOS — ${cliente.nome}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- Razão Social: ${cliente.nome || '—'}
- CNPJ: ${cliente.cnpj || '—'}
- Inscrição Estadual: ${cliente.inscricaoEstadual || '—'}
- E-mail: ${cliente.email || '—'}
- Data de Abertura: ${cliente.dataAbertura || '—'}
- CEP: ${cliente.cep || '—'}
- Endereço: ${[cliente.logradouro, cliente.numero, cliente.complemento, cliente.bairro, cliente.cidade, cliente.ufEntrega].filter(Boolean).join(', ') || '—'}
- Contato 2: ${cliente.contato2 || '—'} | ${cliente.telefone2 || '—'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`.trim();
    await Share.share({ message: texto, title: `Dados de ${cliente.nome}` });
  };

  const abrirWaze = (cliente) => {
    if (!cliente.latitude || !cliente.longitude) {
      Alert.alert(
        'Sem GPS',
        'Este cliente não tem localização GPS salva.\nCapture o GPS no cadastro.',
      );
      return;
    }
    Linking.openURL(
      `waze://ul?ll=${cliente.latitude},${cliente.longitude}&navigate=yes`,
    );
  };

  const abrirGoogleMaps = (cliente) => {
    if (!cliente.latitude || !cliente.longitude) {
      Alert.alert(
        'Sem GPS',
        'Este cliente não tem localização GPS salva.\nCapture o GPS no cadastro.',
      );
      return;
    }
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${cliente.latitude},${cliente.longitude}`,
    );
  };

  // ── Cores ─────────────────────────────────────────────────────────────────
  const getTipoCor = (tipo) => {
    if (tipo === 'loja') return { bg: '#E8F8F7', cor: C.primary };
    if (tipo === 'obra') return { bg: '#E8F5E9', cor: '#28A745' };
    if (tipo === 'distribuidor') return { bg: '#E3F2FD', cor: '#1976D2' };
    return { bg: C.bg, cor: C.gray };
  };

  const getStatusCor = (status) => {
    if (status === 'ativo') return C.success;
    if (status === 'inativo') return C.error;
    if (status === 'potencial') return '#E8B432';
    return C.gray;
  };

  // ── Render card ───────────────────────────────────────────────────────────
  const renderCliente = ({ item }) => {
    const tc = getTipoCor(item.tipo);
    const statusCor = getStatusCor(item.status);
    const selecionado =
      clienteAtual?.cnpj === item.cnpj ||
      (!item.cnpj && clienteAtual?.nome === item.nome);
    const temGPS = !!(item.latitude && item.longitude);

    return (
      <View
        style={[
          styles.clienteCard,
          selecionado && styles.clienteCardSelecionado,
        ]}
      >
        <View style={[styles.clienteCardBarra, { backgroundColor: tc.cor }]} />
        <View style={styles.clienteCardConteudo}>
          {/* Ícone */}
          <View style={[styles.clienteIcone, { backgroundColor: tc.bg }]}>
            {item.foto ? (
              <Image source={{ uri: item.foto }} style={styles.clienteFoto} />
            ) : (
              <Ionicons name="storefront-outline" size={22} color={tc.cor} />
            )}
          </View>

          {/* Info */}
          <View style={styles.clienteInfo}>
            <View style={styles.clienteInfoTop}>
              <Text style={styles.clienteNome} numberOfLines={1}>
                {item.nome}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: statusCor + '20',
                    borderColor: statusCor + '60',
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDotSmall,
                    { backgroundColor: statusCor },
                  ]}
                />
                <Text style={[styles.statusBadgeTexto, { color: statusCor }]}>
                  {item.status || 'ativo'}
                </Text>
              </View>
            </View>

            {item.cnpj ? (
              <Text style={styles.clienteCnpj}>{item.cnpj}</Text>
            ) : null}
            {item.inscricaoEstadual ? (
              <Text style={styles.clienteCnpj}>
                IE: {item.inscricaoEstadual}
              </Text>
            ) : null}
            {item.dataAbertura ? (
              <Text style={styles.clienteAbertura}>
                📅 Abertura: {item.dataAbertura}
              </Text>
            ) : null}

            <View style={styles.clienteDetalhes}>
              {item.cidade ? (
                <View style={styles.clienteDetalheItem}>
                  <Ionicons name="location-outline" size={11} color={C.gray} />
                  <Text style={styles.clienteDetalheTexto}>{item.cidade}</Text>
                </View>
              ) : null}
              {item.telefone1 || item.telefone ? (
                <View style={styles.clienteDetalheItem}>
                  <Ionicons name="call-outline" size={11} color={C.gray} />
                  <Text style={styles.clienteDetalheTexto}>
                    {item.telefone1 || item.telefone}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.clienteBadgesRow}>
              {item.tipo ? (
                <View
                  style={[
                    styles.tipoBadge,
                    { backgroundColor: tc.bg, borderColor: tc.cor + '50' },
                  ]}
                >
                  <Text style={[styles.tipoBadgeTexto, { color: tc.cor }]}>
                    {item.tipo}
                  </Text>
                </View>
              ) : null}
              {temGPS && (
                <View style={styles.gpsBadge}>
                  <Text style={styles.gpsBadgeTexto}>📍 GPS</Text>
                </View>
              )}
              {item.pendente && !item.sincronizado && (
                <View style={styles.pendenteBadgeSmall}>
                  <Text style={styles.pendenteBadgeSmallTexto}>⏳</Text>
                </View>
              )}
              {(item.sincronizado || item.firebaseId) && (
                <View style={styles.syncBadgeSmall}>
                  <Text style={styles.syncBadgeSmallTexto}>☁️</Text>
                </View>
              )}
              {selecionado && (
                <View style={styles.selecionadoBadge}>
                  <Text style={styles.selecionadoBadgeTexto}>
                    ✅ Selecionado
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Ações */}
          <View style={styles.clienteAcoes}>
            <TouchableOpacity
              style={styles.btnAcao}
              onPress={() => abrirFormEdicao(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="pencil-outline" size={16} color={C.secondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnAcao, { borderColor: C.primary + '60' }]}
              onPress={() => setModalExportar(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={16} color={C.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnAcao, { borderColor: C.success + '60' }]}
              onPress={() => setModalLocaliz(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="navigate-outline" size={16} color={C.success} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.btnSelecionar}
              onPress={() => selecionarParaPedido(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-outline" size={16} color={C.white} />
              <Text style={styles.btnSelecionarTexto}>Usar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.containerLista}>
      {/* HEADER */}
      <View style={styles.headerLista}>
        <View>
          <Text style={styles.headerTitulo}>👥 Clientes</Text>
          <Text style={styles.headerSub}>{clientes.length} cadastrado(s)</Text>
        </View>
        <TouchableOpacity
          style={styles.btnNovoHeader}
          onPress={abrirFormNovo}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={20} color={C.white} />
          <Text style={styles.btnNovoHeaderTexto}>Novo</Text>
        </TouchableOpacity>
      </View>

      {/* BANNER CLIENTE ATUAL */}
      {clienteAtual && (
        <View style={styles.clienteAtualBanner}>
          <View style={styles.clienteAtualEsq}>
            <Ionicons name="checkmark-circle" size={18} color={C.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.clienteAtualLabel}>
                CLIENTE DO PEDIDO ATUAL:
              </Text>
              <Text style={styles.clienteAtualNome} numberOfLines={1}>
                {clienteAtual.nome}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.btnIrCatalogo}
            onPress={() => navigation.navigate('Catalogo')}
            activeOpacity={0.85}
          >
            <Text style={styles.btnIrCatalogoTexto}>Catálogo →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* BUSCA */}
      <View style={styles.buscaWrap}>
        <Ionicons
          name="search-outline"
          size={18}
          color={C.gray}
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={styles.buscaInput}
          placeholder="Buscar por nome, CNPJ, cidade ou telefone..."
          placeholderTextColor={C.gray}
          value={busca}
          onChangeText={setBusca}
          autoCorrect={false}
        />
        {busca.length > 0 && (
          <TouchableOpacity onPress={() => setBusca('')}>
            <Ionicons name="close-circle" size={18} color={C.gray} />
          </TouchableOpacity>
        )}
      </View>

      {busca.length > 0 && (
        <Text style={styles.resultadoTexto}>
          {clientesFiltrados.length} resultado(s)
        </Text>
      )}

      {/* LISTA */}
      {carregando ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingTexto}>Carregando clientes...</Text>
        </View>
      ) : (
        <FlatList
          data={clientesFiltrados}
          keyExtractor={(item, idx) =>
            item.firebaseId || item.cnpj || String(idx)
          }
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingBottom: 100,
            paddingTop: 8,
          }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.vazioWrap}>
              <Ionicons name="people-outline" size={52} color={C.border} />
              <Text style={styles.vazioTitulo}>
                {busca ? 'Nenhum cliente encontrado' : 'Nenhum cliente ainda'}
              </Text>
              <Text style={styles.vazioSub}>
                {busca
                  ? 'Tente outros termos'
                  : 'Toque em + Novo para cadastrar'}
              </Text>
              {!busca && (
                <TouchableOpacity
                  style={styles.btnVazioNovo}
                  onPress={abrirFormNovo}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={20}
                    color={C.white}
                  />
                  <Text style={styles.btnVazioNovoTexto}>
                    Cadastrar Primeiro Cliente
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={renderCliente}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={abrirFormNovo}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={C.white} />
      </TouchableOpacity>

      {/* ══════════════════════════════════
          MODAL EXPORTAR INFORMAÇÕES
      ══════════════════════════════════ */}
      <Modal
        visible={!!modalExportar}
        animationType="slide"
        transparent
        onRequestClose={() => setModalExportar(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>📤 Exportar Informações</Text>
            <Text style={styles.modalSub}>{modalExportar?.nome}</Text>

            <TouchableOpacity
              style={styles.exportarOpcao}
              onPress={async () => {
                setModalExportar(null);
                await exportarDadosCompletos(modalExportar);
              }}
              activeOpacity={0.85}
            >
              <View style={styles.exportarOpcaoIcone}>
                <Ionicons name="document-text" size={28} color={C.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.exportarOpcaoTitulo}>
                  📋 Dados Completos
                </Text>
                <Text style={styles.exportarOpcaoSub}>
                  Todos os dados: empresa, contatos, endereço, informações
                  comerciais e observações
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.gray} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.exportarOpcao, { backgroundColor: '#F8F9FA' }]}
              onPress={async () => {
                setModalExportar(null);
                await exportarDadosBasicos(modalExportar);
              }}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportarOpcaoIcone,
                  { backgroundColor: '#E3F2FD' },
                ]}
              >
                <Ionicons name="document-outline" size={28} color="#1976D2" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.exportarOpcaoTitulo, { color: '#1976D2' }]}
                >
                  📄 Dados Básicos
                </Text>
                <Text style={styles.exportarOpcaoSub}>
                  Razão Social, CNPJ, Inscrição Estadual, E-mail, Data de
                  Abertura, Endereço e Contato 2
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.gray} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnCancelarModal, { marginTop: 8 }]}
              onPress={() => setModalExportar(null)}
            >
              <Text style={styles.btnCancelarModalTexto}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══════════════════════════════════
          MODAL EXPORTAR LOCALIZAÇÃO
      ══════════════════════════════════ */}
      <Modal
        visible={!!modalLocaliz}
        animationType="slide"
        transparent
        onRequestClose={() => setModalLocaliz(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitulo}>📍 Abrir Localização</Text>
            <Text style={styles.modalSub}>{modalLocaliz?.nome}</Text>

            {modalLocaliz?.latitude && modalLocaliz?.longitude ? (
              <>
                <Text style={styles.gpsCoordTexto}>
                  Coordenadas: {parseFloat(modalLocaliz.latitude).toFixed(5)},{' '}
                  {parseFloat(modalLocaliz.longitude).toFixed(5)}
                </Text>

                <TouchableOpacity
                  style={styles.btnWaze}
                  onPress={() => {
                    setModalLocaliz(null);
                    abrirWaze(modalLocaliz);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnWazeIcone}>🗺️</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.btnWazeTitulo}>Abrir no Waze</Text>
                    <Text style={styles.btnWazeSub}>
                      Navegar com tráfego em tempo real
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.white} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnGoogleMaps}
                  onPress={() => {
                    setModalLocaliz(null);
                    abrirGoogleMaps(modalLocaliz);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnGoogleIcone}>🌍</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.btnGoogleTitulo}>
                      Abrir no Google Maps
                    </Text>
                    <Text style={styles.btnGoogleSub}>
                      Ver localização e rotas
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.white} />
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.semGpsBox}>
                <Ionicons name="location-outline" size={36} color={C.gray} />
                <Text style={styles.semGpsTitulo}>Sem GPS cadastrado</Text>
                <Text style={styles.semGpsSub}>
                  Abra o cadastro deste cliente e capture a localização GPS para
                  usar a navegação.
                </Text>
                <TouchableOpacity
                  style={[styles.btnSalvar, { marginTop: 12 }]}
                  onPress={() => {
                    setModalLocaliz(null);
                    abrirFormEdicao(modalLocaliz);
                  }}
                >
                  <Ionicons name="location-outline" size={18} color={C.white} />
                  <Text style={styles.btnSalvarTexto}>Cadastrar GPS agora</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={styles.btnCancelarModal}
              onPress={() => setModalLocaliz(null)}
            >
              <Text style={styles.btnCancelarModalTexto}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ══════════════════════════════════
          MODAL FORMULÁRIO CADASTRO
      ══════════════════════════════════ */}
      <Modal
        visible={modalForm}
        animationType="slide"
        transparent
        onRequestClose={() => setModalForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderEsq}>
                <View style={styles.modalHeaderIcone}>
                  <Ionicons
                    name={clienteEdicao ? 'pencil' : 'person-add'}
                    size={20}
                    color={C.white}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalHeaderTitulo}>
                    {clienteEdicao ? 'Editar Cliente' : 'Novo Cliente'}
                  </Text>
                  <Text style={styles.modalHeaderSub}>
                    📱 Salvo localmente · transmita pelo Dashboard
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalBtnFechar}
                onPress={() => setModalForm(false)}
              >
                <Ionicons name="close" size={22} color={C.secondary} />
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>
              <FormularioCliente
                clienteEdicao={clienteEdicao}
                onSalvar={onSalvarCliente}
                onCancelar={() => setModalForm(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  containerLista: { flex: 1, backgroundColor: C.bg },

  headerLista: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
  },
  headerTitulo: { fontSize: 22, fontWeight: '800', color: C.white },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  btnNovoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  btnNovoHeaderTexto: { color: C.white, fontWeight: '700', fontSize: 14 },

  clienteAtualBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FFF4',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: C.success,
  },
  clienteAtualEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  clienteAtualLabel: {
    fontSize: 10,
    color: C.gray,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  clienteAtualNome: { fontSize: 14, fontWeight: '700', color: C.secondary },
  btnIrCatalogo: {
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  btnIrCatalogoTexto: { color: C.white, fontWeight: '700', fontSize: 12 },

  buscaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    marginHorizontal: 12,
    marginVertical: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
  },
  buscaInput: { flex: 1, fontSize: 14, color: C.secondary },
  resultadoTexto: {
    fontSize: 11,
    color: C.primary,
    marginHorizontal: 16,
    marginBottom: 6,
    fontWeight: '600',
  },

  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 60,
  },
  loadingTexto: { color: C.gray, fontSize: 14 },

  // CARD CLIENTE
  clienteCard: {
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    overflow: 'hidden',
    flexDirection: 'row',
  },
  clienteCardSelecionado: {
    borderColor: C.success,
    borderWidth: 2,
    backgroundColor: '#FAFFFD',
  },
  clienteCardBarra: { width: 4 },
  clienteCardConteudo: { flex: 1, flexDirection: 'row', padding: 12, gap: 10 },
  clienteIcone: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clienteFoto: { width: 48, height: 48, borderRadius: 14 },
  clienteInfo: { flex: 1, gap: 3 },
  clienteInfoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  clienteNome: { fontSize: 14, fontWeight: '700', color: C.secondary, flex: 1 },
  clienteCnpj: { fontSize: 11, color: C.gray },
  clienteAbertura: { fontSize: 10, color: C.gray, fontStyle: 'italic' },
  clienteDetalhes: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  clienteDetalheItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  clienteDetalheTexto: { fontSize: 11, color: C.gray },
  clienteBadgesRow: {
    flexDirection: 'row',
    gap: 5,
    flexWrap: 'wrap',
    marginTop: 2,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusDotSmall: { width: 5, height: 5, borderRadius: 3 },
  statusBadgeTexto: { fontSize: 9, fontWeight: '700' },
  tipoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  tipoBadgeTexto: { fontSize: 9, fontWeight: '700' },
  gpsBadge: {
    backgroundColor: '#F0FFF4',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: C.success + '60',
  },
  gpsBadgeTexto: { fontSize: 9, color: C.success, fontWeight: '700' },
  pendenteBadgeSmall: {
    backgroundColor: '#FFF3CD',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  pendenteBadgeSmallTexto: { fontSize: 10 },
  syncBadgeSmall: {
    backgroundColor: '#E3F2FD',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  syncBadgeSmallTexto: { fontSize: 10 },
  selecionadoBadge: {
    backgroundColor: '#D4EDDA',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#C3E6CB',
  },
  selecionadoBadgeTexto: { fontSize: 9, color: C.success, fontWeight: '700' },

  clienteAcoes: { justifyContent: 'center', gap: 6 },
  btnAcao: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSelecionar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  btnSelecionarTexto: { color: C.white, fontSize: 11, fontWeight: '700' },

  // VAZIO
  vazioWrap: {
    alignItems: 'center',
    marginTop: 60,
    gap: 10,
    paddingHorizontal: 30,
  },
  vazioTitulo: {
    fontSize: 17,
    fontWeight: '700',
    color: C.secondary,
    textAlign: 'center',
  },
  vazioSub: { fontSize: 13, color: C.gray, textAlign: 'center' },
  btnVazioNovo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 10,
  },
  btnVazioNovoTexto: { color: C.white, fontWeight: '700', fontSize: 14 },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: C.primary,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  // MODAIS LISTA
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: C.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '95%',
    overflow: 'hidden',
  },
  modalTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: C.secondary,
    marginBottom: 4,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  modalSub: {
    fontSize: 12,
    color: C.gray,
    marginBottom: 16,
    paddingHorizontal: 20,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalHeaderEsq: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalHeaderIcone: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeaderTitulo: { fontSize: 17, fontWeight: '800', color: C.white },
  modalHeaderSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },
  modalBtnFechar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // EXPORTAR
  exportarOpcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#F0FBFA',
    borderWidth: 1,
    borderColor: C.primary + '30',
  },
  exportarOpcaoIcone: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#E8F8F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exportarOpcaoTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: C.primary,
    marginBottom: 3,
  },
  exportarOpcaoSub: { fontSize: 12, color: C.gray, lineHeight: 16 },

  // LOCALIZAÇÃO
  gpsCoordTexto: {
    fontSize: 12,
    color: C.gray,
    textAlign: 'center',
    marginHorizontal: 20,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  btnWaze: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#33CCFF',
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 16,
  },
  btnWazeIcone: { fontSize: 28 },
  btnWazeTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: C.white,
    marginBottom: 2,
  },
  btnWazeSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  btnGoogleMaps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#4285F4',
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 16,
  },
  btnGoogleIcone: { fontSize: 28 },
  btnGoogleTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: C.white,
    marginBottom: 2,
  },
  btnGoogleSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  semGpsBox: {
    alignItems: 'center',
    marginHorizontal: 20,
    gap: 8,
    paddingVertical: 20,
  },
  semGpsTitulo: { fontSize: 16, fontWeight: '700', color: C.secondary },
  semGpsSub: {
    fontSize: 13,
    color: C.gray,
    textAlign: 'center',
    lineHeight: 18,
  },

  btnCancelarModal: {
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  btnCancelarModalTexto: { color: C.gray, fontWeight: '600', fontSize: 14 },

  // MODAL CENTRO (nova cidade)
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBoxCenter: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    gap: 12,
  },
  modalCentroTitulo: { fontSize: 16, fontWeight: '800', color: C.secondary },
  modalCentroBtns: { flexDirection: 'row', gap: 10 },

  // FORMULÁRIO
  card: {
    backgroundColor: C.white,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  cardTituloTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: C.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  campoWrap: { marginBottom: 14 },
  campoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: C.secondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  campoHint: { fontSize: 10, color: C.gray, marginTop: 4, fontStyle: 'italic' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 13, fontSize: 15, color: C.secondary },

  btnBuscarCnpj: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 8,
  },
  btnBuscarCnpjTexto: { color: C.white, fontWeight: '700', fontSize: 12 },

  rfbBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 8,
    padding: 8,
    marginBottom: 14,
    borderWidth: 1,
  },
  rfbBadgeAtiva: { backgroundColor: '#D4EDDA', borderColor: '#C3E6CB' },
  rfbBadgeInativa: { backgroundColor: '#FFF0F0', borderColor: '#F5C6CB' },
  rfbBadgeTexto: { fontSize: 12, fontWeight: '600' },

  fotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
  },
  fotoPreview: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: C.primary,
  },
  fotoPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fotoBtns: { flex: 1, gap: 8 },
  fotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F8F7',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.primary,
  },
  fotoBtnTexto: { fontSize: 12, fontWeight: '600', color: C.primary },

  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 14, flexWrap: 'wrap' },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: C.primary,
    backgroundColor: C.white,
    minWidth: 80,
  },
  chipAtivo: { backgroundColor: C.primary, borderColor: C.primary },
  chipTexto: { fontSize: 12, fontWeight: '700', color: C.primary },
  chipTextoAtivo: { color: C.white },
  statusDot: { width: 6, height: 6, borderRadius: 3 },

  contatoLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: C.secondary,
    marginBottom: 8,
    marginTop: 4,
  },
  contatoRow: { flexDirection: 'row', marginBottom: 0 },

  pickerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingLeft: 12,
    marginBottom: 14,
    overflow: 'hidden',
  },
  picker: { flex: 1, height: 50, color: C.secondary },

  linhaRow: { flexDirection: 'row', alignItems: 'flex-start' },

  btnBuscarCep: {
    backgroundColor: C.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnBuscarCepTexto: { color: C.white, fontWeight: '700', fontSize: 16 },

  cidadeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    marginTop: 4,
  },
  btnNovaCidade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F8F7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  btnNovaCidadeTexto: { fontSize: 12, color: C.primary, fontWeight: '600' },
  cidadesScroll: { paddingVertical: 6, gap: 6, flexDirection: 'row' },
  cidadeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  cidadeChipAtivo: { backgroundColor: C.primary, borderColor: C.primary },
  cidadeChipTexto: { fontSize: 11, fontWeight: '700', color: C.gray },
  cidadeChipTextoAtivo: { color: C.white },

  btnGPS: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E8F8F7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: C.primary + '60',
    marginBottom: 8,
  },
  btnGPSAtivo: { backgroundColor: '#F0FFF4', borderColor: C.success },
  btnGPSTexto: { fontSize: 12, color: C.primary, fontWeight: '600', flex: 1 },

  enderecoPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F0FFF4',
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
    borderWidth: 1,
    borderColor: C.success,
  },
  enderecoPreviewTexto: {
    flex: 1,
    fontSize: 12,
    color: '#155724',
    lineHeight: 18,
  },

  formBtnsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 16,
  },
  btnCancelarForm: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    paddingVertical: 14,
  },
  btnCancelarFormTexto: { color: C.secondary, fontWeight: '600', fontSize: 15 },
  btnSalvar: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 14,
    elevation: 3,
  },
  btnSalvarTexto: { color: C.white, fontSize: 16, fontWeight: '800' },
  obrigatorioHint: {
    textAlign: 'center',
    fontSize: 12,
    color: C.gray,
    marginTop: 12,
  },
  syncHint: {
    textAlign: 'center',
    fontSize: 11,
    color: C.primary,
    marginTop: 4,
    marginBottom: 4,
    fontWeight: '600',
  },
});
