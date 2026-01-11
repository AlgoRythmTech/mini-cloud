require('dotenv').config();
const express = require('express');
const bodyParser = require('express').json;
const axios = require('axios');
const { exec } = require('child_process');
const vm = require('./lib/vmDriver');
const guac = require('./lib/guac');
const storage = require('./lib/storage');
const rateLimit = require('express-rate-limit');

// Simple API key auth for management endpoints. Set ADMIN_API_KEY in .env to enable.
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

const app = express();
app.use(bodyParser());

// Simple API key auth for management endpoints. Set ADMIN_API_KEY in .env to enable.
app.use((req, res, next) => {
  if (req.path === '/api/health') return next();
  if (!req.path.startsWith('/api/')) return next();
  if (!ADMIN_API_KEY) return next();
  const key = req.headers['x-api-key'] || req.query.api_key;
  if (key !== ADMIN_API_KEY) return res.status(401).json({ error: 'missing or invalid api key' });
  next();
});

// basic rate limiting for API abuse protection
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 600 }));

// Storage endpoints (MinIO)
app.get('/api/v1/storage/buckets', async (req, res) => {
  try {
    const buckets = await storage.listBuckets();
    res.json(buckets);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/v1/storage/buckets', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  try {
    const r = await storage.createBucket(name);
    res.json(r);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// List objects in a bucket
app.get('/api/v1/storage/:bucket/objects', async (req, res) => {
  const bucket = req.params.bucket;
  if (!bucket) return res.status(400).json({ error: 'bucket required' });
  try {
    const objects = [];
    const stream = storage.client.listObjectsV2(bucket, '', true);
    stream.on('data', obj => objects.push(obj));
    stream.on('error', err => res.status(500).json({ error: err.message }));
    stream.on('end', () => res.json(objects));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Return a presigned PUT URL for direct upload to MinIO
app.get('/api/v1/storage/:bucket/presign-upload', async (req, res) => {
  const bucket = req.params.bucket;
  const object = req.query.object;
  if (!bucket || !object) return res.status(400).json({ error: 'bucket and object required' });
  try {
    // expiry in seconds (1 hour)
    const expiry = 60 * 60;
    storage.client.presignedPutObject(bucket, object, expiry, (err, url) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ url });
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3001;

// Basic health
app.get('/api/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// VMs: list/start/stop/create/delete
app.get('/api/v1/vms', async (req, res) => {
  try {
    const list = await vm.listVMs();
    // enrich with info (non-blocking per-item errors handled)
    const enriched = await Promise.all(list.map(async item => {
      try{
        const info = await vm.getVMInfo(item.name);
        // expose a concise shape for frontend
        return { name: item.name, uuid: item.uuid, hostPort: info.hostPortMappings?.[0]?.hostPort, state: info.raw?.includes('VMState="running"')? 'running' : undefined };
      }catch(e){ return item }
    }));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/vms/:name', async (req, res) => {
  try {
    const name = req.params.name;
    const info = await vm.getVMInfo(name);

    // Build a Guacamole quick link info (not full single-click session)
    const publicHost = process.env.PUBLIC_HOST || 'host.docker.internal';
    const guacBase = process.env.GUAC_URL || 'http://localhost:8080/guacamole';

    // include a human-friendly guacamole link target (the user still uses Guacamole UI)
    const guacInfo = { guacBase, connectionName: name };

    res.json({ info, guacInfo, publicHost });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Return quick-open info for a VM so frontend can navigate to Guacamole
app.get('/api/v1/vms/:name/open', async (req, res) => {
  try {
    const name = req.params.name;
    const info = await vm.getVMInfo(name);

    const publicHost = process.env.PUBLIC_HOST || 'host.docker.internal';
    const guacBase = process.env.GUAC_URL || 'http://localhost:8080/guacamole';

    // pick first hostPort mapping if available
    const first = info.hostPortMappings && info.hostPortMappings[0];
    const hostPort = first ? first.hostPort : undefined;

    // Response contains the Guacamole base URL and connection name + host:port mapping.
    // Frontend will open Guacamole UI; the user can select the connection created earlier.
    res.json({ guacBase, connectionName: name, publicHost, hostPort });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Simple deployments store (in-memory). Deploys use Docker CLI on host.
const DEPLOYMENTS = {};
const DEPLOY_PORT_START = 30050;
let nextDeployPort = DEPLOY_PORT_START;

// List deployments
app.get('/api/v1/deployments', (req, res) => {
  res.json(Object.values(DEPLOYMENTS));
});

// Create a deployment: pulls image and runs a container on host mapping hostPort->containerPort
app.post('/api/v1/deployments', async (req, res) => {
  const { name, image, containerPort } = req.body || {};
  if (!name || !image) return res.status(400).json({ error: 'name and image required' });
  try {
    const hostPort = nextDeployPort++;
    // docker pull
    await new Promise((resolve, reject) => {
      exec(`docker pull ${image}`, (err, stdout, stderr) => err ? reject(new Error(stderr||err.message)) : resolve(stdout));
    });
    // docker run -d --name name -p hostPort:containerPort image
    const runCmd = `docker run -d --name ${name} -p ${hostPort}:${containerPort||80} ${image}`;
    const containerId = await new Promise((resolve, reject) => {
      exec(runCmd, (err, stdout, stderr) => err ? reject(new Error(stderr||err.message)) : resolve(String(stdout).trim()));
    });
    const entry = { name, image, containerPort: containerPort||80, hostPort, containerId };
    DEPLOYMENTS[name] = entry;
    res.json(entry);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete deployment
app.delete('/api/v1/deployments/:name', async (req, res) => {
  const name = req.params.name;
  const item = DEPLOYMENTS[name];
  if (!item) return res.status(404).json({ error: 'not found' });
  try {
    await new Promise((resolve, reject) => {
      exec(`docker rm -f ${item.containerId}`, (err, stdout, stderr) => err ? reject(new Error(stderr||err.message)) : resolve(stdout));
    });
    delete DEPLOYMENTS[name];
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// HuggingFace inference proxy
app.post('/api/v1/hf', async (req, res) => {
  const hfKey = process.env.HF_API_KEY;
  const { model, inputs } = req.body || {};
  if (!hfKey) return res.status(501).json({ error: 'HuggingFace API key not configured' });
  if (!model) return res.status(400).json({ error: 'model is required' });
  try {
    const resp = await axios.post(`https://api-inference.huggingface.co/models/${model}`, inputs, {
      headers: { Authorization: `Bearer ${hfKey}` }
    });
    res.json(resp.data);
  } catch (err) { res.status(500).json({ error: err.message, data: err.response?.data }); }
});

app.post('/api/v1/vms/:name/start', async (req, res) => {
  try {
    await vm.startVM(req.params.name);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/vms/:name/stop', async (req, res) => {
  try {
    await vm.stopVM(req.params.name);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/vms/create', async (req, res) => {
  const { name, base, guacProtocol, guacHost, guacPort, guacUser, guacPass } = req.body;
  if (!name || !base) return res.status(400).json({ error: 'name and base required' });
  try {
    // Choose guest port based on protocol if provided
    const guestPort = guacPort ? Number(guacPort) : (guacProtocol === 'rdp' ? 3389 : 22);
    const created = await vm.createVM(name, base, { guestPort, protocol: guacProtocol });

    // Optionally register connection in Guacamole if parameters present
    if (guacProtocol) {
      // prefer explicit guacHost, otherwise PUBLIC_HOST env or host.docker.internal
      const hostToRegister = guacHost || process.env.PUBLIC_HOST || 'host.docker.internal';
      const params = { hostname: hostToRegister };
      if (created.hostPort) params.port = String(created.hostPort);
      if (guacUser) params.username = guacUser;
      if (guacPass) params.password = guacPass;
      await guac.createConnection(name, guacProtocol, params);
    }

    res.json({ ok: true, created });
  } catch (err) {
    res.status(500).json({ error: err.message, stack: err.stack });
  }
});

// Proxy OpenAI requests server-side. Must set OPENAI_API_KEY in server env.
app.post('/api/v1/ai', async (req, res) => {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(501).json({ error: 'OpenAI key not configured on server' });
  try {
    const resp = await axios.post('https://api.openai.com/v1/chat/completions', req.body, {
      headers: { Authorization: `Bearer ${key}` }
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.toString(), data: err.response?.data });
  }
});

app.listen(PORT, () => console.log(`AlgoRythm backend listening on ${PORT}`));

// Runtime config (in-memory) - can be updated while server runs. Protected by ADMIN_API_KEY.
const RUNTIME_CONFIG = {
  PUBLIC_HOST: process.env.PUBLIC_HOST || '',
  ADMIN_API_KEY: process.env.ADMIN_API_KEY || ''
};

app.get('/api/v1/config', (req, res) => {
  // do not return admin key unless caller presented correct key
  const key = req.headers['x-api-key'] || req.query.api_key;
  const out = { PUBLIC_HOST: RUNTIME_CONFIG.PUBLIC_HOST };
  if (key && key === RUNTIME_CONFIG.ADMIN_API_KEY) out.ADMIN_API_KEY = RUNTIME_CONFIG.ADMIN_API_KEY;
  res.json(out);
});

app.post('/api/v1/config', (req, res) => {
  const key = req.headers['x-api-key'] || req.query.api_key;
  if (!key || key !== RUNTIME_CONFIG.ADMIN_API_KEY) return res.status(401).json({ error: 'unauthorized' });
  const { PUBLIC_HOST, ADMIN_API_KEY } = req.body || {};
  if (typeof PUBLIC_HOST === 'string') RUNTIME_CONFIG.PUBLIC_HOST = PUBLIC_HOST;
  if (typeof ADMIN_API_KEY === 'string' && ADMIN_API_KEY.length>0) {
    RUNTIME_CONFIG.ADMIN_API_KEY = ADMIN_API_KEY;
    // update process.env for current runtime
    process.env.ADMIN_API_KEY = ADMIN_API_KEY;
  }
  res.json({ ok: true, config: { PUBLIC_HOST: RUNTIME_CONFIG.PUBLIC_HOST } });
});

// Registry catalog proxy (if local registry running on port 5000)
app.get('/api/v1/registry/catalog', async (req, res) => {
  try {
    const resp = await axios.get('http://localhost:5000/v2/_catalog');
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
