import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  IconButton,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { ContentModel, ContentEntry } from '@shared/types';
import { modelsApi, entriesApi } from '../api/client';

export default function EntriesPage() {
  const { modelId } = useParams();
  const navigate = useNavigate();
  const [model, setModel] = useState<ContentModel | null>(null);
  const [entries, setEntries] = useState<ContentEntry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<ContentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (modelId) {
      loadData();
    }
  }, [modelId]);

  useEffect(() => {
    handleSearch();
  }, [searchQuery, entries]);

  const loadData = async () => {
    if (!modelId) return;
    setLoading(true);
    try {
      const [modelData, entriesData] = await Promise.all([
        modelsApi.getById(modelId),
        entriesApi.getAll(modelId),
      ]);
      setModel(modelData);
      setEntries(entriesData);
      setFilteredEntries(entriesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setFilteredEntries(entries);
      return;
    }

    try {
      const result = await entriesApi.search(searchQuery, modelId);
      setFilteredEntries(result.entries);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) {
      return;
    }

    try {
      await entriesApi.delete(id);
      setEntries(entries.filter(e => e.id !== id));
    } catch (error) {
      console.error('Failed to delete entry:', error);
      alert('Failed to delete entry');
    }
  };

  const getPreviewText = (entry: ContentEntry): string => {
    const firstField = model?.fields[0];
    if (!firstField) return '';
    const value = entry.data[firstField.id];
    if (typeof value === 'string') {
      return value.substring(0, 50) + (value.length > 50 ? '...' : '');
    }
    return '';
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  if (!model) {
    return <Typography>Model not found</Typography>;
  }

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/models')}
          sx={{ mb: 2 }}
        >
          Back to Models
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4">{model.name} - Content</Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate(`/models/${modelId}/entries/new`)}
          >
            New Entry
          </Button>
        </Box>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search entries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
        </CardContent>
      </Card>

      {filteredEntries.length === 0 ? (
        <Card>
          <CardContent>
            <Typography color="text.secondary" align="center">
              {searchQuery ? 'No entries match your search.' : 'No content entries yet. Create your first entry to get started.'}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Status</TableCell>
                <TableCell>Preview</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Updated</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <Chip
                      label={entry.status}
                      color={entry.status === 'published' ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{getPreviewText(entry) || '(empty)'}</TableCell>
                  <TableCell>{new Date(entry.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>{new Date(entry.updatedAt).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => navigate(`/models/${modelId}/entries/${entry.id}/edit`)}
                      title="Edit entry"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(entry.id)}
                      color="error"
                      title="Delete entry"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
