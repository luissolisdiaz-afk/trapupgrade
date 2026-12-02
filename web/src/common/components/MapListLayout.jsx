import { Divider, Typography, IconButton, Toolbar, Paper, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { makeStyles } from 'tss-react/mui';
import { useNavigate } from 'react-router-dom';
import MapView from '../../map/core/MapView';
import MapCurrentLocation from '../../map/MapCurrentLocation';
import MapGeocoder from '../../map/control/MapGeocoder';
import MapScale from '../../map/MapScale';
import BackIcon from './BackIcon';
import { useTranslation } from './LocalizationProvider';
import MainSidebar from '../../main/MainSidebar';
import { brand } from '../../builder/style';

const cardShadow = '0 1px 3px rgba(26, 30, 36, 0.06), 0 6px 20px rgba(26, 30, 36, 0.06)';

const useStyles = makeStyles()((theme) => ({
  root: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  content: {
    flexGrow: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'row',
    [theme.breakpoints.down('sm')]: {
      flexDirection: 'column-reverse',
    },
  },
  drawer: {
    display: 'flex',
    flexDirection: 'column',
    [theme.breakpoints.up('sm')]: {
      width: theme.dimensions.drawerWidthDesktop,
    },
    [theme.breakpoints.down('sm')]: {
      height: theme.dimensions.drawerHeightPhone,
    },
  },
  mapContainer: {
    flexGrow: 1,
  },
  title: {
    flexGrow: 1,
  },
  // Cabecera azul noche en el movil, como el resto de la web Roadsafe.
  header: {
    backgroundColor: brand.navy,
    color: brand.bone,
    '& .MuiIconButton-root': {
      color: brand.bone,
    },
    '& .Mui-focusVisible': {
      outlineColor: '#fff',
    },
  },
  // Escritorio: barra lateral Roadsafe, titulo y dos tarjetas (lista y mapa), igual que Geocercas.
  desktopRoot: {
    height: '100%',
    display: 'flex',
    background:
      theme.palette.mode === 'dark' ? theme.palette.background.default : brand.pageBackground,
  },
  desktopColumn: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
  },
  desktopHeader: {
    display: 'flex',
    alignItems: 'center',
    height: 72,
    padding: theme.spacing(0, 2),
  },
  desktopBody: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    gap: theme.spacing(1.5),
    padding: theme.spacing(0, 2, 2, 0),
  },
  listPanel: {
    width: theme.dimensions.drawerWidthDesktop,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: cardShadow,
  },
  mapArea: {
    flex: 1,
    minWidth: 0,
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: cardShadow,
  },
}));

const MapListLayout = ({ title, actions, list, children }) => {
  const { classes } = useStyles();
  const navigate = useNavigate();
  const t = useTranslation();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));

  const map = (
    <>
      <MapView>{children}</MapView>
      <MapScale />
      <MapCurrentLocation />
      <MapGeocoder />
    </>
  );

  if (desktop) {
    return (
      <div className={classes.desktopRoot}>
        <MainSidebar />
        <div className={classes.desktopColumn}>
          <div className={classes.desktopHeader}>
            <Typography variant="h5" component="h1" fontWeight={700} className={classes.title}>
              {title}
            </Typography>
            {actions}
          </div>
          <div className={classes.desktopBody}>
            <Paper className={classes.listPanel}>{list}</Paper>
            <div className={classes.mapArea}>{map}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={classes.root}>
      <div className={classes.content}>
        <Paper square className={classes.drawer}>
          <Toolbar className={classes.header}>
            <IconButton
              aria-label={t('sharedBack')}
              edge="start"
              sx={{ mr: 2 }}
              onClick={() => navigate(-1)}
            >
              <BackIcon />
            </IconButton>
            <Typography variant="h6" component="h1" className={classes.title}>
              {title}
            </Typography>
            {actions}
          </Toolbar>
          <Divider />
          {list}
        </Paper>
        <div className={classes.mapContainer}>{map}</div>
      </div>
    </div>
  );
};

export default MapListLayout;
