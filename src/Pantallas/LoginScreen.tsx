import React, { useEffect, useState } from 'react';
import {
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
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
import { SesionActiva } from '../Modelos/Cliente';
import { validarUsuario } from '../Contexto/database';
import { ACTIVE_SESSION_KEY, obtenerSesionActiva } from '../Contexto/session';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LAST_REGISTERED_USER_KEY = 'ultimoUsuarioRegistrado';

export default function LoginScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    validarSesion();
  }, []);

  const validarSesion = async () => {
    const sesion = await obtenerSesionActiva();
    if (sesion) {
      navigation.replace('Home');
    }
  };

  const handleLogin = async () => {
    if (cargando) {
      return;
    }

    const correoLimpio = correo.trim().toLowerCase();
    const passwordLimpio = password.trim();
    setMensajeError('');

    if (!correoLimpio && !passwordLimpio) {
      setMensajeError('Completa todos los campos para iniciar sesion.');
      Alert.alert('Campos incompletos', 'Completa todos los campos para iniciar sesion.');
      return;
    }

    if (!correoLimpio) {
      setMensajeError('Ingresa tu correo para iniciar sesion.');
      Alert.alert('Correo requerido', 'Ingresa tu correo para iniciar sesion.');
      return;
    }

    if (!passwordLimpio) {
      setMensajeError('Ingresa tu contrasena para iniciar sesion.');
      Alert.alert('Contrasena requerida', 'Ingresa tu contrasena para iniciar sesion.');
      return;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setMensajeError('Ingresa un correo electronico valido.');
      return;
    }

    try {
      setCargando(true);
      const usuarioDb = await validarUsuario(db, correoLimpio, passwordLimpio);

      if (usuarioDb) {
        const sesion: SesionActiva = {
          autenticado: true,
          correo: usuarioDb.correo,
          usuarioId: usuarioDb.id,
        };

        await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sesion));
        navigation.replace('Home');
        return;
      }

      const ultimoRegistro = await AsyncStorage.getItem(LAST_REGISTERED_USER_KEY);
      if (ultimoRegistro) {
        const respaldo: Partial<{ correo: string; password: string; usuarioId: number }> =
          JSON.parse(ultimoRegistro);
        const coincideRespaldo =
          respaldo.correo === correoLimpio && respaldo.password === passwordLimpio;

        if (coincideRespaldo) {
          const sesion: SesionActiva = {
            autenticado: true,
            correo: correoLimpio,
            usuarioId: typeof respaldo.usuarioId === 'number' ? respaldo.usuarioId : 1,
          };

          await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sesion));
          navigation.replace('Home');
          return;
        }
      }

      setMensajeError('Las credenciales no son correctas.');
    } catch (error) {
      console.error('Error al iniciar sesion', error);
      const ultimoRegistro = await AsyncStorage.getItem(LAST_REGISTERED_USER_KEY);
      if (ultimoRegistro) {
        try {
          const respaldo: Partial<{ correo: string; password: string; usuarioId: number }> =
            JSON.parse(ultimoRegistro);
          const coincideRespaldo =
            respaldo.correo === correoLimpio && respaldo.password === passwordLimpio;

          if (coincideRespaldo) {
            const sesion: SesionActiva = {
              autenticado: true,
              correo: correoLimpio,
              usuarioId: typeof respaldo.usuarioId === 'number' ? respaldo.usuarioId : 1,
            };

            await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sesion));
            navigation.replace('Home');
            return;
          }
        } catch (parseError) {
          console.error('Error leyendo respaldo de registro', parseError);
        }
      }

      setMensajeError('No fue posible iniciar sesion.');
      Alert.alert('Inicio de sesion no disponible', 'Intenta nuevamente en unos segundos.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/Nubes.jpg')}
      style={[styles.background, { width, minHeight: height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { minHeight: height }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <View style={styles.avatarIcon}>
              <View style={styles.avatarHead} />
              <View style={styles.avatarBody} />
            </View>
          </View>

          <Text style={styles.title}>Iniciar sesion</Text>
          <Text style={styles.subtitle}>Ingresa para ver y gestionar tu tienda.</Text>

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
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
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
            autoCorrect={false}
            textContentType="password"
          />

          {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}

          <TouchableOpacity
            style={[styles.button, styles.loginButton, cargando ? styles.buttonDisabled : null]}
            onPress={handleLogin}
            disabled={cargando}
          >
            <Text style={styles.buttonText}>{cargando ? 'Ingresando...' : 'Entrar'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>Crear cuenta</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%' },
  backgroundImage: { opacity: 0.97 },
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
  avatarIcon: { alignItems: 'center', justifyContent: 'center' },
  avatarHead: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#8b5fc9',
    marginBottom: 4,
  },
  avatarBody: {
    width: 34,
    height: 18,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    backgroundColor: '#8b5fc9',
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
    marginBottom: 8,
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
  loginButton: { backgroundColor: '#d98fa7' },
  buttonDisabled: { opacity: 0.75 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  linkText: {
    textAlign: 'center',
    color: '#cf8aa0',
    marginTop: 18,
    fontWeight: '600',
  },
});
