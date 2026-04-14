import { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import {
  Cliente,
  EncabezadoCompra,
  ProductoMaquillaje,
  UsuarioRegistrado,
} from '../Modelos/Cliente';

const PRODUCTOS_BASE = [
  {
    nombre: 'Base liquida Vogue Resist',
    descripcion: 'Base colombiana de cobertura media para uso diario.',
    valorUnitario: 38900,
    stock: 6,
  },
  {
    nombre: 'Polvo compacto Samy',
    descripcion: 'Polvo compacto colombiano para sellar maquillaje.',
    valorUnitario: 26900,
    stock: 5,
  },
  {
    nombre: 'Labial liquido Atenea',
    descripcion: 'Labial colombiano de larga duracion para uso diario.',
    valorUnitario: 24900,
    stock: 4,
  },
  {
    nombre: 'Corrector Ani-K',
    descripcion: 'Corrector colombiano para ojeras e imperfecciones.',
    valorUnitario: 21900,
    stock: 5,
  },
  {
    nombre: 'Mascara de pestanas Montoc',
    descripcion: 'Mascara colombiana para volumen y definicion.',
    valorUnitario: 27900,
    stock: 4,
  },
  {
    nombre: 'Delineador Vogue Plumon',
    descripcion: 'Delineador tipo plumon de secado rapido.',
    valorUnitario: 19900,
    stock: 6,
  },
];

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      correo TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      fecha TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      apellido TEXT NOT NULL,
      correo TEXT NOT NULL,
      fecha TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      nombre TEXT NOT NULL,
      descripcion TEXT NOT NULL,
      valor_unitario REAL NOT NULL,
      stock INTEGER NOT NULL,
      fecha TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS encabezados (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      cliente_id INTEGER NOT NULL,
      cliente_nombre TEXT NOT NULL,
      fecha TEXT NOT NULL,
      subtotal REAL NOT NULL,
      total REAL NOT NULL,
      descuento_total REAL NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS detalles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      encabezado_id INTEGER NOT NULL,
      producto_id INTEGER NOT NULL,
      nombre_producto TEXT NOT NULL,
      cantidad INTEGER NOT NULL,
      valor REAL NOT NULL,
      descuento REAL NOT NULL
    );
  `);

  await asegurarUsuarioBase(db);
}

export function formatearMoneda(valor: number) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
}

export function formatearFecha(fechaIso: string) {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return fechaIso;
  }

  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(fecha);
}

export async function crearUsuario(db: SQLiteDatabase, correo: string, password: string) {
  const result = await db.runAsync(
    'INSERT INTO usuarios (correo, password, fecha) VALUES (?, ?, ?)',
    correo,
    password,
    new Date().toISOString(),
  );

  const usuarioId = Number(result.lastInsertRowId);
  try {
    await sembrarProductosIniciales(db, usuarioId);
  } catch (error) {
    console.warn('No se pudieron sembrar productos iniciales al crear usuario.', error);
  }
  return usuarioId;
}

export async function buscarUsuarioPorCorreo(db: SQLiteDatabase, correo: string) {
  const usuario = await db.getFirstAsync<any>(
    'SELECT id, correo, password, fecha FROM usuarios WHERE correo = ?',
    correo,
  );

  if (!usuario) {
    return null;
  }

  return {
    id: Number(usuario.id),
    correo: usuario.correo,
    password: usuario.password,
    fecha: usuario.fecha,
  };
}

export async function validarUsuario(db: SQLiteDatabase, correo: string, password: string) {
  const usuario = await buscarUsuarioPorCorreo(db, correo);

  if (!usuario || usuario.password !== password) {
    return null;
  }

  try {
    await sembrarProductosIniciales(db, usuario.id);
  } catch (error) {
    console.warn('No se pudieron sembrar productos iniciales al validar usuario.', error);
  }

  return {
    id: usuario.id,
    correo: usuario.correo,
    password: usuario.password,
    fecha: usuario.fecha,
  } as UsuarioRegistrado;
}

async function asegurarUsuarioBase(db: SQLiteDatabase) {
  const total = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) as total FROM usuarios',
  );

  if ((total?.total ?? 0) > 0) {
    return;
  }

  await crearUsuario(db, 'admin@mitienda.com', '1234');
}

async function sembrarProductosIniciales(db: SQLiteDatabase, usuarioId: number) {
  for (const producto of PRODUCTOS_BASE) {
    const existente = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) as total FROM productos WHERE usuario_id = ? AND nombre = ?',
      usuarioId,
      producto.nombre,
    );

    if ((existente?.total ?? 0) > 0) {
      continue;
    }

    await db.runAsync(
      `INSERT INTO productos
      (usuario_id, nombre, descripcion, valor_unitario, stock, fecha)
      VALUES (?, ?, ?, ?, ?, ?)`,
      usuarioId,
      producto.nombre,
      producto.descripcion,
      producto.valorUnitario,
      producto.stock,
      new Date().toISOString(),
    );
  }
}

function escapeSqlText(valor: string) {
  return valor.replace(/'/g, "''");
}

async function sembrarProductosInicialesFallback(db: SQLiteDatabase, usuarioId: number) {
  const uid = Number(usuarioId);
  if (!Number.isFinite(uid) || uid <= 0) {
    throw new Error('Usuario invalido para sembrar catalogo.');
  }

  const fecha = new Date().toISOString();
  const sql = PRODUCTOS_BASE.map((producto) => {
    const nombre = escapeSqlText(producto.nombre);
    const descripcion = escapeSqlText(producto.descripcion);
    return `
      INSERT INTO productos (usuario_id, nombre, descripcion, valor_unitario, stock, fecha)
      SELECT ${uid}, '${nombre}', '${descripcion}', ${producto.valorUnitario}, ${producto.stock}, '${fecha}'
      WHERE NOT EXISTS (
        SELECT 1 FROM productos WHERE usuario_id = ${uid} AND nombre = '${nombre}'
      );
    `;
  }).join('\n');

  await db.execAsync(sql);
}

export async function asegurarCatalogoUsuario(db: SQLiteDatabase, usuarioId: number) {
  try {
    await sembrarProductosIniciales(db, usuarioId);
  } catch (error) {
    // En algunos inicios (sobre todo en web), puede intentarse sembrar antes de
    // que la base termine de inicializarse. Reintentamos tras initDatabase.
    console.warn('Fallo al asegurar catalogo. Reintentando tras initDatabase.', error);
    try {
      await initDatabase(db);
      await sembrarProductosInicialesFallback(db, usuarioId);
    } catch (errorFinal) {
      // Ultimo recurso: reconstruir tabla de productos por posibles esquemas legacy.
      console.warn('Reintentando tras reconstruir tabla productos.', errorFinal);
      await db.execAsync(`
        DROP TABLE IF EXISTS productos;
        CREATE TABLE IF NOT EXISTS productos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario_id INTEGER NOT NULL,
          nombre TEXT NOT NULL,
          descripcion TEXT NOT NULL,
          valor_unitario REAL NOT NULL,
          stock INTEGER NOT NULL,
          fecha TEXT NOT NULL
        );
      `);
      await sembrarProductosInicialesFallback(db, usuarioId);
    }
  }
}

export async function obtenerClientes(db: SQLiteDatabase, usuarioId: number) {
  const rows = await db.getAllAsync<any>(
    `SELECT id, usuario_id, nombre, apellido, correo, fecha
     FROM clientes WHERE usuario_id = ? ORDER BY id DESC`,
    usuarioId,
  );

  return rows.map((row) => ({
    id: Number(row.id),
    usuarioId: Number(row.usuario_id),
    nombre: row.nombre,
    apellido: row.apellido,
    correo: row.correo,
    fecha: row.fecha,
  }));
}

export async function guardarCliente(
  db: SQLiteDatabase,
  usuarioId: number,
  cliente: Omit<Cliente, 'id' | 'usuarioId' | 'fecha'>,
  idEditar?: number | null,
) {
  if (idEditar) {
    await db.runAsync(
      'UPDATE clientes SET nombre = ?, apellido = ?, correo = ? WHERE id = ? AND usuario_id = ?',
      cliente.nombre,
      cliente.apellido,
      cliente.correo,
      idEditar,
      usuarioId,
    );
    return idEditar;
  }

  const result = await db.runAsync(
    'INSERT INTO clientes (usuario_id, nombre, apellido, correo, fecha) VALUES (?, ?, ?, ?, ?)',
    usuarioId,
    cliente.nombre,
    cliente.apellido,
    cliente.correo,
    new Date().toISOString(),
  );

  return Number(result.lastInsertRowId);
}

export async function eliminarCliente(db: SQLiteDatabase, usuarioId: number, clienteId: number) {
  const compra = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) as total FROM encabezados WHERE usuario_id = ? AND cliente_id = ?',
    usuarioId,
    clienteId,
  );

  if ((compra?.total ?? 0) > 0) {
    throw new Error('No puedes eliminar un cliente con compras registradas.');
  }

  await db.runAsync('DELETE FROM clientes WHERE id = ? AND usuario_id = ?', clienteId, usuarioId);
}

export async function obtenerProductos(db: SQLiteDatabase, usuarioId: number) {
  const rows = await db.getAllAsync<any>(
    `SELECT id, usuario_id, nombre, descripcion, valor_unitario, stock, fecha
     FROM productos WHERE usuario_id = ? ORDER BY id DESC`,
    usuarioId,
  );

  return rows.map((row) => ({
    id: Number(row.id),
    usuarioId: Number(row.usuario_id),
    nombre: row.nombre,
    descripcion: row.descripcion,
    valorUnitario: Number(row.valor_unitario),
    stock: Number(row.stock),
    fecha: row.fecha,
  }));
}

export async function guardarProducto(
  db: SQLiteDatabase,
  usuarioId: number,
  producto: Omit<ProductoMaquillaje, 'id' | 'usuarioId' | 'fecha'>,
  idEditar?: number | null,
) {
  if (idEditar) {
    await db.runAsync(
      `UPDATE productos
       SET nombre = ?, descripcion = ?, valor_unitario = ?, stock = ?
       WHERE id = ? AND usuario_id = ?`,
      producto.nombre,
      producto.descripcion,
      producto.valorUnitario,
      producto.stock,
      idEditar,
      usuarioId,
    );
    return idEditar;
  }

  const result = await db.runAsync(
    `INSERT INTO productos
    (usuario_id, nombre, descripcion, valor_unitario, stock, fecha)
    VALUES (?, ?, ?, ?, ?, ?)`,
    usuarioId,
    producto.nombre,
    producto.descripcion,
    producto.valorUnitario,
    producto.stock,
    new Date().toISOString(),
  );

  return Number(result.lastInsertRowId);
}

export async function eliminarProducto(db: SQLiteDatabase, usuarioId: number, productoId: number) {
  const detalle = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) as total FROM detalles WHERE producto_id = ?',
    productoId,
  );

  if ((detalle?.total ?? 0) > 0) {
    throw new Error('No puedes eliminar un producto usado en compras.');
  }

  await db.runAsync('DELETE FROM productos WHERE id = ? AND usuario_id = ?', productoId, usuarioId);
}

export async function obtenerEncabezados(db: SQLiteDatabase, usuarioId: number) {
  const encabezados = await db.getAllAsync<any>(
    `SELECT id, usuario_id, cliente_id, cliente_nombre, fecha, subtotal, total, descuento_total
     FROM encabezados WHERE usuario_id = ? ORDER BY id DESC`,
    usuarioId,
  );

  const resultado: EncabezadoCompra[] = [];

  for (const row of encabezados) {
    const detalles = await db.getAllAsync<any>(
      `SELECT id, encabezado_id, producto_id, nombre_producto, cantidad, valor, descuento
       FROM detalles WHERE encabezado_id = ?`,
      row.id,
    );

    resultado.push({
      id: Number(row.id),
      usuarioId: Number(row.usuario_id),
      clienteId: Number(row.cliente_id),
      clienteNombre: row.cliente_nombre,
      fecha: row.fecha,
      subtotal: Number(row.subtotal),
      total: Number(row.total),
      descuentoTotal: Number(row.descuento_total),
      detalles: detalles.map((detalle) => ({
        id: Number(detalle.id),
        encabezadoId: Number(detalle.encabezado_id),
        productoId: Number(detalle.producto_id),
        nombreProducto: detalle.nombre_producto,
        cantidad: Number(detalle.cantidad),
        valor: Number(detalle.valor),
        descuento: Number(detalle.descuento),
        subtotal: Number(detalle.valor) * Number(detalle.cantidad) - Number(detalle.descuento),
      })),
    });
  }

  return resultado;
}

export async function crearCompra(
  db: SQLiteDatabase,
  usuarioId: number,
  clienteId: number,
  items: Array<{ productoId: number; cantidad: number }>,
  descuentoTotal: number,
) {
  if (items.length === 0) {
    throw new Error('Selecciona al menos un producto.');
  }

  const cliente = await db.getFirstAsync<any>(
    'SELECT nombre, apellido FROM clientes WHERE id = ? AND usuario_id = ?',
    clienteId,
    usuarioId,
  );

  if (!cliente) {
    throw new Error('El cliente seleccionado no existe.');
  }

  const productos = await Promise.all(
    items.map((item) =>
      db.getFirstAsync<any>(
        'SELECT id, nombre, valor_unitario, stock FROM productos WHERE id = ? AND usuario_id = ?',
        item.productoId,
        usuarioId,
      ),
    ),
  );

  const normalizados = items.map((item, index) => {
    const producto = productos[index];

    if (!producto || item.cantidad > Number(producto.stock)) {
      throw new Error('Stock insuficiente para completar la compra.');
    }

    return {
      productoId: Number(producto.id),
      nombre: producto.nombre,
      cantidad: item.cantidad,
      valor: Number(producto.valor_unitario),
      subtotal: Number(producto.valor_unitario) * item.cantidad,
    };
  });

  const subtotal = normalizados.reduce((acc, item) => acc + item.subtotal, 0);
  const total = subtotal - descuentoTotal;

  await ejecutarTransaccion(
    db,
    async (txn) => {
      const encabezado = await txn.runAsync(
        `INSERT INTO encabezados (usuario_id, cliente_id, cliente_nombre, fecha, subtotal, total, descuento_total)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        usuarioId,
        clienteId,
        `${cliente.nombre} ${cliente.apellido}`,
        new Date().toISOString(),
        subtotal,
        total,
        descuentoTotal,
      );

      const encabezadoId = Number(encabezado.lastInsertRowId);

      for (const item of normalizados) {
        const descuento = subtotal > 0 ? (descuentoTotal * item.subtotal) / subtotal : 0;

        await txn.runAsync(
          `INSERT INTO detalles (encabezado_id, producto_id, nombre_producto, cantidad, valor, descuento)
           VALUES (?, ?, ?, ?, ?, ?)`,
          encabezadoId,
          item.productoId,
          item.nombre,
          item.cantidad,
          item.valor,
          descuento,
        );

        await txn.runAsync(
          'UPDATE productos SET stock = stock - ? WHERE id = ? AND usuario_id = ?',
          item.cantidad,
          item.productoId,
          usuarioId,
        );
      }
    },
  );
}

export async function eliminarCompra(db: SQLiteDatabase, usuarioId: number, encabezadoId: number) {
  const encabezado = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM encabezados WHERE id = ? AND usuario_id = ?',
    encabezadoId,
    usuarioId,
  );

  if (!encabezado) {
    throw new Error('No se encontro la compra a eliminar para este usuario.');
  }

  const detalles = await db.getAllAsync<any>(
    'SELECT producto_id, cantidad FROM detalles WHERE encabezado_id = ?',
    encabezadoId,
  );

  for (const detalle of detalles) {
    await db.runAsync(
      'UPDATE productos SET stock = stock + ? WHERE id = ? AND usuario_id = ?',
      Number(detalle.cantidad),
      Number(detalle.producto_id),
      usuarioId,
    );
  }

  await db.runAsync('DELETE FROM detalles WHERE encabezado_id = ?', encabezadoId);
  await db.runAsync(
    'DELETE FROM encabezados WHERE id = ? AND usuario_id = ?',
    encabezadoId,
    usuarioId,
  );

  const aunExiste = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) as total FROM encabezados WHERE id = ? AND usuario_id = ?',
    encabezadoId,
    usuarioId,
  );

  if ((aunExiste?.total ?? 0) > 0) {
    throw new Error('No se pudo eliminar la compra. Verifica que exista.');
  }
}
type TransaccionRunner = Pick<SQLiteDatabase, 'runAsync'>;

async function ejecutarTransaccion(
  db: SQLiteDatabase,
  operacion: (txn: TransaccionRunner) => Promise<void>,
) {
  if (Platform.OS === 'web') {
    await db.withTransactionAsync(async () => {
      await operacion(db);
    });
    return;
  }

  await db.withExclusiveTransactionAsync(async (txn) => {
    await operacion(txn);
  });
}

