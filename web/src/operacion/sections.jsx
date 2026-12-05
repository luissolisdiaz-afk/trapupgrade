import BuildIcon from '@mui/icons-material/Build';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import DescriptionIcon from '@mui/icons-material/Description';
import BadgeIcon from '@mui/icons-material/Badge';
import InsightsIcon from '@mui/icons-material/Insights';
import SatelliteAltIcon from '@mui/icons-material/SatelliteAlt';
import { hasModule, isManagement } from '../common/util/roadsafeModules';

// Secciones de Operacion. Las que aun no tienen pagina (path null) se muestran como
// "proximamente" en el inicio.
export const OPERACION_SECTIONS = [
  {
    key: 'mantenciones',
    title: 'moduleMaintenance',
    icon: <BuildIcon />,
    path: '/empresa/mantenciones',
    visible: (profile) => hasModule(profile, 'mantenciones') && isManagement(profile),
  },
  {
    key: 'checklists',
    title: 'moduleChecklists',
    icon: <FactCheckIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'checklists'),
  },
  {
    key: 'gastos',
    title: 'moduleExpenses',
    icon: <ReceiptLongIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'gastos'),
  },
  {
    key: 'documentos',
    title: 'moduleDocuments',
    icon: <DescriptionIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'documentos') && isManagement(profile),
  },
  {
    key: 'conductores',
    title: 'moduleDrivers',
    icon: <BadgeIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'conductores') && isManagement(profile),
  },
  {
    key: 'powerbi',
    title: 'modulePowerBi',
    icon: <InsightsIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'powerbi') && isManagement(profile),
  },
  {
    key: 'gpsExterno',
    title: 'moduleExternalGps',
    icon: <SatelliteAltIcon />,
    path: null,
    visible: (profile) => hasModule(profile, 'gpsExterno') && isManagement(profile),
  },
];
