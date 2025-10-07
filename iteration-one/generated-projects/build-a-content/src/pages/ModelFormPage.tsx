import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  Grid,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { ContentModel, ContentField, FieldType } from '@shared/types';
import { modelsApi } from '../api/client';
import { v4 as uuidv4 } from 'uuid';

export default function ModelFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<ContentField[]>([]);
  const [loading, setLoading] = useState(false);
  const [allModels, setAllModels] = useState<ContentModel[]>([]);

  useEffect(() => {
    loadAllModels();
    if (id) {
      loadModel();
    }
  }, [id]);

  const loadAllModels = async () => {
    try {
      const data = await modelsApi.getAll();
      setAllModels(data);
    } catch (error) {
      console.error('Failed to load models:', error);
    }
  };

  const loadModel = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const model = await modelsApi.getById(id);
      setName(model.name);
      setSlug(model.slug);
      setDescription(model.description);
      setFields(model.fields);
    } catch (error) {
      console.error('Failed to load model:', error);
      alert('Failed to load model');
    } finally {
      setLoading(false);
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!id) {
      // Auto-generate slug from name
      setSlug(value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''));
    }
  };

  const addField = () => {
    setFields([
      ...fields,
      {
        id: uuidv4(),
        name: '',
        fieldType: 'text',
        required: false,
      },
    ]);
  };

  const updateField = (index: number, updates: Partial<ContentField>) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updates };
    setFields(newFields);
  };

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) {
      alert('Name and slug are required');
      return;
    }

    setLoading(true);
    try {
      if (id) {
        await modelsApi.update(id, { name, slug, description, fields });
      } else {
        await modelsApi.create({ name, slug, description, fields });
      }
      navigate('/models');
    } catch (error) {
      console.error('Failed to save model:', error);
      alert(error instanceof Error ? error.message : 'Failed to save model');
    } finally {
      setLoading(false);
    }
  };

  const fieldTypes: FieldType[] = ['text', 'textarea', 'markdown', 'image', 'reference'];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {id ? 'Edit Content Model' : 'New Content Model'}
      </Typography>

      <form onSubmit={handleSubmit}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Model Name"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                  helperText="Used in API URLs"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  multiline
                  rows={2}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h5">Fields</Typography>
          <Button startIcon={<AddIcon />} onClick={addField}>
            Add Field
          </Button>
        </Box>

        {fields.map((field, index) => (
          <Card key={field.id} sx={{ mb: 2 }}>
            <CardContent>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Field Name"
                    value={field.name}
                    onChange={(e) => updateField(index, { name: e.target.value })}
                    required
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <FormControl fullWidth>
                    <InputLabel>Field Type</InputLabel>
                    <Select
                      value={field.fieldType}
                      label="Field Type"
                      onChange={(e) =>
                        updateField(index, { fieldType: e.target.value as FieldType })
                      }
                    >
                      {fieldTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                {field.fieldType === 'reference' && (
                  <Grid item xs={12} sm={3}>
                    <FormControl fullWidth>
                      <InputLabel>Reference Model</InputLabel>
                      <Select
                        value={field.referenceModel || ''}
                        label="Reference Model"
                        onChange={(e) =>
                          updateField(index, { referenceModel: e.target.value })
                        }
                      >
                        {allModels.filter(m => m.id !== id).map((model) => (
                          <MenuItem key={model.id} value={model.id}>
                            {model.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                )}
                <Grid item xs={12} sm={field.fieldType === 'reference' ? 1 : 4}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={field.required}
                        onChange={(e) =>
                          updateField(index, { required: e.target.checked })
                        }
                      />
                    }
                    label="Required"
                  />
                </Grid>
                <Grid item xs={12} sm={1}>
                  <IconButton onClick={() => removeField(index)} color="error">
                    <DeleteIcon />
                  </IconButton>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        ))}

        <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Model'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/models')}
            disabled={loading}
          >
            Cancel
          </Button>
        </Box>
      </form>
    </Box>
  );
}
