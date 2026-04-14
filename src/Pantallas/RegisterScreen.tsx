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
import { useSQLiteContext } from 'expo-sqlite';
import { buscarUsuarioPorCorreo, crearUsuario } from '../Contexto/database';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LAST_REGISTERED_USER_KEY = 'ultimoUsuarioRegistrado';

export default function RegisterScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  const handleRegister = async () => {
    // El registro guarda un unico usuario local para luego validar el login
    const correoLimpio = correo.trim().toLowerCase();
    const passwordLimpio = password.trim();
    const confirmPasswordLimpio = confirmPassword.trim();
    setMensajeError('');

    if (!correoLimpio && !passwordLimpio && !confirmPasswordLimpio) {
      setMensajeError('Completa todos los datos para registrarte.');
      Alert.alert('Campos incompletos', 'Completa todos los datos para registrarte.');
      return;
    }

    if (!correoLimpio) {
      setMensajeError('Completa todos los datos para registrarte.');
      Alert.alert('Correo requerido', 'Ingresa tu correo para registrarte.');
      return;
    }

    if (!passwordLimpio) {
      setMensajeError('Completa todos los datos para registrarte.');
      Alert.alert('Contrasena requerida', 'Ingresa una contrasena.');
      return;
    }

    if (!confirmPasswordLimpio) {
      setMensajeError('Completa todos los datos para registrarte.');
      Alert.alert('Confirmacion requerida', 'Confirma tu contrasena.');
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

    if (passwordLimpio !== confirmPasswordLimpio) {
      setMensajeError('La confirmacion de la contrasena no coincide.');
      return;
    }

    const usuarioActual = await buscarUsuarioPorCorreo(db, correoLimpio);
    if (usuarioActual) {
      setMensajeError('Ese correo ya fue registrado.');
      return;
    }

    try {
      const usuarioId = await crearUsuario(db, correoLimpio, passwordLimpio);
      await AsyncStorage.setItem(
        LAST_REGISTERED_USER_KEY,
        JSON.stringify({ correo: correoLimpio, password: passwordLimpio, usuarioId }),
      );

      Alert.alert('Registro exitoso', 'Tu cuenta fue creada correctamente.', [
        {
          text: 'Ir a iniciar sesion',
          onPress: () => navigation.replace('Login'),
        },
      ]);
    } catch (error) {
      console.error('Error al registrar usuario', error);
      setMensajeError('No fue posible completar el registro.');
      Alert.alert('Registro no disponible', 'Intenta nuevamente en unos segundos.');
    }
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

          <Text style={styles.title}>Crear cuenta</Text>
          <Text style={styles.subtitle}>Completa los datos para registrarte.</Text>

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

          <TextInput
            placeholder="Confirmar contrasena"
            secureTextEntry
            style={styles.input}
            value={confirmPassword}
            onChangeText={(texto) => {
              setConfirmPassword(texto);
              if (mensajeError) {
                setMensajeError('');
              }
            }}
            placeholderTextColor="#8c8fa7"
          />

          {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}

          <TouchableOpacity style={[styles.button, styles.registerButton]} onPress={handleRegister}>
            <Text style={styles.buttonText}>Registrarme</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>Ya tengo cuenta</Text>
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

  registerButton: {
    backgroundColor: '#8fa8d7',
  },

  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },

  linkText: {
    textAlign: 'center',
    color: '#cf8aa0',
    marginTop: 18,
    fontWeight: '600',
  },
});
