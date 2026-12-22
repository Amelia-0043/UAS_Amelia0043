export default function FlashMessage({ pesan, tipe = 'success' }) {
  if (!pesan) return null;
  const tipeValid = ['success', 'danger', 'warning', 'info'].includes(tipe) ? tipe : 'info';
  return (
    <div className={`alert alert-${tipeValid} alert-dismissible fade show admin-alert`} role="alert">
      {pesan}
      <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Tutup notifikasi"></button>
    </div>
  );
}
