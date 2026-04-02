import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Image,
  Modal,
  Dimensions,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { getFavoritos, toggleFavorito } from '../services/favoritosService';
import imagensProdutos from '../services/imagensProdutos';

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
};

// ─── PRODUTOS (lista completa – não alterar) ─────────────────────────────────
const produtos = [
  {
    id: '0366',
    codigo: '03.66',
    nome: 'ACAB. REGISTRO CR C40 FIT METAL 3/4 UN',
    preco: 14.9,
  },
  {
    id: '0338',
    codigo: '03.38',
    nome: 'ACAB. REGISTRO CR C43 FIT METAL 3/4 UN',
    preco: 11.99,
  },
  {
    id: '0334',
    codigo: '03.34',
    nome: 'ACAB. REGISTRO CR C44 FIT METAL 3/4 UN',
    preco: 14.5,
  },
  {
    id: '0001',
    codigo: '00.01',
    nome: 'ACAB. REGISTRO CR C40 METAL 3/4 UN',
    preco: 17.9,
  },
  {
    id: '0005',
    codigo: '00.05',
    nome: 'ACAB. REGISTRO CR C43G METAL 3/4 UN',
    preco: 17.9,
  },
  {
    id: '0004',
    codigo: '00.04',
    nome: 'ACAB. REGISTRO CR C44G METAL 3/4 UN',
    preco: 17.9,
  },
  {
    id: '0002',
    codigo: '00.02',
    nome: 'ACAB. REGISTRO CR C50 METAL 3/4 UN',
    preco: 17.49,
  },
  {
    id: '0270',
    codigo: '02.70',
    nome: 'ACAB. REGISTRO CR C64 METAL 3/4 UN',
    preco: 23.9,
  },
  {
    id: '0190',
    codigo: '01.90',
    nome: 'ACAB. REGISTRO CR C65 ALAVANCA METAL 3/4 UN',
    preco: 17.9,
  },
  {
    id: '0585',
    codigo: '05.85',
    nome: 'ACAB.QUAD.BARCELONA ESTRIA DECA CR 3/4 UN',
    preco: 44.9,
  },
  {
    id: '0586',
    codigo: '05.86',
    nome: 'ACAB.QUAD.BARCELONA ESTRIA DECA BLACK 3/4 UN',
    preco: 57.9,
  },
  {
    id: '0587',
    codigo: '05.87',
    nome: 'ACAB.QUAD.VALENCIA CR ESTRIA DECA 3/4 UN',
    preco: 44.9,
  },
  {
    id: '0588',
    codigo: '05.88',
    nome: 'ACAB.QUAD.VALENCIA BLACK ESTRIA DECA 3/4 UN',
    preco: 58.9,
  },
  {
    id: '0132',
    codigo: '01.32',
    nome: 'ACAB. REGISTRO QUADRADO METAL FIT 3/4 UN',
    preco: 19.9,
  },
  {
    id: '0246',
    codigo: '02.46',
    nome: 'ACAB.REGISTRO QUAD. METAL CR DECA LUXO 3/4 UN',
    preco: 41.9,
  },
  {
    id: '0247',
    codigo: '02.47',
    nome: 'ACAB.REGISTRO QUAD.METAL DECA BLACK LUXO 3/4 UN',
    preco: 44.9,
  },
  {
    id: '0536',
    codigo: '05.36',
    nome: 'ACAB.REGISTRO ASPEN C35 3/4 METAL CR UN',
    preco: 22.9,
  },
  {
    id: '0543',
    codigo: '05.43',
    nome: 'ACAB. REGISTRO ESTRIA DECA C45 METAL CR 3/4 UN',
    preco: 24.9,
  },
  {
    id: '0595',
    codigo: '05.95',
    nome: 'ACAB.QUAD.VALENCIA CR ESTRIA DECA 1. 1/2 UN',
    preco: 39.9,
  },
  {
    id: '0596',
    codigo: '05.96',
    nome: 'ACAB.QUAD.VALENCIA BLACK ESTRIA DECA 1.1/2 UN',
    preco: 47.9,
  },
  {
    id: '0253',
    codigo: '02.53',
    nome: 'ACAB. REGISTRO QUAD.METAL CR. LUXO 1.1/2 UN',
    preco: 32.54,
  },
  {
    id: '0252',
    codigo: '02.52',
    nome: 'ACAB. REGISTRO QUAD.METAL BLACK LUXO 1 1/2 UN',
    preco: 32.54,
  },
  {
    id: '0010',
    codigo: '00.10',
    nome: 'ACAB. REGISTRO METAL C40 1 1/2 CR UN',
    preco: 23.21,
  },
  {
    id: '0550',
    codigo: '05.50',
    nome: 'ACAB.REGISTRO ASPEN C35 1 1./2 METAL CR UN',
    preco: 32.29,
  },
  {
    id: '0008',
    codigo: '00.08',
    nome: 'ACAB. REGISTRO C50 METAL 1 1/2 CR UN',
    preco: 23.21,
  },
  {
    id: '0007',
    codigo: '00.07',
    nome: 'ACAB. REGISTRO C44G METAL 1 1/2 CR UN',
    preco: 23.21,
  },
  {
    id: '0011',
    codigo: '00.11',
    nome: 'ACAB. REGISTRO C43G METAL 1.1/2 CR UN',
    preco: 23.21,
  },
  {
    id: '0417',
    codigo: '04.17',
    nome: 'ACAB.REGISTRO METAL CR ESTRIA DOCOL C45 3/4 UN',
    preco: 25.81,
  },
  {
    id: '0541',
    codigo: '05.41',
    nome: 'ACAB.REGISTRO METAL CR TRIZETA C57 ESTRIA DOCOL 3/4 UN',
    preco: 21.49,
  },
  {
    id: '0542',
    codigo: '05.42',
    nome: 'ACAB.REGISTRO METAL CR TRIZETA C29 ESTRIA DOCOL 3/4 UN',
    preco: 21.49,
  },
  {
    id: '0554',
    codigo: '05.54',
    nome: 'ACAB.REGISTRO QUAD.METAL CR ESTRIA DOCOL 3/4 LUXO UN',
    preco: 29.9,
  },
  {
    id: '0555',
    codigo: '05.55',
    nome: 'ACAB.REGISTRO QUAD.METAL BLACK ESTRIA DOCOL 3/4 LUXO UN',
    preco: 29.9,
  },
  {
    id: '0556',
    codigo: '05.56',
    nome: 'ACAB.REGISTRO METAL CR TRIZETA C29 ESTRIA DOCOL 1 1./2 UN',
    preco: 22.9,
  },
  {
    id: '0544',
    codigo: '05.44',
    nome: 'ACAB.REGISTRO METAL CR TRIZETA C57 ESTRIA DOCOL 1 1/2 UN',
    preco: 22.9,
  },
  {
    id: '0549',
    codigo: '05.49',
    nome: 'ACAB.REGISTRO METAL CR ESTRIA DOCOL C45 1 1/2 UN',
    preco: 24.9,
  },
  {
    id: '0553',
    codigo: '05.53',
    nome: 'ACAB.REGISTRO QUAD.METAL .BLACK ESTRIA DOCOL 1 1/2 LUXO UN',
    preco: 29.9,
  },
  {
    id: '0552',
    codigo: '05.52',
    nome: 'ACAB.REGISTRO QUAD.METAL CR ESTRIA DOCOL 1 1/2 LUXO UN',
    preco: 29.99,
  },
  {
    id: '0589',
    codigo: '05.89',
    nome: 'ACAB.QUAD.BARCELONA ESTRIA DOCOL CR 3/4 UN',
    preco: 49.9,
  },
  {
    id: '0590',
    codigo: '05.90',
    nome: 'ACAB.QUAD.BARCELONA ESTRIA DOCOL BLACK 3/4 UN',
    preco: 58.9,
  },
  {
    id: '0591',
    codigo: '05.91',
    nome: 'ACAB.QUAD.VALENCIA CR ESTRIA DOCOL 3/4 UN',
    preco: 48.9,
  },
  {
    id: '0592',
    codigo: '05.92',
    nome: 'ACAB.QUAD.VALENCIA BLACK ESTRIA DOCOL 3/4 UN',
    preco: 52.9,
  },
  {
    id: '0593',
    codigo: '05.93',
    nome: 'ACAB.QUAD.VALENCIA CR ESTRIA DOCOL 1. 1/2 UN',
    preco: 47.9,
  },
  {
    id: '0594',
    codigo: '05.94',
    nome: 'ACAB.QUAD.VALENCIA BLACK ESTRIA DOCOL 1.1/2 UN',
    preco: 51.9,
  },
  {
    id: '0269',
    codigo: '02.69',
    nome: '1000 DUCHA HIG GATILHO ABS CR CLASS 1/4 DN-15/20 UN',
    preco: 46.9,
  },
  {
    id: '0493',
    codigo: '04.93',
    nome: '1100 DUCHA HIG GATILHO ABS C-25 BLACK 1/4 DN-15/20 UN',
    preco: 53.89,
  },
  {
    id: '0144',
    codigo: '01.44',
    nome: '1102 DUCHA HIG CORPO QUAD.GATILHO QUAD.CR 1/4 DN15/20 UN',
    preco: 74.53,
  },
  {
    id: '0490',
    codigo: '04.90',
    nome: '1102 -DUCHA HIG GATILHO QD.CORPO QD.BLACK 1/4 DN15/20 UN',
    preco: 85.32,
  },
  {
    id: '0037',
    codigo: '00.37',
    nome: '1102- DUCHA HIG GATILHO ABS CR C38 DN15-20 UN',
    preco: 69.9,
  },
  {
    id: '0058',
    codigo: '00.58',
    nome: '1102- DUCHA HIG QUAD.METAL GATILHO ABS CR 1/4V DN-15/20 UN',
    preco: 72.9,
  },
  {
    id: '0034',
    codigo: '00.34',
    nome: '1102-DUCHA HIG GATILHO ABS CR C40 1/4V DN-15/20 UN',
    preco: 72.9,
  },
  {
    id: '0035',
    codigo: '00.35',
    nome: '1102- DUCHA HIG GATILHO ABS CR C43 1/4 DN-15/20 UN',
    preco: 66.9,
  },
  {
    id: '0032',
    codigo: '00.32',
    nome: '1102- DUCHA HIG GATILHO ABS CR C44 1/4V DN-15/20 UN',
    preco: 66.9,
  },
  {
    id: '0033',
    codigo: '00.33',
    nome: '1102- DUCHA HIG GATILHO ABS CR C50 1/4V DN-15/20 UN',
    preco: 71.9,
  },
  {
    id: '0386',
    codigo: '03.86',
    nome: '1102- DUCHA HIG GATILHO ABS C63 ALAVANCA 1/4 DN-15/20 UN',
    preco: 69.9,
  },
  {
    id: '0036',
    codigo: '00.36',
    nome: '1102- DUCHA HIG GATILHO ABS CR C66 DN15-20 UN',
    preco: 69.9,
  },
  {
    id: '0063',
    codigo: '00.63',
    nome: '1102- DUCHA HIG QUAD.METAL GATILHO METAL 1/4V DN-15/20 UN',
    preco: 77.9,
  },
  {
    id: '0421',
    codigo: '04.21',
    nome: '1201 DUCHA HIG C44 LUXO CR 1/4 V DN 15/20 UN',
    preco: 99.9,
  },
  {
    id: '0422',
    codigo: '04.22',
    nome: '1201-DUCHA HIG C40 CR LUXO 1/4 V DN 15/20 UN',
    preco: 91.9,
  },
  {
    id: '0298',
    codigo: '02.98',
    nome: '1201-DUCHA HIG C64 CR LUXO 1/4 V DN 15/20 UN',
    preco: 98.9,
  },
  {
    id: '0315',
    codigo: '03.15',
    nome: '1201-DUCHA HIG C65 CR LUXO 1/4 V DN 15/20 UN',
    preco: 89.9,
  },
  {
    id: '0333',
    codigo: '03.33',
    nome: '1201-DUCHA HIG C68 CR LUXO 1/4 V DN 15/20 UN',
    preco: 91.9,
  },
  {
    id: '0597',
    codigo: '05.97',
    nome: '1201-DUCHA HIG VALENCIA CR 1/4 V DN 15/20 UN',
    preco: 113.9,
  },
  {
    id: '0598',
    codigo: '05.98',
    nome: '1201-DUCHA HIG VALENCIA BLACK 1/4 V DN 15/20 UN',
    preco: 149.9,
  },
  {
    id: '0251',
    codigo: '02.51',
    nome: '1201 DUCHA HIG QUAD. LUXO CR 1/4 VOLTA DN 15/20 UN',
    preco: 102.9,
  },
  {
    id: '0259',
    codigo: '02.59',
    nome: '1201 DUCHA HIG QUAD. LUXO BLACK CR 1/4 DN15/20 UN',
    preco: 127.9,
  },
  {
    id: '0393',
    codigo: '03.93',
    nome: 'DUCHA QUAD.BLACK INOX 20X20 ARTICULADO C/BRACO UN',
    preco: 199.9,
  },
  {
    id: '0463',
    codigo: '04.63',
    nome: 'DUCHA QUAD.BLACK INOX 25X25 ARTICULADO C/BRACO UN',
    preco: 244.71,
  },
  {
    id: '0399',
    codigo: '03.99',
    nome: 'DUCHA QUAD.CR INOX 20X20 ARTICULADO C/ BRACO UN',
    preco: 139.9,
  },
  {
    id: '0462',
    codigo: '04.62',
    nome: 'DUCHA QUAD.CR INOX 25X25 ARTICULADO C/ BRACO UN',
    preco: 159.9,
  },
  {
    id: '0527',
    codigo: '05.27',
    nome: 'DUCHA FRIA FLATT QUAD.BLACK ARTICULADO ABS UN',
    preco: 46.33,
  },
  {
    id: '0526',
    codigo: '05.26',
    nome: 'DUCHA FRIA FLATT QUAD.CR ARTICULADO ABS UN',
    preco: 46.33,
  },
  {
    id: '0528',
    codigo: '05.28',
    nome: 'DUCHA FRIA FLATT RED.CR ARTICULADO 4 ABS UN',
    preco: 46.33,
  },
  {
    id: '0582',
    codigo: '05.82',
    nome: 'CHUVEIRO DUCHA RED.CR AUTO LIMPANTE ARTICULAVEL UN',
    preco: 165.9,
  },
  {
    id: '0343',
    codigo: '03.43',
    nome: 'TORN.DE ESFERA JARDIM CADEADO 1/2 UN',
    preco: 19.71,
  },
  {
    id: '0187',
    codigo: '01.87',
    nome: 'TORN.DE ESFERA JARDIM 1/2 X 3/4 UN',
    preco: 17.38,
  },
  {
    id: '0160',
    codigo: '01.60',
    nome: 'TORN.DE ESFERA METAL ALAVANCA MAQ LAVAR 1/2X3/4 UN',
    preco: 32.54,
  },
  {
    id: '0123',
    codigo: '01.23',
    nome: '1126-TORN. P/ BEBEDOURO BABY 1/2 C43 ABS FIT 1/4V UN',
    preco: 34.87,
  },
  {
    id: '0122',
    codigo: '01.22',
    nome: '1128- TORN. JARDIM CURTA CR 1/2 C43 ABS FIT UN',
    preco: 40.93,
  },
  {
    id: '0018',
    codigo: '00.18',
    nome: '1130-TORN.JARDIM PAREDE FIT CHAVETA AM 12CM DN15 1/2 UN',
    preco: 35.9,
  },
  {
    id: '0020',
    codigo: '00.20',
    nome: '1130-TORN. JARDIM PAREDE CHAVETA CR FIT 12CM DN15 1/2 UN',
    preco: 37.21,
  },
  {
    id: '0017',
    codigo: '00.17',
    nome: '1130-TORN.JARDIM PAREDE FIT C44 CR 12CM 1/4 DN15 UN',
    preco: 46.54,
  },
  {
    id: '0083',
    codigo: '00.83',
    nome: '1130-TORN.JARDIM PAREDE FIT C43 CR 12CM DN15/20 H UN',
    preco: 43.09,
  },
  {
    id: '0112',
    codigo: '01.12',
    nome: '1130-TORN.JARDIM PAREDE FIT C66 CR 12CM 1/4 DN15 UN',
    preco: 46.54,
  },
  {
    id: '0022',
    codigo: '00.22',
    nome: '1158-TORN.PIA PAREDE FIT 18CM C43 CR C/ AREJ DN15 HORIZ UN',
    preco: 57.9,
  },
  {
    id: '0023',
    codigo: '00.23',
    nome: '1158-TORN.PIA PAREDE FIT 18CM C44P CR C/ AREJ 1/4 DN15 HORIZ UN',
    preco: 58.2,
  },
  {
    id: '0135',
    codigo: '01.35',
    nome: '1158-TORN.PIA PAREDE FIT 18CM C66 CR 1/4 DN15 HORIZ. UN',
    preco: 58.2,
  },
  {
    id: '0024',
    codigo: '00.24',
    nome: '1160-TORN.PIA PAREDE 25CM C43 CR C/ AREJ DN15 HORIZ UN',
    preco: 64.03,
  },
  {
    id: '0026',
    codigo: '00.26',
    nome: '2158-TORN.PIA PAREDE FIT 18CM C43 CR DN15 HORIZ UN',
    preco: 53.54,
  },
  // NOVO PRODUTO ADICIONADO AQUI
  {
    id: '0027',
    codigo: '00.27',
    nome: '2158-TORN.PIA PAREDE FIT 18CM C44P 1/4V DN15 HORIZ',
    preco: 57.03,
  },
  {
    id: '0028',
    codigo: '00.28',
    nome: '1428-TORN.MAQ LAVAR/TANQ FIT C43 CR DN15 UN',
    preco: 70.09,
  },
  {
    id: '0029',
    codigo: '00.29',
    nome: '1428-TORN.MAQ LAVAR/TANQ FIT C44 CR 1/4 DN15 UN',
    preco: 77.9,
  },
  {
    id: '0073',
    codigo: '00.73',
    nome: '1162-TORN.PIA BM PAREDE FIT C40 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0074',
    codigo: '00.74',
    nome: '1162-TORN.PIA BM PAREDE FIT C50 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0109',
    codigo: '01.09',
    nome: '1162-TORN.PIA BM PAREDE FIT C66 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0072',
    codigo: '00.72',
    nome: '1162-TORN.PIA BM PAREDE FIT C44P MVS CR HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0173',
    codigo: '01.73',
    nome: '1162-TORN.PIA BM PAREDE FIT C38 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0134',
    codigo: '01.34',
    nome: '1162-TORN.PIA BM PAREDE FIT C44P CR 1/4V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0381',
    codigo: '03.81',
    nome: '1162-TORN.PIA BM PAREDE FIT C63 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0115',
    codigo: '01.15',
    nome: '1162-TORN.PIA BM PAREDE FIT C43 CR 1/4V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0409',
    codigo: '04.09',
    nome: '1162-TORN.PIA BM PAREDE FIT C70 CR 1/4 V HORIZONTAL UN',
    preco: 44.9,
  },
  {
    id: '0509',
    codigo: '05.09',
    nome: '1162-TORN.LAVAT.BM PAREDE CR TUBO RETO BAIXO C63 1/4 V DN15 VERT. UN',
    preco: 48.0,
  },
  {
    id: '0133',
    codigo: '01.33',
    nome: '1164-TORN.PIA BM MESA FIT C44P CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0077',
    codigo: '00.77',
    nome: '1164-TORN.PIA BM MESA FIT C50 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0079',
    codigo: '00.79',
    nome: '1164-TORN.PIA BM MESA FIT C40 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0110',
    codigo: '01.10',
    nome: '1164-TORN.PIA BM MESA FIT C66 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0383',
    codigo: '03.83',
    nome: '1164-TORN.PIA BM MESA FIT C63 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0174',
    codigo: '01.74',
    nome: '1164-TORN PIA BM MESA FIT C38 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0114',
    codigo: '01.14',
    nome: '1164-TORN.PIA BM MESA FIT C43 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0410',
    codigo: '04.10',
    nome: '1164-TORN.PIA BM MESA FIT C70 CR 1/4 V VERTICAL UN',
    preco: 46.9,
  },
  {
    id: '0085',
    codigo: '00.85',
    nome: '1193-TORN.LAVATORIO METAL CR MESA FIT C43 DN15 UN',
    preco: 49.9,
  },
  {
    id: '0086',
    codigo: '00.86',
    nome: '1193-TORN.LAVATORIO METAL CR MESA FIT C44 1/4 DN15 UN',
    preco: 50.04,
  },
  {
    id: '0087',
    codigo: '00.87',
    nome: '1194-TORN.LAVATORIO MESA C50 CR 1/4 V DN15 VERT. ABS UN',
    preco: 58.2,
  },
  {
    id: '0088',
    codigo: '00.88',
    nome: '1194-TORN.LAVATORIO MESA C40 CR 1/4 V DN15 VERT.ABS UN',
    preco: 67.9,
  },
  {
    id: '0051',
    codigo: '00.51',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C44 CR 1/4 V DN15 VERT. UN',
    preco: 47.41,
  },
  {
    id: '0548',
    codigo: '05.48',
    nome: '1194-TORN.LAVATORIO MESA C43G CR 1/4 V DN15 VERT. UN',
    preco: 64.69,
  },
  {
    id: '0057',
    codigo: '00.57',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C44P CR 1/4 V DN-15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0052',
    codigo: '00.52',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C40 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0053',
    codigo: '00.53',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C50 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0200',
    codigo: '02.00',
    nome: '1195-TORN.LAVAT.MESA (BM) C50 CR ABS MVS DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0055',
    codigo: '00.55',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C43 CR 1/4 V DN-15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0111',
    codigo: '01.11',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C66 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0382',
    codigo: '03.82',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C63 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0175',
    codigo: '01.75',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C38 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0408',
    codigo: '04.08',
    nome: '1195-TORN.LAVAT.MESA (BM) FIT C70 CR 1/4 V DN15 VERTICAL UN',
    preco: 45.9,
  },
  {
    id: '0508',
    codigo: '05.08',
    nome: '1195-TORN.LAVAT.MESA (BM) QUAD. C63 CR TUBO ALTO 1/4 V DN15 VERT. UN',
    preco: 66.96,
  },
  {
    id: '0392',
    codigo: '03.92',
    nome: '2295-TORN.LAVAT.BM CLINICA HOSP. ALAVANCA CR 1/4 V DN15 VERT. UN',
    preco: 89.9,
  },
  {
    id: '0332',
    codigo: '03.32',
    nome: '2195-TORN.LAVAT.BM MESA CR PRESMATIC AUTOMATICA DN15 VERT. UN',
    preco: 139.32,
  },
  {
    id: '0145',
    codigo: '01.45',
    nome: '1170-TORN.LAVAT.MESA CR PRESMATIC AUTOMATICA DN15 UN',
    preco: 99.03,
  },
  {
    id: '0239',
    codigo: '02.39',
    nome: '1173-VALVULA MICTORIO PRESMATIC AUTOMATICA CR DN15/20 HORIZ. UN',
    preco: 95.53,
  },
  {
    id: '0434',
    codigo: '04.34',
    nome: '1171-TORN.LAVAT.MESA PRESMATIC LUXO CR AUTOMATICA DN15 UN',
    preco: 134.0,
  },
  {
    id: '0281',
    codigo: '02.81',
    nome: '1167-TORN.FILTRO PAREDE FIT C38 CR 1/4 V DN15/20 UN',
    preco: 145.68,
  },
  {
    id: '0358',
    codigo: '03.58',
    nome: '1167-TORN.FILTRO PAREDE FIT C44 CR 1/4 V DN15/20 UN',
    preco: 143.35,
  },
  {
    id: '0328',
    codigo: '03.28',
    nome: '1167-TORN.FILTRO PAREDE FLEX LUXO C65 BLACK 1/4 V DN15/20 UN',
    preco: 170.18,
  },
  {
    id: '0505',
    codigo: '05.05',
    nome: '1167-TORN.FILTRO PAREDE GOURMET C63 CR CONE FLEX 1/4 V DN15/20 UN',
    preco: 160.92,
  },
  {
    id: '0506',
    codigo: '05.06',
    nome: '1167-TORN.FILTRO PAREDE C63 BLACK GOURMET FIT FLEX 1/4 V DN15/20 UN',
    preco: 160.92,
  },
  {
    id: '0507',
    codigo: '05.07',
    nome: '1167-TORN.FILTRO PAREDE FLEX C63 VERMELHA 1/4 V DN15/20 UN',
    preco: 160.92,
  },
  {
    id: '0282',
    codigo: '02.82',
    nome: '1167-TORN.FILTRO PAREDE FIT C66 CR 1/4 V DN15/20 UN',
    preco: 145.68,
  },
  {
    id: '0327',
    codigo: '03.27',
    nome: '1167-TORN.FILTRO PAREDE C65 VERMELHA GOURMET FIT FLEX 1/4 V DN15/20 UN',
    preco: 170.18,
  },
  {
    id: '0504',
    codigo: '05.04',
    nome: '1168-TORN.C/FILTRO BANC.C63 CR GOURMET CONE FLEX.LX 1/4 V DN15/20 UN',
    preco: 175.93,
  },
  {
    id: '0503',
    codigo: '05.03',
    nome: '1168-TORN.C/FILTRO BANC.LUXO CONE FLEX C66 CR 1/4 V DN15/20 UN',
    preco: 175.93,
  },
  {
    id: '0365',
    codigo: '03.65',
    nome: '1168-TORN.C/FILTRO BANC.C65 CR LUXO 1/4 V DN15/20 UN',
    preco: 174.89,
  },
  {
    id: '0329',
    codigo: '03.29',
    nome: '1168-TORN.C/FILTRO BANC.FLEX C65 BLACK 1/4 V DN15/20 UN',
    preco: 194.67,
  },
  {
    id: '0330',
    codigo: '03.30',
    nome: '1168-TORN.C/FILTRO BANC.FLEX C65 VERMELHA 1/4 V DN15/20 UN',
    preco: 194.67,
  },
  {
    id: '0280',
    codigo: '02.80',
    nome: '1168-TORN.C/FILTRO BANC.LUXO C66 CR 1/4 V DN15/20 UN',
    preco: 174.84,
  },
  {
    id: '0576',
    codigo: '05.76',
    nome: '1168-TORN.COZINHA MESA CR C66 SAIDA P/ FILTRO 1/4 DN15 UN',
    preco: 150.12,
  },
  {
    id: '0278',
    codigo: '02.78',
    nome: '1168-TORN.C/FILTRO BANC.LUXO C44 CR 1/4 V DN15/20 UN',
    preco: 174.84,
  },
  {
    id: '0511',
    codigo: '05.11',
    nome: '1168-TORN.C/FILTRO BANC.CONE FLEX C65 CR LUXO 1/4 V UN',
    preco: 185.76,
  },
  {
    id: '0316',
    codigo: '03.16',
    nome: '1168-TORN.C/FILTRO BANC.FLEX C68 BLACK 1/4 V DN15/20 UN',
    preco: 194.67,
  },
  {
    id: '0323',
    codigo: '03.23',
    nome: '1168-TORN.C/FILTRO BANC.FLEX C68 VERMELHA 1/4 V DN15/20 UN',
    preco: 194.67,
  },
  {
    id: '0279',
    codigo: '02.79',
    nome: '1168-TORN.C/FILTRO BANC.C68 CR LUXO 1/4 V DN15/20 UN',
    preco: 174.84,
  },
  {
    id: '0178',
    codigo: '01.78',
    nome: '2195-TORN.LAVAT.BM MESA C-70 CR LUXO 1/4 V DN15 VERTICAL UN',
    preco: 79.9,
  },
  {
    id: '0130',
    codigo: '01.30',
    nome: '2195-TORN.LAVAT.BM MESA C65 CR LUXO 1/4 V DN15 VERTICAL UN',
    preco: 79.9,
  },
  {
    id: '0146',
    codigo: '01.46',
    nome: '2195-TORN.LAVAT.BM MESA C68 CR LUXO 1/4 V DN15 VERTICAL UN',
    preco: 79.9,
  },
  {
    id: '0147',
    codigo: '01.47',
    nome: '2195-TORN.LAVAT.BM MESA C40 CR LUXO 1/4 V DN15 VERTICAL UN',
    preco: 79.9,
  },
  {
    id: '0148',
    codigo: '01.48',
    nome: '2195-TORN.LAVAT.BM MESA C44 CR LUXO 1/4 V DN15 VERTICAL UN',
    preco: 79.9,
  },
  {
    id: '0180',
    codigo: '01.80',
    nome: '2162-TORN.PIA BM PAREDE LUXO C70 CR AREJ ARTIC 1/4 V HORIZ. UN',
    preco: 89.9,
  },
  {
    id: '0150',
    codigo: '01.50',
    nome: '2162-TORN PIA BM PAREDE C68 CR LUXO AREJ ARTIC 1/4 V HORIZ. UN',
    preco: 89.9,
  },
  {
    id: '0152',
    codigo: '01.52',
    nome: '2162-TORN.PIA BM PAREDE LUXO C44 CR AREJ ARTIC 1/4 V HORIZ UN',
    preco: 93.19,
  },
  {
    id: '0179',
    codigo: '01.79',
    nome: '2164-TORN.PIA BM MESA C70 LUXO CR 1/4 V AREJ ARTIC DN15 UN',
    preco: 93.19,
  },
  {
    id: '0129',
    codigo: '01.29',
    nome: '2164-TORN.PIA BM MESA C65 CR LUXO 1/4 V AREJA ARTIC. DN15 VERT. UN',
    preco: 93.19,
  },
  {
    id: '0579',
    codigo: '05.79',
    nome: '2395-TORN.LAVAT.BM MESA QUAD.C65 CR LUXO 1/4 V DN15 VERT. UN',
    preco: 75.9,
  },
  {
    id: '0154',
    codigo: '01.54',
    nome: '2164-TORN.PIA BM MESA C68 CR LUXO 1/4 V AREJ ARTIC DN15 VERT.UN',
    preco: 93.19,
  },
  {
    id: '0155',
    codigo: '01.55',
    nome: '2164-TORN.PIA BM MESA C40 LUXO CR 1/4 V AREJ ARTIC DN15 VERT.UN',
    preco: 93.19,
  },
  {
    id: '0156',
    codigo: '01.56',
    nome: '2164-TORN.PIA BM MESA C44 CR LUXO 1/4 V AREJ ARTIC DN15 VERT.UN',
    preco: 93.19,
  },
  {
    id: '0157',
    codigo: '01.57',
    nome: '2164-TORN PIA BM MESA C43G CR LUXO 1/4 V AREJ ARTIC DN15 VERT. UN',
    preco: 93.19,
  },
  {
    id: '0370',
    codigo: '03.70',
    nome: '2362-TORN.PIA BM PAREDE LUXO C65 1/4 HORIZ. UN',
    preco: 88.9,
  },
  {
    id: '0419',
    codigo: '04.19',
    nome: '1162-TORN. PIA BM PAREDE GOURMET C66 CONE CR FIT 1/4V 5/8 HORIZ. UN',
    preco: 65.9,
  },
  {
    id: '0403',
    codigo: '04.03',
    nome: '1162-TORN. PIA BM PAREDE GOURMET C63 CONE CR FIT 1/4V 5/8 HORIZ. UN',
    preco: 65.9,
  },
  {
    id: '0420',
    codigo: '04.20',
    nome: '1162-TORN. PIA BM PAREDE GOURMET C66 BLACK FIT 1/4 V HORIZ. UN',
    preco: 69.9,
  },
  {
    id: '0413',
    codigo: '04.13',
    nome: '1162-TORN. PIA BM PAREDE GOURMET C63 BLACK FIT 1/4 V 5/8 HORIZ UN',
    preco: 69.9,
  },
  {
    id: '0414',
    codigo: '04.14',
    nome: '1162-TORN. PIA BM PAREDE GOURMET C63 VERM.FIT 1/4 V. 5/8 HORIZ. UN',
    preco: 73.36,
  },
  {
    id: '0449',
    codigo: '04.49',
    nome: '1164-TORN. PIA BM MESA GOURMET C66 CONE CR FIT 1/4V VERT.UN',
    preco: 72.2,
  },
  {
    id: '0402',
    codigo: '04.02',
    nome: '1164-TORN. PIA BM MESA GOURMET C63 CONE CR FIT 1/4V VERT. UN',
    preco: 72.2,
  },
  {
    id: '0411',
    codigo: '04.11',
    nome: '1164-TORN. PIA BM MESA GOURMET C63 PRETA FIT 1/4 V VERT. UN',
    preco: 74.53,
  },
  {
    id: '0412',
    codigo: '04.12',
    nome: '1164-TORN. PIA BM MESA GOURMET C63 VERMELHA FIT 1/4 V VERT.UN',
    preco: 74.53,
  },
  {
    id: '0450',
    codigo: '04.50',
    nome: '2164-TORN.PIA BM MESA GOURMET C66 PRETA LUXO 1/4V 3/4 DN15 VERTICAL UN',
    preco: 96.69,
  },
  {
    id: '0452',
    codigo: '04.52',
    nome: '2162-TORN.PIA BM PAREDE GOURMET C66 PRETA LUXO 1/4 V 3/4 HORIZ UN',
    preco: 96.69,
  },
  {
    id: '0453',
    codigo: '04.53',
    nome: '2162-TORN.PIA BM PAREDE GOURMET C66 VERMELHA LUXO 1/4 V 3/4 HORIZ UN',
    preco: 96.69,
  },
  {
    id: '0305',
    codigo: '03.05',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C65 BLACK LUXO 1/4 HORIZ.UN',
    preco: 102.9,
  },
  {
    id: '0306',
    codigo: '03.06',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C65 VERMELHA LUXO 1/4 V UN',
    preco: 111.9,
  },
  {
    id: '0307',
    codigo: '03.07',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C68 BLACK LUXO 1/4 V HORIZ. UN',
    preco: 102.9,
  },
  {
    id: '0352',
    codigo: '03.52',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C65 CINZA LUXO 1/4 HORIZ. UN',
    preco: 106.9,
  },
  {
    id: '0354',
    codigo: '03.54',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C68 LUXO CINZA 1/4 HORIZ. UN',
    preco: 106.9,
  },
  {
    id: '0356',
    codigo: '03.56',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C65 BRANCA LUXO 1/4 V HORIZ. UN',
    preco: 115.49,
  },
  {
    id: '0299',
    codigo: '02.99',
    nome: '2262-TORN.PIA BM PAREDE GOURMET C68 CINZA LUXO 1/4 V HORIZ.UN',
    preco: 99.9,
  },
  {
    id: '0300',
    codigo: '03.00',
    nome: '2264-TORN.PIA MESA BM GOURMET C65 VERMELHA LUXO 1/4 V DN15 UN',
    preco: 109.9,
  },
  {
    id: '0303',
    codigo: '03.03',
    nome: '2264-TORN.PIA MESA BM GOURMET C64 BLACK LUXO 1/4 V DN15 VERT. UN',
    preco: 105.9,
  },
  {
    id: '0347',
    codigo: '03.47',
    nome: '2264-TORN.PIA MESA BM GOURMET C65 CINZA LUXO 1/4 V DN15 UN',
    preco: 105.9,
  },
  {
    id: '0350',
    codigo: '03.50',
    nome: '2264-TORN.PIA MESA BM GOURMET C65 BRANCA LUXO 1/4 V DN15 UN',
    preco: 112.9,
  },
  {
    id: '0379',
    codigo: '03.79',
    nome: '2264-TORN.PIA MESA BM GOURMET C70 VERMELHA LUXO 1/4 V DN15 VERT. UN',
    preco: 111.9,
  },
  {
    id: '0455',
    codigo: '04.55',
    nome: '2164-TORN.PIA BM MESA GOURMET C65 CONE BLACK LUXO 1/4 DN15 VERT. UN',
    preco: 94.5,
  },
  {
    id: '0456',
    codigo: '04.56',
    nome: '2164-TORN.PIA BM MESA GOURMET C65 CONE VERMELHA LUXO 1/4 V DN15 UN',
    preco: 94.5,
  },
  {
    id: '0457',
    codigo: '04.57',
    nome: '2162-TORN.PIA BM PAREDE GOURMET C65 BLACK CONE LUXO 1/4V 3/4 HORIZ. UN',
    preco: 95.9,
  },
  {
    id: '0458',
    codigo: '04.58',
    nome: '2162-TORN.PIA BM PAREDE GOURMET C65 VERMELHA CONE LUXO 1/4 V 3/4 UN',
    preco: 95.9,
  },
  {
    id: '0495',
    codigo: '04.95',
    nome: '2164-TORN.PIA BM MESA GOURMET C65 CONE CINZA LUXO 1/4V DN15 VERT. UN',
    preco: 95.9,
  },
  {
    id: '0496',
    codigo: '04.96',
    nome: '2162-TORN.PIA BM PAREDE GOURMET C65 CINZA CONE LUXO 1/4 V 3/4 HORIZ. UN',
    preco: 95.9,
  },
  {
    id: '0521',
    codigo: '05.21',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 CONE BLACK 1/4 DN15 VERT. UN',
    preco: 111.9,
  },
  {
    id: '0522',
    codigo: '05.22',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 CONE VERMELHA 1/4 DN15 VERT. UN',
    preco: 111.9,
  },
  {
    id: '0523',
    codigo: '05.23',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 CONE CINZA 1/4 DN15 VERT. UN',
    preco: 115.0,
  },
  {
    id: '0533',
    codigo: '05.33',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 BLACK 1/4 V DN15 VERTICAL UN',
    preco: 124.2,
  },
  {
    id: '0534',
    codigo: '05.34',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 CINZA 1/4 V DN15 VERTICAL UN',
    preco: 124.2,
  },
  {
    id: '0535',
    codigo: '05.35',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C65 VERMELHA 1/4 V DN15 VERTICAL UN',
    preco: 132.9,
  },
  {
    id: '0551',
    codigo: '05.51',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C69 VERMELHA 1/4 V DN15 VERTICAL UN',
    preco: 139.0,
  },
  {
    id: '0182',
    codigo: '01.82',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C69 BLACK 1/4 V DN15 VERTICAL UN',
    preco: 139.0,
  },
  {
    id: '0183',
    codigo: '01.83',
    nome: '2364-TORN.PIA BANC.QUAD.GOURMET C69 CINZA 1/4 V DN15 VERTICAL UN',
    preco: 139.0,
  },
  {
    id: '0223',
    codigo: '02.23',
    nome: '4002-TORN.LAVAT.CLASS C31 CR B. BAIXA INCL.45 1/4V DN15 UN',
    preco: 138.0,
  },
  {
    id: '0226',
    codigo: '02.26',
    nome: '4002-TORN.LAVAT.BANC.CLASS CR QUAD. B. BAIXA INCL.45 1/4V DN15 UN',
    preco: 142.9,
  },
  {
    id: '0254',
    codigo: '02.54',
    nome: '4002-TORN.LAVAT.CLASS C66 FIT CR B. BAIXA INCL.45 1/4V DN15 UN',
    preco: 98.9,
  },
  {
    id: '0256',
    codigo: '02.56',
    nome: '4002-TORN.LAVAT.BANC.CLASS CR QUAD.LUXO B.BAIXA INCL.45 1/4V DN15 UN',
    preco: 209.9,
  },
  {
    id: '0229',
    codigo: '02.29',
    nome: '4002-TORN.LAVAT.BANC.CLASS BLACK QUAD. B. BAIXA INCL.45 1/4V DN15 UN',
    preco: 144.9,
  },
  {
    id: '0312',
    codigo: '03.12',
    nome: '4002-TORN.LAVAT.BANC.CLASS BLACK QUAD. B. BAIXA LUXO 1/4V DN15 UN',
    preco: 203.9,
  },
  {
    id: '0222',
    codigo: '02.22',
    nome: '4003-TORN.LAVAT.BICA ALTA INCL.90 CLASS C31 CR 1/4V DN15 UN',
    preco: 158.9,
  },
  {
    id: '0225',
    codigo: '02.25',
    nome: '4003-TORN.LAVAT.BICA ALTA INCL.90 CLASS QD CR 1/4V DN15 UN',
    preco: 165.0,
  },
  {
    id: '0258',
    codigo: '02.58',
    nome: '4003-TORN.LAVAT.BICA ALTA QUAD. LUXO CR DN15 UN',
    preco: 159.9,
  },
  {
    id: '0228',
    codigo: '02.28',
    nome: '4003-TORN.LAVAT.BANC.CLASS LUXO QUAD.BLACK B. ALTA INCL.90 1/4V DN15 UN',
    preco: 162.9,
  },
  {
    id: '0221',
    codigo: '02.21',
    nome: '4059-TORN.LAVAT.BICA ALTA INCL.45 CLASS C31 CR 1/4V UN',
    preco: 149.0,
  },
  {
    id: '0224',
    codigo: '02.24',
    nome: '4059-TORN.LAVAT.BANC.B. ALTA CLASS QUAD.CR INCL.45 1/4V DN15 UN',
    preco: 158.9,
  },
  {
    id: '0255',
    codigo: '02.55',
    nome: '4059-TORN.LAVAT.BANC.CLASS CR C66 FIT B. ALTA INCL.45 1/4V DN15 UN',
    preco: 122.47,
  },
  {
    id: '0257',
    codigo: '02.57',
    nome: '4059-TORN.LAVAT.BANC.CLASS QUAD LUXO CR B. ALTA INCL.45 DN15 1/4V UN',
    preco: 218.9,
  },
  {
    id: '0227',
    codigo: '02.27',
    nome: '4059-TORN.LAVAT.BANC.CLASS BLACK QUAD B. ALTA INCL.45 1/4V DN15 UN',
    preco: 155.9,
  },
  {
    id: '0311',
    codigo: '03.11',
    nome: '4059-TORN.LAVAT.BANC.CLASS QUAD.BLACK LUXO B. ALTA INCL.45 DN15 1/4V UN',
    preco: 206.9,
  },
  {
    id: '0337',
    codigo: '03.37',
    nome: '4060-TORN.LAVAT.QUAD. BLACK B. BAIXA 45 LINK 1/4V UN',
    preco: 91.69,
  },
  {
    id: '0149',
    codigo: '01.49',
    nome: '4060-TORN.LAVAT.QUAD.CR B. BAIXA 45 LINK 1/4V UN',
    preco: 91.69,
  },
  {
    id: '0230',
    codigo: '02.30',
    nome: 'TORN. MISTURADOR MONOC.COZ. BANCADA ALTA GATIL METAL UN',
    preco: 699.9,
  },
  {
    id: '0387',
    codigo: '03.87',
    nome: 'TORN. MISTURADOR MONOC. CROMADA COZ. BANCADA UN',
    preco: 249.9,
  },
  {
    id: '0389',
    codigo: '03.89',
    nome: 'TORN. MISTURADOR MONOC. PRETO FOSCO COZ. BANCADA UN',
    preco: 249.9,
  },
  {
    id: '0510',
    codigo: '05.10',
    nome: 'TORN.COZINHA BANC.GOURMET FLEX LUXO CR P/AGUA FRIA UN',
    preco: 329.9,
  },
  {
    id: '0537',
    codigo: '05.37',
    nome: 'TORN. LAVAT. LEVEL MONOCOMANDO CR BAIXA UN',
    preco: 229.0,
  },
  {
    id: '0538',
    codigo: '05.38',
    nome: 'TORN. LAVAT. LEVEL MONOCOMANDO BLACK BAIXA UN',
    preco: 249.9,
  },
  {
    id: '0539',
    codigo: '05.39',
    nome: 'TORN. LAVAT. LEVEL MONOCOMANDO CR ALTA UN',
    preco: 339.9,
  },
  {
    id: '0540',
    codigo: '05.40',
    nome: 'TORN. LAVAT. LEVEL MONOCOMANDO BLACK ALTA UN',
    preco: 349.9,
  },
  {
    id: '0580',
    codigo: '05.80',
    nome: 'TORNEIRA LAVATORIO MESA CR BICA BAIXA UN',
    preco: 159.9,
  },
  {
    id: '0581',
    codigo: '05.81',
    nome: 'TORNEIRA LAVATORIO MESA PRETA BICA BAIXA UN',
    preco: 159.9,
  },
  {
    id: '0530',
    codigo: '05.30',
    nome: '1198-TORNEIRA LAVAT.C33 CR BICA ALTA MESA POLO UN',
    preco: 236.52,
  },
  {
    id: '0531',
    codigo: '05.31',
    nome: '1198-TORNEIRA LAVAT.C33 BLACK BICA ALTA MESA POLO UN',
    preco: 249.9,
  },
  {
    id: '0353',
    codigo: '03.53',
    nome: 'TUBO FLEX SILICONE G PRETO 3/4 PORCA ACO INOX J SIMPLES UN',
    preco: 46.54,
  },
  {
    id: '0355',
    codigo: '03.55',
    nome: 'TUBO FLEX SILICONE G VERMELHO 3/4 PORCA ACO INOX J SIMPLES UN',
    preco: 46.54,
  },
  {
    id: '0346',
    codigo: '03.46',
    nome: 'TUBO FLEX SILICONE G BRANCO 3/4 PORCA ACO INOX J SIMPLES UN',
    preco: 46.54,
  },
  {
    id: '0349',
    codigo: '03.49',
    nome: 'TUBO FLEX SILICONE G CINZA 3/4 PORCA ACO INOX J SIMPLES UN',
    preco: 46.54,
  },
  {
    id: '0512',
    codigo: '05.12',
    nome: 'TUBO FLEX SILICONE PRETO CONE G 3/4 PORCA ACO INOX UN',
    preco: 47.41,
  },
  {
    id: '0514',
    codigo: '05.14',
    nome: 'TUBO FLEX SILICONE VERMELHO CONE G 3/4 PORCA ACO INOX UN',
    preco: 47.41,
  },
  {
    id: '0513',
    codigo: '05.13',
    nome: 'TUBO FLEX SILICONE CINZA CONE G 3/4 PORCA ACO INOX UN',
    preco: 47.41,
  },
  {
    id: '0562',
    codigo: '05.62',
    nome: 'TUBO FLEX CONE PORCA METAL CROMADO 1/2 UN',
    preco: 32.94,
  },
  {
    id: '0563',
    codigo: '05.63',
    nome: 'TUBO FLEX CONE PORCA METAL CROMADO 3/4 UN',
    preco: 43.09,
  },
  {
    id: '0560',
    codigo: '05.60',
    nome: 'TUBO FLEX SILICONE 1/2 PORCA METAL PRETO UN',
    preco: 36.61,
  },
  {
    id: '0561',
    codigo: '05.61',
    nome: 'TUBO FLEX SILICONE 1/2 PORCA METAL VERMELHO UN',
    preco: 36.61,
  },
  {
    id: '0068',
    codigo: '00.68',
    nome: '1509-REG.GAVETA C40 CR 3/4 METAL DN20 UN',
    preco: 76.9,
  },
  {
    id: '0069',
    codigo: '00.69',
    nome: '1509-REG.GAVETA C44 CR 3/4 METAL DN20 UN',
    preco: 74.9,
  },
  {
    id: '0070',
    codigo: '00.70',
    nome: '1509-REG.GAVETA C50 CR 3/4 METAL DN20 UN',
    preco: 74.9,
  },
  {
    id: '0167',
    codigo: '01.67',
    nome: '1509-REG.GAVETA C43G CR 3/4 METAL DN20 UN',
    preco: 75.9,
  },
  {
    id: '0237',
    codigo: '02.37',
    nome: '1509-REG.GAVETA QUADRADO 3/4 METAL DN20 UN',
    preco: 75.9,
  },
  {
    id: '0274',
    codigo: '02.74',
    nome: '1509-REG.GAVETA C64 3/4 METAL DN20 UN',
    preco: 82.9,
  },
  {
    id: '0071',
    codigo: '00.71',
    nome: '1509-REG.GAVETA BRUTO VOLANTE 3/4 METAL DN20 UN',
    preco: 54.9,
  },
  {
    id: '0491',
    codigo: '04.91',
    nome: '1509-REG.GAVETA BRUTO VOLANTE 1 1/2 METAL DN40 UN',
    preco: 114.37,
  },
  {
    id: '0081',
    codigo: '00.81',
    nome: '1509-REG.GAVETA C50 CR 1 1/2 METAL DN40 UN',
    preco: 147.9,
  },
  {
    id: '0080',
    codigo: '00.80',
    nome: '1509-REG.GAVETA C40 CR 1 1/2 METAL DN40 UN',
    preco: 149.9,
  },
  {
    id: '0082',
    codigo: '00.82',
    nome: '1509-REG.GAVETA C44 CR 1 1/2 METAL DN40 UN',
    preco: 147.9,
  },
  {
    id: '0276',
    codigo: '02.76',
    nome: '1509-REG.GAVETA C64 1 1/2 METAL DN40 UN',
    preco: 159.9,
  },
  {
    id: '0362',
    codigo: '03.62',
    nome: '1509-REG.GAVETA QUADRADO 1 1/2 METAL DN40 UN',
    preco: 159.9,
  },
  {
    id: '0369',
    codigo: '03.69',
    nome: 'BASE REGISTRO PRESSAO 1416 3/4 METAL TECH UN',
    preco: 39.85,
  },
  {
    id: '0466',
    codigo: '04.66',
    nome: '1509-BASE REGISTRO GAVETA 3/4 METAL TECH UN',
    preco: 58.2,
  },
  {
    id: '0093',
    codigo: '00.93',
    nome: '1400-REGISTRO PRESSAO BRUTO 3/4 DN20 UN',
    preco: 30.9,
  },
  {
    id: '0188',
    codigo: '01.88',
    nome: '1416-REGISTRO PRESSAO C50 ABS 3/4 DN20 UN',
    preco: 48.6,
  },
  {
    id: '0091',
    codigo: '00.91',
    nome: '1416-REGISTRO PRESSAO C43G 3/4 DN20 UN',
    preco: 53.54,
  },
  {
    id: '0171',
    codigo: '01.71',
    nome: '1416-REGISTRO PRESSAO C43P FIT 3/4 DN20 UN',
    preco: 46.54,
  },
  {
    id: '0092',
    codigo: '00.92',
    nome: '1416-REGISTRO PRESSAO C50 METAL 3/4 DN20 UN',
    preco: 55.54,
  },
  {
    id: '0090',
    codigo: '00.90',
    nome: '1416-REGISTRO PRESSAO C40 3/4 DN20 UN',
    preco: 55.54,
  },
  {
    id: '0089',
    codigo: '00.89',
    nome: '1416-REGISTRO PRESSAO C44 3/4 DN20 UN',
    preco: 55.54,
  },
  {
    id: '0273',
    codigo: '02.73',
    nome: '1416-REGISTRO PRESSAO C64 3/4 DN20 UN',
    preco: 59.9,
  },
  {
    id: '0172',
    codigo: '01.72',
    nome: '1416-REGISTRO PRESSAO QUAD. CR 3/4 DN20 UN',
    preco: 55.9,
  },
  {
    id: '0094',
    codigo: '00.94',
    nome: '1400-REGISTRO PRESSAO BRUTO 1/2 DN20 UN',
    preco: 29.9,
  },
  {
    id: '0097',
    codigo: '00.97',
    nome: '1416-REGISTRO PRESSAO C50 1/2 DN15 UN',
    preco: 55.9,
  },
  {
    id: '0098',
    codigo: '00.98',
    nome: '1416-REGISTRO PRESSAO C43G 1/2 DN15 UN',
    preco: 55.9,
  },
  {
    id: '0096',
    codigo: '00.96',
    nome: '1416-REGISTRO PRESSAO C44 1/2 DN15 UN',
    preco: 53.54,
  },
  {
    id: '0095',
    codigo: '00.95',
    nome: '1416-REGISTRO PRESSAO C40 1/2 DN15 UN',
    preco: 55.9,
  },
  {
    id: '0158',
    codigo: '01.58',
    nome: 'REGISTRO ESFERA ALAVANCA 3/4 METAL UN',
    preco: 27.87,
  },
  {
    id: '0159',
    codigo: '01.59',
    nome: 'REGISTRO ESFERA ALAVANCA 1 METAL UN',
    preco: 43.9,
  },
  {
    id: '0367',
    codigo: '03.67',
    nome: 'REGISTRO ESFERA ALAVANCA 1 1/2 METAL UN',
    preco: 77.9,
  },
  {
    id: '0401',
    codigo: '04.01',
    nome: 'REGISTRO ESFERA ALAVANCA 1/2 METAL UN',
    preco: 17.5,
  },
  {
    id: '0064',
    codigo: '00.64',
    nome: 'CARTUCHO CERAMICA 1/4 VOLTA M22 DECA UN',
    preco: 13.9,
  },
  {
    id: '0065',
    codigo: '00.65',
    nome: 'CARTUCHO CERAMICA 1/4 VOLTA M18 DECA UN',
    preco: 9.9,
  },
  {
    id: '0405',
    codigo: '04.05',
    nome: 'CARTUCHO CERAMICO 1/4 VOLTA M22 DOCOL UN',
    preco: 12.99,
  },
  {
    id: '0019',
    codigo: '00.19',
    nome: 'CARTUCHO CERAMICO 1/4 VOLTA M18 DECA CURTO UN',
    preco: 8.49,
  },
  {
    id: '0107',
    codigo: '01.07',
    nome: 'CASTELO C CHAVETA AMARELA COD1011 UN',
    preco: 10.99,
  },
  {
    id: '0385',
    codigo: '03.85',
    nome: 'REPARO REGISTRO 1416 R2 SOBE E DESCE UN',
    preco: 16.21,
  },
  {
    id: '0021',
    codigo: '00.21',
    nome: 'REPARO REGISTRO KELLY COD 207 UN',
    preco: 29.9,
  },
  {
    id: '0137',
    codigo: '01.37',
    nome: 'REPARO REG 1416 UNIVERSAL R4 MPS COD 1416 R4 UN',
    preco: 24.9,
  },
  {
    id: '0136',
    codigo: '01.36',
    nome: 'REPARO REG 1416 PARADO M18/R4 METAL TECH COD 7408 UN',
    preco: 26.9,
  },
  {
    id: '0099',
    codigo: '00.99',
    nome: 'REPARO REGISTRO DECA C CASTELO COD 213C UN',
    preco: 34.9,
  },
  {
    id: '0100',
    codigo: '01.00',
    nome: 'REPARO REGISTRO DECA S CASTELO COD 213 UN',
    preco: 24.9,
  },
  {
    id: '0101',
    codigo: '01.01',
    nome: 'REPARO REGISTRO DOCOL 217 UN',
    preco: 40.71,
  },
  {
    id: '0104',
    codigo: '01.04',
    nome: 'REPARO REGISTRO NYLON MPS-FORUSI COD 205 UN',
    preco: 22.04,
  },
  {
    id: '0105',
    codigo: '01.05',
    nome: 'REPARO TORNEIRA UNIVERSAL R21 COD 3409 UN',
    preco: 19.71,
  },
  {
    id: '0108',
    codigo: '01.08',
    nome: 'REPARO SOS REGISTRO R21/8 COD 70 UN',
    preco: 30.9,
  },
  {
    id: '0113',
    codigo: '01.13',
    nome: 'REPARO REG 1416 UNIVERSAL R21/8 BENDRA UN',
    preco: 25.38,
  },
  {
    id: '0138',
    codigo: '01.38',
    nome: 'REPARO TORNEIRA MVI R2 COD 1413 R2 UN',
    preco: 19.59,
  },
  {
    id: '0139',
    codigo: '01.39',
    nome: 'REPARO TORNEIRA MVI R1 COD 1413 R1 UN',
    preco: 16.9,
  },
  {
    id: '0494',
    codigo: '04.94',
    nome: 'REPARO REGISTRO 1/4V PADRAO DECA UN',
    preco: 32.9,
  },
  {
    id: '0120',
    codigo: '01.20',
    nome: 'REPARO SOS REGISTRO R18/2 COD 066 UN',
    preco: 25.54,
  },
  {
    id: '0169',
    codigo: '01.69',
    nome: 'CASTELO P/ TORNEIRA ESTRIA CR M18 UN',
    preco: 9.9,
  },
  {
    id: '0435',
    codigo: '04.35',
    nome: 'S.O.S REGISTRO 10X1 BLISTER UN',
    preco: 43.09,
  },
  {
    id: '0103',
    codigo: '01.03',
    nome: 'SALVA REG SOS ACAB. C50 ROSCA 6 A 25 COD.067 UN',
    preco: 67.9,
  },
  {
    id: '0232',
    codigo: '02.32',
    nome: 'AREJADOR ARTICULADO METAL 3/4 UN',
    preco: 17.38,
  },
  {
    id: '0241',
    codigo: '02.41',
    nome: 'VEDANTE DE BORRACHA 1006 1/2 50UN PT',
    preco: 24.38,
  },
  {
    id: '0240',
    codigo: '02.40',
    nome: 'VEDANTE DE BORRACHA 1067 3/4 50UN PT',
    preco: 30.21,
  },
  {
    id: '0243',
    codigo: '02.43',
    nome: 'VEDANTE DE BORRACHA PADRAO DECA 3/4 20 PT',
    preco: 34.87,
  },
  {
    id: '0192',
    codigo: '01.92',
    nome: 'VEDANTE CARRAPETA 1/2 C/ 20UN PACOTE PT',
    preco: 16.21,
  },
  {
    id: '0047',
    codigo: '00.47',
    nome: 'CESTINHA VALVULA AMERICANA CROMADA ABS UN',
    preco: 3.84,
  },
  {
    id: '0433',
    codigo: '04.33',
    nome: 'CESTINHA VALVULA AMERICANA INOX CROMADA 3.1/2 UN',
    preco: 5.69,
  },
  {
    id: '0038',
    codigo: '00.38',
    nome: 'VALVULA PIA AMERICANA 3.1/2 CR ZAMAC UN',
    preco: 19.39,
  },
  {
    id: '0039',
    codigo: '00.39',
    nome: 'VALVULA LAVATORIO S/ LADRAO 7/8 CR ZAMAC UN',
    preco: 13.9,
  },
  {
    id: '0040',
    codigo: '00.40',
    nome: 'VALVULA TANQUE 1 1/4 ZAMAC CR UN',
    preco: 19.59,
  },
  {
    id: '0185',
    codigo: '01.85',
    nome: 'VALVULA PARA TANQUE CLICK 1 1/4 METAL CROMADO UN',
    preco: 40.9,
  },
  {
    id: '0584',
    codigo: '05.84',
    nome: 'VALVULA CLICK 1 1/4 ABS CROMADA UN',
    preco: 21.49,
  },
  {
    id: '0041',
    codigo: '00.41',
    nome: 'VALVULA AMERICANA 3.1/2 INOX PINO ABS UN',
    preco: 15.04,
  },
  {
    id: '0525',
    codigo: '05.25',
    nome: 'VALVULA PIA AMERICANA INOX 3.1/2 BLISTER PINO CR UN',
    preco: 20.84,
  },
  {
    id: '0042',
    codigo: '00.42',
    nome: 'VALVULA LAVATORIO CR ABS UN',
    preco: 9.49,
  },
  {
    id: '0043',
    codigo: '00.43',
    nome: 'VALVULA AMERICANA ABS COMPLETA UN',
    preco: 14.0,
  },
  {
    id: '0062',
    codigo: '00.62',
    nome: 'VALVULA LAVATORIO CLICK 7/8 METAL CROMADO UN',
    preco: 37.21,
  },
  {
    id: '0583',
    codigo: '05.83',
    nome: 'VALVULA CLICK LAVATORIO 7/8 ABS CROMADO UN',
    preco: 18.9,
  },
  {
    id: '0186',
    codigo: '01.86',
    nome: 'VALVULA DE GAS M/F 1/2 UN',
    preco: 34.9,
  },
  {
    id: '0219',
    codigo: '02.19',
    nome: 'VALVULA AMERICANA INOX 4.1/2 PINO CROMADO UN',
    preco: 24.38,
  },
  {
    id: '0390',
    codigo: '03.90',
    nome: 'VALVULA LAVAT.BABY INOX 7/8 C/TAMPA METAL UN',
    preco: 16.09,
  },
  {
    id: '0320',
    codigo: '03.20',
    nome: 'VALVULA LAVATORIO 7/8 CLICK BLACK UN',
    preco: 56.9,
  },
  {
    id: '0391',
    codigo: '03.91',
    nome: 'VALVULA PARA TANQUE 1 1/4 CLICK BLACK UN',
    preco: 61.9,
  },
  {
    id: '0266',
    codigo: '02.66',
    nome: 'CASTELO C/CHAVETA CROMADA UN',
    preco: 12.9,
  },
  { id: '0117', codigo: '01.17', nome: 'CABECOTE C43P M18 UN', preco: 17.38 },
  {
    id: '0265',
    codigo: '02.65',
    nome: 'CANOPLA REGISTRO QUADRADA 1 1/2 CROMADA UN',
    preco: 8.3,
  },
  {
    id: '0267',
    codigo: '02.67',
    nome: 'CANOPLA REGISTRO ABS CROMADO 3/4 DECA UN',
    preco: 4.19,
  },
  {
    id: '0395',
    codigo: '03.95',
    nome: 'CANOPLA TOR. SLIN ACO INOX COM REFORCO 10 UN PT',
    preco: 18.9,
  },
  {
    id: '0436',
    codigo: '04.36',
    nome: 'REFIL PARA TORNEIRA DE FILTRO BLINDADO UN',
    preco: 22.04,
  },
  {
    id: '0437',
    codigo: '04.37',
    nome: 'COPO ABS FILTRO CROMADO PREMIER BLINDADO UN',
    preco: 50.04,
  },
  {
    id: '0430',
    codigo: '04.30',
    nome: 'REFIL UNIVERSAL PARA TORNEIRA DE FILTRO UN',
    preco: 18.25,
  },
  {
    id: '0431',
    codigo: '04.31',
    nome: 'COPO ABS PARA FILTRO CROMADO PREMIER UN',
    preco: 50.04,
  },
  {
    id: '0371',
    codigo: '03.71',
    nome: 'REPARO TORNEIRA AUTOMATICA TEMPORIZADOR UN',
    preco: 38.37,
  },
  {
    id: '0339',
    codigo: '03.39',
    nome: 'PONTO DE SAIDA C/ REGISTRO 3/8 UN',
    preco: 39.07,
  },
  {
    id: '0341',
    codigo: '03.41',
    nome: 'ADAPTADOR FILTRO T C/ REGISTRO 3/8 UN',
    preco: 41.99,
  },
  {
    id: '0418',
    codigo: '04.18',
    nome: 'ADAPTADOR FILTRO PAREDE CR C/ DERIVACAO 1/4 E 5/16 UN',
    preco: 26.89,
  },
  {
    id: '0340',
    codigo: '03.40',
    nome: 'ADAPTADOR DE FILTRO S/REGISTRO 3/8 UN',
    preco: 29.04,
  },
  {
    id: '0342',
    codigo: '03.42',
    nome: 'ADAPTADOR DE FILTRO MESA SAIDA 3/8 UN',
    preco: 50.65,
  },
  {
    id: '0209',
    codigo: '02.09',
    nome: 'PROLONGADOR DE LATAO CURTO 1/2 AMARELO UN',
    preco: 8.15,
  },
  {
    id: '0210',
    codigo: '02.10',
    nome: 'PROLONGADOR DE LATAO MEDIO 1/2 CR UN',
    preco: 8.9,
  },
  {
    id: '0499',
    codigo: '04.99',
    nome: 'PROLONGADOR DE VALVULA LAVATORIO 7/8 UN',
    preco: 14.9,
  },
  {
    id: '0250',
    codigo: '02.50',
    nome: 'KIT PROLONGADOR DECA X DECA 2CM UN',
    preco: 23.9,
  },
  {
    id: '0476',
    codigo: '04.76',
    nome: 'KIT CONVERSOR REGISTRO PRESSAO DOCOL X DECA UN',
    preco: 12.49,
  },
  {
    id: '0211',
    codigo: '02.11',
    nome: 'BUCHA REDUCAO 3/4 X 1/2 AMARELA UN',
    preco: 9.9,
  },
  {
    id: '0212',
    codigo: '02.12',
    nome: 'BUCHA REDUCAO 3/4 X 1/2 CROMADO UN',
    preco: 12.9,
  },
  {
    id: '0213',
    codigo: '02.13',
    nome: 'BUCHA REDUCAO 3/4 X 1/2 LONGA CROMADA UN',
    preco: 26.9,
  },
  {
    id: '0214',
    codigo: '02.14',
    nome: 'BUCHA DE REVERSAO 1/2 X 3/4 AMARELA UN',
    preco: 19.49,
  },
  {
    id: '0215',
    codigo: '02.15',
    nome: 'BUCHA DE REVERSAO 1/2 X 3/4 CROMADA UN',
    preco: 15.4,
  },
  {
    id: '0216',
    codigo: '02.16',
    nome: 'LUVA ROSCA/ROSCA 1/2 LATAO CROMADA UN',
    preco: 16.21,
  },
  {
    id: '0217',
    codigo: '02.17',
    nome: 'NIPLE METAL 1/2 X 1/2 AMARELA UN',
    preco: 10.29,
  },
  {
    id: '0218',
    codigo: '02.18',
    nome: 'NIPLE METAL 1/2 X 1/2 CROMADO UN',
    preco: 12.01,
  },
  {
    id: '0360',
    codigo: '03.60',
    nome: 'EXTENSAO CROMADA ZAMAC MEDIA 1/2 KM161 UN',
    preco: 13.9,
  },
  {
    id: '0368',
    codigo: '03.68',
    nome: 'EXTENSAO CROMADA ZAMAC LONGA 1/2 KM162 UN',
    preco: 16.59,
  },
  {
    id: '0126',
    codigo: '01.26',
    nome: 'EXTENSAO CROMADA METAL CURTA LISA 1/2 UN',
    preco: 9.9,
  },
  {
    id: '0125',
    codigo: '01.25',
    nome: 'EXTENSAO CROMADA METAL MEDIA LISA 1/2 UN',
    preco: 12.49,
  },
  {
    id: '0127',
    codigo: '01.27',
    nome: 'EXTENSAO CROMADA METAL LONGA LISA 1/2 UN',
    preco: 14.9,
  },
  {
    id: '0128',
    codigo: '01.28',
    nome: 'ADAPTADOR EM T CROMADO 1/2 UN',
    preco: 26.62,
  },
  {
    id: '0489',
    codigo: '04.89',
    nome: 'TEE ROSCA MACHO 1/2 CROMADO UN',
    preco: 27.9,
  },
  {
    id: '0165',
    codigo: '01.65',
    nome: 'JUNCAO Y FILTRO LATAO 1/2 UN',
    preco: 26.9,
  },
  {
    id: '0170',
    codigo: '01.70',
    nome: 'BICO P TORNEIRA METAL CR 3/4 X 1/2 UN',
    preco: 13.4,
  },
  {
    id: '0176',
    codigo: '01.76',
    nome: 'BICO P TORNEIRA METAL ZAMAC CR 3/4 X 1/2 UN',
    preco: 4.55,
  },
  {
    id: '0168',
    codigo: '01.68',
    nome: 'REGISTRO ESFERA MAQ LAVAR METAL 1/2 X 3/4 UN',
    preco: 16.9,
  },
  {
    id: '0559',
    codigo: '05.59',
    nome: 'REGISTRO P/ DUCHA HIGIENICA C66 CR 1/4V UN',
    preco: 36.61,
  },
  {
    id: '0177',
    codigo: '01.77',
    nome: 'ESPIGAO 1/2 X 1/4 CROMADO FILTRO UN',
    preco: 11.19,
  },
  {
    id: '0166',
    codigo: '01.66',
    nome: 'JUNCAO MESA EM Y LATAO 1/2 UN',
    preco: 35.9,
  },
  {
    id: '0116',
    codigo: '01.16',
    nome: 'VOLANTE C43P METAL CR UN',
    preco: 7.49,
  },
  {
    id: '0201',
    codigo: '02.01',
    nome: 'VOLANTE C44P METAL CR UN',
    preco: 8.59,
  },
  { id: '0203', codigo: '02.03', nome: 'VOLANTE C66 METAL CR UN', preco: 9.39 },
  {
    id: '0204',
    codigo: '02.04',
    nome: 'VOLANTE C38 METAL CR UN',
    preco: 12.82,
  },
  {
    id: '0205',
    codigo: '02.05',
    nome: 'VOLANTE C65 METAL CR UN',
    preco: 13.88,
  },
  {
    id: '0206',
    codigo: '02.06',
    nome: 'VOLANTE C40 METAL CR UN',
    preco: 13.99,
  },
  {
    id: '0118',
    codigo: '01.18',
    nome: 'PARAFUSO VASO B10 LATONADO PAR',
    preco: 3.96,
  },
  {
    id: '9201',
    codigo: '92.01',
    nome: 'PARAFUSO VASO B10 LATONADO 100 UN PC',
    preco: 190.0,
  },
  {
    id: '0119',
    codigo: '01.19',
    nome: 'PARAFUSO VASO B12 LATONADO PAR',
    preco: 6.42,
  },
  {
    id: '9203',
    codigo: '92.03',
    nome: 'PARAFUSO VASO B12 LATONADO 50 PCS PC',
    preco: 164.5,
  },
  { id: '0181', codigo: '01.81', nome: 'PARAFUSO B10 INOX PAR', preco: 6.29 },
  {
    id: '0153',
    codigo: '01.53',
    nome: 'PARAFUSO VASO B12 INOX PAR',
    preco: 10.9,
  },
  {
    id: '0363',
    codigo: '03.63',
    nome: 'GRELHA QUAD 10X10 C/CAXILIO METAL TECH ACO 430 UN',
    preco: 12.49,
  },
  {
    id: '0364',
    codigo: '03.64',
    nome: 'GRELHA QUAD 15X15 C/ CAXILIO METAL TECH ACO 430 UN',
    preco: 22.9,
  },
  {
    id: '0423',
    codigo: '04.23',
    nome: 'GRELHA 10 X 10 S/ CAXILIO QUADRADA UN',
    preco: 8.49,
  },
  {
    id: '0424',
    codigo: '04.24',
    nome: 'GRELHA 15X15 S/ CAXILIO QUADRADA UN',
    preco: 16.49,
  },
  {
    id: '0161',
    codigo: '01.61',
    nome: 'RALO BANHEIRO CLICK 10X10 QUADADO CR UN',
    preco: 27.97,
  },
  {
    id: '0162',
    codigo: '01.62',
    nome: 'RALO BANHEIRO CLICK 15X15 QUADADO CR UN',
    preco: 37.21,
  },
  {
    id: '0163',
    codigo: '01.63',
    nome: 'RALO BANHEIRO CLICK 15X15 QUADADO PRETO UN',
    preco: 52.9,
  },
  {
    id: '0164',
    codigo: '01.64',
    nome: 'RALO BANHEIRO CLICK 10X10 QUADADO PRETO UN',
    preco: 36.61,
  },
  {
    id: '0199',
    codigo: '01.99',
    nome: 'TUBO DE LIGACAO AJUSTAVEL 25 CM INOX UN',
    preco: 40.26,
  },
  {
    id: '0220',
    codigo: '02.20',
    nome: 'TUBO DE LIGACAO LISO 25CM ALUMINIO UN',
    preco: 21.49,
  },
  {
    id: '0121',
    codigo: '01.21',
    nome: 'SUPORTE DA DUCHA C PARAFUSO E BUCHA UN',
    preco: 6.29,
  },
  {
    id: '0184',
    codigo: '01.84',
    nome: 'GATILHO DUCHA HIG ABS BRANCO/CR UN',
    preco: 12.49,
  },
  {
    id: '0066',
    codigo: '00.66',
    nome: 'GATILHO DUCHA HIG ABS CROMADO PLUS UN',
    preco: 12.9,
  },
  {
    id: '0384',
    codigo: '03.84',
    nome: 'GATILHO DUCHA HIG ABS CROMADO UN',
    preco: 13.9,
  },
  {
    id: '0067',
    codigo: '00.67',
    nome: 'GATILHO DUCHA HIG METAL CROMADO UN',
    preco: 16.49,
  },
  {
    id: '0260',
    codigo: '02.60',
    nome: 'GATILHO DUCHA HIG ABS QUADRADO CROMADO UN',
    preco: 20.98,
  },
  {
    id: '0261',
    codigo: '02.61',
    nome: 'GATILHO DUCHA HIG ABS QUADRADO BLACK UN',
    preco: 23.65,
  },
  {
    id: '0448',
    codigo: '04.48',
    nome: 'GATILHO DUCHA HIG ABS BLACK PLUS UN',
    preco: 13.9,
  },
  {
    id: '0546',
    codigo: '05.46',
    nome: 'GATILHO TORN.MONOCOMANDO GOURMET ABS PRETO UN',
    preco: 118.8,
  },
  {
    id: '0547',
    codigo: '05.47',
    nome: 'GATILHO TORN.MONOCOMANDO GOURMET METAL CR UN',
    preco: 139.32,
  },
  {
    id: '0045',
    codigo: '00.45',
    nome: 'ENGATE DUCHA HIG INOX 1,20MM CR UN',
    preco: 14.9,
  },
  {
    id: '0262',
    codigo: '02.62',
    nome: 'ENGATE DUCHA HIG INOX 1.20MM BLACK UN',
    preco: 26.71,
  },
  {
    id: '0060',
    codigo: '00.60',
    nome: 'ENGATE FLEXIVEL TRANCADO INOX DN-15 X 40CM UN',
    preco: 13.88,
  },
  {
    id: '0061',
    codigo: '00.61',
    nome: 'ENGATE FLEXIVEL TRANCADO INOX DN-15 X 60CM UN',
    preco: 15.9,
  },
  {
    id: '0446',
    codigo: '04.46',
    nome: 'PAR ENGATE FLEX INOX P/TORN MONOC. M1/2F 50CM UN',
    preco: 26.33,
  },
  {
    id: '0447',
    codigo: '04.47',
    nome: 'PAR ENGATE FLEX INOX P/TORN MONOC. M1/2F 80CM UN',
    preco: 35.39,
  },
  {
    id: '0191',
    codigo: '01.91',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS STANDER METAL TECH ALUM.UN',
    preco: 55.9,
  },
  {
    id: '0373',
    codigo: '03.73',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS PREM.PLATIN.CR ALUM. UN',
    preco: 159.9,
  },
  {
    id: '0500',
    codigo: '05.00',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS PREM.PLATIN. BLACK ALUM. UN',
    preco: 179.9,
  },
  {
    id: '0498',
    codigo: '04.98',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS MARINI CR ALUMINIO LUXO UN',
    preco: 159.9,
  },
  {
    id: '0497',
    codigo: '04.97',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS MARINI BLACK ALUMINIO UN',
    preco: 185.9,
  },
  {
    id: '0374',
    codigo: '03.74',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS PREM.BLACK RETO.ALUM. UN',
    preco: 163.18,
  },
  {
    id: '0483',
    codigo: '04.83',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS RED.CR LUXO METAL TECH UN',
    preco: 215.9,
  },
  {
    id: '0520',
    codigo: '05.20',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS RED.BLACK LUXO METAL TECH UN',
    preco: 215.9,
  },
  {
    id: '0416',
    codigo: '04.16',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS QUAD.CR LUXO METAL TECH UN',
    preco: 249.9,
  },
  {
    id: '0415',
    codigo: '04.15',
    nome: 'KIT ACESSORIO BANHEIRO 5 PCS QUAD.BLACK LUXO METAL TECH UN',
    preco: 249.9,
  },
  {
    id: '0196',
    codigo: '01.96',
    nome: 'PORTA PAPEL HIG C TAMPA ALUMINIO STANDER UN',
    preco: 17.9,
  },
  {
    id: '0195',
    codigo: '01.95',
    nome: 'CABIDE SIMPLES ALUMINIO STANDER UN',
    preco: 9.91,
  },
  {
    id: '0194',
    codigo: '01.94',
    nome: 'CABIDE DUPLO ALUMINIO STANDER UN',
    preco: 11.43,
  },
  {
    id: '0345',
    codigo: '03.45',
    nome: 'CABIDE STANDER 3 GANCHOS UN',
    preco: 31.9,
  },
  {
    id: '0482',
    codigo: '04.82',
    nome: 'PORTA PAPEL HIG REDONDO LUXO LATAO CR UN',
    preco: 49.9,
  },
  {
    id: '0426',
    codigo: '04.26',
    nome: 'PORTA PAPEL HIG QUAD LUXO LATAO CR UN',
    preco: 49.9,
  },
  {
    id: '0439',
    codigo: '04.39',
    nome: 'PORTA PAPEL HIG LUXO LATAO BLACK UN',
    preco: 49.9,
  },
  {
    id: '0515',
    codigo: '05.15',
    nome: 'PORTA PAPEL HIG REDONDO LUXO LATAO BLACK UN',
    preco: 49.9,
  },
  {
    id: '0198',
    codigo: '01.98',
    nome: 'SABONETEIRA ALUMINIO STANDER UN',
    preco: 15.9,
  },
  {
    id: '0486',
    codigo: '04.86',
    nome: 'SABONETEIRA REDONDA LUXO CROMADO UN',
    preco: 39.9,
  },
  {
    id: '0429',
    codigo: '04.29',
    nome: 'SABONETEIRA QUAD LUXO CROMADO UN',
    preco: 72.9,
  },
  {
    id: '0519',
    codigo: '05.19',
    nome: 'SABONETEIRA REDONDA LUXO BLACK UN',
    preco: 36.61,
  },
  {
    id: '0445',
    codigo: '04.45',
    nome: 'SABONETEIRA QUAD LUXO BLACK UN',
    preco: 64.69,
  },
  {
    id: '0197',
    codigo: '01.97',
    nome: 'PORTA TOALHA ARGOLA ALUMINIO STANDER UN',
    preco: 15.04,
  },
  {
    id: '0485',
    codigo: '04.85',
    nome: 'PORTA TOALHA DE ROSTO ARGOLA REDONDO LUXO CR UN',
    preco: 42.9,
  },
  {
    id: '0427',
    codigo: '04.27',
    nome: 'PORTA TOALHA DE ROSTO ARGOLA QUAD.LUXO CR UN',
    preco: 44.9,
  },
  {
    id: '0444',
    codigo: '04.44',
    nome: 'PORTA TOALHA DE ROSTO ARGOLA QUAD.LUXO BLACK UN',
    preco: 44.9,
  },
  {
    id: '0516',
    codigo: '05.16',
    nome: 'PORTA TOALHA DE ROSTO ARGOLA REDONDO LUXO BLACK UN',
    preco: 42.9,
  },
  {
    id: '0487',
    codigo: '04.87',
    nome: 'PORTA TOALHA LINEAR REDONDO LUXO CROMADO 60CM UN',
    preco: 65.9,
  },
  {
    id: '0517',
    codigo: '05.17',
    nome: 'PORTA TOALHA LINEAR REDONDO LUXO BLACK 60CM UN',
    preco: 65.9,
  },
  {
    id: '0428',
    codigo: '04.28',
    nome: 'PORTA TOALHA LINEAR QUAD LUXO CROMADO 60CM UN',
    preco: 69.9,
  },
  {
    id: '0438',
    codigo: '04.38',
    nome: 'PORTA TOALHA LINEAR QUAD LUXO BLACK 60CM UN',
    preco: 69.9,
  },
  {
    id: '0484',
    codigo: '04.84',
    nome: 'PORTA TOLHA CABIDE LUXO REDONDO METAL CROMADO UN',
    preco: 32.9,
  },
  {
    id: '0518',
    codigo: '05.18',
    nome: 'PORTA TOLHA CABIDE LUXO REDONDO METAL BLACK UN',
    preco: 32.9,
  },
  {
    id: '0425',
    codigo: '04.25',
    nome: 'PORTA TOLHA CABIDE LUXO QUAD METAL CROMADO UN',
    preco: 33.9,
  },
  {
    id: '0440',
    codigo: '04.40',
    nome: 'PORTA TOLHA CABIDE LUXO QUAD BLACK UN',
    preco: 33.9,
  },
  {
    id: '0231',
    codigo: '02.31',
    nome: 'PORTA SHAMPOO RETO ALUMINIO/VIDRO UN',
    preco: 59.9,
  },
  {
    id: '0233',
    codigo: '02.33',
    nome: 'BARRA DE APOIO 30CM 1 1/4 ALUMINIO UN',
    preco: 59.9,
  },
  {
    id: '0234',
    codigo: '02.34',
    nome: 'BARRA DE APOIO 40CM 1 1/4 ALUMINIO UN',
    preco: 68.9,
  },
  {
    id: '0235',
    codigo: '02.35',
    nome: 'BARRA DE APOIO 60CM 1 1/4 ALUMINIO UN',
    preco: 81.9,
  },
  {
    id: '0557',
    codigo: '05.57',
    nome: 'BARRA DE APOIO 80CM 1 1/4 ALUMINIO UN',
    preco: 91.9,
  },
  {
    id: '0236',
    codigo: '02.36',
    nome: 'BARRA DE APOIO 90CM 1 1/4 ALUMINIO UN',
    preco: 95.9,
  },
  {
    id: '0467',
    codigo: '04.67',
    nome: '1362-TORN PIA BM ABS PAREDE C31 CR 1/4 V HORIZ UN',
    preco: 30.9,
  },
  {
    id: '0468',
    codigo: '04.68',
    nome: '1364-TORN PIA BM ABS MESA C31 CR 1/4 VOLTA VERTICAL UN',
    preco: 37.9,
  },
  {
    id: '0474',
    codigo: '04.74',
    nome: '1394-TORN LAV MESA ABS C31 1/4 DN15 VERTICAL UN',
    preco: 28.9,
  },
  {
    id: '0473',
    codigo: '04.73',
    nome: '1395-TORN LAVAT MESA ABS BM C31 1/4 DN15 VERTICAL UN',
    preco: 33.9,
  },
  {
    id: '0470',
    codigo: '04.70',
    nome: '1328-TORN PIA PAREDE ABS 18CM C31 C/ BICO DN15 HORIZ UN',
    preco: 26.9,
  },
  {
    id: '0469',
    codigo: '04.69',
    nome: '1330-TORN JARDIM PAREDE ABS 12CM C31 DN15/20 HORIZ UN',
    preco: 20.41,
  },
  {
    id: '0471',
    codigo: '04.71',
    nome: '1358-TORN PIA PAREDE ABS 18CM C31 C/ AREJ. DN15 HORIZ UN',
    preco: 24.9,
  },
  {
    id: '0472',
    codigo: '04.72',
    nome: '1458-TORN MAQ LAVAR/TANQ ABS C31 DN15 UN',
    preco: 33.48,
  },
];

// ─── HELPERS PARA EXTRAIR METADADOS (usados nos filtros) ─────────────────────
function extrairCategoria(nome, codigo) {
  const upper = nome.toUpperCase();
  if (upper.includes('DUCHA')) return 'Duchas';
  if (upper.includes('TORN') || upper.includes('TORNEIRA')) return 'Torneiras';
  if (upper.includes('ACAB')) return 'Acabamentos';
  if (upper.includes('REG')) return 'Registros';
  if (
    upper.includes('REPARO') ||
    upper.includes('CARTUCHO') ||
    upper.includes('CASTELO')
  )
    return 'Reparos';
  if (upper.includes('VALVULA') || upper.includes('VÁLVULA')) return 'Válvulas';
  if (upper.includes('TUBO') || upper.includes('ENGATE')) return 'Tubos';
  return 'Outros';
}

function extrairSubcategoria(nome, categoria) {
  const upper = nome.toUpperCase();
  if (categoria === 'Torneiras') {
    if (upper.includes('PIA') || upper.includes('COZINHA'))
      return 'Pia / Cozinha';
    if (upper.includes('LAVAT') || upper.includes('LAVATÓRIO'))
      return 'Lavatório';
    if (upper.includes('JARDIM')) return 'Jardim';
    if (upper.includes('GOURMET')) return 'Gourmet';
    if (upper.includes('FILTRO')) return 'Filtro';
    if (upper.includes('MISTURADOR') || upper.includes('MONOCOMANDO'))
      return 'Misturador';
    return 'Outras';
  }
  if (categoria === 'Duchas') {
    if (upper.includes('HIGIÊNICA') || upper.includes('HIG'))
      return 'Higiênica';
    if (upper.includes('CHUVEIRO')) return 'Chuveiro';
    if (upper.includes('LUXO')) return 'Luxo';
    return 'Outras';
  }
  if (categoria === 'Registros') {
    if (upper.includes('GAVETA')) return 'Gaveta';
    if (upper.includes('PRESSÃO')) return 'Pressão';
    if (upper.includes('ESFERA')) return 'Esfera';
    return 'Outros';
  }
  return '';
}

function extrairMarca(nome) {
  const upper = nome.toUpperCase();
  if (upper.includes('DECA')) return 'Deca';
  if (upper.includes('DOCOL')) return 'Docol';
  if (upper.includes('METAL FIT')) return 'Metal Fit';
  return 'Outros';
}

function extrairCor(nome) {
  const upper = nome.toUpperCase();
  if (upper.includes('PRETO') || upper.includes('BLACK')) return 'Preto';
  if (upper.includes('VERMELHO')) return 'Vermelho';
  if (upper.includes('BRANCO')) return 'Branco';
  if (upper.includes('CROMADO') || upper.includes('CR')) return 'Cromado';
  return '';
}

function extrairBitola(nome) {
  if (nome.includes('1/2')) return '1/2';
  if (nome.includes('3/4')) return '3/4';
  if (nome.includes('1 1/2') || nome.includes('1.1/2')) return '1.1/2';
  return '';
}

function extrairInstalacao(nome) {
  const upper = nome.toUpperCase();
  if (upper.includes('PAREDE')) return 'Parede';
  if (upper.includes('MESA')) return 'Mesa';
  if (upper.includes('BANCADA')) return 'Bancada';
  return '';
}

// Adiciona metadados aos produtos (executado uma vez)
const produtosComMeta = produtos.map((p) => ({
  ...p,
  categoria: extrairCategoria(p.nome, p.codigo),
  subcategoria: extrairSubcategoria(p.nome, extrairCategoria(p.nome, p.codigo)),
  marca: extrairMarca(p.nome),
  cor: extrairCor(p.nome),
  bitola: extrairBitola(p.nome),
  instalacao: extrairInstalacao(p.nome),
}));

// ─── COMPONENTE ───────────────────────────────────────────────────────────────
export default function CatalogoScreen({ navigation }) {
  const route = useRoute();
  const { modo, onSelectProduct } = route.params || {};

  const [quantidades, setQuantidades] = useState({});
  const [qtdInputs, setQtdInputs] = useState({});
  const [busca, setBusca] = useState('');
  const [totalCarrinho, setTotalCarrinho] = useState(0);
  const [qtdCarrinho, setQtdCarrinho] = useState(0);
  const [favoritos, setFavoritos] = useState([]);
  const [carrinhoItens, setCarrinhoItens] = useState({}); // id -> quantidade

  // Estados para filtros
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroSubcategoria, setFiltroSubcategoria] = useState('');
  const [filtroPreco, setFiltroPreco] = useState('');
  const [filtroMarca, setFiltroMarca] = useState('');
  const [filtroCor, setFiltroCor] = useState('');
  const [filtroBitola, setFiltroBitola] = useState('');
  const [filtroInstalacao, setFiltroInstalacao] = useState('');
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  // Modal de imagem
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  // Carrega favoritos
  useEffect(() => {
    getFavoritos().then(setFavoritos);
  }, []);

  // Salva catálogo para edição de orçamentos
  useEffect(() => {
    const salvarCatalogo = async () => {
      try {
        await AsyncStorage.setItem(
          'catalogo_produtos',
          JSON.stringify(produtosComMeta),
        );
      } catch (error) {
        console.warn('Erro ao salvar catálogo:', error);
      }
    };
    salvarCatalogo();
  }, []);

  // Carrega carrinho para saber quantidades
  useFocusEffect(
    useCallback(() => {
      const carregarCarrinho = async () => {
        const c = await AsyncStorage.getItem('carrinho');
        if (c) {
          const itens = JSON.parse(c);
          const qtdMap = {};
          itens.forEach((item) => {
            qtdMap[item.id] = item.quantidade;
          });
          setCarrinhoItens(qtdMap);
          setTotalCarrinho(
            itens.reduce((a, i) => a + i.preco * i.quantidade, 0),
          );
          setQtdCarrinho(itens.reduce((a, i) => a + i.quantidade, 0));
        } else {
          setCarrinhoItens({});
          setTotalCarrinho(0);
          setQtdCarrinho(0);
        }
      };
      carregarCarrinho();
    }, []),
  );

  // Opções para filtros (dinâmicas)
  const categorias = [
    ...new Set(produtosComMeta.map((p) => p.categoria).filter(Boolean)),
  ];
  const subcategorias = filtroCategoria
    ? [
        ...new Set(
          produtosComMeta
            .filter((p) => p.categoria === filtroCategoria)
            .map((p) => p.subcategoria)
            .filter(Boolean),
        ),
      ]
    : [];
  const marcas = [
    ...new Set(produtosComMeta.map((p) => p.marca).filter(Boolean)),
  ];
  const cores = [...new Set(produtosComMeta.map((p) => p.cor).filter(Boolean))];
  const bitolas = [
    ...new Set(produtosComMeta.map((p) => p.bitola).filter(Boolean)),
  ];
  const instalacoes = [
    ...new Set(produtosComMeta.map((p) => p.instalacao).filter(Boolean)),
  ];

  // Aplica filtros
  const produtosFiltrados = useMemo(() => {
    let resultado = [...produtosComMeta];

    // Busca textual
    if (busca.trim().length >= 3) {
      const termo = busca.trim().toLowerCase().replace(/\./g, '');
      resultado = resultado.filter(
        (p) =>
          p.nome.toLowerCase().includes(termo) ||
          p.codigo.toLowerCase().replace(/\./g, '').includes(termo) ||
          p.id.toLowerCase().includes(termo),
      );
    } else if (busca.trim().length > 0 && busca.trim().length < 3) {
      // não filtra ainda, mas mantém
    }

    // Filtros
    if (filtroCategoria)
      resultado = resultado.filter((p) => p.categoria === filtroCategoria);
    if (filtroSubcategoria)
      resultado = resultado.filter(
        (p) => p.subcategoria === filtroSubcategoria,
      );
    if (filtroMarca)
      resultado = resultado.filter((p) => p.marca === filtroMarca);
    if (filtroCor) resultado = resultado.filter((p) => p.cor === filtroCor);
    if (filtroBitola)
      resultado = resultado.filter((p) => p.bitola === filtroBitola);
    if (filtroInstalacao)
      resultado = resultado.filter((p) => p.instalacao === filtroInstalacao);
    if (filtroPreco) {
      if (filtroPreco === 'ate50')
        resultado = resultado.filter((p) => p.preco <= 50);
      else if (filtroPreco === '50a100')
        resultado = resultado.filter((p) => p.preco > 50 && p.preco <= 100);
      else if (filtroPreco === 'acima100')
        resultado = resultado.filter((p) => p.preco > 100);
    }

    // Ordenação padrão: favoritos no topo + preço
    return resultado.sort((a, b) => {
      const fa = favoritos.includes(a.id) ? 0 : 1;
      const fb = favoritos.includes(b.id) ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return a.preco - b.preco;
    });
  }, [
    busca,
    favoritos,
    filtroCategoria,
    filtroSubcategoria,
    filtroPreco,
    filtroMarca,
    filtroCor,
    filtroBitola,
    filtroInstalacao,
  ]);

  const getQtd = (id) => quantidades[id] || 0;
  const setQtd = (id, valor) => {
    const num = Math.max(0, valor);
    setQuantidades((prev) => ({ ...prev, [id]: num }));
    setQtdInputs((prev) => ({ ...prev, [id]: num === 0 ? '' : String(num) }));
  };

  const onInputChange = (id, text) => {
    setQtdInputs((prev) => ({ ...prev, [id]: text }));
    const num = parseInt(text.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(num) && num >= 0)
      setQuantidades((prev) => ({ ...prev, [id]: num }));
  };

  const onInputBlur = (id) => {
    const val = quantidades[id] || 0;
    setQtdInputs((prev) => ({ ...prev, [id]: val === 0 ? '' : String(val) }));
  };

  const adicionarAoCarrinho = async (produto) => {
    const qtd = getQtd(produto.id);
    if (qtd === 0) {
      Alert.alert('Atenção', 'Informe a quantidade antes de adicionar.');
      return;
    }

    // Modo de seleção (para edição de orçamento)
    if (modo === 'selecao' && onSelectProduct) {
      onSelectProduct({ ...produto, quantidade: qtd });
      navigation.goBack();
      return;
    }

    // Modo normal (carrinho)
    try {
      const salvo = await AsyncStorage.getItem('carrinho');
      const carrinho = salvo ? JSON.parse(salvo) : [];
      const idx = carrinho.findIndex((i) => i.id === produto.id);
      if (idx >= 0) carrinho[idx].quantidade += qtd;
      else carrinho.push({ ...produto, quantidade: qtd });
      await AsyncStorage.setItem('carrinho', JSON.stringify(carrinho));
      // Atualiza badge local
      const novaQuantidade = (carrinhoItens[produto.id] || 0) + qtd;
      setCarrinhoItens((prev) => ({ ...prev, [produto.id]: novaQuantidade }));
      const novoTotal = carrinho.reduce(
        (a, i) => a + i.preco * i.quantidade,
        0,
      );
      const novaQtd = carrinho.reduce((a, i) => a + i.quantidade, 0);
      setTotalCarrinho(novoTotal);
      setQtdCarrinho(novaQtd);
      setQtd(produto.id, 0);
    } catch {
      Alert.alert('Erro', 'Falha ao adicionar ao carrinho.');
    }
  };

  const handleFavorito = async (id) => {
    await toggleFavorito(id);
    const novos = await getFavoritos();
    setFavoritos(novos);
  };

  const fmtBRL = (v) =>
    `R$ ${Number(v)
      .toFixed(2)
      .replace('.', ',')
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

  // Limpar todos os filtros
  const limparFiltros = () => {
    setFiltroCategoria('');
    setFiltroSubcategoria('');
    setFiltroPreco('');
    setFiltroMarca('');
    setFiltroCor('');
    setFiltroBitola('');
    setFiltroInstalacao('');
  };

  return (
    <View style={styles.container}>
      {/* BARRA DE BUSCA E BOTÃO FILTRO */}
      <View style={styles.buscaWrap}>
        <Ionicons
          name="search"
          size={18}
          color={C.gray}
          style={styles.buscaIcon}
        />
        <TextInput
          style={styles.buscaInput}
          placeholder="Buscar por nome, código ou ID..."
          placeholderTextColor={C.gray}
          value={busca}
          onChangeText={setBusca}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <TouchableOpacity onPress={() => setMostrarFiltros(!mostrarFiltros)}>
          <Ionicons name="options-outline" size={22} color={C.primary} />
        </TouchableOpacity>
        {busca.length > 0 && (
          <TouchableOpacity onPress={() => setBusca('')}>
            <Ionicons name="close-circle" size={20} color={C.gray} />
          </TouchableOpacity>
        )}
      </View>

      {/* PAINEL DE FILTROS (expansível) - CORRIGIDO: maior e mais visível */}
      {mostrarFiltros && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtrosScroll}
          contentContainerStyle={styles.filtrosContent}
        >
          <View style={styles.filtrosContainer}>
            {/* Categoria */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Categoria</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {categorias.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.filtroChip,
                      filtroCategoria === cat && styles.filtroChipAtivo,
                    ]}
                    onPress={() =>
                      setFiltroCategoria(filtroCategoria === cat ? '' : cat)
                    }
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroCategoria === cat && { color: C.white },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Subcategoria (aparece só se categoria selecionada) */}
            {filtroCategoria && subcategorias.length > 0 && (
              <View style={styles.filtroGrupo}>
                <Text style={styles.filtroLabel}>Subcategoria</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {subcategorias.map((sub) => (
                    <TouchableOpacity
                      key={sub}
                      style={[
                        styles.filtroChip,
                        filtroSubcategoria === sub && styles.filtroChipAtivo,
                      ]}
                      onPress={() =>
                        setFiltroSubcategoria(
                          filtroSubcategoria === sub ? '' : sub,
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.filtroChipTexto,
                          filtroSubcategoria === sub && { color: C.white },
                        ]}
                      >
                        {sub}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Preço */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Preço</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {[
                  { id: 'ate50', label: 'Até R$50' },
                  { id: '50a100', label: 'R$50 a R$100' },
                  { id: 'acima100', label: 'R$100+' },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.filtroChip,
                      filtroPreco === p.id && styles.filtroChipAtivo,
                    ]}
                    onPress={() =>
                      setFiltroPreco(filtroPreco === p.id ? '' : p.id)
                    }
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroPreco === p.id && { color: C.white },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Marca */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Marca</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {marcas.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.filtroChip,
                      filtroMarca === m && styles.filtroChipAtivo,
                    ]}
                    onPress={() => setFiltroMarca(filtroMarca === m ? '' : m)}
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroMarca === m && { color: C.white },
                      ]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Cor */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Cor / Acabamento</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {cores.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.filtroChip,
                      filtroCor === c && styles.filtroChipAtivo,
                    ]}
                    onPress={() => setFiltroCor(filtroCor === c ? '' : c)}
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroCor === c && { color: C.white },
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Bitola */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Bitola</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {bitolas.map((b) => (
                  <TouchableOpacity
                    key={b}
                    style={[
                      styles.filtroChip,
                      filtroBitola === b && styles.filtroChipAtivo,
                    ]}
                    onPress={() => setFiltroBitola(filtroBitola === b ? '' : b)}
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroBitola === b && { color: C.white },
                      ]}
                    >
                      {b}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Tipo de instalação */}
            <View style={styles.filtroGrupo}>
              <Text style={styles.filtroLabel}>Tipo de instalação</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {instalacoes.map((i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.filtroChip,
                      filtroInstalacao === i && styles.filtroChipAtivo,
                    ]}
                    onPress={() =>
                      setFiltroInstalacao(filtroInstalacao === i ? '' : i)
                    }
                  >
                    <Text
                      style={[
                        styles.filtroChipTexto,
                        filtroInstalacao === i && { color: C.white },
                      ]}
                    >
                      {i}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Botão limpar filtros */}
            <TouchableOpacity
              style={styles.btnLimparFiltros}
              onPress={limparFiltros}
            >
              <Text style={styles.btnLimparFiltrosTexto}>Limpar filtros</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* DICA DE BUSCA / RESULTADOS */}
      {busca.trim().length > 0 && busca.trim().length < 3 && (
        <Text style={styles.resultadoTexto}>
          ⌨️ Digite mais {3 - busca.trim().length} letra(s) para buscar...
        </Text>
      )}
      {busca.trim().length >= 3 && (
        <Text style={styles.resultadoTexto}>
          {produtosFiltrados.length} resultado(s) para "{busca.trim()}"
        </Text>
      )}
      {busca.trim() === '' && favoritos.length > 0 && (
        <Text style={styles.resultadoTexto}>
          ⭐ {favoritos.length} favorito(s) no topo
        </Text>
      )}
      {busca.trim() === '' && favoritos.length === 0 && (
        <Text style={styles.resultadoTexto}>
          {produtosFiltrados.length} produtos
        </Text>
      )}

      <FlatList
        data={produtosFiltrados}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 16 }}
        ListEmptyComponent={
          <View style={styles.vazioWrap}>
            <Ionicons name="search-outline" size={48} color={C.border} />
            <Text style={styles.vazioTexto}>Nenhum produto encontrado</Text>
          </View>
        }
        renderItem={({ item }) => {
          const qtd = getQtd(item.id);
          const input =
            qtdInputs[item.id] !== undefined
              ? qtdInputs[item.id]
              : qtd === 0
                ? ''
                : String(qtd);
          const temQtd = qtd > 0;
          const fav = favoritos.includes(item.id);
          const qtdCarrinhoItem = carrinhoItens[item.id] || 0;
          const imagem = imagensProdutos[item.id];

          return (
            <View style={[styles.card, temQtd && styles.cardSelecionado]}>
              <View style={styles.cardInfo}>
                {/* Imagem clicável para ampliar */}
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
                      style={styles.produtoImagem}
                      resizeMode="contain"
                    />
                  ) : (
                    <View
                      style={[styles.produtoImagem, styles.placeholderImagem]}
                    >
                      <Ionicons name="image-outline" size={32} color={C.gray} />
                    </View>
                  )}
                </TouchableOpacity>

                <View style={styles.codigoWrap}>
                  <Text style={styles.codigoBadge}>{item.codigo}</Text>
                  <Text style={styles.idTexto}>ID {item.id}</Text>
                  <TouchableOpacity onPress={() => handleFavorito(item.id)}>
                    <Ionicons
                      name={fav ? 'star' : 'star-outline'}
                      size={17}
                      color={fav ? C.warning : '#CCC'}
                    />
                  </TouchableOpacity>
                </View>
                <Text style={styles.nomeTexto} numberOfLines={2}>
                  {item.nome}
                </Text>
                <Text style={styles.precoTexto}>
                  {fmtBRL(item.preco)}
                  <Text style={styles.precoUn}> / un</Text>
                </Text>

                {/* Indicador de quantidade no carrinho */}
                {qtdCarrinhoItem > 0 && (
                  <View style={styles.cartBadge}>
                    <Ionicons name="cart" size={12} color={C.white} />
                    <Text style={styles.cartBadgeTexto}>{qtdCarrinhoItem}</Text>
                  </View>
                )}
              </View>

              <View style={styles.controles}>
                <View style={styles.qtdRow}>
                  <TouchableOpacity
                    style={[styles.btnQtd, styles.btnMenos]}
                    onPress={() => setQtd(item.id, qtd - 1)}
                  >
                    <Ionicons name="remove" size={18} color={C.secondary} />
                  </TouchableOpacity>
                  <TextInput
                    style={[styles.qtdInput, temQtd && styles.qtdInputAtivo]}
                    value={input}
                    onChangeText={(text) => onInputChange(item.id, text)}
                    onBlur={() => onInputBlur(item.id)}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={C.gray}
                    textAlign="center"
                    maxLength={4}
                    selectTextOnFocus
                  />
                  <TouchableOpacity
                    style={[styles.btnQtd, styles.btnMais]}
                    onPress={() => setQtd(item.id, qtd + 1)}
                  >
                    <Ionicons name="add" size={18} color={C.white} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={[styles.btnAdd, !temQtd && styles.btnAddDisabled]}
                  onPress={() => adicionarAoCarrinho(item)}
                >
                  <Ionicons name="cart-outline" size={16} color={C.white} />
                  <Text style={styles.btnAddTexto}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />

      {/* BARRA INFERIOR DO CARRINHO */}
      {qtdCarrinho > 0 && (
        <TouchableOpacity
          style={styles.barraCarrinho}
          onPress={() => navigation.navigate('Carrinho')}
        >
          <View style={styles.barraEsq}>
            <View style={styles.badgeQtd}>
              <Text style={styles.badgeQtdTexto}>{qtdCarrinho}</Text>
            </View>
            <Text style={styles.barraTexto}>Ver Carrinho</Text>
          </View>
          <View style={styles.barraDir}>
            <Text style={styles.barraTotal}>{fmtBRL(totalCarrinho)}</Text>
            <Ionicons name="chevron-forward" size={20} color={C.white} />
          </View>
        </TouchableOpacity>
      )}

      {/* MODAL PARA AMPLIAR IMAGEM */}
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
              <Ionicons name="close-circle" size={40} color={C.white} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  buscaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    margin: 12,
    marginBottom: 6,
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
  },
  buscaIcon: { marginRight: 8 },
  buscaInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 15,
    color: C.secondary,
  },
  resultadoTexto: {
    fontSize: 11,
    color: C.primary,
    marginHorizontal: 14,
    marginBottom: 6,
    fontWeight: '600',
  },
  vazioWrap: { alignItems: 'center', marginTop: 60, gap: 12 },
  vazioTexto: { color: C.gray, fontSize: 15 },
  card: {
    backgroundColor: C.white,
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cardSelecionado: { borderColor: C.primary, backgroundColor: '#F5FFFE' },
  cardInfo: { marginBottom: 12, position: 'relative' },
  codigoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  codigoBadge: {
    backgroundColor: C.primary,
    color: C.white,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  idTexto: { fontSize: 10, color: C.gray },
  nomeTexto: {
    fontSize: 13,
    fontWeight: '600',
    color: C.secondary,
    lineHeight: 18,
    marginBottom: 4,
  },
  precoTexto: { fontSize: 16, fontWeight: '800', color: C.primary },
  precoUn: { fontSize: 11, fontWeight: '400', color: C.gray },
  produtoImagem: {
    width: '100%',
    height: 110,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#F0F0F0',
  },
  placeholderImagem: { justifyContent: 'center', alignItems: 'center' },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  cartBadgeTexto: { color: C.white, fontSize: 10, fontWeight: '700' },
  controles: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtdRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  btnQtd: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnMenos: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.border },
  btnMais: { backgroundColor: C.primary },
  qtdInput: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    borderRadius: 10,
    fontSize: 16,
    fontWeight: '700',
    color: C.secondary,
    textAlign: 'center',
    marginHorizontal: 4,
  },
  qtdInputAtivo: {
    borderColor: C.primary,
    backgroundColor: '#F0FBFA',
    color: C.primary,
  },
  btnAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnAddDisabled: { backgroundColor: '#B2DED9' },
  btnAddTexto: { color: C.white, fontWeight: '700', fontSize: 13 },
  barraCarrinho: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primaryDark,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 16,
    elevation: 8,
  },
  barraEsq: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badgeQtd: {
    backgroundColor: C.white,
    borderRadius: 12,
    width: 26,
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeQtdTexto: { color: C.primary, fontWeight: '800', fontSize: 12 },
  barraTexto: { color: C.white, fontWeight: '700', fontSize: 15 },
  barraDir: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  barraTotal: { color: C.white, fontWeight: '800', fontSize: 15 },

  // Filtros - CORRIGIDOS (altura maior e melhor espaçamento)
  filtrosScroll: { maxHeight: 260, marginBottom: 8, paddingHorizontal: 12 },
  filtrosContent: { paddingVertical: 8 },
  filtrosContainer: {
    flexDirection: 'row',
    gap: 24,
    paddingRight: 20,
    alignItems: 'center',
  },
  filtroGrupo: { gap: 8, minWidth: 140 },
  filtroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.secondary,
    marginBottom: 4,
  },
  filtroChip: {
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 10,
    marginBottom: 4,
  },
  filtroChipAtivo: { backgroundColor: C.primary, borderColor: C.primary },
  filtroChipTexto: { fontSize: 13, color: C.secondary, fontWeight: '500' },
  btnLimparFiltros: {
    backgroundColor: C.error,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: 'center',
    marginLeft: 12,
  },
  btnLimparFiltrosTexto: { color: C.white, fontSize: 12, fontWeight: '700' },

  // Modal de imagem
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
  closeButton: { position: 'absolute', top: -40, right: 0, zIndex: 10 },
  fullImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
    backgroundColor: '#000',
  },
});
