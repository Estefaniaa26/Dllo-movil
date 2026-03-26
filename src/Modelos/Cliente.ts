export type Cliente = {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
};

export type UsuarioRegistrado = {
  correo: string;
  password: string;
};

export type SesionActiva = {
  autenticado: boolean;
  correo: string;
};
