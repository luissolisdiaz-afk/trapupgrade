import { useSelector } from 'react-redux';

// Modulos de empresa (Control Flota) que el administrador activa por cliente. Son atributos
// del usuario que solo un administrador puede cambiar (PermissionsService en el servidor).
export const ROADSAFE_MODULES = [
  { key: 'modulo.checklists', label: 'moduleChecklists' },
  { key: 'modulo.mantenciones', label: 'moduleMaintenance' },
  { key: 'modulo.documentos', label: 'moduleDocuments' },
  { key: 'modulo.gastos', label: 'moduleExpenses' },
  { key: 'modulo.conductores', label: 'moduleDrivers' },
  { key: 'modulo.powerbi', label: 'modulePowerBi' },
  { key: 'modulo.gpsExterno', label: 'moduleExternalGps' },
];

export const MODULE_COMPANY = 'modulo.empresa';
export const MODULE_ACCOUNT = 'modulo.cuenta';

const truthy = (value) => value === true || value === 'true';

// Direccion de Control Flota en el mismo dominio. Se puede cambiar en Configuracion > Servidor
// con el atributo "roadsafe.operacionUrl".
export const operacionUrl = (server, to) => {
  const base = server?.attributes?.['roadsafe.operacionUrl'] || '/operacion/';
  const sso = `${base.endsWith('/') ? base : `${base}/`}sso`;
  return to ? `${sso}?to=${encodeURIComponent(to)}` : sso;
};

// ¿El usuario entra a Operacion? Empresas con algun modulo activo, o una cuenta vinculada.
export const hasOperacion = (user) =>
  Boolean(
    user?.attributes &&
    (ROADSAFE_MODULES.some((m) => truthy(user.attributes[m.key])) ||
      user.attributes[MODULE_ACCOUNT]),
  );

export const useOperacion = () => {
  const user = useSelector((state) => state.session.user);
  const server = useSelector((state) => state.session.server);
  return hasOperacion(user) ? operacionUrl(server) : null;
};
