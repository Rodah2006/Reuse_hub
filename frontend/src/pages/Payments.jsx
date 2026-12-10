
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Payments.css";

function Payments() {
  const [payments, setPayments] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPayments = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);

    setError("");

    try {
      const [paymentData, itemData] = await Promise.all([
        apiFetch("/payments/"),
        apiFetch("/items/reserved/"),
      ]);

      const paymentList = Array.isArray(paymentData)
        ? paymentData
        : Array.isArray(paymentData?.results)
          ? paymentData.results
          : [];

      const reservedList = Array.isArray(itemData)
        ? itemData
        : Array.isArray(itemData?.results)
          ? itemData.results
          : [];

      setPayments(paymentList);

      // Only allow payment for reserved items listed for sale.
      // Items with an existing pending or successful payment
      // cannot accidentally receive another payment request.
      const payableItems = reservedList.filter((item) => {
        const hasValidPrice =
          item.destination === "sell" &&
          Number(item.price) > 0;

        const existingPayment = paymentList.some((payment) => {
          const sameItem =
            Number(payment.item) === Number(item.id);

          const paymentStatus = String(
            payment.status || ""
          ).toLowerCase();

          return (
            sameItem &&
            ["pending", "paid", "successful"].includes(paymentStatus)
          );
        });

        return hasValidPrice && !existingPayment;
      });

      setItems(payableItems);

    } catch (err) {
      setError(
        err.message || "Could not load your payment information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  async function createPayment(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedItem) {
      setError("Please select a reserved item.");
      return;
    }

    if (!phoneNumber.trim()) {
      setError("Please enter your M-Pesa phone number.");
      return;
    }

    if (submitting) return;

    setSubmitting(true);

    try {
      const result = await apiFetch("/payments/", {
        method: "POST",
        body: {
          item: Number(selectedItem),
          phone_number: phoneNumber.trim(),
        },
      });

      setSuccess(
        result?.detail ||
        "Your M-Pesa payment request has been sent. Check your phone and follow the payment prompt."
      );

      setSelectedItem("");
      setPhoneNumber("");

      await loadPayments(false);

    } catch (err) {
      setError(
        err.message ||
        "Unable to start your M-Pesa payment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(date) {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString();
  }

  function getStatusLabel(status) {
    const normalized = String(status || "pending").toLowerCase();

    if (normalized === "paid" || normalized === "successful") {
      return "Successful";
    }

    if (normalized === "failed") {
      return "Failed";
    }

    return "Pending";
  }

  function getStatusClass(status) {
    const normalized = String(status || "pending").toLowerCase();

    if (normalized === "paid" || normalized === "successful") {
      return "payment-status paid";
    }

    if (normalized === "failed") {
      return "payment-status failed";
    }

    return "payment-status pending";
  }

  const pendingCount = payments.filter(
    (payment) =>
      String(payment.status).toLowerCase() === "pending"
  ).length;

  const paidCount = payments.filter(
    (payment) =>
      ["paid", "successful"].includes(
        String(payment.status).toLowerCase()
      )
  ).length;

  const failedCount = payments.filter(
    (payment) =>
      String(payment.status).toLowerCase() === "failed"
  ).length;

  const totalPaid = payments
    .filter((payment) =>
      ["paid", "successful"].includes(
        String(payment.status).toLowerCase()
      )
    )
    .reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

  if (loading) {
    return (
      <section className="payments-page">
        <p className="payments-loading">
          Loading your payments...
        </p>
      </section>
    );
  }

  return (
    <section className="payments-page">

      <div className="payments-hero">
        <div>
          <span className="payments-eyebrow">
            REUSEHUB TRANSACTIONS
          </span>

          <h1>Payments</h1>

          <p>
            Make secure payments for your reserved items
            and keep track of your transactions.
          </p>
        </div>

        <div className="payments-hero-icon">💳</div>
      </div>

      {error && (
        <div className="payments-alert error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="payments-alert success" role="status">
          {success}
        </div>
      )}

      <div className="payments-summary">

        <article className="payments-stat">
          <span>All payment records</span>
          <strong>{payments.length}</strong>
          <small>Your recorded transactions</small>
        </article>

        <article className="payments-stat">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
          <small>Awaiting confirmation</small>
        </article>

        <article className="payments-stat">
          <span>Successful</span>
          <strong>{paidCount}</strong>
          <small>Confirmed payments</small>
        </article>

        <article className="payments-stat">
          <span>Total confirmed</span>
          <strong>
            KSh {totalPaid.toLocaleString()}
          </strong>
          <small>Based on successful payments</small>
        </article>

      </div>

      <div className="payments-content-grid">

        <div className="payments-records">

          <div className="payments-section-heading">
            <div>
              <span className="payments-eyebrow">
                TRANSACTION HISTORY
              </span>

              <h2>Your payment records</h2>
            </div>

            <button
              type="button"
              className="payments-refresh"
              onClick={() => loadPayments()}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {payments.length === 0 ? (
            <div className="payments-empty">
              <div>🧾</div>

              <h3>No payment records yet</h3>

              <p>
                Payments you initiate for reserved items
                will appear here.
              </p>
            </div>
          ) : (
            <div className="payments-list">

              {payments.map((payment) => {
                const normalizedStatus = String(
                  payment.status || "pending"
                ).toLowerCase();

                return (
                  <article
                    className="payment-card"
                    key={payment.id}
                  >

                    <div className="payment-card-top">

                      <div className="payment-item-icon">
                        ♻
                      </div>

                      <div className="payment-item-details">
                        <h3>
                          {payment.item_name || "Item purchase"}
                        </h3>

                        <span>
                          Payment #{payment.id}
                        </span>
                      </div>

                      <span className={getStatusClass(payment.status)}>
                        {getStatusLabel(payment.status)}
                      </span>

                    </div>

                    <div className="payment-card-details">

                      <div>
                        <span>Amount</span>

                        <strong>
                          KSh {Number(
                            payment.amount || 0
                          ).toLocaleString()}
                        </strong>
                      </div>

                      <div>
                        <span>Phone number</span>

                        <strong>
                          {payment.phone_number || "Not available"}
                        </strong>
                      </div>

                      <div>
                        <span>Date</span>

                        <strong>
                          {formatDate(payment.created_at)}
                        </strong>
                      </div>

                      <div>
                        <span>M-Pesa receipt</span>

                        <strong>
                          {payment.mpesa_receipt_number || "Awaiting confirmation"}
                        </strong>
                      </div>

                    </div>

                    {normalizedStatus === "pending" && (
                      <p className="payment-pending-note">
                        Your payment is awaiting confirmation.
                        If you have received the M-Pesa prompt,
                        complete the payment on your phone.
                        Refresh this page to check its status.
                      </p>
                    )}

                    {normalizedStatus === "failed" && (
                      <p className="payment-pending-note">
                        This payment was not completed.
                        You can try making the payment again
                        if the item is still reserved for you.
                      </p>
                    )}

                    {(normalizedStatus === "paid" ||
                      normalizedStatus === "successful") && (
                      <p className="payment-pending-note">
                        Payment confirmed successfully.
                        You can now arrange delivery from the
                        Tracking page.
                      </p>
                    )}

                  </article>
                );
              })}

            </div>
          )}

        </div>

        <aside className="payments-create-panel">

          <span className="payments-eyebrow">
            M-PESA PAYMENT
          </span>

          <h2>Pay for your reserved item</h2>

          <p>
            Select one of your reserved items, enter your
            M-Pesa number and request payment.
          </p>

          {items.length === 0 ? (

            <div className="payments-no-items">
              <strong>No items awaiting payment</strong>

              <p>
                You need to reserve an item listed for sale
                before making a payment.
              </p>

              <button
                type="button"
                className="payments-refresh"
                onClick={() => loadPayments()}
              >
                ↻ Check again
              </button>
            </div>

          ) : (

            <form onSubmit={createPayment} noValidate>

              <label htmlFor="payment-item">
                Choose a reserved item
              </label>

              <select
                id="payment-item"
                value={selectedItem}
                onChange={(event) => {
                  setSelectedItem(event.target.value);
                  setError("");
                  setSuccess("");
                }}
              >
                <option value="">
                  Select an item
                </option>

                {items.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.name} — KSh{" "}
                    {Number(item.price).toLocaleString()}
                  </option>
                ))}

              </select>

              <label htmlFor="payment-phone">
                M-Pesa phone number
              </label>

              <input
                id="payment-phone"
                type="tel"
                value={phoneNumber}
                onChange={(event) => {
                  setPhoneNumber(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="e.g. 07XXXXXXXX"
                required
              />

              <button
                type="submit"
                className="payments-submit"
                disabled={submitting}
              >
                {submitting
                  ? "Sending payment request..."
                  : "Pay with M-Pesa"}
              </button>

              <p className="payment-pending-note">
                After requesting payment, check your phone
                for the M-Pesa prompt and follow the
                instructions to complete your transaction.
              </p>

            </form>

          )}

          <div className="payments-mpesa-note">
            <strong>Payment confirmation</strong>

            <p>
              Your payment status and M-Pesa receipt will
              update after Safaricom confirms the transaction.
            </p>
          </div>

        </aside>

      </div>

    </section>
  );
}

export default Payments;
