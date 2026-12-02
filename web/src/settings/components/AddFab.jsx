import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import BaseFab from '../../common/components/BaseFab';
import { useRestriction } from '../../common/util/permissions';
import { useTranslation } from '../../common/components/LocalizationProvider';

const AddFab = ({ editPath, disabled }) => {
  const navigate = useNavigate();
  const t = useTranslation();

  const readonly = useRestriction('readonly');

  if (!readonly && !disabled) {
    return (
      <BaseFab label={t('sharedAdd')} onClick={() => navigate(editPath)}>
        <AddIcon />
      </BaseFab>
    );
  }
  return '';
};

export default AddFab;
