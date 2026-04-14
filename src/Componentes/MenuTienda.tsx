import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ACTIVE_SESSION_KEY } from '../Contexto/session';

type RutaMenu = 'Home' | 'Clientes' | 'Productos' | 'Compra' | 'Historial';

const OPCIONES: Array<{ label: string; ruta: RutaMenu }> = [
  { label: 'Inicio', ruta: 'Home' },
  { label: 'Clientes', ruta: 'Clientes' },
  { label: 'Productos', ruta: 'Productos' },
  { label: 'Compra', ruta: 'Compra' },
  { label: 'Historial', ruta: 'Historial' },
];

export default function MenuTienda({ actual }: { actual: RutaMenu }) {
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const esPantallaGrande = width >= 900;

  const cerrarSesion = async () => {
    await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    navigation.replace('Login');
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.topAccent} />
      <View style={[styles.topRow, !esPantallaGrande && styles.topRowMobile]}>
        <View>
          <View style={styles.brandBox}>
            <View style={styles.brandLockup}>
              <Text style={[styles.brand, styles.brandGlow]}>
                Velvet Makeup
              </Text>
              <Text style={[styles.brand, styles.brandOutline, styles.brandOutlineTop]}>
                Velvet Makeup
              </Text>
              <Text style={[styles.brand, styles.brandOutline, styles.brandOutlineLeft]}>
                Velvet Makeup
              </Text>
              <Text style={styles.brand}>Velvet Makeup</Text>
            </View>
          </View>
          <View style={styles.brandTag}>
            <Text style={styles.brandTagText}>Beauty Store</Text>
          </View>
          <Text style={styles.subtitle}>Panel de gestion</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={cerrarSesion}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.menuGrid}>
        {OPCIONES.map((opcion) => (
          <TouchableOpacity
            key={opcion.ruta}
            style={[styles.menuButton, actual === opcion.ruta && styles.menuButtonActive, !esPantallaGrande && styles.menuButtonMobile]}
            onPress={() => navigation.replace(opcion.ruta)}
          >
            <Text style={[styles.menuText, actual === opcion.ruta && styles.menuTextActive]}>
              {opcion.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e7d9ef',
    shadowColor: '#b590c4',
    shadowOpacity: 0.11,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  topAccent: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#b99fd8',
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1e7f5',
    gap: 10,
  },
  topRowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  brand: {
    color: '#6a4f95',
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 7,
  },
  brandGlow: {
    position: 'absolute',
    color: 'rgba(255, 255, 255, 0.2)',
    textShadowColor: 'rgba(233, 163, 196, 0.9)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  brandLockup: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  brandOutline: {
    position: 'absolute',
    color: '#f9f4ff',
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  brandOutlineTop: {
    top: -1,
    left: 0,
  },
  brandOutlineLeft: {
    top: 0,
    left: -1,
  },
  brandBox: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#d6bce7',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#faf4ff',
  },
  brandTag: {
    alignSelf: 'flex-start',
    marginTop: 4,
    marginBottom: 3,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: '#f8edf4',
    borderWidth: 1,
    borderColor: '#f0dce7',
  },
  brandTagText: {
    color: '#9b6f88',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: '#9a8ab0',
    marginTop: 2,
    fontWeight: '600',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  menuButton: {
    backgroundColor: '#f8f2fc',
    borderWidth: 1,
    borderColor: '#e8dbee',
    minWidth: 120,
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  menuButtonMobile: {
    minWidth: 95,
  },
  menuButtonActive: {
    backgroundColor: '#88a2d3',
    borderColor: '#88a2d3',
    shadowColor: '#7c97ca',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  menuText: {
    color: '#7b6b94',
    fontWeight: '700',
  },
  menuTextActive: {
    color: '#ffffff',
  },
  logoutButton: {
    backgroundColor: '#d88ea4',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cf7f98',
  },
  logoutText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
