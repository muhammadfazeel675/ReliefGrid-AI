import { api } from './api';

/** Downloads a CSV from the API under the given file name. */
export async function downloadCsv(path, params, filename) {
  const res = await api.download(path, params);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
