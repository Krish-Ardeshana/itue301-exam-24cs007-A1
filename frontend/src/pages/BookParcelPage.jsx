import { useEffect, useState } from 'react';
import { apiRequest } from '../api/apiClient';

/**
 * Calculates live parcel charge:
 * ₹50 + ₹20 * weightKg, multiplied by 1.5 for express, rounded to nearest rupee.
 */
function calculateParcelCharge(weightKg, isExpress) {
  const weight = Number(weightKg);
  if (Number.isNaN(weight) || weight <= 0) return 0;
  const base = 50 + 20 * weight;
  return Math.round(isExpress ? base * 1.5 : base);
}

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [destinationPincode, setDestinationPincode] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [isExpress, setIsExpress] = useState(false);

  const [loadingHubs, setLoadingHubs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadHubs() {
      try {
        const data = await apiRequest('/hubs');
        if (!ignore) {
          setHubs(data.hubs || []);
          const firstOperational = (data.hubs || []).find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (!ignore) setError(err.message || 'Failed to load hubs.');
      } finally {
        if (!ignore) setLoadingHubs(false);
      }
    }
    loadHubs();
    return () => {
      ignore = true;
    };
  }, []);

  const liveCharge = calculateParcelCharge(weightKg, isExpress);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/parcels', {
        method: 'POST',
        body: JSON.stringify({
          originHubId,
          recipientName,
          recipientAddress,
          destinationPincode,
          weightKg: Number(weightKg),
          isExpress,
        }),
      });

      setBookedTrackingId(data.parcel.trackingId);
      setRecipientName('');
      setRecipientAddress('');
      setDestinationPincode('');
      setWeightKg('1');
      setIsExpress(false);
    } catch (err) {
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p>Fill in shipment details below. Charges update live as you type.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {bookedTrackingId && (
        <div className="alert alert-success">
          Parcel booked successfully! Your Tracking ID is:{' '}
          <strong style={{ fontFamily: 'monospace' }}>{bookedTrackingId}</strong>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label htmlFor="originHub">Origin Hub</label>
            <select
              id="originHub"
              className="form-control"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={loadingHubs}
              required
            >
              <option value="">-- Select Origin Hub --</option>
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {!hub.isOperational ? ' [Non-Operational]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="recipientName">Recipient Name</label>
            <input
              id="recipientName"
              type="text"
              className="form-control"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Aarav Patel"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="recipientAddress">Recipient Address</label>
            <textarea
              id="recipientAddress"
              className="form-control"
              rows="2"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="42 MG Road, Navrangpura, Ahmedabad"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="destinationPincode">Destination Pincode (6 digits)</label>
            <input
              id="destinationPincode"
              type="text"
              className="form-control"
              value={destinationPincode}
              onChange={(e) => setDestinationPincode(e.target.value)}
              placeholder="380009"
              pattern="\d{6}"
              maxLength={6}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">Parcel Weight (kg, 0.1 – 30)</label>
            <input
              id="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              className="form-control"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={isExpress}
              onChange={(e) => setIsExpress(e.target.checked)}
            />
            Express Delivery (1.5× charge)
          </label>

          <div className="charge-box">
            <div>
              <strong>Estimated Charge</strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Formula: ₹50 + ₹20 × weight {isExpress ? '× 1.5 (Express)' : ''}
              </div>
            </div>
            <div className="charge-amount">₹{liveCharge}</div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
          </button>
        </form>
      </div>
    </div>
  );
}
