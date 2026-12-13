import { result } from './client.js';
import { escape as e } from './shared.js';

const bucket = 'visa-case-files';
const maxBytes = 6 * 1024 * 1024;
const extensions = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
const fileName = key => key.slice(37);
const date = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));
const keyPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}_[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(pdf|jpg|png)$/;
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const objectKey = (caseId, name) => {
  if (!idPattern.test(caseId) || !keyPattern.test(name)) throw new Error('Invalid case file reference.');
  return caseId + '/' + name;
};

export async function loadCaseFiles(db, caseId) {
  const files = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.storage.from(bucket).list(caseId, {
      limit: 100, offset, sortBy: { column: 'name', order: 'asc' },
    });
    if (error && (error.statusCode === '404' || error.error === 'Bucket not found')) return null;
    if (error) throw new Error(error.message);
    files.push(...data.filter(item => item.id && keyPattern.test(item.name)));
    if (data.length < 100) break;
  }
  return files.sort((a,b) => b.created_at.localeCompare(a.created_at));
}

export function caseFiles(files, form, caseId, owner) {
  if (!files) return '<h3>Private case files</h3><p role="alert">Private storage could not be loaded. Refresh before uploading files.</p>';
  return '<h3>Private case files</h3><p>Use a short document label. Keep passport numbers and other personal identifiers out of file labels. Accepted files are PDF, JPG and PNG, up to 6 MB.</p>' +
    form('file-upload', caseId, '<label class="field">Document label<input name="title" maxlength="90" required></label>' +
      '<label class="field">Document file<input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required></label>', 'Upload private file') +
    (owner && files.length ? '<p>Oldest upload was on ' + e(date(files.at(-1).created_at)) +
      '. Review each file against the agreed retention period before deleting it.</p>' : '') +
    (files.length ? '<ul class="crm-list">' + files.map(file => '<li><strong>' + e(fileName(file.name)) + '</strong> · ' +
      e(date(file.created_at)) + '<div class="row"><button type="button" data-case-file="' + e(file.name) +
      '" data-case-id="' + e(caseId) + '">Download</button>' + (owner ? form('file-delete', caseId,
        '<input type="hidden" name="name" value="' + e(file.name) + '"><label><input type="checkbox" name="confirm" required> Confirm permanent deletion</label>',
        'Delete file') : '') + '</div><p role="status" class="status"></p></li>').join('') + '</ul>' : '<p>No files uploaded.</p>');
}

export async function uploadCaseFile(db, data) {
  const file = data.get('file');
  const extension = extensions[file?.type];
  if (!extension || !file.size || file.size > maxBytes) throw new Error('Choose a PDF, JPG or PNG up to 6 MB.');
  const title = data.get('title').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90) || 'document';
  const path = objectKey(data.get('case'), crypto.randomUUID() + '_' + title + '.' + extension);
  return result(db.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type, cacheControl: '0' }));
}

export async function downloadCaseFile(db, button) {
  const path = objectKey(button.dataset.caseId, button.dataset.caseFile);
  const file = await result(db.storage.from(bucket).download(path));
  const link = document.createElement('a');
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = fileName(button.dataset.caseFile);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function deleteCaseFile(db, data) {
  if (!data.has('confirm')) throw new Error('Confirm permanent deletion first.');
  return result(db.storage.from(bucket).remove([objectKey(data.get('case'), data.get('name'))]));
}
