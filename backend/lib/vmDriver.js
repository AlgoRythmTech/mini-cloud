const { execFile } = require('child_process');
const fs = require('fs');
const net = require('net');

function execVBox(args) {
  return new Promise((resolve, reject) => {
    let cmd = process.env.VBOXMANAGE_PATH || 'VBoxManage';
    // on Windows try the common install location if the plain command isn't available
    if (process.platform === 'win32'){
      const common = 'C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe';
      if (fs.existsSync(common)) cmd = common;
    }
    execFile(cmd, args, { windowsHide: true }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve(stdout.trim());
    });
  });
}

function isPortFree(port){
  return new Promise(resolve => {
    const srv = net.createServer().once('error', ()=>{ resolve(false) }).once('listening', ()=>{ srv.close(()=>resolve(true)) }).listen(port, '0.0.0.0');
  });
}

async function findFreePort(start=2200, end=2299){
  for(let p=start;p<=end;p++){
    // eslint-disable-next-line no-await-in-loop
    if (await isPortFree(p)) return p;
  }
  throw new Error('no free host ports available in range');
}

async function listVMs() {
  const out = await execVBox(['list', 'vms']);
  const lines = out.split(/\r?\n/).filter(Boolean);
  return lines.map(line => {
    const m = line.match(/^"(.+)"\s+\{([0-9a-fA-F-]+)\}/);
    if (!m) return { raw: line };
    return { name: m[1], uuid: m[2] };
  });
}

async function startVM(name) {
  await execVBox(['startvm', name, '--type', 'headless']);
}

async function stopVM(name) {
  try {
    await execVBox(['controlvm', name, 'acpipowerbutton']);
  } catch (e) {
    await execVBox(['controlvm', name, 'poweroff']);
  }
}

async function createVM(name, baseName, opts = {}) {
  // Clone an existing base VM. Register and ensure NIC1 is NAT.
  await execVBox(['clonevm', baseName, '--name', name, '--register', '--mode', 'machine']);

  // ensure NIC1 is NAT
  try{ await execVBox(['modifyvm', name, '--nic1', 'nat']); } catch(e){}

  // determine guest port (22 for ssh, 3389 for rdp) or override
  const guestPort = opts.guestPort || (opts.protocol === 'rdp' ? 3389 : 22);

  // allocate a free host port and add NAT forwarding
  const hostPort = opts.hostPort || await findFreePort();
  const ruleName = `fwd-${name}-${hostPort}`;
  await execVBox(['modifyvm', name, '--natpf1', `${ruleName},tcp,,${hostPort},,${guestPort}`]);

  return { name, hostPort, guestPort };
}

module.exports = { listVMs, startVM, stopVM, createVM };

async function getVMInfo(name){
  // returns { name, uuid, hostPortMappings: [{name, proto, hostPort, guestPort}] }
  const out = await execVBox(['showvminfo', name, '--machinereadable']);
  const info = { name, raw: out, hostPortMappings: [] };
  const lines = out.split(/\r?\n/);
  for(const line of lines){
    // look for entries like: "Forwarding(0)\"=\"fwd-name,tcp,,2222,,22\""
    if (!line.startsWith('Forwarding(')) continue;
    const m = line.match(/Forwarding\(\d+\)="([^"]+)"/);
    if (!m) continue;
    const parts = m[1].split(',');
    // parts: [ruleName, proto, , hostPort, , guestPort]
    const ruleName = parts[0];
    const proto = parts[1];
    const hostPort = parts[3];
    const guestPort = parts[5];
    info.hostPortMappings.push({ name: ruleName, proto, hostPort: Number(hostPort), guestPort: Number(guestPort) });
  }
  return info;
}

// expose getVMInfo as well
module.exports.getVMInfo = getVMInfo;
