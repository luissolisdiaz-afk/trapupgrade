import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import dayjs from 'dayjs';
import MapIcon from '@mui/icons-material/Map';
import BarChartIcon from '@mui/icons-material/BarChart';
import DashboardIcon from '@mui/icons-material/Dashboard';
import VideocamIcon from '@mui/icons-material/Videocam';
import SettingsIcon from '@mui/icons-material/Settings';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import useFeatures from '../common/util/useFeatures';
import { useOperacion } from '../common/util/roadsafeModules';
import { useTranslation } from '../common/components/LocalizationProvider';
import { brand, brandGradient } from '../builder/style';
import logoHorizontal from '../resources/images/roadsafe-horizontal-oscuro.svg';
import logoIcon from '../resources/images/roadsafe-icono.svg';

export const SIDEBAR_WIDTH = 208;

const useStyles = makeStyles()(() => ({
  root: {
    width: SIDEBAR_WIDTH,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    background: brand.navy,
    color: '#C9D2DC',
    '@media print': {
      display: 'none',
    },
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '20px 18px 18px',
    color: '#fff',
  },
  logo: {
    maxWidth: '100%',
    maxHeight: 56,
  },
  list: {
    flex: 1,
    padding: '8px 12px',
    '& .MuiListItemButton-root': {
      borderRadius: 10,
      marginBottom: 4,
      color: '#C9D2DC',
      '&:hover': {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
      },
      '&.Mui-focusVisible': {
        outlineColor: '#fff',
      },
    },
    '& .MuiListItemIcon-root': {
      color: '#AEB8C6',
      minWidth: 40,
    },
    '& .MuiListItemButton-root.Mui-selected, & .MuiListItemButton-root.Mui-selected:hover': {
      background: brandGradient,
      color: brand.navy,
      '& .MuiListItemIcon-root': {
        color: brand.navy,
      },
    },
  },
  status: {
    margin: 12,
    minHeight: 88,
    boxSizing: 'border-box',
    padding: '12px 14px',
    borderRadius: 12,
    background: 'rgba(255, 255, 255, 0.06)',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    display: 'inline-block',
    marginRight: 8,
  },
}));

const MainSidebar = () => {
  const { classes } = useStyles();
  const t = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const server = useSelector((state) => state.session.server);
  const socket = useSelector((state) => state.session.socket);
  const features = useFeatures();
  const operacion = useOperacion();
  const devices = useSelector((state) => state.devices.items);
  const selectedId = useSelector((state) => state.devices.selectedId);

  const customName = server.attributes?.['ui.brandName'];
  const brandName = customName || 'ROADSAFE';
  const brandSubtitle = server.attributes?.['ui.brandSubtitle'] ?? 'GPS & IoT';
  const logo = server.attributes?.logoInverted || server.attributes?.logo;

  const lastUpdate = useMemo(() => {
    const times = Object.values(devices)
      .map((d) => d.lastUpdate)
      .filter(Boolean)
      .map((v) => dayjs(v).valueOf());
    return times.length ? dayjs(Math.max(...times)) : null;
  }, [devices]);

  const report = (path) => (selectedId != null ? `${path}?deviceId=${selectedId}` : path);

  const items = [
    {
      key: 'dashboard',
      title: t('dashboardTitle'),
      icon: <DashboardIcon />,
      link: '/dashboard',
      match: (p) => p.startsWith('/dashboard'),
    },
    { key: 'map', title: t('mapTitle'), icon: <MapIcon />, link: '/', match: (p) => p === '/' },
    {
      key: 'cameras',
      title: t('cameraTitle'),
      icon: <VideocamIcon />,
      link: '/cameras',
      match: (p) => p.startsWith('/cameras'),
    },
    {
      key: 'reports',
      title: t('reportTitle'),
      icon: <BarChartIcon />,
      link: report('/reports/combined'),
      match: (p) => p.startsWith('/reports') || p.startsWith('/builder'),
    },
    {
      key: 'settings',
      title: t('settingsTitle'),
      icon: <SettingsIcon />,
      link: '/settings/preferences?menu=true',
      match: (p) => p.startsWith('/settings') || p.startsWith('/geofences'),
    },
  ];

  return (
    <div className={classes.root} data-skip-nav>
      <div className={classes.brand}>
        {logo && <img className={classes.logo} src={logo} alt={brandName} />}
        {!logo && !customName && (
          // medidas fijas: el menu no salta hacia abajo cuando termina de cargar el logo
          <img
            className={classes.logo}
            src={logoHorizontal}
            alt={brandName}
            width={162}
            height={56}
          />
        )}
        {!logo && customName && (
          <>
            <img src={logoIcon} alt="" width={40} height={40} />
            <Box>
              <Typography sx={{ fontWeight: 800, letterSpacing: 0.5, lineHeight: 1.1 }}>
                {brandName}
              </Typography>
              {brandSubtitle && (
                <Typography variant="caption" sx={{ color: '#AEB8C6' }}>
                  {brandSubtitle}
                </Typography>
              )}
            </Box>
          </>
        )}
      </div>
      <List component="nav" aria-label={t('sharedMenu')} className={classes.list}>
        {items
          .filter(
            (item) =>
              !(item.key === 'cameras' && features.disableCameras) &&
              !(item.key === 'dashboard' && !features.dashboardEnabled),
          )
          .map((item) => (
            <ListItemButton
              key={item.key}
              selected={item.match(location.pathname)}
              aria-current={item.match(location.pathname) ? 'page' : undefined}
              onClick={() => navigate(item.link)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.title} />
            </ListItemButton>
          ))}
        {operacion && (
          // Modulos de empresa (Control Flota dentro de Traccar)
          <ListItemButton
            selected={location.pathname.startsWith(operacion)}
            aria-current={location.pathname.startsWith(operacion) ? 'page' : undefined}
            onClick={() => navigate(operacion)}
          >
            <ListItemIcon>
              <BusinessCenterIcon />
            </ListItemIcon>
            <ListItemText primary={t('operacionTitle')} />
          </ListItemButton>
        )}
      </List>
      <div className={classes.status}>
        <Typography variant="body2" sx={{ color: '#fff', fontWeight: 600 }}>
          <span className={classes.dot} style={{ background: socket ? '#35c759' : '#e53935' }} />
          {socket ? t('systemOnline') : t('systemOffline')}
        </Typography>
        {lastUpdate && (
          <Typography variant="caption" sx={{ color: '#AEB8C6', display: 'block', mt: 0.5 }}>
            {t('systemLastUpdate')}
            <br />
            {lastUpdate.format('HH:mm · DD/MM/YYYY')}
          </Typography>
        )}
      </div>
    </div>
  );
};

export default MainSidebar;
