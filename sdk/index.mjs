// Minimal browser SDK for AlgoRythm Cloud
export default function createClient({ baseUrl = '/', apiKey } = {}){
  const headers = apiKey ? { 'x-api-key': apiKey } : {};

  async function request(path, opts = {}){
    const res = await fetch(new URL(path, baseUrl), Object.assign({
      headers: Object.assign({'Content-Type':'application/json'}, headers),
      credentials: 'include'
    }, opts));
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  return {
    listVMs: ()=>request('/api/v1/vms'),
    createVM: (body)=>request('/api/v1/vms/create', { method: 'POST', body: JSON.stringify(body) }),
    listBuckets: ()=>request('/api/v1/storage/buckets'),
    createBucket: (name)=>request('/api/v1/storage/buckets', { method: 'POST', body: JSON.stringify({ name }) }),
    openVM: (name)=>request(`/api/v1/vms/${encodeURIComponent(name)}/open`)
  }
}
