const CHUNK_THRESHOLD_BYTES = 40 * 1024 * 1024; // 40 MB (debajo del límite de 100 MB de Cloudflare)

function sendXhr({ url, method = 'POST', body, headers = {}, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);

    Object.entries(headers).forEach(([k, v]) => {
      if (v !== undefined && v !== null) xhr.setRequestHeader(k, v);
    });

    if (onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) {
          onProgress(e.loaded, e.total);
        }
      };
    }

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new Error(data.message || data.error || `HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error'));
    xhr.send(body);
  });
}

/**
 * Sube un archivo o Blob al Home Server.
 * Si supera 40 MB, lo divide automáticamente en fragmentos para evitar el límite de 100 MB de Cloudflare.
 */
export async function uploadMediaFile({
  apiBase,
  fileOrBlob,
  filename,
  fieldName = 'media',
  endpoint,
  headers = {},
  extraFields = {},
  onUploadProgress,
}) {
  const totalSize = fileOrBlob.size || 0;
  const safeName = filename || fileOrBlob.name || 'media.bin';

  if (totalSize <= CHUNK_THRESHOLD_BYTES) {
    const formData = new FormData();
    formData.append(fieldName, fileOrBlob, safeName);
    Object.entries(extraFields).forEach(([k, v]) => {
      if (v !== undefined && v !== null) formData.append(k, String(v));
    });

    return sendXhr({
      url: `${apiBase}${endpoint}`,
      body: formData,
      headers,
      onProgress: (loaded, total) => {
        onUploadProgress?.(Math.min(100, Math.round((loaded / total) * 100)));
      },
    });
  }

  const initRes = await fetch(`${apiBase}/api/uploads/init`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({
      filename: safeName,
      totalSize,
      mimeType: fileOrBlob.type || 'application/octet-stream',
    }),
  });
  const initData = await initRes.json();
  if (!initRes.ok || !initData.uploadId) {
    throw new Error(initData.message || initData.error || `HTTP ${initRes.status}`);
  }

  const uploadId = initData.uploadId;
  const chunkSize = initData.chunkSize || CHUNK_THRESHOLD_BYTES;
  const totalChunks = Math.ceil(totalSize / chunkSize);

  try {
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(totalSize, start + chunkSize);
      const chunk = fileOrBlob.slice(start, end);

      await sendXhr({
        url: `${apiBase}/api/uploads/chunk/${encodeURIComponent(uploadId)}?index=${i}`,
        body: chunk,
        headers: { 'Content-Type': 'application/octet-stream' },
        onProgress: (loaded) => {
          const uploadedSoFar = start + loaded;
          onUploadProgress?.(Math.min(99, Math.round((uploadedSoFar / totalSize) * 100)));
        },
      });
    }

    onUploadProgress?.(100);

    const startRes = await fetch(`${apiBase}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ uploadId, ...extraFields }),
    });
    const startData = await startRes.json();
    if (!startRes.ok) {
      throw new Error(startData.message || startData.error || `HTTP ${startRes.status}`);
    }
    return startData;
  } catch (err) {
    fetch(`${apiBase}/api/uploads/${encodeURIComponent(uploadId)}`, { method: 'DELETE' }).catch(() => {});
    throw err;
  }
}
