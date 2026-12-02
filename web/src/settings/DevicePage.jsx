import { useState } from 'react';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  FormControlLabel,
  Checkbox,
  Switch,
  TextField,
  Button,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FileInput from '../common/components/FileInput';
import EditItemView from './components/EditItemView';
import EngineLockSetup, { applyEngineLock } from './components/EngineLockSetup';
import EditAttributesAccordion from './components/EditAttributesAccordion';
import SelectField from '../common/components/SelectField';
import deviceCategories from '../common/util/deviceCategories';
import { useTranslation } from '../common/components/LocalizationProvider';
import useDeviceAttributes from '../common/attributes/useDeviceAttributes';
import { useAdministrator, useManager } from '../common/util/permissions';
import SettingsMenu from './components/SettingsMenu';
import useCommonDeviceAttributes from '../common/attributes/useCommonDeviceAttributes';
import { useCatch } from '../reactHelper';
import useSettingsStyles from './common/useSettingsStyles';
import ServerQrCodeDialog from '../common/components/ServerQrCodeDialog';
import fetchOrThrow from '../common/util/fetchOrThrow';

const DevicePage = () => {
  const { classes } = useSettingsStyles();
  const t = useTranslation();

  const navigate = useNavigate();
  const manager = useManager();
  const admin = useAdministrator();

  const commonDeviceAttributes = useCommonDeviceAttributes(t);
  const deviceAttributes = useDeviceAttributes(t);

  const [searchParams] = useSearchParams();
  const uniqueId = searchParams.get('uniqueId');
  const ownerId = searchParams.get('userId');
  const myId = useSelector((state) => state.session.user.id);

  // Equipo creado desde la página de equipos de un usuario: se le asigna al guardar.
  const onItemSaved = async (device) => {
    if (ownerId && admin) {
      await fetchOrThrow('api/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: Number(ownerId), deviceId: device.id }),
      });
    }
    // equipo nuevo: aplicar el método de corte elegido
    if (admin && !item?.id && lockConfig.method !== 'none') {
      await applyEngineLock({ deviceId: device.id, deviceName: device.name, ...lockConfig });
    }
    // el equipo es exclusivo del cliente: se quita del administrador que lo creó
    if (ownerId && admin && Number(ownerId) !== myId) {
      await fetchOrThrow('api/permissions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: myId, deviceId: device.id }),
      }).catch(() => {});
    }
  };

  const [item, setItem] = useState(uniqueId ? { uniqueId } : null);
  const [showQr, setShowQr] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lockConfig, setLockConfig] = useState({
    method: 'none',
    lockData: 'Relay,1#',
    unlockData: 'Relay,0#',
  });

  const handleFileInput = useCatch(async (newFile, type) => {
    const attribute = type === 'icon' ? 'deviceIcon' : 'deviceImage';
    if (newFile && item?.id) {
      setUploading(true);
      try {
        const response = await fetchOrThrow(`api/devices/${item.id}/${type}`, {
          method: 'POST',
          body: newFile,
        });
        const filename = await response.text();
        setItem((previous) => ({
          ...previous,
          attributes: { ...previous.attributes, [attribute]: filename },
        }));
      } finally {
        setUploading(false);
      }
    } else if (!newFile) {
      // eslint-disable-next-line no-unused-vars
      const { [attribute]: removed, ...remainingAttributes } = item.attributes || {};
      setItem({ ...item, attributes: remainingAttributes });
    }
  });

  const validate = () => item && item.name && item.uniqueId && !uploading;

  return (
    <EditItemView
      endpoint="devices"
      item={item}
      setItem={setItem}
      validate={validate}
      onItemSaved={onItemSaved}
      menu={<SettingsMenu />}
      breadcrumbs={['settingsTitle', 'sharedDevice']}
    >
      {item && (
        <>
          <Accordion defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle1">{t('sharedRequired')}</Typography>
            </AccordionSummary>
            <AccordionDetails className={classes.details}>
              <TextField
                value={item.name || ''}
                onChange={(event) => setItem({ ...item, name: event.target.value })}
                label={t('sharedName')}
              />
              {admin && (
                <TextField
                  value={item.uniqueId || ''}
                  onChange={(event) => setItem({ ...item, uniqueId: event.target.value })}
                  label={t('deviceIdentifier')}
                  autoComplete="off"
                  slotProps={{ htmlInput: { spellCheck: false } }}
                  helperText={t('deviceIdentifierHelp')}
                  disabled={Boolean(uniqueId)}
                />
              )}
            </AccordionDetails>
          </Accordion>
          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle1">{t('sharedExtra')}</Typography>
            </AccordionSummary>
            <AccordionDetails className={classes.details}>
              <SelectField
                value={item.groupId}
                onChange={(event) => setItem({ ...item, groupId: Number(event.target.value) })}
                endpoint="api/groups"
                label={t('groupParent')}
              />
              {admin && (
                <TextField
                  value={item.phone || ''}
                  onChange={(event) => setItem({ ...item, phone: event.target.value })}
                  label={t('sharedPhone')}
                  type="tel"
                  autoComplete="off"
                />
              )}
              {admin && (
                <TextField
                  value={item.model || ''}
                  onChange={(event) => setItem({ ...item, model: event.target.value })}
                  label={t('deviceModel')}
                />
              )}
              {admin && (
                <TextField
                  value={item.contact || ''}
                  onChange={(event) => setItem({ ...item, contact: event.target.value })}
                  label={t('deviceContact')}
                />
              )}
              <SelectField
                value={item.category || 'default'}
                onChange={(event) => setItem({ ...item, category: event.target.value })}
                data={deviceCategories
                  .map((category) => ({
                    id: category,
                    name: t(`category${category.replace(/^\w/, (c) => c.toUpperCase())}`),
                  }))
                  .sort((a, b) => a.name.localeCompare(b.name))}
                label={t('deviceCategory')}
              />
              <TextField
                value={item.attributes?.plate || ''}
                onChange={(e) =>
                  setItem({
                    ...item,
                    attributes: { ...item.attributes, plate: e.target.value.toUpperCase() },
                  })
                }
                label={t('devicePlate')}
              />
              {admin && (
                <SelectField
                  value={item.calendarId}
                  onChange={(event) => setItem({ ...item, calendarId: Number(event.target.value) })}
                  endpoint="api/calendars"
                  label={t('sharedCalendar')}
                />
              )}
              {admin && (
                <>
                  <TextField
                    label={t('userExpirationTime')}
                    type="date"
                    value={
                      item.expirationTime
                        ? dayjs(item.expirationTime).format('YYYY-MM-DD')
                        : '2099-01-01'
                    }
                    onChange={(e) => {
                      if (e.target.value) {
                        setItem({ ...item, expirationTime: dayjs(e.target.value).toISOString() });
                      }
                    }}
                    disabled={!manager}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.disabled}
                        onChange={(event) => setItem({ ...item, disabled: event.target.checked })}
                      />
                    }
                    label={t('sharedDisabled')}
                    disabled={!manager}
                  />
                  <Button variant="outlined" color="primary" onClick={() => setShowQr(true)}>
                    {t('sharedQrCode')}
                  </Button>
                </>
              )}
            </AccordionDetails>
          </Accordion>
          {item.id && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('attributeDeviceImage')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <FileInput
                  placeholder={t('attributeDeviceIcon')}
                  value={item.attributes?.deviceIcon}
                  disabled={uploading}
                  onChange={(file) => handleFileInput(file, 'icon')}
                  slotProps={{ htmlInput: { accept: 'image/png,image/jpeg,image/gif,image/webp' } }}
                />
                <FileInput
                  placeholder={t('attributeDeviceImage')}
                  value={item.attributes?.deviceImage}
                  disabled={uploading}
                  onChange={(file) => handleFileInput(file, 'image')}
                  slotProps={{ htmlInput: { accept: 'image/*' } }}
                />
              </AccordionDetails>
            </Accordion>
          )}
          {admin && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('lockMethod')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <EngineLockSetup
                  deviceId={item.id}
                  deviceName={item.name}
                  onChange={setLockConfig}
                />
              </AccordionDetails>
            </Accordion>
          )}
          {admin && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('sharedDeviceAccumulators')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(item.attributes?.allowOdometer)}
                      onChange={(e) =>
                        setItem({
                          ...item,
                          attributes: { ...item.attributes, allowOdometer: e.target.checked },
                        })
                      }
                    />
                  }
                  label={t('deviceAllowOdometer')}
                />
              </AccordionDetails>
            </Accordion>
          )}
          {item.id && (admin || item.attributes?.allowOdometer) && (
            <Button
              variant="outlined"
              onClick={() => navigate(`/settings/accumulators/${item.id}`)}
            >
              {t('deviceEditOdometer')}
            </Button>
          )}
          {admin && (
            <EditAttributesAccordion
              attributes={item.attributes}
              setAttributes={(attributes) => setItem({ ...item, attributes })}
              definitions={{ ...commonDeviceAttributes, ...deviceAttributes }}
            />
          )}
        </>
      )}
      <ServerQrCodeDialog open={showQr} onClose={() => setShowQr(false)} />
    </EditItemView>
  );
};

export default DevicePage;
