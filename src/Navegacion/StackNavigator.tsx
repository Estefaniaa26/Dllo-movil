import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import LoginScreen from '../Pantallas/LoginScreen';
import RegisterScreen from '../Pantallas/RegisterScreen';
import HomeScreen from '../Pantallas/HomeScreen';
import { SesionActiva } from '../Modelos/Cliente';

const ACTIVE_SESSION_KEY = 'sesionActiva';

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
  const [initialRoute, setInitialRoute] = useState<'Login' | 'Home'>('Login');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    validarSesion();
  }, []);

  const validarSesion = async () => {
    // Antes de mostrar pantallas, revisa si ya habia una sesion guardada
    const data = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);

    if (data) {
      const sesion: SesionActiva = JSON.parse(data);
      if (sesion.autenticado && sesion.correo) {
        setInitialRoute('Home');
      }
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#8baed9" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {/* El stack agrupa el flujo principal: login, registro y home */}
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff7fb',
  },
});
