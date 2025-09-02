import React, { useState, useEffect } from 'react'
import { Autocomplete, TextField, Box, Typography, CircularProgress } from '@mui/material'
import { useRouter } from 'next/router'
import useProjectStore from 'src/store/useProjectStore'
import { IProject } from 'src/types'

interface Props {
  settings: any
}

const ProjectSelector: React.FC<Props> = ({ settings }) => {
  const { projects, selectedProject, loading, getProjects, setSelectedProject } = useProjectStore()
  const [inputValue, setInputValue] = useState('')
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const hiddenRoutes = ['/users', '/roles', '/jobtitles', '/projects', '/companies', '/locations', '/profile']

  const shouldHideProjectSelector = hiddenRoutes.includes(router.pathname)

  useEffect(() => {
    if (projects.length === 0) {
      getProjects().catch(error => {
        console.error('Error fetching projects:', error)
      })
    }
  }, [getProjects, projects.length])

  useEffect(() => {
    if (projects.length > 0 && !loading && !selectedProject) {
      const activeProjects = projects.filter(project => project.isActive)

      // Auto-select first project only on initial load, not when user clears selection
      if (activeProjects.length > 0) {
        setSelectedProject(activeProjects[0])
      }
    }
  }, [projects, loading]) // Removed selectedProject from dependencies

  const handleProjectChange = (event: any, newValue: IProject | null) => {
    setSelectedProject(newValue)
  }

  const handleInputChange = (event: any, newInputValue: string) => {
    setInputValue(newInputValue)
  }

  const getProjectDisplayName = (project: IProject) => {
    const { direction } = settings
    if (direction === 'rtl') {
      return project.nameAr || project.nameEn || 'Unnamed Project'
    }
    return project.nameEn || project.nameAr || 'Unnamed Project'
  }

  const getProjectSubtitle = (project: IProject) => {
    const { direction } = settings
    if (direction === 'rtl') {
      return project.nameEn || ''
    }
    return project.nameAr || ''
  }

  const getPlaceholder = () => {
    const { direction } = settings
    if (direction === 'rtl') {
      return selectedProject ? getProjectDisplayName(selectedProject) : 'اختر المشروع'
    }
    return selectedProject ? getProjectDisplayName(selectedProject) : 'Select Project'
  }

  // Don't render the component if we're on a route that should hide it
  if (shouldHideProjectSelector) {
    return null
  }

  return (
    <Box sx={{ minWidth: 500, maxWidth: '70vw', mr: 2, flex: '0 0 auto' }}>
      <Autocomplete<IProject, false, false, false>
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        value={selectedProject}
        onChange={handleProjectChange}
        inputValue={inputValue}
        onInputChange={handleInputChange}
        options={projects.filter(project => project.isActive)}
        getOptionLabel={option => getProjectDisplayName(option)}
        loading={loading}
        filterOptions={(options, { inputValue }) => {
          const filtered = options.filter(option => {
            const displayName = getProjectDisplayName(option).toLowerCase()
            const subtitle = getProjectSubtitle(option).toLowerCase()
            const searchTerm = inputValue.toLowerCase()
            return displayName.includes(searchTerm) || subtitle.includes(searchTerm)
          })
          return filtered
        }}
        renderInput={params => (
          <TextField
            {...params}
            placeholder={getPlaceholder()}
            size='small'
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <React.Fragment>
                  {loading ? <CircularProgress color='inherit' size={20} /> : null}
                  {params.InputProps.endAdornment}
                </React.Fragment>
              )
            }}
            sx={{
              width: '100%',
              '& .MuiOutlinedInput-root': {
                backgroundColor: 'background.paper',
                padding: '12px 16px',
                minHeight: '48px',
                '&:hover': {
                  backgroundColor: 'action.hover'
                }
              },
              '& .MuiAutocomplete-input': {
                minWidth: 0,
                width: 'auto !important',
                padding: '6px 8px !important',
                lineHeight: '1.6 !important'
              }
            }}
          />
        )}
        renderOption={(props, option) => {
          // Filter out any props that shouldn't be passed to DOM elements
          const { PaperProps, ...filteredProps } = props as any;
          return (
            <Box component='li' {...filteredProps} key={option._id}>
              <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%', minWidth: 0 }}>
                <Typography 
                  variant='body2' 
                  sx={{ 
                    fontWeight: 500,
                    wordWrap: 'break-word',
                    whiteSpace: 'normal',
                    lineHeight: 1.4,
                    width: '100%'
                  }}
                >
                  {getProjectDisplayName(option)}
                </Typography>
                {getProjectSubtitle(option) && (
                  <Typography 
                    variant='caption' 
                    sx={{ 
                      color: 'text.secondary',
                      wordWrap: 'break-word',
                      whiteSpace: 'normal',
                      lineHeight: 1.3,
                      width: '100%',
                      mt: 0.5
                    }}
                  >
                    {getProjectSubtitle(option)}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        }}
        isOptionEqualToValue={(option, value) => option._id === value._id}
        noOptionsText={loading ? 'Loading...' : 'No active projects found'}
        componentsProps={{
          paper: {
            sx: {
              minWidth: 500,
              maxWidth: '80vw',
              '& .MuiAutocomplete-listbox': {
                '& .MuiAutocomplete-option': {
                  minHeight: '56px',
                  padding: '18px 24px',
                  alignItems: 'flex-start',
                  whiteSpace: 'normal'
                }
              }
            }
          }
        }}
      />
    </Box>
  )
}

export default ProjectSelector
