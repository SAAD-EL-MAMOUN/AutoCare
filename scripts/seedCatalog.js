import { applicationDefault, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const catalog = [
  ['dacia-logan', 'Dacia Logan'],
  ['dacia-sandero', 'Dacia Sandero'],
  ['hyundai-tucson', 'Hyundai Tucson'],
  ['peugeot-208', 'Peugeot 208'],
  ['renault-clio', 'Renault Clio'],
  ['renault-megane-ii-gt-20t', 'Renault Mégane II GT 2.0T'],
  ['toyota-yaris', 'Toyota Yaris'],
  ['volkswagen-golf', 'Volkswagen Golf'],
];

const demonstrationRules = {
  oilChange: { intervalKm: 10000, intervalMonths: 12 },
  airFilter: { intervalKm: 20000, intervalMonths: 12 },
  brakePads: { intervalKm: 30000, intervalMonths: null },
};

export async function seedCatalog(db) {
  const batch = db.batch();
  for (const [id, label] of catalog) {
    const defaultMaintenanceRules = { ...demonstrationRules };
    if (id === 'renault-megane-ii-gt-20t') {
      defaultMaintenanceRules.timingBelt = { intervalKm: 100000, intervalMonths: 60 };
    }
    batch.set(db.collection('carModels').doc(id), {
      label,
      isDemonstration: true,
      defaultMaintenanceRules,
    });
  }
  await batch.commit();
  return catalog.length;
}

async function main() {
  const args = process.argv.slice(2);
  const emulator = args.length === 1 && args[0] === '--emulator';
  const projectId = emulator ? 'demo-autocare' : args[1];
  if (!emulator && (args.length !== 2 || args[0] !== '--project'
    || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) || projectId.startsWith('demo-')
    || process.env.FIRESTORE_EMULATOR_HOST)) {
    throw new Error('Usage : npm run seed:catalog -- --emulator ou --project ID_DU_PROJET');
  }

  if (emulator) process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
  const app = initializeApp(emulator ? { projectId } : { projectId, credential: applicationDefault() });
  try {
    const count = await seedCatalog(getFirestore(app));
    console.log(`${count} modèles importés dans ${emulator ? 'l’émulateur' : projectId}.`);
  } finally {
    await deleteApp(app);
  }
}

main().catch((error) => {
  console.error(`Import du catalogue impossible. ${error.message}`);
  process.exitCode = 1;
});
