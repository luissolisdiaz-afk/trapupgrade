import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, IconButton, Snackbar } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from './common/components/LocalizationProvider';
import { nativeEnvironment } from './common/components/NativeInterface';
import { APK_URL } from './login/AppDownloadLink';
import {
  androidDevice,
  iosDevice,
  nativeApp,
  registerNativePush,
  requestWebPushToken,
  standalone,
  webPushConfig,
  webPushPermission,
} from './common/util/push';

const DISMISS_DAYS = 30;

const dismissedRecently = (key) => {
  const value = Number(window.localStorage.getItem(key) || 0);
  return Date.now() - value < DISMISS_DAYS * 24 * 3600 * 1000;
};

const dismiss = (key) => window.localStorage.setItem(key, String(Date.now()));

const sendToken = (token) => {
  if (token && window.updateNotificationToken) {
    window.updateNotificationToken(token);
  }
};

const PushController = () => {
  const t = useTranslation();
  const navigate = useNavigate();

  const server = useSelector((state) => state.session.server);
  const readonly = useSelector((state) => state.session.user?.readonly);
  const pushConfig = useMemo(() => webPushConfig(server), [server]);

  const [prompt, setPrompt] = useState(null);

  // App Android: se registra sola al iniciar sesión.
  useEffect(() => {
    if (!nativeApp() || readonly) {
      return undefined;
    }
    let cleanup = () => {};
    let disposed = false;
    registerNativePush(sendToken, (eventId) => navigate(eventId ? `/event/${eventId}` : '/'))
      .then((remove) => {
        if (disposed) remove();
        else cleanup = remove;
      })
      .catch(console.warn);
    return () => {
      disposed = true;
      cleanup();
    };
  }, [readonly, navigate]);

  // Web: si ya dio permiso, renueva el token sin preguntar; si no, ofrece activar o instalar.
  useEffect(() => {
    if (nativeApp() || nativeEnvironment || readonly) {
      return undefined;
    }
    const controller = new AbortController();
    const permission = webPushPermission();
    if (pushConfig && permission === 'granted') {
      requestWebPushToken(pushConfig, false).then(sendToken).catch(console.warn);
      return undefined;
    }
    if (iosDevice() && !standalone()) {
      if (!dismissedRecently('installHintDismissed')) setPrompt('iosInstall');
    } else if (androidDevice() && !standalone()) {
      if (!dismissedRecently('installHintDismissed')) {
        fetch(APK_URL, { method: 'HEAD', signal: controller.signal })
          .then((response) => response.ok && setPrompt('androidApp'))
          .catch(() => {});
      }
    } else if (
      pushConfig &&
      permission === 'default' &&
      !dismissedRecently('pushPromptDismissed')
    ) {
      setPrompt('enablePush');
    }
    return () => controller.abort();
  }, [readonly, pushConfig]);

  const handleClose = () => {
    dismiss(prompt === 'enablePush' ? 'pushPromptDismissed' : 'installHintDismissed');
    setPrompt(null);
  };

  const handleEnable = async () => {
    setPrompt(null);
    try {
      sendToken(await requestWebPushToken(pushConfig, true));
    } catch (error) {
      console.warn(error);
    }
  };

  let message;
  let action;
  if (prompt === 'iosInstall') {
    message = t('pushInstallIos');
  } else if (prompt === 'androidApp') {
    message = t('pushInstallAndroid');
    action = (
      <Button color="inherit" size="small" href={APK_URL} download onClick={handleClose}>
        {t('sharedDownload')}
      </Button>
    );
  } else if (prompt === 'enablePush') {
    message = t('pushEnableQuestion');
    action = (
      <Button color="inherit" size="small" onClick={handleEnable}>
        {t('pushEnable')}
      </Button>
    );
  }

  return (
    <Snackbar
      open={Boolean(prompt)}
      anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      sx={{ top: 'calc(env(safe-area-inset-top) + 8px) !important' }}
    >
      <Alert
        elevation={6}
        severity="info"
        variant="filled"
        action={
          <>
            {action}
            <IconButton
              color="inherit"
              size="small"
              aria-label={t('sharedHide')}
              onClick={handleClose}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </>
        }
      >
        {message}
      </Alert>
    </Snackbar>
  );
};

export default PushController;
