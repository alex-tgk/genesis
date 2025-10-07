import { Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import Layout from './components/Layout';
import ModelsPage from './pages/ModelsPage';
import ModelFormPage from './pages/ModelFormPage';
import EntriesPage from './pages/EntriesPage';
import EntryFormPage from './pages/EntryFormPage';

function App() {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/models" replace />} />
          <Route path="/models" element={<ModelsPage />} />
          <Route path="/models/new" element={<ModelFormPage />} />
          <Route path="/models/:id/edit" element={<ModelFormPage />} />
          <Route path="/models/:modelId/entries" element={<EntriesPage />} />
          <Route path="/models/:modelId/entries/new" element={<EntryFormPage />} />
          <Route path="/models/:modelId/entries/:entryId/edit" element={<EntryFormPage />} />
        </Routes>
      </Layout>
    </Box>
  );
}

export default App;
