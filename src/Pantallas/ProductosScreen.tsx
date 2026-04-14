import React, { useEffect, useState } from 'react';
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
  eliminarProducto,
  formatearMoneda,
  guardarProducto,
  obtenerProductos,
} from '../Contexto/database';
import { obtenerSesionActiva } from '../Contexto/session';
import { ProductoMaquillaje } from '../Modelos/Cliente';

export default function ProductosScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const esPantallaGrande = width >= 960;
  const [usuarioId, setUsuarioId] = useState<number | null>(null);
  const [productos, setProductos] = useState<ProductoMaquillaje[]>([]);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [valorUnitario, setValorUnitario] = useState('');
  const [stock, setStock] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);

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
      setProductos(await obtenerProductos(db, sesion.usuarioId));
    } catch (error) {
      console.error('Error al cargar pantalla', error);
      Alert.alert('Error', 'No fue posible cargar los productos.');
    }
  };

  const limpiar = () => {
    setNombre('');
    setDescripcion('');
    setValorUnitario('');
    setStock('');
    setEditandoId(null);
    setMensajeError('');
  };

  const onGuardar = async () => {
    if (!usuarioId) return;
    const valor = Number(valorUnitario);
    const stockNumero = Number(stock);

    if (!nombre.trim() || !descripcion.trim()) {
      setMensajeError('Completa todos los campos.');
      return;
    }

    if (!Number.isFinite(valor) || valor <= 0 || !Number.isFinite(stockNumero) || stockNumero < 0) {
      setMensajeError('Ingresa un valor y stock validos.');
      return;
    }

    try {
      await guardarProducto(
        db,
        usuarioId,
        {
          nombre: nombre.trim(),
          descripcion: descripcion.trim(),
          valorUnitario: valor,
          stock: stockNumero,
        },
        editandoId,
      );

      await cargarPantalla();
      limpiar();
    } catch (error: any) {
      setMensajeError('No fue posible guardar el producto.');
      Alert.alert('Error', error?.message ?? 'No fue posible guardar el producto.');
    }
  };

  const onEliminar = (productoId: number) => {
    if (!usuarioId) return;

    Alert.alert('Eliminar', 'Deseas eliminar este producto?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await eliminarProducto(db, usuarioId, productoId);
            await cargarPantalla();
            if (editandoId === productoId) limpiar();
          } catch (error: any) {
            Alert.alert('No se pudo eliminar', error?.message ?? 'Producto usado en compras.');
          }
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
        <MenuTienda actual="Productos" />
        <View style={[styles.contentRow, !esPantallaGrande && styles.contentColumn]}>
          <View style={[styles.card, styles.formCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>{editandoId ? 'Editar producto' : 'Registrar producto'}</Text>
            <TextInput placeholder="Nombre" style={styles.input} value={nombre} onChangeText={setNombre} />
            <TextInput placeholder="Descripcion" style={styles.input} value={descripcion} onChangeText={setDescripcion} />
            <TextInput placeholder="Valor unitario" style={styles.input} value={valorUnitario} onChangeText={setValorUnitario} keyboardType="numeric" />
            <TextInput placeholder="Stock" style={styles.input} value={stock} onChangeText={setStock} keyboardType="numeric" />
            {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}
            <TouchableOpacity style={styles.primaryButton} onPress={onGuardar}>
              <Text style={styles.primaryButtonText}>{editandoId ? 'Actualizar' : 'Guardar'}</Text>
            </TouchableOpacity>
            {editandoId ? (
              <TouchableOpacity style={styles.secondaryButton} onPress={limpiar}>
                <Text style={styles.secondaryButtonText}>Cancelar</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={[styles.card, styles.listCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>Catalogo de productos</Text>
            <FlatList
              data={productos}
              keyExtractor={(item) => String(item.id)}
              scrollEnabled={false}
              ListEmptyComponent={
                <View style={styles.emptyCatalogContainer}>
                  <Text style={styles.emptyText}>No hay productos en el catalogo por el momento.</Text>
                </View>
              }
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              renderItem={({ item }) => (
                <View style={styles.itemCard}>
                  <Text style={styles.itemTitle}>{item.nombre}</Text>
                  <Text style={styles.itemSub}>{item.descripcion}</Text>
                  <Text style={styles.itemSub}>{formatearMoneda(item.valorUnitario)} - Stock {item.stock}</Text>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={() => {
                        setNombre(item.nombre);
                        setDescripcion(item.descripcion);
                        setValorUnitario(String(item.valorUnitario));
                        setStock(String(item.stock));
                        setEditandoId(item.id);
                        setMensajeError('');
                      }}
                    >
                      <Text style={styles.actionText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteButton} onPress={() => onEliminar(item.id)}>
                      <Text style={styles.actionText}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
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
  contentRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  contentColumn: { flexDirection: 'column' },
  card: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#efe5f2' },
  formCard: { width: 320, backgroundColor: '#fff8fb' },
  listCard: { flex: 1 },
  fullWidth: { width: '100%' },
  cardTitle: { color: '#7767a1', fontSize: 22, fontWeight: '800', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1e8f3', paddingBottom: 10 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e8dff0', borderRadius: 16, padding: 15, color: '#756c87', marginBottom: 14 },
  errorText: { color: '#c96f86', marginBottom: 10, fontWeight: '600', textAlign: 'center' },
  primaryButton: { backgroundColor: '#89acdc', borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  primaryButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  secondaryButton: { backgroundColor: '#f5edfb', borderRadius: 16, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  secondaryButtonText: { color: '#7c6ca8', fontWeight: '700' },
  separator: { height: 10 },
  emptyCatalogContainer: { paddingVertical: 12 },
  emptyText: { color: '#94879f', textAlign: 'center', paddingVertical: 8 },
  itemCard: { backgroundColor: '#fffafd', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#f0e4f2' },
  itemTitle: { color: '#74629a', fontSize: 16, fontWeight: '800', marginBottom: 6 },
  itemSub: { color: '#8c80a0', marginBottom: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  editButton: { backgroundColor: '#b9a6e6', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14 },
  deleteButton: { backgroundColor: '#df9cae', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14 },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 12 },
});
