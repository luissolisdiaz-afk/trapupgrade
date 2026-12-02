import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  DialogContentText,
  MenuItem,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { useAsyncTask, useCatch } from '../reactHelper';
import { useTranslation } from '../common/components/LocalizationProvider';
import { useAdministrator } from '../common/util/permissions';
import PageLayout from '../common/components/PageLayout';
import TableShimmer from '../common/components/TableShimmer';
import SettingsMenu from './components/SettingsMenu';
import SearchHeader from './components/SearchHeader';
import useSettingsStyles from './common/useSettingsStyles';
import fetchOrThrow from '../common/util/fetchOrThrow';

const ProtocolsPage = () => {
  const { classes } = useSettingsStyles();
  const t = useTranslation();
  const admin = useAdministrator();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(null);
  const [confirming, setConfirming] = useState(null);

  // equipos que reportaron por cada protocolo (según su última posición)
  const positions = useSelector((state) => state.session.positions);
  const devicesByProtocol = useMemo(() => {
    const result = {};
    Object.values(positions).forEach((position) => {
      if (position.protocol) {
        result[position.protocol] = (result[position.protocol] || 0) + 1;
      }
    });
    return result;
  }, [positions]);

  const transports = {
    DISABLED: t('sharedDisabled'),
    TCP: 'TCP',
    UDP: 'UDP',
    ALL: t('sharedAll'),
  };

  useAsyncTask(async ({ signal }) => {
    try {
      const response = await fetchOrThrow('api/protocols', { signal });
      setItems(await response.json());
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSave = useCatch(async () => {
    setSaving(true);
    try {
      const response = await fetchOrThrow(`api/protocols/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      const updated = await response.json();
      setItems((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      setEditing(null);
    } finally {
      setSaving(false);
    }
  });

  const saveTransport = useCatch(async (item, transport) => {
    setToggling(item.id);
    try {
      const response = await fetchOrThrow(`api/protocols/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, transport }),
      });
      const updated = await response.json();
      setItems((previous) =>
        previous.map((current) => (current.id === updated.id ? updated : current)),
      );
    } finally {
      setToggling(null);
    }
  });

  const handleToggle = (item) => {
    if (item.transport === 'DISABLED') {
      saveTransport(item, 'ALL');
    } else {
      setConfirming(item);
    }
  };

  return (
    <PageLayout menu={<SettingsMenu />} breadcrumbs={['settingsTitle', 'settingsProtocols']}>
      <SearchHeader keyword={keyword} setKeyword={setKeyword} />
      <Table className={classes.table}>
        <TableHead>
          <TableRow>
            <TableCell>{t('positionProtocol')}</TableCell>
            <TableCell>{t('commandPort')}</TableCell>
            <TableCell>{t('settingsTransport')}</TableCell>
            <TableCell>{t('protocolActive')}</TableCell>
            {admin && <TableCell className={classes.columnAction} />}
          </TableRow>
        </TableHead>
        <TableBody>
          {items
            .filter(
              (item) =>
                item.protocol.includes(keyword.toLowerCase()) ||
                String(item.port).includes(keyword),
            )
            .map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.protocol}</TableCell>
                <TableCell>{item.port}</TableCell>
                <TableCell>{transports[item.transport]}</TableCell>
                <TableCell padding="none">
                  <Switch
                    size="small"
                    checked={item.transport !== 'DISABLED'}
                    disabled={!admin || toggling === item.id}
                    onChange={() => handleToggle(item)}
                    slotProps={{
                      input: { 'aria-label': `${t('protocolActive')}: ${item.protocol}` },
                    }}
                  />
                </TableCell>
                {admin && (
                  <TableCell className={classes.columnAction} padding="none">
                    <Tooltip title={t('sharedEdit')}>
                      <IconButton
                        size="small"
                        aria-label={t('sharedEdit')}
                        onClick={() => setEditing(item)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                )}
              </TableRow>
            ))}
          {loading && <TableShimmer columns={admin ? 5 : 4} endAction={admin} />}
        </TableBody>
      </Table>
      {admin && confirming && (
        <Dialog open onClose={() => setConfirming(null)} fullWidth maxWidth="xs">
          <DialogTitle>{confirming.protocol}</DialogTitle>
          <DialogContent>
            <DialogContentText>
              {t('protocolDisableConfirm')}
              {devicesByProtocol[confirming.protocol]
                ? ` ${t('protocolDevicesUsing').replace('{0}', devicesByProtocol[confirming.protocol])}`
                : ''}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirming(null)}>{t('sharedCancel')}</Button>
            <Button
              color="error"
              onClick={() => {
                saveTransport(confirming, 'DISABLED');
                setConfirming(null);
              }}
            >
              {t('protocolDisable')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
      {admin && editing && (
        <Dialog open onClose={() => !saving && setEditing(null)} fullWidth maxWidth="xs">
          <DialogTitle>{editing.protocol}</DialogTitle>
          <DialogContent className={classes.details}>
            <TextField
              margin="dense"
              label={t('commandPort')}
              type="number"
              value={editing.port}
              onChange={(event) => setEditing({ ...editing, port: Number(event.target.value) })}
            />
            <TextField
              select
              label={t('settingsTransport')}
              value={editing.transport}
              onChange={(event) => setEditing({ ...editing, transport: event.target.value })}
            >
              {Object.entries(transports).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button disabled={saving} onClick={() => setEditing(null)}>
              {t('sharedCancel')}
            </Button>
            <Button loading={saving} onClick={handleSave}>
              {t('sharedSave')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </PageLayout>
  );
};

export default ProtocolsPage;
