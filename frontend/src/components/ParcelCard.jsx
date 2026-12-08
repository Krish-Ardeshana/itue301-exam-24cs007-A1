/**
 * Reusable ParcelCard component displaying parcel info, status badge,
 * Express tag, and a conditional Cancel button for Booked parcels.
 */
export default function ParcelCard({ parcel, onCancel, cancelling }) {
  const canCancel = parcel.status === 'Booked' && typeof onCancel === 'function';
  const hubLabel = parcel.originHubId
    ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
    : 'N/A';

  return (
    <div className="card parcel-card">
      <div>
        <div className="parcel-card-top">
          <span className="tracking-id">{parcel.trackingId}</span>
          <div className="badge-group">
            {parcel.isExpress && <span className="badge badge-express">Express</span>}
            <span className={`badge status-${parcel.status}`}>{parcel.status}</span>
          </div>
        </div>

        <div className="parcel-details" style={{ marginTop: '0.75rem' }}>
          <div>
            <span className="label">Recipient: </span>
            {parcel.recipientName}
          </div>
          <div>
            <span className="label">Destination: </span>
            {parcel.recipientAddress} - {parcel.destinationPincode}
          </div>
          <div>
            <span className="label">Origin Hub: </span>
            {hubLabel}
          </div>
          <div>
            <span className="label">Weight: </span>
            {parcel.weightKg} kg
          </div>
          <div>
            <span className="label">Charge: </span>
            <strong>₹{parcel.charge}</strong>
          </div>
          <div>
            <span className="label">Booked On: </span>
            {new Date(parcel.createdAt).toLocaleString()}
          </div>
        </div>
      </div>

      {canCancel && (
        <button
          type="button"
          className="btn btn-danger"
          disabled={cancelling}
          onClick={() => onCancel(parcel.trackingId)}
        >
          {cancelling ? 'Cancelling...' : 'Cancel Parcel'}
        </button>
      )}
    </div>
  );
}
