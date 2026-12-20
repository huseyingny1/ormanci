// GLB → tek dosyalık glTF JSON (veri gömülü). Artifact .glb sunmadığı için.
import fs from 'node:fs';
for (const f of fs.readdirSync('assets/models').filter(f => f.endsWith('.glb'))) {
  const b = fs.readFileSync('assets/models/' + f);
  const jsonLen = b.readUInt32LE(12);
  const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString());
  const binStart = 20 + jsonLen;
  if (binStart < b.length) {
    const binLen = b.readUInt32LE(binStart);
    const bin = b.subarray(binStart + 8, binStart + 8 + binLen);
    json.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  }
  fs.writeFileSync('assets/models/' + f.replace(/\.glb$/, '.json'), JSON.stringify(json));
}
