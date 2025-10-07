import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  FormControlLabel,
  Switch,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ReactMarkdown from 'react-markdown';
import { ContentModel, ContentEntry, ContentField, ContentStatus } from '@shared/types';
import { modelsApi, entriesApi } from '../api/client';

export default function EntryFormPage() {
  const { modelId, entryId } = useParams();
  const navigate = useNavigate();
  const [model, setModel] = useState<ContentModel | null>(null);
  const [status, setStatus] = useState<ContentStatus>('draft');
  const [fieldValues, setFieldValues] = useState<Record<string, string | string[]>>({});
  const [loading, setLoading] = useState(false);
  const [allEntries, setAllEntries] = useState<ContentEntry[]>([]);

  useEffect(() => {
    if (modelId) {
      loadModel();
      loadAllEntries();
      if (entryId) {
        loadEntry();
      }
    }
  }, [modelId, entryId]);

  const loadModel = async () => {
    if (!modelId) return;
    try {
      const data = await modelsApi.getById(modelId);
      setModel(data);
    } catch (error) {
      console.error('Failed to load model:', error);
    }
  };

  const loadAllEntries = async () => {
    try {
      const data = await entriesApi.getAll();
      setAllEntries(data);
    } catch (error) {
      console.error('Failed to load entries:', error);
    }
  };

  const loadEntry = async () => {
    if (!entryId) return;
    setLoading(true);
    try {
      const entry = await entriesApi.getById(entryId);
      setStatus(entry.status);
      setFieldValues(entry.data);
    } catch (error) {
      console.error('Failed to load entry:', error);
      alert('Failed to load entry');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (fieldId: string, value: string | string[]) => {
    setFieldValues({
      ...fieldValues,
      [fieldId]: value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelId || !model) return;

    // Validate required fields
    const missingFields = model.fields
      .filter(f => f.required && !fieldValues[f.id])
      .map(f => f.name);

    if (missingFields.length > 0) {
      alert(`Please fill in required fields: ${missingFields.join(', ')}`);
      return;
    }

    setLoading(true);
    try {
      if (entryId) {
        await entriesApi.update(entryId, { status, data: fieldValues });
      } else {
        await entriesApi.create({ modelId, status, data: fieldValues });
      }
      navigate(`/models/${modelId}/entries`);
    } catch (error) {
      console.error('Failed to save entry:', error);
      alert(error instanceof Error ? error.message : 'Failed to save entry');
    } finally {
      setLoading(false);
    }
  };

  const renderField = (field: ContentField) => {
    const value = fieldValues[field.id] || '';

    switch (field.fieldType) {
      case 'text':
        return (
          <TextField
            fullWidth
            label={field.name}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            required={field.required}
          />
        );

      case 'textarea':
        return (
          <TextField
            fullWidth
            label={field.name}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            multiline
            rows={4}
            required={field.required}
          />
        );

      case 'markdown':
        return (
          <Box>
            <TextField
              fullWidth
              label={field.name}
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              multiline
              rows={6}
              required={field.required}
            />
            {value && (
              <Box sx={{ mt: 2, p: 2, border: '1px solid #ccc', borderRadius: 1 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>
                  Preview:
                </Typography>
                <ReactMarkdown>{value as string}</ReactMarkdown>
              </Box>
            )}
          </Box>
        );

      case 'image':
        return (
          <Box>
            <TextField
              fullWidth
              label={`${field.name} (URL)`}
              value={value}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              required={field.required}
              helperText="Enter image URL"
            />
            {value && (
              <Box sx={{ mt: 2 }}>
                <img
                  src={value as string}
                  alt={field.name}
                  style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain' }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </Box>
            )}
          </Box>
        );

      case 'reference':
        const referenceEntries = field.referenceModel
          ? allEntries.filter(e => e.modelId === field.referenceModel)
          : [];

        return (
          <FormControl fullWidth required={field.required}>
            <InputLabel>{field.name}</InputLabel>
            <Select
              value={value || ''}
              label={field.name}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
            >
              <MenuItem value="">
                <em>None</em>
              </MenuItem>
              {referenceEntries.map((entry) => (
                <MenuItem key={entry.id} value={entry.id}>
                  {Object.values(entry.data)[0] || entry.id}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );

      default:
        return null;
    }
  };

  if (!model) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <Box>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(`/models/${modelId}/entries`)}
        sx={{ mb: 2 }}
      >
        Back to Entries
      </Button>

      <Typography variant="h4" gutterBottom>
        {entryId ? 'Edit Entry' : 'New Entry'} - {model.name}
      </Typography>

      <form onSubmit={handleSubmit}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <FormControlLabel
              control={
                <Switch
                  checked={status === 'published'}
                  onChange={(e) => setStatus(e.target.checked ? 'published' : 'draft')}
                />
              }
              label={status === 'published' ? 'Published' : 'Draft'}
            />
          </CardContent>
        </Card>

        <Grid container spacing={3}>
          {model.fields.map((field) => (
            <Grid item xs={12} key={field.id}>
              <Card>
                <CardContent>{renderField(field)}</CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Saving...' : 'Save Entry'}
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate(`/models/${modelId}/entries`)}
            disabled={loading}
          >
            Cancel
          </Button>
        </Box>
      </form>
    </Box>
  );
}
