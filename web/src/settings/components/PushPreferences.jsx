import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Accordion, AccordionDetails, AccordionSummary, Button, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useTranslation } from '../../common/components/LocalizationProvider';
import {
  iosDevice,
  nativeApp,
  requestWebPushToken,
  standalone,
  webPushConfig,
  webPushPermission,
} from '../../common/util/push';

const PushPreferences = ({ className }) => {
  const t = useTranslation();
  const server = useSelector((state) => state.session.server);
  const pushConfig = webPushConfig(server);

  const [permission, setPermission] = useState(() => webPushPermission());
  const [failed, setFailed] = useState(false);

  if (nativeApp()) {
    return null;
  }

  const handleEnable = async () => {
    setFailed(false);
    try {
      const token = await requestWebPushToken(pushConfig, true);
      if (token && window.updateNotificationToken) {
        window.updateNotificationToken(token);
      } else {
        setFailed(true);
      }
    } catch (error) {
      console.warn(error);
      setFailed(true);
    }
    setPermission(webPushPermission());
  };

  let status;
  if (!pushConfig) {
    status = t('pushNotConfigured');
  } else if (permission === 'unsupported') {
    status = iosDevice() && !standalone() ? t('pushInstallIos') : t('pushUnsupported');
  } else if (permission === 'denied') {
    status = t('pushDenied');
  } else if (permission === 'granted' && !failed) {
    status = t('pushActive');
  } else {
    status = t('pushEnableQuestion');
  }

  return (
    <Accordion>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="subtitle1">{t('pushTitle')}</Typography>
      </AccordionSummary>
      <AccordionDetails className={className}>
        <Typography variant="body2">{status}</Typography>
        {failed && (
          <Typography variant="body2" color="error">
            {t('pushFailed')}
          </Typography>
        )}
        {pushConfig && permission !== 'unsupported' && permission !== 'denied' && (
          <Button variant="outlined" onClick={handleEnable}>
            {permission === 'granted' ? t('pushRefresh') : t('pushEnable')}
          </Button>
        )}
      </AccordionDetails>
    </Accordion>
  );
};

export default PushPreferences;
