import { Fragment } from 'react';
import { Box, Divider, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import PlaceIcon from '@mui/icons-material/Place';

import CollectionActions from '../settings/components/CollectionActions';
import { useRestriction } from '../common/util/permissions';
import { useTranslation } from '../common/components/LocalizationProvider';

const PointsList = ({ items, onPointSelected, onReload }) => {
  const readonly = useRestriction('readonly');
  const t = useTranslation();

  // Sin puntos todavia: explica para que sirven y como crear el primero.
  if (!items.length) {
    return (
      <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
        <PlaceIcon sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
        <Typography variant="body2">{t('sharedPointsHint')}</Typography>
        {!readonly && (
          <Typography variant="body2" sx={{ mt: 1.5 }}>
            {t('sharedPointsHowTo')}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <List sx={{ flexGrow: 1, overflow: 'auto' }}>
      {items.map((item, index) => (
        <Fragment key={item.id}>
          <ListItemButton onClick={() => onPointSelected(item.id)}>
            <ListItemText primary={item.name} />
            <CollectionActions
              itemId={item.id}
              editPath="/settings/point"
              endpoint="points"
              onReload={onReload}
              readonly={readonly}
            />
          </ListItemButton>
          {index < items.length - 1 ? <Divider /> : null}
        </Fragment>
      ))}
    </List>
  );
};

export default PointsList;
