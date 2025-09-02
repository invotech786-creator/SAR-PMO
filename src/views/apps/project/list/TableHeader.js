import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Icon from '../../../../@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'

const TableHeader = props => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  // ** Props
  const { selectedRows, toggle, onBulkAction, onShowAllColumns, searchValue, onSearchChange, canCreate, canDelete, canUpdate } = props

  // ** State for controlled select
  const [bulkActionValue, setBulkActionValue] = useState('')

  // ** Handle bulk action with value reset
  const handleBulkActionChange = actionValue => {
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
        justifyContent: 'space-between',
        direction: isRTL ? 'rtl' : 'ltr'
      }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        {(canDelete || canUpdate) && (
          <Select
            size='small'
            value={bulkActionValue}
            displayEmpty
            sx={{ mr: isRTL ? 0 : 4, ml: isRTL ? 4 : 0, mb: 2 }}
            disabled={selectedRows && selectedRows.length === 0}
            renderValue={selected => (selected === '' ? t('Actions') : selected)}
            onChange={e => handleBulkActionChange(e.target.value)}
          >
            <MenuItem disabled>{t('Actions')}</MenuItem>
            {canDelete && <MenuItem value='Delete'>{t('Delete')}</MenuItem>}
            {canUpdate && <MenuItem value='Active'>{t('Active')}</MenuItem>}
            {canUpdate && <MenuItem value='Inactive'>{t('Inactive')}</MenuItem>}
          </Select>
        )}

        <TextField
          size='small'
          placeholder={t('Search Projects')}
          value={searchValue || ''}
          onChange={e => onSearchChange && onSearchChange(e.target.value)}
          sx={{ minWidth: 250, mb: 2 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position='start'>
                <Icon icon='tabler:search' fontSize='1.25rem' />
              </InputAdornment>
            )
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        {onShowAllColumns && (
          <Button
            onClick={onShowAllColumns}
            variant='outlined'
            sx={{ '& svg': { mr: isRTL ? 0 : 2, ml: isRTL ? 2 : 0 }, ml: isRTL ? 0 : 2, mr: isRTL ? 2 : 0 }}
            size='small'
          >
            {!isRTL && <Icon fontSize='1rem' icon='tabler:columns' />}
            {t('Show All Columns')}
            {isRTL && <Icon fontSize='1rem' icon='tabler:columns' />}
          </Button>
        )}

        {canCreate && (
          <Button
            onClick={toggle}
            variant='contained'
            sx={{ '& svg': { mr: isRTL ? 0 : 2, ml: isRTL ? 2 : 0 }, ml: isRTL ? 0 : 2, mr: isRTL ? 2 : 0 }}
          >
            {!isRTL && <Icon fontSize='1.125rem' icon='tabler:plus' />}
            {t('Add Project')}
            {isRTL && <Icon fontSize='1.125rem' icon='tabler:plus' />}
          </Button>
        )}
      </Box>
    </Box>
  )
}

export default TableHeader
