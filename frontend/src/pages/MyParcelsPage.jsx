import { useEffect, useState } from 'react';
import { apiRequest } from '../api/apiClient';
import ParcelCard from '../components/ParcelCard';

const STATUS_FILTERS = [
  'All',
  'Booked',
  'PickedUp',
  'InTransit',
  'OutForDelivery',
  'Delivered',
  'Cancelled',
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancellingTrackingId, setCancellingTrackingId] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/parcels/my');
        if (!ignore) {
          setParcels(data.parcels || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to load your parcels.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      ignore = true;
    };
  }, []);

  /**
   * Cancels a parcel by trackingId and updates local state in place
   * without re-fetching all parcels.
   */
  const handleCancelParcel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setError('');
    setCancellingTrackingId(trackingId);

    try {
      const data = await apiRequest(`/parcels/${target._id}/cancel`, {
        method: 'PATCH',
      });

      setParcels((prev) =>
        prev.map((item) =>
          item.trackingId === trackingId ? data.parcel : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not cancel parcel.');
    } finally {
      setCancellingTrackingId('');
    }
  };

  // Client-side status filtering without another API request
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  return (
    <div>
      <div className="page-header">
        <h1>My Parcels</h1>
        <p>Track your shipments or cancel a parcel before pickup.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="filter-bar">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card">Loading your parcels...</div>
      ) : filteredParcels.length === 0 ? (
        <div className="card">
          No parcels found{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.
        </div>
      ) : (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              parcel={parcel}
              onCancel={handleCancelParcel}
              cancelling={cancellingTrackingId === parcel.trackingId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
