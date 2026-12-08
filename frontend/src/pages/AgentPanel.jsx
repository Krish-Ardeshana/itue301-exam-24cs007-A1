import { useEffect, useState } from 'react';
import { apiRequest } from '../api/apiClient';

const DELIVERY_FLOW = ['Booked', 'PickedUp', 'InTransit', 'OutForDelivery', 'Delivered'];

export default function AgentPanel() {
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let ignore = false;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          apiRequest('/hubs'),
          apiRequest('/parcels'),
        ]);
        if (!ignore) {
          setHubs(hubsRes.hubs || []);
          setParcels(parcelsRes.parcels || []);
        }
      } catch (err) {
        if (!ignore) setError(err.message || 'Failed to load agent dashboard.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      ignore = true;
    };
  }, []);

  const handleToggleHub = async (hub) => {
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/hubs/${hub._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isOperational: !hub.isOperational }),
      });
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? data.hub : h)));
      setMessage(`Updated "${data.hub.name}" operational status (cache invalidated).`);
    } catch (err) {
      setError(err.message || 'Failed to update hub.');
    }
  };

  const handleAdvanceStatus = async (parcel, nextStatus) => {
    setError('');
    setMessage('');
    try {
      const data = await apiRequest(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? data.parcel : p)));
      setMessage(`Parcel ${parcel.trackingId} moved to ${nextStatus}.`);
    } catch (err) {
      setError(err.message || 'Failed to update parcel status.');
    }
  };

  const getNextStatus = (currentStatus) => {
    const idx = DELIVERY_FLOW.indexOf(currentStatus);
    if (idx === -1 || idx >= DELIVERY_FLOW.length - 1) return null;
    return DELIVERY_FLOW[idx + 1];
  };

  if (loading) {
    return <div className="card">Loading Agent Panel...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p>Manage hub operational status and advance parcel delivery stages.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Hubs Management</h2>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Hub Name</th>
                <th>City</th>
                <th>Pincode</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {hubs.map((hub) => (
                <tr key={hub._id}>
                  <td>{hub.name}</td>
                  <td>{hub.city}</td>
                  <td>{hub.pincode}</td>
                  <td>
                    <span
                      className={`badge ${
                        hub.isOperational ? 'status-Delivered' : 'status-Cancelled'
                      }`}
                    >
                      {hub.isOperational ? 'Operational' : 'Non-Operational'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => handleToggleHub(hub)}
                    >
                      {hub.isOperational ? 'Disable Hub' : 'Enable Hub'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>
          All Parcels ({parcels.length})
        </h2>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tracking ID</th>
                <th>Customer</th>
                <th>Recipient</th>
                <th>Charge</th>
                <th>Status</th>
                <th>Advance Status</th>
              </tr>
            </thead>
            <tbody>
              {parcels.map((parcel) => {
                const nextStatus = getNextStatus(parcel.status);
                return (
                  <tr key={parcel._id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                      {parcel.trackingId}
                    </td>
                    <td>{parcel.customerId?.name || 'Customer'}</td>
                    <td>
                      {parcel.recipientName} ({parcel.destinationPincode})
                    </td>
                    <td>₹{parcel.charge}</td>
                    <td>
                      <span className={`badge status-${parcel.status}`}>
                        {parcel.status}
                      </span>
                    </td>
                    <td>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleAdvanceStatus(parcel, nextStatus)}
                        >
                          Mark {nextStatus}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                          Final state
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
