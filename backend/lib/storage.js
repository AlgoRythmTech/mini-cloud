const Minio = require('minio');

const client = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: (process.env.MINIO_USE_SSL === 'true'),
  accessKey: process.env.MINIO_ACCESS_KEY || process.env.MINIO_ROOT_USER || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || process.env.MINIO_ROOT_PASSWORD || 'minioadmin'
});

async function listBuckets(){
  return client.listBuckets();
}

async function createBucket(name){
  const exists = await client.bucketExists(name).catch(()=>false);
  if (exists) return { ok: false, reason: 'exists' };
  await client.makeBucket(name);
  return { ok: true };
}

module.exports = { listBuckets, createBucket, client };
