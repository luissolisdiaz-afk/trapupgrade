import { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import AndroidIcon from '@mui/icons-material/Android';
import { useTranslation } from '../common/components/LocalizationProvider';
import { nativeEnvironment } from '../common/components/NativeInterface';
import { androidDevice } from '../common/util/push';

export const APK_URL = 'descargas/roadsafe.apk';

// Enlace "Descargar app Android" en el login: solo en Android, fuera de la app, y si la APK está publicada.
const AppDownloadLink = () => {
  const t = useTranslation();
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (nativeEnvironment || !androidDevice()) {
      return undefined;
    }
    const controller = new AbortController();
    fetch(APK_URL, { method: 'HEAD', signal: controller.signal })
      .then((response) => setAvailable(response.ok))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!available) {
    return null;
  }
  return (
    <Button href={APK_URL} download variant="outlined" color="primary" startIcon={<AndroidIcon />}>
      {t('pushDownloadApp')}
    </Button>
  );
};

export default AppDownloadLink;
