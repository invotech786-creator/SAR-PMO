import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import Icon from 'src/@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'

interface Props {
  selectedRows: any[]
  toggle: () => void
  onBulkAction?: (action: string) => void
  hiddenColumns?: string[]
  onShowAllColumns?: () => void
  canCreate?: boolean
  canBulkDelete?: boolean
}

const TableHeader = ({ selectedRows, toggle, onBulkAction, hiddenColumns = [], onShowAllColumns, canCreate = true, canBulkDelete = true }: Props) => {
  const { t } = useTranslation()

  // ** State for controlled select
  const [bulkActionValue, setBulkActionValue] = useState('')

  // ** Handle bulk action with value reset
  const handleBulkActionChange = (actionValue: string) => {
    if (actionValue && onBulkAction) {
      onBulkAction(actionValue)
      // Reset the select value after action is triggered
      setBulkActionValue('')
    }
  }

  return (
    <Box
      sx={{
        p: 5,
        pb: 3,
        width: '100%',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}
    >
      {canBulkDelete && (
        <Select
          size='small'
          value={bulkActionValue}
          displayEmpty
          sx={{ mr: 4, mb: 2 }}
          disabled={selectedRows && selectedRows.length === 0}
          renderValue={selected => (selected === '' ? t('Actions') : selected)}
          onChange={e => handleBulkActionChange(e.target.value as string)}
        >
          <MenuItem disabled>{t('Actions')}</MenuItem>
          <MenuItem value='Delete'>{t('Delete')}</MenuItem>
        </Select>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        {hiddenColumns.length > 0 && onShowAllColumns && (
          <Tooltip title={t('Show All Columns')}>
            <Button onClick={onShowAllColumns} variant='outlined' size='small' sx={{ '& svg': { mr: 2 }, ml: 2 }}>
              <Icon fontSize='1rem' icon='tabler:columns' />
              {t('SHOW ALL COLUMNS')}
            </Button>
          </Tooltip>
        )}
        {canCreate && (
          <Button onClick={toggle} variant='contained' sx={{ '& svg': { mr: 2 } }}>
            <Icon fontSize='1.125rem' icon='tabler:plus' />
            {t('Add Meeting Minutes')}
          </Button>
        )}
      </Box>
    </Box>
  )
}

export default TableHeader
