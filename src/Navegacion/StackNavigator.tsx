import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../Pantallas/LoginScreen';
import RegisterScreen from '../Pantallas/RegisterScreen';
import HomeScreen from '../Pantallas/HomeScreen';
import ClientesScreen from '../Pantallas/ClientesScreen';
import ProductosScreen from '../Pantallas/ProductosScreen';
import CompraScreen from '../Pantallas/CompraScreen';
import HistorialScreen from '../Pantallas/HistorialScreen';
import { obtenerSesionActiva } from '../Contexto/session';

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
  const [cargandoSesion, setCargandoSesion] = useState(true);
  const [sesionActiva, setSesionActiva] = useState(false);

  useEffect(() => {
    const verificarSesion = async () => {
      const sesion = await obtenerSesionActiva();
      setSesionActiva(Boolean(sesion));
      setCargandoSesion(false);
    };

    verificarSesion();
  }, []);

  if (cargandoSesion) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7e6aa8" />
        <Text style={styles.loadingText}>Cargando sesion...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {/* El stack agrupa el flujo principal: login y gestion de tienda */}
      <Stack.Navigator
        initialRouteName={sesionActiva ? 'Home' : 'Login'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Clientes" component={ClientesScreen} />
        <Stack.Screen name="Productos" component={ProductosScreen} />
        <Stack.Screen name="Compra" component={CompraScreen} />
        <Stack.Screen name="Historial" component={HistorialScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff7fb',
  },
  loadingText: {
    marginTop: 10,
    color: '#7e6aa8',
    fontWeight: '700',
  },
});
