import { toast } from 'sonner';

// Helper functions para notificaciones consistentes
export const notificar = {
  exito: (mensaje: string) => {
    toast.success(mensaje, {
      duration: 3000,
    });
  },

  error: (mensaje: string) => {
    toast.error(mensaje, {
      duration: 5000,
    });
  },

  info: (mensaje: string) => {
    toast.info(mensaje, {
      duration: 3000,
    });
  },

  advertencia: (mensaje: string) => {
    toast.warning(mensaje, {
      duration: 4000,
    });
  },

  cargando: (mensaje: string) => {
    return toast.loading(mensaje);
  },

  descartar: (id: string | number) => {
    toast.dismiss(id);
  },

  // Para operaciones async con feedback
  promesa: <T>(
    promesa: Promise<T>,
    mensajes: {
      cargando: string;
      exito: string;
      error: string;
    }
  ) => {
    return toast.promise(promesa, {
      loading: mensajes.cargando,
      success: mensajes.exito,
      error: mensajes.error,
    });
  },
};

export { toast };
