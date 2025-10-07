import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Grid,
  Typography,
  IconButton,
  Chip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArticleIcon from '@mui/icons-material/Article';
import { ContentModel } from '@shared/types';
import { modelsApi } from '../api/client';

export default function ModelsPage() {
  const [models, setModels] = useState<ContentModel[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const data = await modelsApi.getAll();
      setModels(data);
    } catch (error) {
      console.error('Failed to load models:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure? This will delete all content entries for this model.')) {
      return;
    }

    try {
      await modelsApi.delete(id);
      setModels(models.filter(m => m.id !== id));
    } catch (error) {
      console.error('Failed to delete model:', error);
      alert('Failed to delete model');
    }
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Content Models</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/models/new')}
        >
          New Model
        </Button>
      </Box>

      {models.length === 0 ? (
        <Card>
          <CardContent>
            <Typography color="text.secondary" align="center">
              No content models yet. Create your first model to get started.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {models.map((model) => (
            <Grid item xs={12} sm={6} md={4} key={model.id}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {model.name}
                  </Typography>
                  <Chip label={model.slug} size="small" sx={{ mb: 1 }} />
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {model.description || 'No description'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {model.fields.length} field{model.fields.length !== 1 ? 's' : ''}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'space-between' }}>
                  <Box>
                    <IconButton
                      size="small"
                      onClick={() => navigate(`/models/${model.id}/edit`)}
                      title="Edit model"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(model.id)}
                      color="error"
                      title="Delete model"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                  <Button
                    size="small"
                    startIcon={<ArticleIcon />}
                    onClick={() => navigate(`/models/${model.id}/entries`)}
                  >
                    Content
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
