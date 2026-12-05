import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DevicesIcon from '@mui/icons-material/Devices';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PageLayout from '../common/components/PageLayout';
import TableShimmer from '../common/components/TableShimmer';
import { useTranslation } from '../common/components/LocalizationProvider';
import { useAsyncTask } from '../reactHelper';
import fetchOrThrow from '../common/util/fetchOrThrow';
import { ROLE_KEY } from '../common/util/roadsafeModules';
import OperacionMenu from './OperacionMenu';

const ROLE_LABEL = { supervisor: 'teamRoleSupervisor', conductor: 'teamRoleDriver' };

// Equipo de la empresa: el gerente crea supervisores y conductores (usuarios que administra en
// Traccar) y les asigna vehiculos.
const TeamPage = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const currentUserId = useSelector((state) => state.session.user.id);
  const userLimit = useSelector((state) => state.session.user.userLimit);
  const administrator = useSelector((state) => state.session.user.administrator);
  const [items, setItems] = useState(null);

  useAsyncTask(
    async ({ signal }) => {
      const response = await fetchOrThrow('api/users', { signal });
      const users = await response.json();
      setItems(users.filter((user) => user.id !== currentUserId));
    },
    [currentUserId],
  );

  const canCreate = administrator || userLimit !== 0;

  return (
    <PageLayout menu={<OperacionMenu />} breadcrumbs={['operacionTitle', 'teamTitle']}>
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            disabled={!canCreate}
            onClick={() => navigate('/settings/user?rol=supervisor')}
          >
            {t('teamAddSupervisor')}
          </Button>
          <Button
            variant="outlined"
            startIcon={<PersonAddIcon />}
            disabled={!canCreate}
            onClick={() => navigate('/settings/user?rol=conductor')}
          >
            {t('teamAddDriver')}
          </Button>
        </Box>
        {!canCreate && (
          <Typography color="textSecondary" sx={{ mb: 2 }}>
            {t('teamNoUserLimit')}
          </Typography>
        )}
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{t('sharedName')}</TableCell>
              <TableCell>{t('userEmail')}</TableCell>
              <TableCell>{t('teamRole')}</TableCell>
              <TableCell className="action" />
            </TableRow>
          </TableHead>
          <TableBody>
            {items === null && <TableShimmer columns={4} endAction />}
            {items?.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>{t('teamEmpty')}</TableCell>
              </TableRow>
            )}
            {items?.map((user) => {
              const role = user.attributes?.[ROLE_KEY];
              return (
                <TableRow key={user.id}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    {ROLE_LABEL[role] ? (
                      <Chip
                        size="small"
                        color={role === 'supervisor' ? 'primary' : 'default'}
                        label={t(ROLE_LABEL[role])}
                      />
                    ) : (
                      t('teamRoleNone')
                    )}
                  </TableCell>
                  <TableCell className="action" sx={{ whiteSpace: 'nowrap' }}>
                    <Tooltip title={t('teamAssignDevices')}>
                      <IconButton
                        size="small"
                        aria-label={t('teamAssignDevices')}
                        onClick={() => navigate(`/settings/user/${user.id}/connections`)}
                      >
                        <DevicesIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={t('sharedEdit')}>
                      <IconButton
                        size="small"
                        aria-label={t('sharedEdit')}
                        onClick={() => navigate(`/settings/user/${user.id}`)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
    </PageLayout>
  );
};

export default TeamPage;
