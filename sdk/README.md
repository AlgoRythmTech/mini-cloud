AlgoRythm Cloud SDK
====================

Quick use (browser):

```html
<script type="module">
import createClient from '/sdk/index.mjs'
const client = createClient({ baseUrl: 'https://your-front.example.com', apiKey: 'your-admin-key' })
const vms = await client.listVMs()
console.log(vms)
await client.createBucket('team-data')
</script>
```

Notes:
- Keep `apiKey` secret in server-to-server calls. For browser usage, limit abilities of the API key and use session-based auth for users.
- This SDK is intentionally minimal; extend with helpers (deployments, DB provisioning) as needed.
