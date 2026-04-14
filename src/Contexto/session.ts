import AsyncStorage from '@react-native-async-storage/async-storage';
import { SesionActiva } from '../Modelos/Cliente';

export const ACTIVE_SESSION_KEY = 'sesionActiva';

export async function obtenerSesionActiva() {
  const data = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);

  if (!data) {
    return null;
  }

  try {
    const sesion: Partial<SesionActiva> = JSON.parse(data);

    if (
      sesion.autenticado !== true ||
      typeof sesion.correo !== 'string' ||
      typeof sesion.usuarioId !== 'number'
    ) {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return null;
    }

    return sesion as SesionActiva;
  } catch {
    await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
    return null;
  }
}
