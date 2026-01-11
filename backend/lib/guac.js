const axios = require('axios');

const GUAC_URL = process.env.GUAC_URL || 'http://localhost:8080/guacamole';
const GUAC_USER = process.env.GUAC_USER;
const GUAC_PASS = process.env.GUAC_PASS;

async function getToken() {
  if (!GUAC_USER || !GUAC_PASS) throw new Error('GUAC_USER / GUAC_PASS not configured');
  const url = `${GUAC_URL}/api/tokens`;
  const params = new URLSearchParams();
  params.append('username', GUAC_USER);
  params.append('password', GUAC_PASS);
  const resp = await axios.post(url, params.toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  // resp.data should contain { authToken, dataSource }
  return resp.data;
}

async function createConnection(name, protocol, parameters = {}) {
  const tokenResp = await getToken();
  const token = tokenResp.authToken;
  const dataSource = tokenResp.dataSource || 'mysql';
  const url = `${GUAC_URL}/api/session/data/${dataSource}/connections`;
  const body = { name, protocol, parameters };
  const resp = await axios.post(url, body, { headers: { 'Authorization': `Bearer ${token}` } });
  return resp.data;
}

module.exports = { createConnection };
