import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import MenuTienda from '../Componentes/MenuTienda';
import {
  asegurarCatalogoUsuario,
  crearCompra,
  formatearMoneda,
  obtenerClientes,
  obtenerProductos,
} from '../Contexto/database';
import { obtenerSesionActiva } from '../Contexto/session';
import { Cliente, ProductoMaquillaje } from '../Modelos/Cliente';

type Cantidades = Record<number, number>;

export default function CompraScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const esPantallaGrande = width >= 960;
  const [usuarioId, setUsuarioId] = useState<number | null>(null);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<ProductoMaquillaje[]>([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<number | null>(null);
  const [cantidades, setCantidades] = useState<Cantidades>({});
  const [mensajeError, setMensajeError] = useState('');
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState('');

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
      setUsuarioId(sesion.usuarioId);
      await asegurarCatalogoUsuario(db, sesion.usuarioId);

      const [clientesDb, productosDb] = await Promise.all([
        obtenerClientes(db, sesion.usuarioId),
        obtenerProductos(db, sesion.usuarioId),
      ]);

      setClientes(clientesDb);
      setProductos(productosDb);
    } catch (error) {
      console.error('Error al cargar pantalla', error);
      Alert.alert('Error', 'No fue posible cargar los datos.');
    }
  };

  const actualizarCantidad = (idProducto: number, cambio: number) => {
    setCantidades((actual) => {
      const producto = productos.find((item) => item.id === idProducto);
      const actualCantidad = actual[idProducto] ?? 0;
      if (!producto) return actual;
      const nuevaCantidad = Math.max(0, Math.min(producto.stock, actualCantidad + cambio));
      return { ...actual, [idProducto]: nuevaCantidad };
    });
  };

  const resumen = useMemo(() => {
    const items = productos
      .filter((producto) => (cantidades[producto.id] ?? 0) > 0)
      .map((producto) => ({
        productoId: producto.id,
        cantidad: cantidades[producto.id] ?? 0,
        subtotal: (cantidades[producto.id] ?? 0) * producto.valorUnitario,
      }));
    const subtotal = items.reduce((acc, item) => acc + item.subtotal, 0);
    const porcentaje = Number(descuentoPorcentaje) || 0;
    const descuento = subtotal * (porcentaje / 100);
    return { items, subtotal, descuento, total: subtotal - descuento };
  }, [cantidades, productos, descuentoPorcentaje]);

  const limpiarCompra = () => {
    setCantidades({});
    setClienteSeleccionado(null);
    setMensajeError('');
    setDescuentoPorcentaje('');
  };

  const confirmar = async () => {
    if (!usuarioId) return;
    if (!clienteSeleccionado) {
      setMensajeError('Selecciona un cliente.');
      return;
    }
    if (resumen.items.length === 0) {
      setMensajeError('Selecciona al menos un producto.');
      return;
    }

    const excedeStock = resumen.items.some((item) => {
      const producto = productos.find((p) => p.id === item.productoId);
      return !producto || item.cantidad > producto.stock;
    });

    if (excedeStock) {
      setMensajeError('No puedes seleccionar mas unidades que el stock disponible.');
      return;
    }

    const porcentaje = Number(descuentoPorcentaje) || 0;
    if (porcentaje < 0 || porcentaje > 100) {
      setMensajeError('Ingresa un porcentaje de descuento válido (0-100).');
      return;
    }

    try {
      await crearCompra(db, usuarioId, clienteSeleccionado, resumen.items, resumen.descuento);
      Alert.alert('Compra registrada', `Total: ${formatearMoneda(resumen.total)}`);
      setCantidades({});
      setClienteSeleccionado(null);
      setMensajeError('');
      setDescuentoPorcentaje('');
      await cargarPantalla();
    } catch (error: any) {
      setMensajeError(error?.message ?? 'No fue posible registrar la compra.');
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
        <MenuTienda actual="Compra" />
        <View style={styles.mainContainer}>
          <View style={styles.headerCard}>
            <Text style={styles.headerTitle}>Registrar compra</Text>
            <Text style={styles.headerSubtitle}>
              Selecciona cliente, productos y cantidades para generar el encabezado y detalle.
            </Text>
          </View>
          <View style={[styles.contentRow, !esPantallaGrande && styles.contentColumn]}>
            <View style={[styles.card, styles.listCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>Selecciona un cliente</Text>
            {clientes.length === 0 ? (
              <Text style={styles.emptyText}>Primero debes registrar clientes.</Text>
            ) : (
              clientes.map((cliente) => (
                <TouchableOpacity
                  key={cliente.id}
                  style={[styles.clientCard, clienteSeleccionado === cliente.id && styles.clientCardActive]}
                  onPress={() => setClienteSeleccionado(cliente.id)}
                >
                  <Text style={[styles.clientTitle, clienteSeleccionado === cliente.id && styles.clientTitleActive]}>
                    {cliente.nombre} {cliente.apellido}
                  </Text>
                  <Text style={[styles.clientSub, clienteSeleccionado === cliente.id && styles.clientTitleActive]}>
                    {cliente.correo}
                  </Text>
                </TouchableOpacity>
              ))
            )}

            <Text style={[styles.cardTitle, styles.extraSpacing]}>Productos</Text>
            <FlatList
              data={productos}
              keyExtractor={(item) => String(item.id)}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              renderItem={({ item }) => {
                const cantidad = cantidades[item.id] ?? 0;
                const sinStock = item.stock <= 0;
                const puedeRestar = cantidad > 0;
                const puedeSumar = cantidad < item.stock && !sinStock;
                return (
                  <View style={styles.productCard}>
                    <View style={styles.productHeaderRow}>
                      <Text style={styles.productTitle}>{item.nombre}</Text>
                      <Text style={styles.stockBadge}>Stock {item.stock}</Text>
                    </View>
                    <Text style={styles.productSub}>{item.descripcion}</Text>
                    <Text style={styles.productPrice}>{formatearMoneda(item.valorUnitario)}</Text>
                    <View style={styles.quantityRow}>
                      <TouchableOpacity
                        style={[styles.quantityButton, !puedeRestar && styles.quantityButtonDisabled]}
                        onPress={() => actualizarCantidad(item.id, -1)}
                        disabled={!puedeRestar}
                      >
                        <Text style={styles.quantityText}>-</Text>
                      </TouchableOpacity>
                      <View style={styles.quantityValue}>
                        <Text style={styles.quantityValueText}>{cantidad}</Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.quantityButton, !puedeSumar && styles.quantityButtonDisabled]}
                        onPress={() => actualizarCantidad(item.id, 1)}
                        disabled={!puedeSumar}
                      >
                        <Text style={styles.quantityText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    {sinStock ? <Text style={styles.stockWarning}>Producto sin stock.</Text> : null}
                  </View>
                );
              }}
            />
            </View>

            <View style={[styles.card, styles.sideCard, !esPantallaGrande && styles.fullWidth]}>
              <Text style={styles.cardTitle}>Resumen de compra</Text>
              <Text style={styles.resumeLine}>Items seleccionados: {resumen.items.length}</Text>
              <Text style={styles.resumeLine}>Subtotal: {formatearMoneda(resumen.subtotal)}</Text>
              <TextInput
                placeholder="Porcentaje de descuento (0-100)"
                style={styles.input}
                value={descuentoPorcentaje}
                onChangeText={setDescuentoPorcentaje}
                keyboardType="numeric"
              />
              <Text style={styles.resumeLine}>Descuento: {formatearMoneda(resumen.descuento)}</Text>
              <Text style={styles.resumeTotal}>Total: {formatearMoneda(resumen.total)}</Text>
              {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}
              <TouchableOpacity style={styles.primaryButton} onPress={confirmar}>
                <Text style={styles.primaryButtonText}>Confirmar compra</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={limpiarCompra}>
                <Text style={styles.secondaryButtonText}>Limpiar compra</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%' },
  backgroundImage: { opacity: 0.98 },
  overlay: { padding: 18, backgroundColor: 'rgba(255, 245, 250, 0.12)' },
  mainContainer: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
  },
  headerCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#efe5f2',
    marginBottom: 14,
  },
  headerTitle: { color: '#6f5f99', fontSize: 24, fontWeight: '800', marginBottom: 4 },
  headerSubtitle: { color: '#8b7d99', lineHeight: 20 },
  contentRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  contentColumn: { flexDirection: 'column' },
  card: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#efe5f2' },
  listCard: { flex: 1.7, minWidth: 0 },
  sideCard: { flex: 1, minWidth: 280, backgroundColor: '#fff8fb', borderColor: '#eedee8' },
  fullWidth: { width: '100%' },
  cardTitle: { color: '#7767a1', fontSize: 20, fontWeight: '800', marginBottom: 14, borderBottomWidth: 1, borderBottomColor: '#f1e8f3', paddingBottom: 8 },
  extraSpacing: { marginTop: 20 },
  clientCard: { backgroundColor: '#fffafd', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#f0e4f2', marginBottom: 10 },
  clientCardActive: { backgroundColor: '#8fa8d7', borderColor: '#8fa8d7' },
  clientTitle: { color: '#74629a', fontWeight: '800', marginBottom: 4 },
  clientTitleActive: { color: '#ffffff' },
  clientSub: { color: '#8c80a0' },
  productCard: { backgroundColor: '#fffafd', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#f0e4f2' },
  productHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  productTitle: { color: '#74629a', fontWeight: '800', marginBottom: 4, flex: 1 },
  stockBadge: {
    color: '#7a6a9f',
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: '#f3ebf8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#e5d8ec',
  },
  productSub: { color: '#8c80a0', marginBottom: 4 },
  productPrice: { color: '#6f5f99', fontWeight: '700', marginBottom: 2 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  quantityButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#b9a6e6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonDisabled: {
    opacity: 0.45,
  },
  quantityText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  quantityValue: { minWidth: 52, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: '#e8dff0', alignItems: 'center' },
  quantityValueText: { color: '#756c87', fontWeight: '700' },
  stockWarning: { color: '#c96f86', marginTop: 8, fontWeight: '700' },
  resumeLine: { color: '#7b708f', marginBottom: 8, fontWeight: '600' },
  resumeTotal: { color: '#d189a0', fontSize: 18, fontWeight: '800', marginTop: 4, marginBottom: 16 },
  errorText: { color: '#c96f86', marginBottom: 10, fontWeight: '600', textAlign: 'center' },
  primaryButton: {
    backgroundColor: '#89acdc',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryButton: {
    backgroundColor: '#f0e4f2',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e8dff0',
  },
  secondaryButtonText: { color: '#7767a1', fontWeight: '700', fontSize: 15 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e8dff0', borderRadius: 16, padding: 15, color: '#756c87', marginBottom: 14 },
  separator: { height: 10 },
  emptyText: { color: '#94879f', textAlign: 'center', paddingVertical: 20 },
});
