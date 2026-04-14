import { useState, useEffect } from 'react'
import { Grid, Typography, Box, Button } from '@mui/material'
import { useSearchParams } from 'react-router-dom'
import BeatCard from '../components/BeatCard/index.jsx'
import FilterBar from '../components/FilterBar/index.jsx'
import { publicApi } from '../services/api.js'

const CatalogPage = () => {
  const [beats, setBeats] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    const controller = new AbortController()

    const fetchBeats = async () => {
      setLoading(true)
      try {
        const params = Object.fromEntries(searchParams.entries())
        const data = await publicApi.getCatalog(params)
        setBeats(data.items)
        setTotal(data.total)
      } catch (err) {
        if (err.name !== 'AbortError') console.error(err)
      } finally {
        setLoading(false)
      }
    }

    const timer = setTimeout(fetchBeats, 300) // debounce
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [searchParams])

  const clearFilters = () => setSearchParams({})

  return (
    <>
      <FilterBar />

      {loading && beats.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <Typography color="text.secondary">Cargando beats...</Typography>
        </Box>
      ) : beats.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No encontramos beats con esos filtros
          </Typography>
          <Button variant="outlined" onClick={clearFilters}>
            Limpiar filtros
          </Button>
        </Box>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {total} beat{total !== 1 ? 's' : ''}
          </Typography>
          <Grid container spacing={2}>
            {beats.map((beat) => (
              <Grid item xs={6} sm={4} md={3} key={beat.id}>
                <BeatCard beat={beat} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </>
  )
}

export default CatalogPage
