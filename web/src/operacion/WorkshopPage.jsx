import { useMemo, useReducer, useState } from 'react';
import { useSelector } from 'react-redux';
import dayjs from 'dayjs';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  Link,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
} from '@mui/material';
import BuildIcon from '@mui/icons-material/Build';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import BlockIcon from '@mui/icons-material/Block';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import PageLayout from '../common/components/PageLayout';
import TableShimmer from '../common/components/TableShimmer';
import { useTranslation } from '../common/components/LocalizationProvider';
import { useAsyncTask, useCatch } from '../reactHelper';
import fetchOrThrow from '../common/util/fetchOrThrow';
import OperacionMenu from './OperacionMenu';

const STATUS = {
  IN_WORKSHOP: { label: 'maintenanceInWorkshop', color: 'warning' },
  COMPLETED: { label: 'maintenanceCompleted', color: 'success' },
  CANCELLED: { label: 'maintenanceCancelled', color: 'default' },
};

const KINDS = [
  { value: 'PREVENTIVE', label: 'maintenancePreventive' },
  { value: 'CORRECTIVE', label: 'maintenanceCorrective' },
  { value: 'OTHER', label: 'maintenanceOther' },
];

const today = () => dayjs().format('YYYY-MM-DD');
// Fecha del formulario a mediodia local: no cambia de dia por la zona horaria.
const toIso = (value) => dayjs(value).hour(12).minute(0).second(0).toISOString();
const formatDay = (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '');
const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

// Kilometraje actual del vehiculo segun el GPS (odometro o distancia total, en km).
const currentKm = (position) => {
  const meters = position?.attributes?.odometer || position?.attributes?.totalDistance;
  return meters ? Math.round(meters / 1000) : '';
};

const fileList = (record) =>
  record.attributes?.files ? record.attributes.files.split(',').filter(Boolean) : [];

const SendDialog = ({ open, onClose, onSaved }) => {
  const t = useTranslation();
  const devices = useSelector((state) => state.devices.items);
  const positions = useSelector((state) => state.session.positions);
  const [form, setForm] = useState(() => ({ kind: 'PREVENTIVE', sentOn: today() }));

  const sortedDevices = useMemo(
    () => Object.values(devices).sort((a, b) => a.name.localeCompare(b.name)),
    [devices],
  );

  const handleSave = useCatch(async () => {
    await fetchOrThrow('api/roadsafe/maintenances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId: form.deviceId,
        kind: form.kind,
        reason: form.reason,
        workshop: form.workshop,
        sentOn: toIso(form.sentOn),
        odometer: Number(form.odometer) || 0,
      }),
    });
    setForm({ kind: 'PREVENTIVE', sentOn: today() });
    onSaved();
  });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('maintenanceSend')}</DialogTitle>
      <DialogContent
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}
      >
        <FormControl required>
          <InputLabel>{t('operacionVehicle')}</InputLabel>
          <Select
            label={t('operacionVehicle')}
            value={form.deviceId || ''}
            onChange={(e) =>
              setForm({
                ...form,
                deviceId: e.target.value,
                odometer: currentKm(positions[e.target.value]),
              })
            }
          >
            {sortedDevices.map((device) => (
              <MenuItem key={device.id} value={device.id}>
                {device.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl>
          <InputLabel>{t('maintenanceKind')}</InputLabel>
          <Select
            label={t('maintenanceKind')}
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
          >
            {KINDS.map((kind) => (
              <MenuItem key={kind.value} value={kind.value}>
                {t(kind.label)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label={t('maintenanceReason')}
          value={form.reason || ''}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          multiline
          minRows={2}
        />
        <TextField
          label={t('maintenanceWorkshop')}
          value={form.workshop || ''}
          onChange={(e) => setForm({ ...form, workshop: e.target.value })}
        />
        <TextField
          type="date"
          label={t('maintenanceSentOn')}
          value={form.sentOn}
          onChange={(e) => setForm({ ...form, sentOn: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          type="number"
          label={t('maintenanceOdometer')}
          value={form.odometer ?? ''}
          onChange={(e) => setForm({ ...form, odometer: e.target.value })}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('sharedCancel')}</Button>
        <Button variant="contained" disabled={!form.deviceId} onClick={handleSave}>
          {t('maintenanceSend')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const CompleteDialog = ({ record, onClose, onSaved }) => {
  const t = useTranslation();
  const [form, setForm] = useState(() => ({ returnedOn: today() }));

  const handleSave = useCatch(async () => {
    await fetchOrThrow(`api/roadsafe/maintenances/${record.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: form.description,
        returnedOn: toIso(form.returnedOn),
        workshop: form.workshop ?? record.workshop,
        odometer: Number(form.odometer) || 0,
        cost: Number(form.cost) || 0,
      }),
    });
    setForm({ returnedOn: today() });
    onSaved();
  });

  return (
    <Dialog open={Boolean(record)} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('maintenanceComplete')}</DialogTitle>
      <DialogContent
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}
      >
        <TextField
          required
          label={t('maintenanceDescription')}
          value={form.description || ''}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          multiline
          minRows={3}
        />
        <TextField
          type="date"
          label={t('maintenanceReturnedOn')}
          value={form.returnedOn}
          onChange={(e) => setForm({ ...form, returnedOn: e.target.value })}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label={t('maintenanceWorkshop')}
          value={form.workshop ?? record?.workshop ?? ''}
          onChange={(e) => setForm({ ...form, workshop: e.target.value })}
        />
        <TextField
          type="number"
          label={t('maintenanceCost')}
          value={form.cost ?? ''}
          onChange={(e) => setForm({ ...form, cost: e.target.value })}
        />
        <TextField
          type="number"
          label={t('maintenanceOdometer')}
          value={form.odometer ?? ''}
          onChange={(e) => setForm({ ...form, odometer: e.target.value })}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('sharedCancel')}</Button>
        <Button variant="contained" disabled={!form.description?.trim()} onClick={handleSave}>
          {t('sharedSave')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// Mantenciones de taller: enviar al taller, registrar el retorno, anular y adjuntar archivos.
const WorkshopPage = () => {
  const t = useTranslation();
  const devices = useSelector((state) => state.devices.items);
  const [tab, setTab] = useState('IN_WORKSHOP');
  const [items, setItems] = useState(null);
  const [reloadKey, reload] = useReducer((k) => k + 1, 0);
  const [sending, setSending] = useState(false);
  const [completing, setCompleting] = useState(null);

  useAsyncTask(
    async ({ signal }) => {
      setItems(null);
      const query = tab === 'IN_WORKSHOP' ? '?status=IN_WORKSHOP' : '';
      const response = await fetchOrThrow(`api/roadsafe/maintenances${query}`, { signal });
      const data = await response.json();
      setItems(tab === 'IN_WORKSHOP' ? data : data.filter((r) => r.status !== 'IN_WORKSHOP'));
    },
    [tab, reloadKey],
  );

  const handleCancel = useCatch(async (record) => {
    await fetchOrThrow(`api/roadsafe/maintenances/${record.id}/cancel`, { method: 'POST' });
    reload();
  });

  const handleUpload = useCatch(async (record, file) => {
    await fetchOrThrow(`api/roadsafe/maintenances/${record.id}/files`, {
      method: 'POST',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    reload();
  });

  return (
    <PageLayout menu={<OperacionMenu />} breadcrumbs={['operacionTitle', 'moduleMaintenance']}>
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 1 }}>
          <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ flex: 1 }}>
            <Tab value="IN_WORKSHOP" label={t('maintenanceInWorkshop')} />
            <Tab value="HISTORY" label={t('maintenanceHistory')} />
          </Tabs>
          <Button variant="contained" startIcon={<BuildIcon />} onClick={() => setSending(true)}>
            {t('maintenanceSend')}
          </Button>
        </Box>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('operacionVehicle')}</TableCell>
                <TableCell>{t('maintenanceKind')}</TableCell>
                <TableCell>{t('maintenanceSentOn')}</TableCell>
                <TableCell>{t('maintenanceWorkshop')}</TableCell>
                <TableCell>
                  {tab === 'IN_WORKSHOP' ? t('maintenanceReason') : t('maintenanceDescription')}
                </TableCell>
                {tab !== 'IN_WORKSHOP' && <TableCell>{t('maintenanceReturnedOn')}</TableCell>}
                {tab !== 'IN_WORKSHOP' && (
                  <TableCell align="right">{t('maintenanceCost')}</TableCell>
                )}
                <TableCell>{t('maintenanceFiles')}</TableCell>
                <TableCell className="action" />
              </TableRow>
            </TableHead>
            <TableBody>
              {items === null && <TableShimmer columns={tab === 'IN_WORKSHOP' ? 7 : 9} endAction />}
              {items?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9}>{t('maintenanceEmpty')}</TableCell>
                </TableRow>
              )}
              {items?.map((record) => {
                const device = devices[record.deviceId];
                const kind = KINDS.find((k) => k.value === record.kind);
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      {device?.name ?? record.deviceId}
                      {tab !== 'IN_WORKSHOP' && (
                        <Chip
                          size="small"
                          sx={{ ml: 1 }}
                          color={STATUS[record.status]?.color}
                          label={t(STATUS[record.status]?.label)}
                        />
                      )}
                    </TableCell>
                    <TableCell>{kind ? t(kind.label) : record.kind}</TableCell>
                    <TableCell>{formatDay(record.sentOn)}</TableCell>
                    <TableCell>{record.workshop}</TableCell>
                    <TableCell sx={{ maxWidth: 320 }}>
                      {tab === 'IN_WORKSHOP' ? record.reason : record.description || record.reason}
                    </TableCell>
                    {tab !== 'IN_WORKSHOP' && <TableCell>{formatDay(record.returnedOn)}</TableCell>}
                    {tab !== 'IN_WORKSHOP' && (
                      <TableCell align="right">
                        {record.cost ? money.format(record.cost) : ''}
                      </TableCell>
                    )}
                    <TableCell>
                      {fileList(record).map((file, index) => (
                        <Link
                          key={file}
                          href={`api/media/${device?.uniqueId}/${file}`}
                          target="_blank"
                          rel="noopener"
                          sx={{ mr: 1 }}
                        >
                          {`${t('maintenanceFile')} ${index + 1}`}
                        </Link>
                      ))}
                    </TableCell>
                    <TableCell className="action" sx={{ whiteSpace: 'nowrap' }}>
                      {record.status !== 'CANCELLED' && (
                        <Tooltip title={t('maintenanceAttach')}>
                          <IconButton
                            size="small"
                            component="label"
                            aria-label={t('maintenanceAttach')}
                          >
                            <AttachFileIcon fontSize="small" />
                            <input
                              hidden
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) handleUpload(record, file);
                              }}
                            />
                          </IconButton>
                        </Tooltip>
                      )}
                      {record.status === 'IN_WORKSHOP' && (
                        <>
                          <Tooltip title={t('maintenanceComplete')}>
                            <IconButton
                              size="small"
                              aria-label={t('maintenanceComplete')}
                              onClick={() => setCompleting(record)}
                            >
                              <TaskAltIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={t('maintenanceCancel')}>
                            <IconButton
                              size="small"
                              aria-label={t('maintenanceCancel')}
                              onClick={() => handleCancel(record)}
                            >
                              <BlockIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </Box>
      <SendDialog
        open={sending}
        onClose={() => setSending(false)}
        onSaved={() => {
          setSending(false);
          setTab('IN_WORKSHOP');
          reload();
        }}
      />
      <CompleteDialog
        record={completing}
        onClose={() => setCompleting(null)}
        onSaved={() => {
          setCompleting(null);
          reload();
        }}
      />
    </PageLayout>
  );
};

export default WorkshopPage;
