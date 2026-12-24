import axios from 'axios';

const client = axios.create({ timeout: 10000 });

function readInteger(value) {
  return value?.integerValue == null ? null : Number(value.integerValue);
}

function readModel(document) {
  const fields = document.fields ?? {};
  const ruleFields = fields.defaultMaintenanceRules?.mapValue?.fields ?? {};
  const defaultMaintenanceRules = Object.fromEntries(Object.entries(ruleFields).map(([type, rule]) => {
    const values = rule.mapValue?.fields ?? {};
    return [type, { intervalKm: readInteger(values.intervalKm), intervalMonths: readInteger(values.intervalMonths) }];
  }));
  return {
    id: document.name.split('/').pop(),
    label: fields.label?.stringValue ?? '',
    isDemonstration: fields.isDemonstration?.booleanValue === true,
    defaultMaintenanceRules,
  };
}

export async function listCarModels({ projectId, emulatorHost, user, signal }) {
  const host = emulatorHost ? `http://${emulatorHost}:8080` : 'https://firestore.googleapis.com';
  const url = `${host}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/carModels`;
  const token = await user.getIdToken();
  const models = [];
  let pageToken;

  // Le jeton utilisateur soumet la requête REST aux mêmes règles que le SDK.
  do {
    const { data } = await client.get(url, {
      headers: { Authorization: `Bearer ${token}` },
      params: { pageSize: 25, pageToken },
      signal,
    });
    models.push(...(data.documents ?? []).map(readModel));
    pageToken = data.nextPageToken;
  } while (pageToken);

  return models.filter((model) => model.label).sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}
