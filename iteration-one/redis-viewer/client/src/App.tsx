import { useState, useEffect } from 'react';
import axios from 'axios';
import { Database, Search, Trash2, RefreshCw, Plus, X } from 'lucide-react';

interface RedisKey {
  key: string;
  type: string;
  ttl: number;
}

interface RedisKeyDetail {
  key: string;
  type: string;
  ttl: number;
  value: any;
  size: number;
}

interface Stats {
  keyCount: number;
  expiresCount: number;
  usedMemory: string;
}

function App() {
  const [keys, setKeys] = useState<RedisKey[]>([]);
  const [selectedKey, setSelectedKey] = useState<RedisKeyDetail | null>(null);
  const [searchPattern, setSearchPattern] = useState('*');
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newKey, setNewKey] = useState({ key: '', value: '', type: 'string', ttl: 0 });

  // Check connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      const response = await axios.get('/api/health');
      setConnected(response.data.redis === 'connected');
      if (response.data.redis === 'connected') {
        loadKeys();
        loadStats();
      }
    } catch (err) {
      setError('Cannot connect to Redis server');
      setConnected(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await axios.get('/api/stats');
      setStats(response.data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const loadKeys = async (pattern: string = searchPattern) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/keys', {
        params: { pattern, count: 100 },
      });
      setKeys(response.data.keys);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load keys');
    } finally {
      setLoading(false);
    }
  };

  const loadKeyDetail = async (key: string) => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/key/${encodeURIComponent(key)}`);
      setSelectedKey(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load key detail');
    } finally {
      setLoading(false);
    }
  };

  const deleteKey = async (key: string) => {
    if (!confirm(`Are you sure you want to delete "${key}"?`)) return;

    try {
      await axios.delete(`/api/key/${encodeURIComponent(key)}`);
      loadKeys();
      loadStats();
      if (selectedKey?.key === key) {
        setSelectedKey(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete key');
    }
  };

  const addNewKey = async () => {
    try {
      await axios.post('/api/key', {
        key: newKey.key,
        value: newKey.type === 'string' ? newKey.value : JSON.parse(newKey.value),
        type: newKey.type,
        ttl: newKey.ttl || undefined,
      });
      setShowAddModal(false);
      setNewKey({ key: '', value: '', type: 'string', ttl: 0 });
      loadKeys();
      loadStats();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add key');
    }
  };

  const formatValue = (value: any, type: string): string => {
    if (type === 'string') {
      return String(value);
    }
    return JSON.stringify(value, null, 2);
  };

  const getTTLDisplay = (ttl: number): string => {
    if (ttl === -1) return 'No expiration';
    if (ttl === -2) return 'Expired';
    const days = Math.floor(ttl / 86400);
    const hours = Math.floor((ttl % 86400) / 3600);
    const minutes = Math.floor((ttl % 3600) / 60);
    const seconds = ttl % 60;

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  if (!connected) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="card w-96 bg-base-100 shadow-xl">
          <div className="card-body items-center text-center">
            <Database className="h-16 w-16 text-error mb-4" />
            <h2 className="card-title">Cannot Connect to Redis</h2>
            <p className="text-base-content/70">{error || 'Make sure Redis is running and accessible'}</p>
            <div className="card-actions">
              <button className="btn btn-primary" onClick={checkConnection}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry Connection
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <div className="navbar bg-base-100 shadow-lg">
        <div className="flex-1">
          <Database className="h-6 w-6 ml-4 mr-2 text-primary" />
          <span className="text-xl font-bold">Redis Viewer</span>
        </div>
        <div className="flex-none gap-2 mr-4">
          {stats && (
            <div className="stats shadow">
              <div className="stat py-2 px-4">
                <div className="stat-title text-xs">Keys</div>
                <div className="stat-value text-lg">{stats.keyCount}</div>
              </div>
              <div className="stat py-2 px-4">
                <div className="stat-title text-xs">Memory</div>
                <div className="stat-value text-lg">{stats.usedMemory}</div>
              </div>
            </div>
          )}
          <button className="btn btn-circle btn-ghost" onClick={() => { loadKeys(); loadStats(); }}>
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="container mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Keys List */}
          <div className="lg:col-span-1">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body p-4">
                <div className="flex items-center gap-2 mb-4">
                  <div className="form-control flex-1">
                    <div className="input-group">
                      <input
                        type="text"
                        placeholder="Search pattern (e.g., user:*)"
                        className="input input-bordered input-sm w-full"
                        value={searchPattern}
                        onChange={(e) => setSearchPattern(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadKeys()}
                      />
                      <button className="btn btn-square btn-sm" onClick={() => loadKeys()}>
                        <Search className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <button className="btn btn-sm btn-primary" onClick={() => setShowAddModal(true)}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="divider my-0"></div>

                {error && (
                  <div className="alert alert-error mb-4">
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                <div className="overflow-y-auto" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                  {loading && keys.length === 0 ? (
                    <div className="flex justify-center p-8">
                      <span className="loading loading-spinner loading-lg"></span>
                    </div>
                  ) : keys.length === 0 ? (
                    <div className="text-center p-8 text-base-content/50">
                      <Database className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p>No keys found</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {keys.map((item) => (
                        <div
                          key={item.key}
                          className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                            selectedKey?.key === item.key
                              ? 'bg-primary text-primary-content'
                              : 'hover:bg-base-200'
                          }`}
                          onClick={() => loadKeyDetail(item.key)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="font-mono text-sm truncate">{item.key}</div>
                            <div className="flex gap-2 mt-1">
                              <span className="badge badge-sm">{item.type}</span>
                              <span className="badge badge-sm badge-ghost">{getTTLDisplay(item.ttl)}</span>
                            </div>
                          </div>
                          <button
                            className="btn btn-ghost btn-xs btn-circle ml-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteKey(item.key);
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Key Detail */}
          <div className="lg:col-span-2">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                {selectedKey ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="card-title font-mono">{selectedKey.key}</h2>
                      <button
                        className="btn btn-sm btn-error"
                        onClick={() => deleteKey(selectedKey.key)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="stat bg-base-200 rounded-lg p-3">
                        <div className="stat-title text-xs">Type</div>
                        <div className="stat-value text-lg">{selectedKey.type}</div>
                      </div>
                      <div className="stat bg-base-200 rounded-lg p-3">
                        <div className="stat-title text-xs">TTL</div>
                        <div className="stat-value text-lg">{getTTLDisplay(selectedKey.ttl)}</div>
                      </div>
                      <div className="stat bg-base-200 rounded-lg p-3">
                        <div className="stat-title text-xs">Size</div>
                        <div className="stat-value text-lg">{selectedKey.size}B</div>
                      </div>
                    </div>

                    <div className="divider">Value</div>

                    <div className="mockup-code bg-base-300">
                      <pre className="px-4 overflow-x-auto">
                        <code>{formatValue(selectedKey.value, selectedKey.type)}</code>
                      </pre>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-96 text-base-content/50">
                    <Database className="h-16 w-16 mb-4 opacity-50" />
                    <p>Select a key to view details</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Key Modal */}
      {showAddModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Add New Key</h3>
              <button className="btn btn-sm btn-circle btn-ghost" onClick={() => setShowAddModal(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="form-control w-full mb-4">
              <label className="label">
                <span className="label-text">Key</span>
              </label>
              <input
                type="text"
                placeholder="my:key:name"
                className="input input-bordered w-full"
                value={newKey.key}
                onChange={(e) => setNewKey({ ...newKey, key: e.target.value })}
              />
            </div>

            <div className="form-control w-full mb-4">
              <label className="label">
                <span className="label-text">Type</span>
              </label>
              <select
                className="select select-bordered"
                value={newKey.type}
                onChange={(e) => setNewKey({ ...newKey, type: e.target.value })}
              >
                <option value="string">String</option>
                <option value="hash">Hash (JSON object)</option>
              </select>
            </div>

            <div className="form-control w-full mb-4">
              <label className="label">
                <span className="label-text">Value</span>
              </label>
              <textarea
                className="textarea textarea-bordered h-24"
                placeholder={newKey.type === 'string' ? 'Enter value...' : '{"field": "value"}'}
                value={newKey.value}
                onChange={(e) => setNewKey({ ...newKey, value: e.target.value })}
              ></textarea>
            </div>

            <div className="form-control w-full mb-4">
              <label className="label">
                <span className="label-text">TTL (seconds, 0 = no expiration)</span>
              </label>
              <input
                type="number"
                placeholder="0"
                className="input input-bordered w-full"
                value={newKey.ttl}
                onChange={(e) => setNewKey({ ...newKey, ttl: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div className="modal-action">
              <button className="btn" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addNewKey}>Add Key</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
