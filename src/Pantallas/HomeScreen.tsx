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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { Cliente, SesionActiva } from '../Modelos/Cliente';

const ACTIVE_SESSION_KEY = 'sesionActiva';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SOLO_LETRAS_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const { width, height } = useWindowDimensions();
  const esPantallaGrande = width >= 900;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [id, setId] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [correo, setCorreo] = useState('');
  const [correoSesion, setCorreoSesion] = useState('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    // Si no hay sesion activa, no se permite entrar a esta pantalla
    const sesionGuardada = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);

    if (!sesionGuardada) {
      navigation.replace('Login');
      return;
    }

    const sesion: SesionActiva = JSON.parse(sesionGuardada);

    if (!sesion.autenticado) {
      navigation.replace('Login');
      return;
    }

    setCorreoSesion(sesion.correo);

    const claveClientes = obtenerClaveClientes(sesion.correo);
    const clientesGuardados = await AsyncStorage.getItem(claveClientes);
    setClientes(clientesGuardados ? JSON.parse(clientesGuardados) : []);
  };

  const obtenerClaveClientes = (correoUsuario: string) => `clientes_${correoUsuario}`;

  const guardarClientes = async (nuevosClientes: Cliente[]) => {
    // La lista se guarda por usuario para no mezclar clientes entre cuentas
    setClientes(nuevosClientes);

    if (!correoSesion) {
      return;
    }

    await AsyncStorage.setItem(obtenerClaveClientes(correoSesion), JSON.stringify(nuevosClientes));
  };

  const limpiarFormulario = () => {
    setId('');
    setNombre('');
    setApellido('');
    setCorreo('');
    setEditandoId(null);
    setMensajeError('');
  };

  const guardarCliente = async () => {
    const idLimpio = id.trim();
    const nombreLimpio = nombre.trim();
    const apellidoLimpio = apellido.trim();
    const correoLimpio = correo.trim().toLowerCase();
    setMensajeError('');

    if (!idLimpio && !nombreLimpio && !apellidoLimpio && !correoLimpio) {
      Alert.alert('Campos incompletos', 'Completa id, nombre, apellido y correo.');
      return;
    }

    if (!idLimpio) {
      Alert.alert('ID requerido', 'Ingresa el id del cliente.');
      return;
    }

    if (!nombreLimpio) {
      Alert.alert('Nombre requerido', 'Ingresa el nombre del cliente.');
      return;
    }

    if (!apellidoLimpio) {
      Alert.alert('Apellido requerido', 'Ingresa el apellido del cliente.');
      return;
    }

    if (!correoLimpio) {
      Alert.alert('Correo requerido', 'Ingresa el correo del cliente.');
      return;
    }

    if (idLimpio.length < 2) {
      setMensajeError('Ingresa un id valido.');
      return;
    }

    if (!correoSesion) {
      setMensajeError('Vuelve a entrar para registrar clientes.');
      return;
    }

    if (!SOLO_LETRAS_REGEX.test(nombreLimpio) || nombreLimpio.length < 2) {
      setMensajeError('Ingresa un nombre valido.');
      return;
    }

    if (!SOLO_LETRAS_REGEX.test(apellidoLimpio) || apellidoLimpio.length < 2) {
      setMensajeError('Ingresa un apellido valido.');
      return;
    }

    if (!EMAIL_REGEX.test(correoLimpio)) {
      setMensajeError('Ingresa un correo valido.');
      return;
    }

    const idRepetido = clientes.some((cliente) => cliente.id === idLimpio && cliente.id !== editandoId);
    if (idRepetido) {
      setMensajeError('Ya existe un cliente con ese id.');
      return;
    }

    const correoRepetido = clientes.some(
      (cliente) => cliente.correo === correoLimpio && cliente.id !== editandoId,
    );
    if (correoRepetido) {
      setMensajeError('Ya existe un cliente con ese correo.');
      return;
    }

    if (editandoId) {
      // Si ya hay un id en edicion, se reemplazan esos datos dentro del arreglo
      const actualizados = clientes.map((cliente) =>
        cliente.id === editandoId
          ? {
              ...cliente,
              id: idLimpio,
              nombre: nombreLimpio,
              apellido: apellidoLimpio,
              correo: correoLimpio,
            }
          : cliente,
      );

      await guardarClientes(actualizados);
      limpiarFormulario();
      return;
    }

    const nuevoCliente: Cliente = {
      id: idLimpio,
      nombre: nombreLimpio,
      apellido: apellidoLimpio,
      correo: correoLimpio,
    };

    // En registro nuevo se agrega el cliente al final del arreglo actual
    await guardarClientes([...clientes, nuevoCliente]);
    limpiarFormulario();
  };

  const editarCliente = (cliente: Cliente) => {
    setId(cliente.id);
    setNombre(cliente.nombre);
    setApellido(cliente.apellido);
    setCorreo(cliente.correo);
    setEditandoId(cliente.id);
  };

  const eliminarCliente = async (idCliente: string) => {
    const actualizados = clientes.filter((cliente) => cliente.id !== idCliente);
    await guardarClientes(actualizados);

    if (editandoId === idCliente) {
      limpiarFormulario();
    }
  };

  const cerrarSesion = async () => {
    await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    navigation.replace('Login');
  };

  const nombreSesion = correoSesion
    ? correoSesion.split('@')[0].replace(/[._-]+/g, ' ')
    : 'admin';

  const clientesFiltrados = clientes.filter((cliente) => {
    const texto = busqueda.trim().toLowerCase();

    if (!texto) {
      return true;
    }

    // La busqueda revisa los campos principales del cliente
    return (
      cliente.id.toLowerCase().includes(texto) ||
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
        <View style={styles.headerCard}>
          <View>
            <Text style={styles.headerTitle}>Hola {nombreSesion}</Text>
            <Text style={styles.headerSubtitle}>Gestiona tus clientes de forma sencilla.</Text>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={cerrarSesion}>
            <Text style={styles.logoutButtonText}>Salir</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.summaryRow, !esPantallaGrande && styles.summaryColumn]}>
          <View style={[styles.summaryCard, styles.summaryBlue]}>
            <Text style={styles.summaryNumber}>{clientes.length}</Text>
            <Text style={styles.summaryLabel}>Clientes</Text>
          </View>

          <View style={[styles.summaryCard, styles.summaryLilac]}>
            <Text style={styles.summaryNumber}>{clientesFiltrados.length}</Text>
            <Text style={styles.summaryLabel}>Visibles</Text>
          </View>

          <View style={[styles.summaryCard, styles.summaryPink]}>
            <Text style={styles.summaryNumber}>{editandoId ? 1 : 0}</Text>
            <Text style={styles.summaryLabel}>Edicion</Text>
          </View>
        </View>

        <View style={[styles.contentRow, !esPantallaGrande && styles.contentColumn]}>
          <View style={[styles.card, styles.formCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>
              {editandoId ? 'Editar cliente' : 'Registrar cliente'}
            </Text>

            <TextInput
              placeholder="ID"
              style={styles.input}
              value={id}
              onChangeText={(texto) => {
                setId(texto);
                if (mensajeError) {
                  setMensajeError('');
                }
              }}
              placeholderTextColor="#8c8fa7"
            />

            <TextInput
              placeholder="Nombre"
              style={styles.input}
              value={nombre}
              onChangeText={(texto) => {
                setNombre(texto);
                if (mensajeError) {
                  setMensajeError('');
                }
              }}
              placeholderTextColor="#8c8fa7"
            />

            <TextInput
              placeholder="Apellido"
              style={styles.input}
              value={apellido}
              onChangeText={(texto) => {
                setApellido(texto);
                if (mensajeError) {
                  setMensajeError('');
                }
              }}
              placeholderTextColor="#8c8fa7"
            />

            <TextInput
              placeholder="Correo"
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

            {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}

            <TouchableOpacity style={styles.primaryButton} onPress={guardarCliente}>
              <Text style={styles.primaryButtonText}>
                {editandoId ? 'Actualizar' : 'Agregar'}
              </Text>
            </TouchableOpacity>

            {editandoId ? (
              <TouchableOpacity style={styles.secondaryButton} onPress={limpiarFormulario}>
                <Text style={styles.secondaryButtonText}>Cancelar</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={[styles.card, styles.listCard, !esPantallaGrande && styles.fullWidth]}>
            <Text style={styles.cardTitle}>Clientes</Text>

            <TextInput
              placeholder="Buscar por id, nombre, apellido o correo"
              style={styles.input}
              value={busqueda}
              onChangeText={setBusqueda}
              placeholderTextColor="#8c8fa7"
            />

            <View style={[styles.tableHeaderRow, !esPantallaGrande && styles.hiddenOnMobile]}>
              <Text style={[styles.tableHeaderText, styles.clientBlockId]}>ID</Text>
              <Text style={[styles.tableHeaderText, styles.clientBlockName]}>Nombre</Text>
              <Text style={[styles.tableHeaderText, styles.clientBlockMail]}>Correo</Text>
              <Text style={[styles.tableHeaderText, styles.actionsHeader]}>Acciones</Text>
            </View>

            <FlatList
              data={clientesFiltrados}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  {clientes.length === 0
                    ? 'No hay clientes guardados en el arreglo.'
                    : 'No hay resultados para esa busqueda.'}
                </Text>
              }
              renderItem={({ item }) => (
                <View style={[styles.clientRow, !esPantallaGrande && styles.clientRowMobile]}>
                  <View style={[styles.clientMain, !esPantallaGrande && styles.clientMainMobile]}>
                    <View style={[styles.clientTextBlock, styles.clientBlockId]}>
                      {esPantallaGrande ? null : <Text style={styles.clientLabel}>ID</Text>}
                      <Text style={styles.clientValue}>{item.id}</Text>
                    </View>

                    <View style={[styles.clientTextBlock, styles.clientBlockName]}>
                      {esPantallaGrande ? null : <Text style={styles.clientLabel}>Nombre</Text>}
                      <Text style={styles.clientValue}>
                        {item.nombre} {item.apellido}
                      </Text>
                    </View>

                    <View style={[styles.clientTextBlock, styles.clientBlockMail]}>
                      {esPantallaGrande ? null : <Text style={styles.clientLabel}>Correo</Text>}
                      <Text style={styles.clientValue}>{item.correo}</Text>
                    </View>
                  </View>

                  <View style={[styles.actions, !esPantallaGrande && styles.actionsMobile]}>
                    <TouchableOpacity style={styles.editButton} onPress={() => editarCliente(item)}>
                      <Text style={styles.actionText}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => eliminarCliente(item.id)}
                    >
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
  background: {
    flex: 1,
    width: '100%',
  },

  backgroundImage: {
    opacity: 0.98,
  },

  overlay: {
    padding: 16,
    backgroundColor: 'rgba(255, 245, 250, 0.08)',
  },

  headerCard: {
    backgroundColor: '#9ab3df',
    borderRadius: 26,
    padding: 22,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },

  headerTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
  },

  headerSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    marginTop: 6,
    fontSize: 14,
  },

  logoutButton: {
    backgroundColor: 'rgba(255,255,255,0.28)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },

  logoutButtonText: {
    color: '#fff',
    fontWeight: '700',
  },

  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },

  summaryColumn: {
    flexDirection: 'column',
  },

  summaryCard: {
    flex: 1,
    borderRadius: 22,
    padding: 18,
    minHeight: 110,
    justifyContent: 'center',
  },

  summaryBlue: {
    backgroundColor: '#89acdc',
  },

  summaryLilac: {
    backgroundColor: '#b9a6e6',
  },

  summaryPink: {
    backgroundColor: '#df9cae',
  },

  summaryNumber: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },

  summaryLabel: {
    color: '#fff',
    marginTop: 8,
    fontWeight: '600',
  },

  contentRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },

  contentColumn: {
    flexDirection: 'column',
  },

  card: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: '#efe5f2',
    shadowColor: '#d8c4dc',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 3,
  },

  formCard: {
    width: 320,
    backgroundColor: '#fff8fb',
  },

  listCard: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  fullWidth: {
    width: '100%',
  },

  cardTitle: {
    color: '#7767a1',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1e8f3',
    paddingBottom: 10,
  },

  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e8dff0',
    borderRadius: 16,
    padding: 15,
    color: '#756c87',
    marginBottom: 14,
  },

  errorText: {
    color: '#c96f86',
    marginTop: -2,
    marginBottom: 10,
    fontWeight: '600',
    textAlign: 'center',
  },

  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7eef8',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },

  tableHeaderText: {
    color: '#8d7ca7',
    fontSize: 12,
    fontWeight: '700',
  },

  hiddenOnMobile: {
    display: 'none',
  },

  primaryButton: {
    backgroundColor: '#89acdc',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
  },

  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },

  secondaryButton: {
    backgroundColor: '#f5edfb',
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 12,
  },

  secondaryButtonText: {
    color: '#7c6ca8',
    fontWeight: '700',
  },

  separator: {
    height: 10,
  },

  clientRow: {
    backgroundColor: '#fffafd',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f0e4f2',
  },

  clientRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },

  clientMain: {
    flex: 1,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  clientMainMobile: {
    width: '100%',
    flexWrap: 'wrap',
    paddingRight: 0,
    rowGap: 12,
  },

  clientTextBlock: {
    justifyContent: 'center',
  },

  clientBlockId: {
    flex: 1,
  },

  clientBlockName: {
    flex: 1.2,
  },

  clientBlockMail: {
    flex: 1.4,
  },

  clientLabel: {
    color: '#a092b0',
    fontSize: 12,
    marginBottom: 4,
    fontWeight: '600',
  },

  clientValue: {
    color: '#74629a',
    fontSize: 15,
    fontWeight: '700',
  },

  actions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 170,
  },

  actionsMobile: {
    width: '100%',
    marginTop: 14,
    justifyContent: 'flex-end',
  },

  actionsHeader: {
    width: 170,
    textAlign: 'center',
  },

  editButton: {
    backgroundColor: '#b9a6e6',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },

  deleteButton: {
    backgroundColor: '#df9cae',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },

  actionText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },

  emptyText: {
    color: '#94879f',
    textAlign: 'center',
    paddingVertical: 20,
  },
});
