import React, { useState } from 'react';
import {
  Alert,
  ImageBackground,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { SesionActiva, UsuarioRegistrado } from '../Modelos/Cliente';

const REGISTERED_USER_KEY = 'usuarioRegistrado';
const ACTIVE_SESSION_KEY = 'sesionActiva';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  const handleLogin = async () => {
    // Se normaliza el correo para evitar diferencias por mayusculas o espacios
    const correoLimpio = correo.trim().toLowerCase();
    const passwordLimpio = password.trim();
    setMensajeError('');

    if (!correoLimpio || !passwordLimpio) {
      setMensajeError('Completa todos los campos para iniciar sesion.');
      Alert.alert('Campos incompletos', 'Completa todos los campos para iniciar sesion.');
      return;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setMensajeError('Ingresa un correo electronico valido.');
      return;
    }

    if (passwordLimpio.length < 4) {
      setMensajeError('La contrasena debe tener al menos 4 caracteres.');
      return;
    }

    const data = await AsyncStorage.getItem(REGISTERED_USER_KEY);

    if (!data) {
      setMensajeError('Primero debes crear una cuenta.');
      return;
    }

    const usuario: UsuarioRegistrado = JSON.parse(data);

    if (correoLimpio !== usuario.correo || password !== usuario.password) {
      setMensajeError('Las credenciales no son correctas.');
      return;
    }

    const sesion: SesionActiva = {
      autenticado: true,
      correo: usuario.correo,
    };

    // Se guarda la sesion para mantener el acceso al volver a abrir la app
    await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sesion));
    navigation.replace('Home');
  };

  return (
    <ImageBackground
      source={require('../../assets/Nubes.jpg')}
      style={[styles.background, { width, minHeight: height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={[styles.overlay, { minHeight: height }]}>
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>👤</Text>
          </View>

          <Text style={styles.title}>Iniciar sesion</Text>
          <Text style={styles.subtitle}>Ingresa con tu cuenta para gestionar clientes.</Text>

          <TextInput
            placeholder="Correo electronico"
            style={styles.input}
            value={correo}
            onChangeText={(texto) => {
              setCorreo(texto);
              if (mensajeError) {
                setMensajeError('');
              }
            }}
            placeholderTextColor="#8c8fa7"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            placeholder="Contrasena"
            secureTextEntry
            style={styles.input}
            value={password}
            onChangeText={(texto) => {
              setPassword(texto);
              if (mensajeError) {
                setMensajeError('');
              }
            }}
            placeholderTextColor="#8c8fa7"
          />

          {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}

          <TouchableOpacity style={[styles.button, styles.loginButton]} onPress={handleLogin}>
            <Text style={styles.buttonText}>Entrar</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>No tienes cuenta? Registrate</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
  },

  backgroundImage: {
    opacity: 0.97,
  },

  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(255, 244, 250, 0.12)',
    width: '100%',
  },

  card: {
    backgroundColor: 'rgba(255, 251, 253, 0.92)',
    borderRadius: 28,
    padding: 28,
    borderWidth: 1,
    borderColor: 'rgba(214, 192, 230, 0.42)',
    width: '100%',
    maxWidth: 430,
    alignSelf: 'center',
  },

  logoContainer: {
    width: 78,
    height: 78,
    backgroundColor: '#f8effb',
    borderRadius: 39,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#e5d9ef',
  },

  logoText: {
    fontSize: 30,
    color: '#7c6ca8',
  },

  title: {
    fontSize: 30,
    textAlign: 'center',
    color: '#7869a4',
    fontWeight: '800',
  },

  subtitle: {
    textAlign: 'center',
    color: '#8b7d99',
    marginTop: 8,
    marginBottom: 24,
  },

  input: {
    backgroundColor: '#fffdfd',
    padding: 15,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e7dcef',
    color: '#756c87',
  },

  errorText: {
    color: '#c96f86',
    marginTop: -2,
    marginBottom: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  button: {
    padding: 15,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 4,
  },

  loginButton: {
    backgroundColor: '#d98fa7',
  },

  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  linkText: {
    textAlign: 'center',
    color: '#7d86a8',
    marginTop: 18,
    fontWeight: '600',
  },
});
