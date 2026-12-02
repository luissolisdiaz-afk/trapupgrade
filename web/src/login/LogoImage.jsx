import { useTheme, useMediaQuery } from '@mui/material';
import { useSelector } from 'react-redux';
import { makeStyles } from 'tss-react/mui';
import logoDark from '../resources/images/roadsafe-logo-oscuro.svg';
import logoLight from '../resources/images/roadsafe-logo-claro.svg';

const useStyles = makeStyles()((theme) => ({
  image: {
    alignSelf: 'center',
    maxWidth: '240px',
    maxHeight: '160px',
    width: 'auto',
    height: 'auto',
    margin: theme.spacing(2),
  },
}));

// dark: el logo va sobre fondo oscuro (palabra en blanco hueso); si no, la version para fondo claro.
const LogoImage = ({ dark }) => {
  const theme = useTheme();
  const { classes } = useStyles();

  const expanded = !useMediaQuery(theme.breakpoints.down('lg'));

  const logo = useSelector((state) => state.session.server.attributes?.logo);
  const logoInverted = useSelector((state) => state.session.server.attributes?.logoInverted);
  const title = useSelector((state) => state.session.server.attributes?.title) || 'Traccar';

  if (logo) {
    if (expanded && logoInverted) {
      return <img className={classes.image} src={logoInverted} alt={title} />;
    }
    return <img className={classes.image} src={logo} alt={title} />;
  }
  return <img className={classes.image} src={dark ? logoDark : logoLight} alt={title} />;
};

export default LogoImage;
