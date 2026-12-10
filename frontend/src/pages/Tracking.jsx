
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Tracking.css";

const statuses = [
  { value: "ordered", label: "Order placed" },
  { value: "dispatched", label: "Dispatched" },
  { value: "in_transit", label: "In transit" },
  { value: "delivered", label: "Delivered" },
];

function Tracking({ user }) {
  const [deliveries, setDeliveries] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [address, setAddress] = useState("");
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [updateForms, setUpdateForms] = useState({});

  const loadTracking = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [deliveryData, paymentData] = await Promise.all([
        apiFetch("/deliveries/"),
        apiFetch("/payments/"),
      ]);

      setDeliveries(Array.isArray(deliveryData) ? deliveryData : []);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
    } catch (err) {
      setError(err.message || "Could not load tracking information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  const paymentsReadyForDelivery = payments.filter((payment) => {
    return !deliveries.some(
      (delivery) => Number(delivery.item) === Number(payment.item)
    );
  });

  async function createDelivery(event) {
    event.preventDefault();

    if (!selectedPayment || !address.trim()) {
      setError("Please enter a delivery address.");
      return;
    }

    setCreating(true);
    setError("");
    setSuccess("");

    try {
      await apiFetch("/deliveries/", {
        method: "POST",
        body: {
          item: selectedPayment.item,
          delivery_address: address.trim(),
        },
      });

      setAddress("");
      setSelectedPayment(null);
      setSuccess("Your delivery tracking record has been created.");
      await loadTracking();
    } catch (err) {
      setError(err.message || "Could not create delivery.");
    } finally {
      setCreating(false);
    }
  }

  function changeUpdateForm(deliveryId, field, value) {
    setUpdateForms((previous) => ({
      ...previous,
      [deliveryId]: {
        ...previous[deliveryId],
        [field]: value,
      },
    }));
  }

  async function updateDelivery(delivery) {
    const form = updateForms[delivery.id] || {};
    const status = form.status || delivery.status;

    setUpdatingId(delivery.id);
    setError("");
    setSuccess("");

    try {
      await apiFetch(`/deliveries/${delivery.id}/`, {
        method: "PATCH",
        body: {
          status,
          current_location:
            form.location ?? delivery.current_location ?? "",
          status_note: form.note ?? delivery.status_note ?? "",
        },
      });

      setSuccess("Delivery progress updated successfully.");
      await loadTracking();
    } catch (err) {
      setError(err.message || "Could not update delivery.");
    } finally {
      setUpdatingId(null);
    }
  }

  function formatDate(date) {
    if (!date) return "Not available";

    return new Date(date).toLocaleString();
  }

  function getStatusLabel(status) {
    return statuses.find((item) => item.value === status)?.label || status;
  }

  if (loading) {
    return (
      <section className="tracking-page">
        <p className="tracking-loading">Loading your deliveries...</p>
      </section>
    );
  }

  return (
    <section className="tracking-page">
      <div className="tracking-hero">
        <div>
          <span className="tracking-eyebrow">REUSEHUB DELIVERY</span>
          <h1>Track your items</h1>
          <p>
            Follow your purchases and stay updated as items make their way
            to their new homes.
          </p>
        </div>
        <div className="tracking-hero-icon">📦</div>
      </div>

      {error && <div className="tracking-alert error">{error}</div>}
      {success && <div className="tracking-alert success">{success}</div>}

      {paymentsReadyForDelivery.length > 0 && (
        <div className="tracking-create-card">
          <div>
            <span className="tracking-eyebrow">NEXT STEP</span>
            <h2>Arrange a delivery</h2>
            <p>
              Create a delivery record for an item you have reserved through
              the payment page.
            </p>
          </div>

          {!selectedPayment ? (
            <div className="tracking-payment-options">
              {paymentsReadyForDelivery.map((payment) => (
                <button
                  type="button"
                  className="tracking-select-payment"
                  key={payment.id}
                  onClick={() => setSelectedPayment(payment)}
                >
                  <span>
                    <strong>{payment.item_name}</strong>
                    <small>
                      KSh {Number(payment.amount).toLocaleString()} ·{" "}
                      {payment.status}
                    </small>
                  </span>
                  <span>Arrange delivery →</span>
                </button>
              ))}
            </div>
          ) : (
            <form className="tracking-delivery-form" onSubmit={createDelivery}>
              <strong>{selectedPayment.item_name}</strong>

              <label htmlFor="delivery-address">Delivery address</label>
              <textarea
                id="delivery-address"
                rows="3"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Enter your delivery location and directions"
                required
              />

              <div className="tracking-form-actions">
                <button
                  type="button"
                  className="tracking-secondary-button"
                  onClick={() => setSelectedPayment(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tracking-primary-button"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create tracking"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="tracking-section-heading">
        <div>
          <span className="tracking-eyebrow">YOUR ACTIVITY</span>
          <h2>Delivery history</h2>
        </div>
        <button
          type="button"
          className="tracking-refresh-button"
          onClick={loadTracking}
        >
          ↻ Refresh
        </button>
      </div>

      {deliveries.length === 0 ? (
        <div className="tracking-empty">
          <div className="tracking-empty-icon">🚚</div>
          <h3>No deliveries to track yet</h3>
          <p>
            Once you have a reserved item and create a delivery record, its
            progress will appear here.
          </p>
        </div>
      ) : (
        <div className="tracking-list">
          {deliveries.map((delivery) => {
            const isSeller = Number(delivery.seller) === Number(user?.id);
            const currentIndex = statuses.findIndex(
              (item) => item.value === delivery.status
            );

            return (
              <article className="tracking-card" key={delivery.id}>
                <div className="tracking-card-top">
                  <div>
                    <span className="tracking-reference">
                      {delivery.tracking_reference}
                    </span>
                    <h3>{delivery.item_name}</h3>
                    <p>
                      {isSeller
                        ? `Buyer: ${delivery.buyer_name}`
                        : `Seller: ${delivery.seller_name}`}
                    </p>
                  </div>
                  <span
                    className={`tracking-status status-${delivery.status}`}
                  >
                    {getStatusLabel(delivery.status)}
                  </span>
                </div>

                <div className="tracking-details">
                  <div>
                    <span>Delivery address</span>
                    <strong>{delivery.delivery_address}</strong>
                  </div>
                  <div>
                    <span>Current location</span>
                    <strong>
                      {delivery.current_location || "Not updated yet"}
                    </strong>
                  </div>
                  <div>
                    <span>Created</span>
                    <strong>{formatDate(delivery.created_at)}</strong>
                  </div>
                </div>

                <div className="tracking-progress">
                  {statuses.map((step, index) => {
                    const complete =
                      currentIndex >= 0 && index <= currentIndex;

                    return (
                      <div
                        className={`tracking-progress-step ${
                          complete ? "complete" : ""
                        }`}
                        key={step.value}
                      >
                        <span className="tracking-progress-dot">
                          {complete ? "✓" : index + 1}
                        </span>
                        <small>{step.label}</small>
                      </div>
                    );
                  })}
                </div>

                {delivery.status_note && (
                  <div className="tracking-note">
                    <strong>Latest update</strong>
                    <p>{delivery.status_note}</p>
                  </div>
                )}

                {delivery.updates?.length > 0 && (
                  <div className="tracking-history">
                    <h4>Progress history</h4>
                    {delivery.updates.map((update) => (
                      <div className="tracking-history-item" key={update.id}>
                        <span className="tracking-history-dot" />
                        <div>
                          <strong>{getStatusLabel(update.status)}</strong>
                          {update.location && <p>{update.location}</p>}
                          {update.note && <p>{update.note}</p>}
                          <small>{formatDate(update.created_at)}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isSeller && delivery.status !== "delivered" && (
                  <div className="tracking-update-panel">
                    <h4>Update delivery progress</h4>

                    <label htmlFor={`status-${delivery.id}`}>
                      Delivery status
                    </label>
                    <select
                      id={`status-${delivery.id}`}
                      value={
                        updateForms[delivery.id]?.status || delivery.status
                      }
                      onChange={(event) =>
                        changeUpdateForm(
                          delivery.id,
                          "status",
                          event.target.value
                        )
                      }
                    >
                      {statuses.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>

                    <label htmlFor={`location-${delivery.id}`}>
                      Current location
                    </label>
                    <input
                      id={`location-${delivery.id}`}
                      value={
                        updateForms[delivery.id]?.location ??
                        delivery.current_location ??
                        ""
                      }
                      onChange={(event) =>
                        changeUpdateForm(
                          delivery.id,
                          "location",
                          event.target.value
                        )
                      }
                      placeholder="Enter current location"
                    />

                    <label htmlFor={`note-${delivery.id}`}>
                      Update note
                    </label>
                    <textarea
                      id={`note-${delivery.id}`}
                      rows="2"
                      value={
                        updateForms[delivery.id]?.note ??
                        delivery.status_note ??
                        ""
                      }
                      onChange={(event) =>
                        changeUpdateForm(
                          delivery.id,
                          "note",
                          event.target.value
                        )
                      }
                      placeholder="Add a short progress update"
                    />

                    <button
                      type="button"
                      className="tracking-primary-button"
                      disabled={updatingId === delivery.id}
                      onClick={() => updateDelivery(delivery)}
                    >
                      {updatingId === delivery.id
                        ? "Saving..."
                        : "Save progress update"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Tracking;
