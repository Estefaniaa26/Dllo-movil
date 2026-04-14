import React, { useEffect, useState } from 'react';
import {
  Alert,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import MenuTienda from '../Componentes/MenuTienda';
import { obtenerSesionActiva } from '../Contexto/session';
import { obtenerClientes, obtenerEncabezados, obtenerProductos } from '../Contexto/database';

export default function HomeScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const esPantallaGrande = width >= 900;
  const [nombreSesion, setNombreSesion] = useState('usuario');
  const [totalClientes, setTotalClientes] = useState(0);
  const [totalProductos, setTotalProductos] = useState(0);
  const [totalCompras, setTotalCompras] = useState(0);

  useEffect(() => {
    cargarPantalla();
  }, []);

  const cargarPantalla = async () => {
    try {
      const sesion = await obtenerSesionActiva();

      if (!sesion) {
        navigation.replace('Login');
        return;
      }

      setNombreSesion(sesion.correo.split('@')[0]);

      const [clientes, productos, compras] = await Promise.all([
        obtenerClientes(db, sesion.usuarioId),
        obtenerProductos(db, sesion.usuarioId),
        obtenerEncabezados(db, sesion.usuarioId),
      ]);

      setTotalClientes(clientes.length);
      setTotalProductos(productos.length);
      setTotalCompras(compras.length);
    } catch (error) {
      console.error('Error al cargar pantalla', error);
      Alert.alert('Error', 'No fue posible cargar los datos.');
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/Nubes.jpg')}
      style={[styles.background, { width, minHeight: height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
    >
      <ScrollView contentContainerStyle={[styles.overlay, { minHeight: height }]}>
        <MenuTienda actual="Home" />

        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Hola, {nombreSesion}</Text>
          <Text style={styles.heroSubtitle}>
            Gestiona clientes, productos y compras desde un solo lugar.
          </Text>

          <View style={[styles.heroActions, !esPantallaGrande && styles.stackColumn]}>
            <TouchableOpacity
              style={[styles.heroButton, styles.heroButtonPrimary]}
              onPress={() => navigation.replace('Compra')}
            >
              <Text style={styles.heroButtonPrimaryText}>Nueva compra</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.heroButton, styles.heroButtonSecondary]}
              onPress={() => navigation.replace('Historial')}
            >
              <Text style={styles.heroButtonSecondaryText}>Ver historial</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.summaryRow, !esPantallaGrande && styles.stackColumn]}>
          <View style={styles.summaryCard}>
            <View style={[styles.metricDot, styles.metricBlue]} />
            <Text style={styles.summaryNumber}>{totalClientes}</Text>
            <Text style={styles.summaryLabel}>Clientes</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={[styles.metricDot, styles.metricLilac]} />
            <Text style={styles.summaryNumber}>{totalProductos}</Text>
            <Text style={styles.summaryLabel}>Productos</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={[styles.metricDot, styles.metricPink]} />
            <Text style={styles.summaryNumber}>{totalCompras}</Text>
            <Text style={styles.summaryLabel}>Compras</Text>
          </View>
        </View>

        <View style={[styles.optionsRow, !esPantallaGrande && styles.stackColumn]}>
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => navigation.replace('Clientes')}
          >
            <View style={styles.optionTop}>
              <Text style={styles.optionTitle}>Gestionar clientes</Text>
              <Text style={styles.optionArrow}>{'>'}</Text>
            </View>
            <Text style={styles.optionText}>Crear, editar y eliminar clientes.</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => navigation.replace('Productos')}
          >
            <View style={styles.optionTop}>
              <Text style={styles.optionTitle}>Gestionar productos</Text>
              <Text style={styles.optionArrow}>{'>'}</Text>
            </View>
            <Text style={styles.optionText}>Mantener precios y stock actualizados.</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.optionCard} onPress={() => navigation.replace('Compra')}>
            <View style={styles.optionTop}>
              <Text style={styles.optionTitle}>Registrar compra</Text>
              <Text style={styles.optionArrow}>{'>'}</Text>
            </View>
            <Text style={styles.optionText}>Seleccionar cliente, productos y cantidades.</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%' },
  backgroundImage: { opacity: 0.98 },
  overlay: {
    padding: 18,
    backgroundColor: 'rgba(255, 245, 250, 0.16)',
  },
  heroCard: {
    backgroundColor: 'rgba(136, 159, 213, 0.95)',
    borderRadius: 26,
    padding: 22,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    shadowColor: '#6a4b8a',
    shadowOpacity: 0.13,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
    marginBottom: 6,
    textShadowColor: 'rgba(84, 64, 129, 0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.95)',
    lineHeight: 22,
    marginBottom: 14,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
  },
  heroButton: {
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flex: 1,
    alignItems: 'center',
  },
  heroButtonPrimary: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f0e8f8',
  },
  heroButtonPrimaryText: {
    color: '#6f5f99',
    fontWeight: '800',
  },
  heroButtonSecondary: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  heroButtonSecondaryText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  stackColumn: { flexDirection: 'column' },
  summaryCard: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    minHeight: 110,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: '#ece0f1',
  },
  metricDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginBottom: 8,
  },
  metricBlue: { backgroundColor: '#7ea7df' },
  metricLilac: { backgroundColor: '#a58de0' },
  metricPink: { backgroundColor: '#d992a7' },
  summaryNumber: { color: '#6f5f99', fontSize: 30, fontWeight: '900' },
  summaryLabel: { color: '#8b7ca0', marginTop: 2, fontWeight: '700' },
  optionsRow: { flexDirection: 'row', gap: 12 },
  optionCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#efe5f2',
    shadowColor: '#b68bc2',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  optionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionTitle: { color: '#6f5f99', fontSize: 18, fontWeight: '800', flex: 1, paddingRight: 10 },
  optionArrow: { color: '#9a84be', fontSize: 20, fontWeight: '800' },
  optionText: { color: '#7f7793', lineHeight: 22 },
});

