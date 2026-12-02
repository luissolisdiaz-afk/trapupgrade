import { useState } from 'react';
import TextField from '@mui/material/TextField';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Button,
  FormControl,
  Container,
  Checkbox,
  FormControlLabel,
  InputLabel,
  Select,
  MenuItem,
  FormGroup,
  List,
  ListItem,
  ListItemText,
  IconButton,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import FileInput from '../common/components/FileInput';
import RemoveDialog from '../common/components/RemoveDialog';
import { sessionActions } from '../store';
import EditAttributesAccordion from './components/EditAttributesAccordion';
import { useTranslation } from '../common/components/LocalizationProvider';
import SelectField from '../common/components/SelectField';
import PageLayout from '../common/components/PageLayout';
import SettingsMenu from './components/SettingsMenu';
import useCommonDeviceAttributes from '../common/attributes/useCommonDeviceAttributes';
import useCommonUserAttributes from '../common/attributes/useCommonUserAttributes';
import { useAsyncTask, useCatch } from '../reactHelper';
import useServerAttributes from '../common/attributes/useServerAttributes';
import useMapStyles from '../map/core/useMapStyles';
import { map } from '../map/core/MapView';
import useSettingsStyles from './common/useSettingsStyles';
import fetchOrThrow from '../common/util/fetchOrThrow';

const ServerPage = () => {
  const { classes } = useSettingsStyles();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const t = useTranslation();

  const mapStyles = useMapStyles();
  const commonUserAttributes = useCommonUserAttributes(t);
  const commonDeviceAttributes = useCommonDeviceAttributes(t);
  const serverAttributes = useServerAttributes(t);

  const original = useSelector((state) => state.session.server);
  const [item, setItem] = useState({ ...original });

  const [files, setFiles] = useState([]);
  const [removedFile, setRemovedFile] = useState(null);

  useAsyncTask(async ({ signal }) => {
    const response = await fetchOrThrow('api/server/file', { signal });
    setFiles(await response.json());
  }, []);

  const handleFileChange = useCatch(async (newFile) => {
    if (newFile) {
      await fetchOrThrow(`api/server/file/${encodeURIComponent(newFile.name)}`, {
        method: 'POST',
        body: newFile,
      });
      setFiles((previous) => [...new Set([...previous, newFile.name])].sort());
    }
  });

  const setAttribute = (key, value) => {
    setItem((current) => {
      const attributes = { ...current.attributes };
      if (value === undefined || value === '') {
        delete attributes[key];
      } else {
        attributes[key] = value;
      }
      return { ...current, attributes };
    });
  };

  const handleSave = useCatch(async () => {
    const response = await fetchOrThrow('api/server', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    dispatch(sessionActions.updateServer(await response.json()));
    navigate(-1);
  });

  return (
    <PageLayout menu={<SettingsMenu />} breadcrumbs={['settingsTitle', 'settingsServer']}>
      <Container maxWidth="xs" className={classes.container}>
        {item && (
          <>
            <Accordion defaultExpanded>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('sharedPreferences')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <TextField
                  value={item.mapUrl || ''}
                  onChange={(event) => setItem({ ...item, mapUrl: event.target.value })}
                  label={t('mapCustomLabel')}
                />
                <TextField
                  value={item.overlayUrl || ''}
                  onChange={(event) => setItem({ ...item, overlayUrl: event.target.value })}
                  label={t('mapOverlayCustom')}
                />
                <FormControl>
                  <InputLabel>{t('mapDefault')}</InputLabel>
                  <Select
                    label={t('mapDefault')}
                    value={item.map || 'openFreeMap'}
                    onChange={(e) => setItem({ ...item, map: e.target.value })}
                  >
                    {mapStyles
                      .filter((style) => style.available)
                      .map((style) => (
                        <MenuItem key={style.id} value={style.id}>
                          <Typography component="span">{style.title}</Typography>
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
                <FormControl>
                  <InputLabel>{t('settingsCoordinateFormat')}</InputLabel>
                  <Select
                    label={t('settingsCoordinateFormat')}
                    value={item.coordinateFormat || 'dd'}
                    onChange={(event) => setItem({ ...item, coordinateFormat: event.target.value })}
                  >
                    <MenuItem value="dd">{t('sharedDecimalDegrees')}</MenuItem>
                    <MenuItem value="ddm">{t('sharedDegreesDecimalMinutes')}</MenuItem>
                    <MenuItem value="dms">{t('sharedDegreesMinutesSeconds')}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl>
                  <InputLabel>{t('settingsSpeedUnit')}</InputLabel>
                  <Select
                    label={t('settingsSpeedUnit')}
                    value={item.attributes.speedUnit || 'kn'}
                    onChange={(e) =>
                      setItem({
                        ...item,
                        attributes: { ...item.attributes, speedUnit: e.target.value },
                      })
                    }
                  >
                    <MenuItem value="kn">{t('sharedKn')}</MenuItem>
                    <MenuItem value="kmh">{t('sharedKmh')}</MenuItem>
                    <MenuItem value="mph">{t('sharedMph')}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl>
                  <InputLabel>{t('settingsDistanceUnit')}</InputLabel>
                  <Select
                    label={t('settingsDistanceUnit')}
                    value={item.attributes.distanceUnit || 'km'}
                    onChange={(e) =>
                      setItem({
                        ...item,
                        attributes: { ...item.attributes, distanceUnit: e.target.value },
                      })
                    }
                  >
                    <MenuItem value="km">{t('sharedKm')}</MenuItem>
                    <MenuItem value="mi">{t('sharedMi')}</MenuItem>
                    <MenuItem value="nmi">{t('sharedNmi')}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl>
                  <InputLabel>{t('settingsAltitudeUnit')}</InputLabel>
                  <Select
                    label={t('settingsAltitudeUnit')}
                    value={item.attributes.altitudeUnit || 'm'}
                    onChange={(e) =>
                      setItem({
                        ...item,
                        attributes: { ...item.attributes, altitudeUnit: e.target.value },
                      })
                    }
                  >
                    <MenuItem value="m">{t('sharedMeters')}</MenuItem>
                    <MenuItem value="ft">{t('sharedFeet')}</MenuItem>
                  </Select>
                </FormControl>
                <FormControl>
                  <InputLabel>{t('settingsVolumeUnit')}</InputLabel>
                  <Select
                    label={t('settingsVolumeUnit')}
                    value={item.attributes.volumeUnit || 'ltr'}
                    onChange={(e) =>
                      setItem({
                        ...item,
                        attributes: { ...item.attributes, volumeUnit: e.target.value },
                      })
                    }
                  >
                    <MenuItem value="ltr">{t('sharedLiter')}</MenuItem>
                    <MenuItem value="usGal">{t('sharedUsGallon')}</MenuItem>
                    <MenuItem value="impGal">{t('sharedImpGallon')}</MenuItem>
                  </Select>
                </FormControl>
                <SelectField
                  value={item.attributes.timezone}
                  onChange={(e) =>
                    setItem({
                      ...item,
                      attributes: { ...item.attributes, timezone: e.target.value },
                    })
                  }
                  endpoint="api/server/timezones"
                  keyGetter={(it) => it}
                  titleGetter={(it) => it}
                  label={t('sharedTimezone')}
                />
                <TextField
                  value={item.poiLayer || ''}
                  onChange={(event) => setItem({ ...item, poiLayer: event.target.value })}
                  label={t('mapPoiLayer')}
                />
                <TextField
                  value={item.announcement || ''}
                  onChange={(event) => setItem({ ...item, announcement: event.target.value })}
                  label={t('serverAnnouncement')}
                />
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.forceSettings}
                        onChange={(event) =>
                          setItem({ ...item, forceSettings: event.target.checked })
                        }
                      />
                    }
                    label={t('serverForceSettings')}
                  />
                </FormGroup>
              </AccordionDetails>
            </Accordion>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('serverBrand')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <TextField
                  value={item.attributes['ui.brandName'] || ''}
                  onChange={(event) => setAttribute('ui.brandName', event.target.value)}
                  label={t('serverBrandName')}
                  placeholder="ROADSAFE"
                />
                <TextField
                  value={item.attributes['ui.brandSubtitle'] || ''}
                  onChange={(event) => setAttribute('ui.brandSubtitle', event.target.value)}
                  label={t('serverBrandSubtitle')}
                  placeholder="GPS & IoT"
                />
                {[
                  { key: 'logoInverted', label: t('serverLogoInverted'), dark: true },
                  { key: 'logo', label: t('serverLogo'), dark: false },
                ].map(({ key, label, dark }) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TextField
                      fullWidth
                      value={item.attributes[key] || ''}
                      onChange={(event) => setAttribute(key, event.target.value.trim())}
                      label={label}
                      placeholder={dark ? '/logo-light.png' : '/logo.png'}
                    />
                    {item.attributes[key] && (
                      <img
                        src={item.attributes[key]}
                        alt={label}
                        style={{
                          maxHeight: 44,
                          maxWidth: 110,
                          padding: 6,
                          borderRadius: 6,
                          background: dark ? '#1A1E24' : '#F4F5F1',
                        }}
                      />
                    )}
                  </div>
                ))}
                <Typography variant="caption" color="textSecondary">
                  {t('serverBrandHint')}
                </Typography>
              </AccordionDetails>
            </Accordion>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('serverWhatsapp')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <TextField
                  value={item.attributes['evolution.url'] || ''}
                  onChange={(event) => setAttribute('evolution.url', event.target.value.trim())}
                  label={t('serverWhatsappUrl')}
                  placeholder="https://whatsapp.roadsafe.cl"
                  type="url"
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextField
                  value={item.attributes['evolution.instance'] || ''}
                  onChange={(event) =>
                    setAttribute('evolution.instance', event.target.value.trim())
                  }
                  label={t('serverWhatsappInstance')}
                  placeholder="roadsafe-eventos"
                  autoComplete="off"
                  spellCheck={false}
                />
                <TextField
                  value={item.attributes['evolution.apiKey'] || ''}
                  onChange={(event) => setAttribute('evolution.apiKey', event.target.value.trim())}
                  label={t('serverWhatsappApiKey')}
                  type="password"
                  autoComplete="new-password"
                />
                <TextField
                  value={item.attributes['evolution.countryCode'] || ''}
                  onChange={(event) =>
                    setAttribute('evolution.countryCode', event.target.value.replace(/\D/g, ''))
                  }
                  label={t('serverWhatsappCountryCode')}
                  placeholder="56"
                  inputMode="numeric"
                />
                <Typography variant="caption" color="textSecondary">
                  {t('serverWhatsappHint')}
                </Typography>
              </AccordionDetails>
            </Accordion>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('sharedLocation')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <TextField
                  type="number"
                  value={item.latitude || 0}
                  onChange={(event) => setItem({ ...item, latitude: Number(event.target.value) })}
                  label={t('positionLatitude')}
                />
                <TextField
                  type="number"
                  value={item.longitude || 0}
                  onChange={(event) => setItem({ ...item, longitude: Number(event.target.value) })}
                  label={t('positionLongitude')}
                />
                <TextField
                  type="number"
                  value={item.zoom || 0}
                  onChange={(event) => setItem({ ...item, zoom: Number(event.target.value) })}
                  label={t('serverZoom')}
                />
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => {
                    const { lng, lat } = map.getCenter();
                    setItem({
                      ...item,
                      latitude: Number(lat.toFixed(6)),
                      longitude: Number(lng.toFixed(6)),
                      zoom: Number(map.getZoom().toFixed(1)),
                    });
                  }}
                >
                  {t('mapCurrentLocation')}
                </Button>
              </AccordionDetails>
            </Accordion>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('sharedPermissions')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <FormGroup>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.registration}
                        onChange={(event) =>
                          setItem({ ...item, registration: event.target.checked })
                        }
                      />
                    }
                    label={t('serverRegistration')}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.readonly}
                        onChange={(event) => setItem({ ...item, readonly: event.target.checked })}
                      />
                    }
                    label={t('serverReadonly')}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.deviceReadonly}
                        onChange={(event) =>
                          setItem({ ...item, deviceReadonly: event.target.checked })
                        }
                      />
                    }
                    label={t('userDeviceReadonly')}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.limitCommands}
                        onChange={(event) =>
                          setItem({ ...item, limitCommands: event.target.checked })
                        }
                      />
                    }
                    label={t('userLimitCommands')}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.disableReports}
                        onChange={(event) =>
                          setItem({ ...item, disableReports: event.target.checked })
                        }
                      />
                    }
                    label={t('userDisableReports')}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={item.fixedEmail}
                        onChange={(e) => setItem({ ...item, fixedEmail: e.target.checked })}
                      />
                    }
                    label={t('userFixedEmail')}
                  />
                </FormGroup>
              </AccordionDetails>
            </Accordion>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('sharedFile')}</Typography>
              </AccordionSummary>
              <AccordionDetails className={classes.details}>
                <FileInput
                  placeholder={t('sharedSelectFile')}
                  value={null}
                  onChange={handleFileChange}
                />
                <List disablePadding>
                  {files.map((file) => (
                    <ListItem
                      key={file}
                      disableGutters
                      secondaryAction={
                        <IconButton onClick={() => setRemovedFile(file)}>
                          <DeleteIcon />
                        </IconButton>
                      }
                    >
                      <ListItemText primary={file} />
                    </ListItem>
                  ))}
                </List>
                <RemoveDialog
                  open={Boolean(removedFile)}
                  endpoint="server/file"
                  itemId={encodeURIComponent(removedFile || '')}
                  onResult={(removed) => {
                    if (removed)
                      setFiles((previous) => previous.filter((file) => file !== removedFile));
                    setRemovedFile(null);
                  }}
                />
              </AccordionDetails>
            </Accordion>
            <EditAttributesAccordion
              attributes={item.attributes}
              setAttributes={(attributes) => setItem({ ...item, attributes })}
              definitions={{
                ...commonUserAttributes,
                ...commonDeviceAttributes,
                ...serverAttributes,
              }}
            />
          </>
        )}
        <div className={classes.buttons}>
          <Button type="button" color="primary" variant="outlined" onClick={() => navigate(-1)}>
            {t('sharedCancel')}
          </Button>
          <Button type="button" color="primary" variant="contained" onClick={handleSave}>
            {t('sharedSave')}
          </Button>
        </div>
      </Container>
    </PageLayout>
  );
};

export default ServerPage;
