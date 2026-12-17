export async function downloadExportFile(url, fallbackName, onToast) {
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let msg = `Xuất tệp thất bại (HTTP ${res.status})`;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.message || parsed?.error) msg = parsed.message || parsed.error;
    } catch (err) {
      console.warn('[MiniDevHub] export error response is not JSON:', err?.message || err);
    }
    onToast?.(msg);
    throw new Error(msg);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(disposition);
  const resolvedName = match ? decodeURIComponent(match[1] || match[2]) : fallbackName;

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = resolvedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
  onToast?.(`Đã xuất tệp: ${resolvedName}`);
}
