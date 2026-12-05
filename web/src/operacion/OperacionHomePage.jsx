import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Typography,
} from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import PageLayout from '../common/components/PageLayout';
import { useTranslation } from '../common/components/LocalizationProvider';
import { isManagement, useRoadsafeProfile } from '../common/util/roadsafeModules';
import OperacionMenu from './OperacionMenu';
import { OPERACION_SECTIONS } from './sections';

const ROLE_LABEL = {
  admin: 'teamRoleAdmin',
  gerente: 'teamRoleManager',
  supervisor: 'teamRoleSupervisor',
  conductor: 'teamRoleDriver',
};

const SectionCard = ({ icon, title, soon, onClick }) => {
  const t = useTranslation();
  const content = (
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ color: soon ? 'text.disabled' : 'primary.main', display: 'flex' }}>{icon}</Box>
      <Typography variant="subtitle1" sx={{ flex: 1 }}>
        {title}
      </Typography>
      {soon && <Chip size="small" label={t('operacionSoon')} />}
    </CardContent>
  );
  return (
    <Card variant="outlined">
      {soon ? content : <CardActionArea onClick={onClick}>{content}</CardActionArea>}
    </Card>
  );
};

const OperacionHomePage = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const profile = useRoadsafeProfile();

  const sections = OPERACION_SECTIONS.filter((section) => section.visible(profile));

  return (
    <PageLayout menu={<OperacionMenu />} breadcrumbs={['operacionTitle']}>
      <Box sx={{ p: 2, maxWidth: 960 }}>
        {!profile && <CircularProgress aria-label={t('sharedLoading')} />}
        {profile && !profile.role && (
          <Typography color="textSecondary">{t('operacionNoModules')}</Typography>
        )}
        {profile?.role && (
          <>
            <Typography variant="h5" component="h1">
              {profile.company}
            </Typography>
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              {t(ROLE_LABEL[profile.role])}
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              }}
            >
              {isManagement(profile) && profile.role !== 'supervisor' && (
                <SectionCard
                  icon={<GroupsIcon />}
                  title={t('teamTitle')}
                  onClick={() => navigate('/empresa/equipo')}
                />
              )}
              {sections.map((section) => (
                <SectionCard
                  key={section.key}
                  icon={section.icon}
                  title={t(section.title)}
                  soon={!section.path}
                  onClick={() => navigate(section.path)}
                />
              ))}
            </Box>
          </>
        )}
      </Box>
    </PageLayout>
  );
};

export default OperacionHomePage;
