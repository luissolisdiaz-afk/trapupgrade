import { makeStyles } from 'tss-react/mui';
import { useTranslation } from './LocalizationProvider';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const useStyles = makeStyles()((theme) => ({
  link: {
    position: 'absolute',
    left: theme.spacing(1),
    top: theme.spacing(1),
    zIndex: theme.zIndex.tooltip + 1,
    padding: theme.spacing(1, 2),
    borderRadius: theme.shape.borderRadius,
    background: theme.palette.background.paper,
    color: theme.palette.text.primary,
    boxShadow: theme.shadows[4],
    transform: 'translateY(-200%)',
    '&:focus': {
      transform: 'none',
      outline: `2px solid ${theme.palette.primary.main}`,
    },
  },
}));

// Primer elemento al pulsar Tab: permite saltar el menu lateral e ir directo al contenido.
// Los menus se marcan con el atributo data-skip-nav.
const SkipLink = ({ targetId }) => {
  const { classes } = useStyles();
  const t = useTranslation();

  const handleClick = (event) => {
    event.preventDefault();
    const main = document.getElementById(targetId);
    if (!main) return;
    const target = Array.from(main.querySelectorAll(FOCUSABLE)).find(
      (element) => !element.closest('[data-skip-nav]') && element.getClientRects().length > 0,
    );
    (target || main).focus();
  };

  return (
    <a href={`#${targetId}`} className={classes.link} onClick={handleClick}>
      {t('sharedSkipToContent')}
    </a>
  );
};

export default SkipLink;
