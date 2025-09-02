import React, { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  IconButton,
  CircularProgress,
  FormHelperText
} from '@mui/material'
import { Close as CloseIcon } from '@mui/icons-material'
import { useTranslation } from 'react-i18next'

interface RiskModalProps {
  open: boolean
  onClose: () => void
  onSave: (riskData: RiskFormData) => Promise<void>
  isLoading?: boolean
  initialData?: Partial<RiskFormData>
  title?: string
}

interface RiskFormData {
  name: string
  description: string
  category: string
  source: string
  responsible: string
  effect_field: string
  effect: string
  probability: string
  expected_date: string
  risk_management_strategy: string
  status: string
  procedures: string
  comments: string
}

const RiskModal: React.FC<RiskModalProps> = ({
  open,
  onClose,
  onSave,
  isLoading = false,
  initialData = {},
  title
}) => {
  const { t } = useTranslation()
  const modalTitle = title || t('Risk Modal Title')
  const [formData, setFormData] = useState<RiskFormData>({
    name: initialData.name || '',
    description: initialData.description || '',
    category: initialData.category || '',
    source: initialData.source || '',
    responsible: initialData.responsible || '',
    effect_field: initialData.effect_field || '',
    effect: initialData.effect || '',
    probability: initialData.probability || '',
    expected_date: initialData.expected_date || '',
    risk_management_strategy: initialData.risk_management_strategy || '',
    status: initialData.status || '',
    procedures: initialData.procedures || '',
    comments: initialData.comments || ''
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Define options arrays with translation keys
  const categoryOptions = ['Contractual', 'Operational', 'Logistical', 'Administrative', 'Technical']
  const sourceOptions = ['Internal', 'Owner', 'Consultant', 'External Party']
  const effectFieldOptions = [
    'Cost',
    'Duration',
    'Quality',
    'Scope',
    'Joint Financial Time Impact',
    'Complete Project Stop'
  ]
  const effectOptions = ['High Risk', 'Medium Risk', 'Low Risk']
  const probabilityOptions = ['Almost Certain', 'Likely', 'Rare']
  const riskManagementStrategyOptions = ['Avoid Risk', 'Reduce Risk', 'Transfer Risk', 'Accept Risk']
  const statusOptions = ['Expected', 'Excluded', 'Active']

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = t('This field is required')
    }

    if (!formData.category) {
      newErrors.category = t('This field is required')
    }

    if (!formData.source) {
      newErrors.source = t('This field is required')
    }

    if (!formData.effect_field) {
      newErrors.effect_field = t('This field is required')
    }

    if (!formData.effect) {
      newErrors.effect = t('This field is required')
    }

    if (!formData.probability) {
      newErrors.probability = t('This field is required')
    }

    if (!formData.risk_management_strategy) {
      newErrors.risk_management_strategy = t('This field is required')
    }

    if (!formData.status) {
      newErrors.status = t('This field is required')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field: keyof RiskFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }))
    }
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error('Error saving risk:', error)
    }
  }

  const handleCancel = () => {
    setFormData({
      name: '',
      description: '',
      category: '',
      source: '',
      responsible: '',
      effect_field: '',
      effect: '',
      probability: '',
      expected_date: '',
      risk_management_strategy: '',
      status: '',
      procedures: '',
      comments: ''
    })
    setErrors({})
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          minHeight: '80vh',
          maxHeight: '90vh'
        }
      }}
      sx={{
        zIndex: 10000
      }}
    >
      <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider', pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">{modalTitle}</Typography>
          <IconButton onClick={handleCancel} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {isLoading && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
          }}
        >
          <CircularProgress />
        </Box>
      )}

      <DialogContent sx={{ py: 3 }}>
        <Grid container spacing={3}>
            {/* Risk Name */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label={t('Risk Name')}
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                error={!!errors.name}
                helperText={errors.name}
                autoFocus
              />
            </Grid>

            {/* Risk Description */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label={t('Risk Description')}
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
              />
            </Grid>

            {/* Category */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.category}>
                <InputLabel>{t('Risk Category')}</InputLabel>
                <Select
                  value={formData.category}
                  label={t('Risk Category')}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Category')}</MenuItem>
                  {categoryOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.category && <FormHelperText error>{errors.category}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Source */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.source}>
                <InputLabel>{t('Risk Source')}</InputLabel>
                <Select
                  value={formData.source}
                  label={t('Risk Source')}
                  onChange={(e) => handleInputChange('source', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Source')}</MenuItem>
                  {sourceOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.source && <FormHelperText error>{errors.source}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Responsible Person */}
            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Responsible Person')}
                value={formData.responsible}
                onChange={(e) => handleInputChange('responsible', e.target.value)}
              />
            </Grid>

            {/* Effect Field */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.effect_field}>
                <InputLabel>{t('Effect Field')}</InputLabel>
                <Select
                  value={formData.effect_field}
                  label={t('Effect Field')}
                  onChange={(e) => handleInputChange('effect_field', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Field')}</MenuItem>
                  {effectFieldOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.effect_field && <FormHelperText error>{errors.effect_field}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Effect */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.effect}>
                <InputLabel>{t('Effect')}</InputLabel>
                <Select
                  value={formData.effect}
                  label={t('Effect')}
                  onChange={(e) => handleInputChange('effect', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Effect')}</MenuItem>
                  {effectOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.effect && <FormHelperText error>{errors.effect}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Probability */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.probability}>
                <InputLabel>{t('Probability')}</InputLabel>
                <Select
                  value={formData.probability}
                  label={t('Probability')}
                  onChange={(e) => handleInputChange('probability', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Probability')}</MenuItem>
                  {probabilityOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.probability && <FormHelperText error>{errors.probability}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Expected Date */}
            <Grid item xs={6}>
              <TextField
                fullWidth
                type="date"
                label={t('Expected Date')}
                value={formData.expected_date}
                onChange={(e) => handleInputChange('expected_date', e.target.value)}
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>

            {/* Risk Management Strategy */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.risk_management_strategy}>
                <InputLabel>{t('Risk Management Strategy')}</InputLabel>
                <Select
                  value={formData.risk_management_strategy}
                  label={t('Risk Management Strategy')}
                  onChange={(e) => handleInputChange('risk_management_strategy', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Strategy')}</MenuItem>
                  {riskManagementStrategyOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.risk_management_strategy && <FormHelperText error>{errors.risk_management_strategy}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Status */}
            <Grid item xs={6}>
              <FormControl fullWidth required error={!!errors.status}>
                <InputLabel>{t('Status')}</InputLabel>
                <Select
                  value={formData.status}
                  label={t('Status')}
                  onChange={(e) => handleInputChange('status', e.target.value)}
                  MenuProps={{
                    style: { zIndex: 10001 }
                  }}
                >
                  <MenuItem value="">{t('Select Status')}</MenuItem>
                  {statusOptions.map(option => (
                    <MenuItem key={option} value={option}>{t(option)}</MenuItem>
                  ))}
                </Select>
                {errors.status && <FormHelperText error>{errors.status}</FormHelperText>}
              </FormControl>
            </Grid>

            {/* Procedures */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label={t('Procedures')}
                value={formData.procedures}
                onChange={(e) => handleInputChange('procedures', e.target.value)}
              />
            </Grid>

            {/* Comments */}
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label={t('Comments')}
                value={formData.comments}
                onChange={(e) => handleInputChange('comments', e.target.value)}
              />
            </Grid>
          </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isLoading}
          sx={{ minWidth: 100 }}
        >
          {t('Save')}
        </Button>
        <Button
          variant="outlined"
          onClick={handleCancel}
          disabled={isLoading}
          sx={{ minWidth: 100, mr: 1 }}
        >
          {t('Cancel')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default RiskModal
