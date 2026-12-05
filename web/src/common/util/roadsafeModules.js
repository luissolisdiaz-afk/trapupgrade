import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

// Modulos de empresa (Control Flota dentro de Traccar) que el administrador activa por cliente.
// Son atributos del usuario que solo un administrador puede cambiar (PermissionsService).
export const ROADSAFE_MODULES = [
  { key: 'modulo.checklists', module: 'checklists', label: 'moduleChecklists' },
  { key: 'modulo.mantenciones', module: 'mantenciones', label: 'moduleMaintenance' },
  { key: 'modulo.documentos', module: 'documentos', label: 'moduleDocuments' },
  { key: 'modulo.gastos', module: 'gastos', label: 'moduleExpenses' },
  { key: 'modulo.conductores', module: 'conductores', label: 'moduleDrivers' },
  { key: 'modulo.powerbi', module: 'powerbi', label: 'modulePowerBi' },
  { key: 'modulo.gpsExterno', module: 'gpsExterno', label: 'moduleExternalGps' },
];

export const MODULE_COMPANY = 'modulo.empresa';

// Rol en la empresa que el gerente da a su equipo (atributo del usuario).
export const ROLE_KEY = 'roadsafe.rol';
export const TEAM_ROLES = ['supervisor', 'conductor'];

export const OPERACION_PATH = '/empresa';

const EMPTY_PROFILE = { role: null, companyId: 0, company: null, modules: [] };

// El perfil se pide una vez por usuario y se comparte entre componentes.
let cached = { userId: null, promise: null, value: null };

const loadProfile = (userId) => {
  if (cached.userId !== userId) {
    const entry = { userId, value: null, promise: null };
    entry.promise = fetch('api/roadsafe/profile')
      .then((response) => (response.ok ? response.json() : EMPTY_PROFILE))
      .catch(() => EMPTY_PROFILE)
      .then((value) => {
        entry.value = value;
        return value;
      });
    cached = entry;
  }
  return cached;
};

// Rol (admin / gerente / supervisor / conductor / null) y modulos activos de la empresa.
export const useRoadsafeProfile = () => {
  const userId = useSelector((state) => state.session.user?.id);
  const [profile, setProfile] = useState(() =>
    cached.userId === userId && cached.value ? cached.value : null,
  );
  useEffect(() => {
    if (!userId) {
      return undefined;
    }
    let active = true;
    loadProfile(userId).promise.then((value) => {
      if (active) {
        setProfile(value);
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);
  return profile;
};

export const hasModule = (profile, module) => Boolean(profile?.modules?.includes(module));

export const isManagement = (profile) => ['admin', 'gerente', 'supervisor'].includes(profile?.role);

// Ruta de Operacion si el usuario tiene una empresa con modulos (null para particulares).
export const useOperacion = () => {
  const profile = useRoadsafeProfile();
  return profile?.role && profile.modules.length ? OPERACION_PATH : null;
};
