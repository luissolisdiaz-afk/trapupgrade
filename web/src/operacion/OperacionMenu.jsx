import { List } from '@mui/material';
import { useLocation } from 'react-router-dom';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import GroupsIcon from '@mui/icons-material/Groups';
import MapIcon from '@mui/icons-material/Map';
import { useTranslation } from '../common/components/LocalizationProvider';
import MenuItem from '../common/components/MenuItem';
import { isManagement, useRoadsafeProfile } from '../common/util/roadsafeModules';
import { OPERACION_SECTIONS } from './sections';

const OperacionMenu = () => {
  const t = useTranslation();
  const location = useLocation();
  const profile = useRoadsafeProfile();

  return (
    <List>
      <MenuItem
        title={t('operacionHome')}
        link="/empresa"
        icon={<HomeWorkIcon />}
        selected={location.pathname === '/empresa'}
      />
      {OPERACION_SECTIONS.filter((section) => section.path && section.visible(profile)).map(
        (section) => (
          <MenuItem
            key={section.key}
            title={t(section.title)}
            link={section.path}
            icon={section.icon}
            selected={location.pathname.startsWith(section.path)}
          />
        ),
      )}
      {isManagement(profile) && profile?.role !== 'supervisor' && (
        <MenuItem
          title={t('teamTitle')}
          link="/empresa/equipo"
          icon={<GroupsIcon />}
          selected={location.pathname.startsWith('/empresa/equipo')}
        />
      )}
      <MenuItem title={t('mapTitle')} link="/" icon={<MapIcon />} selected={false} />
    </List>
  );
};

export default OperacionMenu;
