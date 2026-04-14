import { useState, useEffect } from 'react'
import { Box, Chip, IconButton, Tooltip } from '@mui/material'
import { FilterList } from '@mui/icons-material'
import { useSearchParams } from 'react-router-dom'
import { publicApi } from '../../services/api.js'

const FilterBar = () => {
  const [categories, setCategories] = useState([])
  const [searchParams, setSearchParams] = useSearchParams()

  const selectedCategories = searchParams.get('category')?.split(',').filter(Boolean) || []

  useEffect(() => {
    publicApi.getCategories().then(setCategories).catch(console.error)
  }, [])

  const toggleCategory = (slug) => {
    const newParams = new URLSearchParams(searchParams)
    let updated

    if (slug === 'all') {
      newParams.delete('category')
    } else {
      const isSelected = selectedCategories.includes(slug)
      if (isSelected) {
        updated = selectedCategories.filter((s) => s !== slug)
      } else {
        updated = [...selectedCategories, slug]
      }

      if (!updated.length) {
        newParams.delete('category')
      } else {
        newParams.set('category', updated.join(','))
      }
    }

    newParams.set('page', '1')
    setSearchParams(newParams)
  }

  const isAllSelected = selectedCategories.length === 0

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        overflowX: 'auto',
        py: 2,
        px: 1,
        position: 'sticky',
        top: 64,
        zIndex: 10,
        bgcolor: 'background.default',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      <Chip
        label="Todos"
        onClick={() => toggleCategory('all')}
        color={isAllSelected ? 'primary' : 'default'}
        variant={isAllSelected ? 'filled' : 'outlined'}
        role="checkbox"
        aria-checked={isAllSelected}
      />

      {categories.map((cat) => {
        const isActive = selectedCategories.includes(cat.slug)
        return (
          <Chip
            key={cat.slug}
            label={cat.label}
            onClick={() => toggleCategory(cat.slug)}
            color={isActive ? 'primary' : 'default'}
            variant={isActive ? 'filled' : 'outlined'}
            role="checkbox"
            aria-checked={isActive}
          />
        )
      })}

      <Tooltip title="Más filtros">
        <IconButton size="small" sx={{ ml: 'auto', flexShrink: 0 }}>
          <FilterList />
        </IconButton>
      </Tooltip>
    </Box>
  )
}

export default FilterBar
