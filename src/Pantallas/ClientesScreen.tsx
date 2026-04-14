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
import { eliminarCliente, guardarCliente, obtenerClientes } from '../Contexto/database';
import { obtenerSesionActiva } from '../Contexto/session';
import { Cliente } from '../Modelos/Cliente';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClientesScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const esPantallaGrande = width >= 960;
  const [usuarioId, setUsuarioId] = useState<number | null>(null);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [busqueda, setBusqueda] = useState('');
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
      setClientes(await obtenerClientes(db, sesion.usuarioId));
    } catch (error) {
      console.error('Error al cargar pantalla', error);
      Alert.alert('Error', 'No fue posible cargar los clientes.');
    }
  };

  const limpiar = () => {
    setNombre('');
    setApellido('');
    setCorreo('');
    setEditandoId(null);
    setMensajeError('');
  };

  const onGuardar = async () => {
    if (!usuarioId) return;
    const correoLimpio = correo.trim().toLowerCase();

    if (!nombre.trim() || !apellido.trim() || !correoLimpio) {
      setMensajeError('Completa todos los campos.');
      return;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setMensajeError('Ingresa un correo valido.');
      return;
    }

    try {
      await guardarCliente(
        db,
        usuarioId,
        { nombre: nombre.trim(), apellido: apellido.trim(), correo: correoLimpio },
        editandoId,
      );
      await cargarPantalla();
      limpiar();
    } catch (error: any) {
      setMensajeError('No fue posible guardar el cliente.');
      Alert.alert('Error', error?.message ?? 'No fue posible guardar el cliente.');
    }
  };

  const onEliminar = (clienteId: number) => {
    if (!usuarioId) return;

    Alert.alert('Eliminar', 'Deseas eliminar este cliente?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            await eliminarCliente(db, usuarioId, clienteId);
            await cargarPantalla();
            if (editandoId === clienteId) limpiar();
          } catch (error: any) {
            Alert.alert('No se pudo eliminar', error?.message ?? 'Cliente con compras registradas.');
          }
        },
      },
    ]);
  };

  const filtrados = clientes.filter((cliente) => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return true;
    return (
      cliente.nombre.toLowerCase().includes(texto) ||
      cliente.apellido.toLowerCase().includes(texto) ||
      cliente.correo.toLowerCase().includes(texto)
    );
  });

  return (
    <ImageBackground
      source={require('../../assets/Nubes.jpg')}
      style={[styles.background, { width, minHeight: height }]}
      imageStyle={styles.backgroundImage}
      resizeMode="cover"
    >
      <ScrollView contentContainerStyle={[styles.overlay, { minHeight: height }]}>
        <MenuTienda actual="Clientes" />
        <View style={[styles.contentRow, !esPantallaGrande && styles.contentColumn]}>
          <View style={[styles.card, styles.formCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>{editandoId ? 'Editar cliente' : 'Registrar cliente'}</Text>
            <TextInput placeholder="Nombre" style={styles.input} value={nombre} onChangeText={setNombre} />
            <TextInput placeholder="Apellido" style={styles.input} value={apellido} onChangeText={setApellido} />
            <TextInput
              placeholder="Correo"
              style={styles.input}
              value={correo}
              onChangeText={setCorreo}
              autoCapitalize="none"
              keyboardType="email-address"
            />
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
            <Text style={styles.cardTitle}>Lista de clientes</Text>
            <TextInput placeholder="Buscar cliente" style={styles.input} value={busqueda} onChangeText={setBusqueda} />
            <FlatList
              data={filtrados}
              keyExtractor={(item) => String(item.id)}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={<Text style={styles.emptyText}>No hay clientes registrados.</Text>}
              renderItem={({ item }) => (
                <View style={styles.itemCard}>
                  <View style={styles.itemText}>
                    <Text style={styles.itemTitle}>{item.nombre} {item.apellido}</Text>
                    <Text style={styles.itemSub}>{item.correo}</Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={() => {
                        setNombre(item.nombre);
                        setApellido(item.apellido);
                        setCorreo(item.correo);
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
  itemCard: { backgroundColor: '#fffafd', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#f0e4f2' },
  itemText: { marginBottom: 12 },
  itemTitle: { color: '#74629a', fontSize: 16, fontWeight: '800' },
  itemSub: { color: '#8c80a0', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8 },
  editButton: { backgroundColor: '#b9a6e6', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14 },
  deleteButton: { backgroundColor: '#df9cae', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14 },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  emptyText: { color: '#94879f', textAlign: 'center', paddingVertical: 20 },
});
