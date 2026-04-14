import React, { useEffect, useState } from 'react';
import {
  Alert,
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import MenuTienda from '../Componentes/MenuTienda';
import { eliminarCompra, formatearFecha, formatearMoneda, obtenerEncabezados } from '../Contexto/database';
import { obtenerSesionActiva } from '../Contexto/session';
import { EncabezadoCompra } from '../Modelos/Cliente';

export default function HistorialScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const [compras, setCompras] = useState<EncabezadoCompra[]>([]);
  const [eliminandoId, setEliminandoId] = useState<number | null>(null);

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

      setCompras(await obtenerEncabezados(db, sesion.usuarioId));
    } catch (error) {
      console.error('Error al cargar pantalla', error);
      Alert.alert('Error', 'No fue posible cargar el historial.');
    }
  };

  const onEliminar = (compraId: number) => {
    const ejecutarEliminacion = async () => {
      if (eliminandoId !== null) return;

      try {
        setEliminandoId(compraId);
        const sesion = await obtenerSesionActiva();
        if (!sesion) {
          navigation.replace('Login');
          return;
        }

        await eliminarCompra(db, sesion.usuarioId, compraId);
        setCompras((actual) => actual.filter((compra) => compra.id !== compraId));
        Alert.alert('Listo', 'Se elimino la compra.');
      } catch (error) {
        const mensaje = error instanceof Error ? error.message : String(error);
        Alert.alert('Error', mensaje);
      } finally {
        setEliminandoId(null);
      }
    };

    if (Platform.OS === 'web') {
      void ejecutarEliminacion();
      return;
    }

    Alert.alert('Confirmar', 'Eliminar esta compra?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Si',
        style: 'destructive',
        onPress: () => {
          void ejecutarEliminacion();
        },
      },
    ]);
  };

  return (
    <ImageBackground
      source={require('../../assets/Nubes.jpg')}
      style={[styles.background, { width, minHeight: height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
    >
      <ScrollView contentContainerStyle={[styles.overlay, { minHeight: height }]}>
        <MenuTienda actual="Historial" />
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.cardTitle}>Historial de compras</Text>
            <Text style={styles.cardSubtitle}>Total: {compras.length}</Text>
          </View>

          {compras.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Sin registros por ahora</Text>
              <Text style={styles.emptyText}>Todavia no hay compras guardadas para este usuario.</Text>
            </View>
          ) : (
            compras.map((compra) => (
              <View key={compra.id} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyName}>{compra.clienteNombre}</Text>
                  </View>
                  <Pressable
                    onPress={() => onEliminar(compra.id)}
                    style={[styles.deleteButton, eliminandoId === compra.id ? styles.deleteButtonDisabled : null]}
                    disabled={eliminandoId === compra.id}
                  >
                    <Text style={styles.deleteText}>
                      {eliminandoId === compra.id ? 'Eliminando...' : 'Eliminar'}
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.historyMeta}>Compra #{compra.id}</Text>
                <Text style={styles.historyMeta}>Fecha: {formatearFecha(compra.fecha)}</Text>
                <Text style={styles.historyMeta}>Subtotal: {formatearMoneda(compra.subtotal)}</Text>
                <Text style={styles.historyMeta}>Descuento: {formatearMoneda(compra.descuentoTotal)}</Text>
                <Text style={styles.historyTotal}>Total: {formatearMoneda(compra.total)}</Text>

                <View style={styles.detailsBox}>
                  <Text style={styles.detailsTitle}>Detalle de productos</Text>
                  {compra.detalles.map((detalle) => (
                    <Text key={detalle.id} style={styles.detailText}>
                      {detalle.nombreProducto} - x{detalle.cantidad} - {formatearMoneda(detalle.subtotal)}
                    </Text>
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%' },
  backgroundImage: { opacity: 0.98 },
  overlay: { padding: 18, backgroundColor: 'rgba(255, 245, 250, 0.15)' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#efe5f2',
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
  },
  headerRow: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1e8f3',
    paddingBottom: 12,
  },
  cardTitle: { color: '#6f5f99', fontSize: 24, fontWeight: '800', marginBottom: 4 },
  cardSubtitle: { color: '#8c80a0', lineHeight: 20 },
  emptyState: {
    backgroundColor: '#fffafd',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#efe0f1',
    paddingVertical: 30,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  emptyTitle: { color: '#7869a4', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  historyCard: {
    backgroundColor: '#fffafd',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#f0e4f2',
    marginBottom: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyName: { color: '#6f5f99', fontWeight: '800', fontSize: 17, flex: 1 },
  historyMeta: { color: '#8c80a0', marginBottom: 3 },
  historyTotal: { color: '#c16f8a', fontWeight: '800', marginTop: 4, marginBottom: 10 },
  detailsBox: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f0e4f2',
    marginBottom: 12,
  },
  detailsTitle: { color: '#7a6a9f', fontWeight: '700', marginBottom: 10 },
  detailText: { color: '#8d80a1', marginBottom: 6 },
  deleteButton: {
    backgroundColor: '#d98ba2',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonDisabled: { opacity: 0.65 },
  deleteText: { color: '#fff', fontWeight: '700', fontSize: 12, textAlign: 'center' },
  emptyText: { color: '#94879f', textAlign: 'center', paddingVertical: 20 },
});
