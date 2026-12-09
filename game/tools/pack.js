// pack: albedo.rgb + height.a ; normal.rg + rough.b + ao.a
const sharp = require(process.argv[2] + '/node_modules/sharp'); const [, , , dir, out, size] = process.argv; const S = +size;
(async () => {
  const raw = async (f, ch) => (await sharp(dir + '/' + f).resize(S, S).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  const D = await raw('Diffuse.jpg'), H = await raw('Displacement.jpg'), N = await raw('nor_gl.jpg'), Rg = await raw('Rough.jpg'), AO = await raw('AO.jpg');
  const a = Buffer.alloc(S * S * 4), b = Buffer.alloc(S * S * 4);
  for (let i = 0; i < S * S; i++) { a[i*4]=D[i*3]; a[i*4+1]=D[i*3+1]; a[i*4+2]=D[i*3+2]; a[i*4+3]=16+Math.round(H[i*3]*0.937);
    b[i*4]=N[i*3]; b[i*4+1]=N[i*3+1]; b[i*4+2]=Rg[i*3]; b[i*4+3]=16+Math.round(AO[i*3]*0.937); }
  await sharp(a, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 80, alphaQuality: 80, exact: true }).toFile(out + '_ch.webp');
  await sharp(b, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 82, alphaQuality: 75, exact: true }).toFile(out + '_nra.webp');
  console.log('packed', out);
})();
