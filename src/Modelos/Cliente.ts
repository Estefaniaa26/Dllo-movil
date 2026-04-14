export type Cliente = {
  id: number;
  usuarioId: number;
  nombre: string;
  apellido: string;
  correo: string;
  fecha: string;
};

export type UsuarioRegistrado = {
  id: number;
  correo: string;
  password: string;
  fecha: string;
};

export type SesionActiva = {
  autenticado: boolean;
  correo: string;
  usuarioId: number;
};

export type ProductoMaquillaje = {
  id: number;
  usuarioId: number;
  nombre: string;
  descripcion: string;
  valorUnitario: number;
  stock: number;
  fecha: string;
};

export type DetalleCompra = {
  id: number;
  encabezadoId: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  valor: number;
  descuento: number;
  subtotal: number;
};

export type EncabezadoCompra = {
  id: number;
  usuarioId: number;
  clienteId: number;
  clienteNombre: string;
  fecha: string;
  subtotal: number;
  total: number;
  descuentoTotal: number;
  detalles: DetalleCompra[];
};
