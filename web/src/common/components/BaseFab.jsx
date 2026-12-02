import { Fab } from '@mui/material';
import { makeStyles } from 'tss-react/mui';

const useStyles = makeStyles()((theme) => ({
  fab: {
    position: 'fixed',
    bottom: theme.spacing(2),
    right: theme.spacing(2),
    [theme.breakpoints.down('md')]: {
      bottom: `calc(${theme.dimensions.bottomBarHeight}px + ${theme.spacing(2)} + ${theme.dimensions.safeBottom})`,
    },
  },
}));

const BaseFab = ({ children, color = 'primary', onClick, label, pressed }) => {
  const { classes } = useStyles();

  return (
    <div className={classes.fab}>
      <Fab size="medium" color={color} aria-label={label} aria-pressed={pressed} onClick={onClick}>
        {children}
      </Fab>
    </div>
  );
};

export default BaseFab;
