import React from 'react';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import ClienteScreen from './src/screens/ClienteScreen';
import CatalogoScreen from './src/screens/CatalogoScreen';
import CarrinhoScreen from './src/screens/CarrinhoScreen';
import PedidoScreen from './src/screens/PedidoScreen';
import DashboardScreen from './src/screens/DashboardScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const C = {
  primary: '#18A7A0',
  secondary: '#3A3F44',
  white: '#FFFFFF',
  gray: '#6C757D',
  border: '#E6E6E6',
};

const headerOpts = {
  headerStyle: { backgroundColor: C.primary },
  headerTintColor: C.white,
  headerTitleStyle: { fontWeight: '700', fontSize: 17 },
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={headerOpts}>
      <Stack.Screen
        name="DashboardTela"
        component={DashboardScreen}
        options={{ title: '📊 Dashboard' }}
      />
    </Stack.Navigator>
  );
}

// ── Cliente — headerShown: false pois a tela tem header próprio ───────────────
function ClienteStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ClienteTela" component={ClienteScreen} />
    </Stack.Navigator>
  );
}

// ── Catálogo + Carrinho ───────────────────────────────────────────────────────
function CatalogoStack() {
  return (
    <Stack.Navigator screenOptions={headerOpts}>
      <Stack.Screen
        name="CatalogoTela"
        component={CatalogoScreen}
        options={{ title: '🛍️ Catálogo de Produtos' }}
      />
      <Stack.Screen
        name="Carrinho"
        component={CarrinhoScreen}
        options={{ title: '🛒 Carrinho / Pedido' }}
      />
    </Stack.Navigator>
  );
}

// ── Pedidos ───────────────────────────────────────────────────────────────────
function PedidoStack() {
  return (
    <Stack.Navigator screenOptions={headerOpts}>
      <Stack.Screen
        name="PedidosTela"
        component={PedidoScreen}
        options={{ title: '📋 Meus Pedidos' }}
      />
    </Stack.Navigator>
  );
}

// ── Tabs principais ───────────────────────────────────────────────────────────
function MainTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.gray,
        tabBarStyle: {
          backgroundColor: C.white,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 56 + (insets.bottom > 0 ? insets.bottom : 10),
          paddingBottom:
            insets.bottom > 0
              ? insets.bottom
              : Platform.OS === 'android'
                ? 10
                : 6,
          paddingTop: 6,
          elevation: 16,
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: -3 },
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            Dashboard: focused ? 'bar-chart' : 'bar-chart-outline',
            Cliente: focused ? 'people' : 'people-outline',
            Catalogo: focused ? 'grid' : 'grid-outline',
            Pedidos: focused ? 'document-text' : 'document-text-outline',
          };
          return (
            <Ionicons
              name={icons[route.name]}
              size={focused ? 24 : 21}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="Cliente"
        component={ClienteStack}
        options={{ tabBarLabel: 'Clientes' }}
      />
      <Tab.Screen
        name="Catalogo"
        component={CatalogoStack}
        options={{ tabBarLabel: 'Catálogo' }}
      />
      <Tab.Screen
        name="Pedidos"
        component={PedidoStack}
        options={{ tabBarLabel: 'Pedidos' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <MainTabs />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
