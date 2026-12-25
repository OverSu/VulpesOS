// Exercise the real ZIP reader against an offline Marketplace snapshot.
import { DatabaseSync } from 'node:sqlite';
import { readFile, realpath } from 'node:fs/promises';
import { join, relative, isAbsolute, sep } from 'node:path';
import { unpackPackage } from '../services/packages.mjs';

const [site, scope = 'privileged'] = process.argv.slice(2);
if (!site || !['privileged', 'packaged', 'all'].includes(scope)) {
  throw Error('Usage: node tools/audit-marketplace-packages.mjs MARKETPLACE_DIRECTORY [privileged|packaged|all]');
}
const catalogue = await realpath(join(site, '.catalog/Firefox_Marketplace_2018_03_Capture'));
const db = new DatabaseSync(join(site, '.storage/marketplace.sqlite'), {readOnly:true});
const rows = db.prepare("SELECT id, folder, package_file FROM apps WHERE app_type IN ('packaged','privileged') AND (? = 'all' OR app_type = ?) ORDER BY id").all(scope, scope);
db.close();
let accepted = 0;
const rejected = [];
for (const row of rows) {
  try {
    const file = await realpath(join(catalogue, row.folder, row.package_file));
    const local = relative(catalogue, file);
    if (isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) throw Error('INVALID_CATALOGUE_PATH');
    await unpackPackage(await readFile(file), 'https://vulpes-os.org/marketplace/index.php?download=' + row.id);
    accepted++;
  } catch (error) {
    rejected.push({id:row.id, error:error.code || error.message});
  }
}
console.log(JSON.stringify({scope, examined:rows.length, accepted, rejected}, null, 2));
if (rejected.length) process.exitCode = 1;
