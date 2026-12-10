
import { useEffect, useState } from "react";
import "./Explore.css";
import { apiFetch } from "../api";

function Explore({
  user,
  onListItem,
  onMessages,
  onPayments,
  onTracking,
}) {
  const [selectedMaterial, setSelectedMaterial] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDestination, setSelectedDestination] = useState("All");
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageFeedback, setMessageFeedback] = useState("");

  const [confirmReservation, setConfirmReservation] = useState(false);
  const [reservingItem, setReservingItem] = useState(false);
  const [reserveFeedback, setReserveFeedback] = useState("");
  const [reservationComplete, setReservationComplete] = useState(false);

  const materials = [
    "All",
    "Books",
    "Furniture",
    "Clothes",
    "Plastic",
    "Paper",
    "Metal",
    "Glass",
    "E-waste",
  ];

  const formatDestination = (destination) => {
    const destinations = {
      give_away: "Give away",
      give_away_item: "Give away",
      sell: "Sell",
      recycle: "Recycle",
      repair: "Repair",
      exchange: "Exchange",
    };

    return (
      destinations[String(destination || "").toLowerCase()] ||
      String(destination || "Give away")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
  };

  const formatMaterial = (category) => {
    const value = String(category || "").toLowerCase();

    if (value.includes("book")) return "Books";
    if (value.includes("furniture")) return "Furniture";
    if (value.includes("cloth") || value.includes("textile")) {
      return "Clothes";
    }
    if (value.includes("plastic")) return "Plastic";
    if (value.includes("paper")) return "Paper";
    if (value.includes("metal")) return "Metal";
    if (value.includes("glass")) return "Glass";

    if (
      value.includes("electronic") ||
      value.includes("e-waste") ||
      value.includes("ewaste") ||
      value.includes("laptop") ||
      value.includes("phone")
    ) {
      return "E-waste";
    }

    return category || "Other";
  };

  const getItemImage = (item) => {
    const photo = item.photo_url || item.photo;

    if (!photo || typeof photo !== "string") return null;

    const cleanPhoto =
      photo.match(/\((https?:\/\/[^)]+)\)/)?.[1] || photo;

    if (
      cleanPhoto.startsWith("http://") ||
      cleanPhoto.startsWith("https://")
    ) {
      return cleanPhoto;
    }

    return `http://localhost:8000${
      cleanPhoto.startsWith("/") ? "" : "/"
    }${cleanPhoto}`;
  };

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch("/items/");

      const results = Array.isArray(data)
        ? data
        : data.results || data.items || [];

      setItems(results);
    } catch (err) {
      setError(err.message || "Unable to load items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchItems = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await apiFetch("/items/");

        const results = Array.isArray(data)
          ? data
          : data.results || data.items || [];

        if (isMounted) {
          setItems(results);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load items.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchItems();

    return () => {
      isMounted = false;
    };
  }, []);

  const formattedItems = items.map((item) => ({
    id: item.id,
    ownerId: item.owner_id,
    owner: item.owner_name || item.owner_username || "Community member",
    name: item.name || "Untitled item",
    description: item.description || "No description provided.",
    material: formatMaterial(item.category),
    condition: item.condition || "Not specified",
    location: item.area || "Location not specified",
    destination: formatDestination(item.destination),
    rawDestination: item.destination,
    price: item.price,
    image: getItemImage(item),
    status: item.status || "available",
    reservedById: item.reserved_by_id,
  }));

  const filteredItems = formattedItems.filter((item) => {
    const matchesMaterial =
      selectedMaterial === "All" ||
      item.material.toLowerCase() === selectedMaterial.toLowerCase();

    const search = searchTerm.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.material.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search);

    const matchesDestination =
      selectedDestination === "All" ||
      item.destination === selectedDestination;

    const matchesArea = item.location
      .toLowerCase()
      .includes(selectedArea.toLowerCase());

    return (
      matchesMaterial &&
      matchesSearch &&
      matchesDestination &&
      matchesArea
    );
  });

  const openItem = (item) => {
    setSelectedItem(item);
    setMessageText("");
    setMessageFeedback("");
    setReserveFeedback("");
    setConfirmReservation(false);
    setReservationComplete(false);
  };

  const closePopup = () => {
    if (reservingItem || sendingMessage) return;

    setSelectedItem(null);
    setConfirmReservation(false);
    setReservationComplete(false);
    setReserveFeedback("");
  };

  const reserveItem = async () => {
    if (!selectedItem || reservingItem) return;

    if (!user) {
      setReserveFeedback("Please sign in before reserving an item.");
      return;
    }

    if (selectedItem.status !== "available") {
      setReserveFeedback(
        "This item is no longer available for reservation."
      );
      setConfirmReservation(false);
      return;
    }

    setReservingItem(true);
    setReserveFeedback("");

    try {
      const result = await apiFetch(
        `/items/${selectedItem.id}/reserve/`,
        {
          method: "POST",
        }
      );

      const returnedItem = result?.item;

      setItems((previousItems) =>
        previousItems.map((item) =>
          Number(item.id) === Number(selectedItem.id)
            ? {
                ...item,
                ...(returnedItem || {}),
                status: "reserved",
              }
            : item
        )
      );

      setSelectedItem((previousItem) => ({
        ...previousItem,
        status: "reserved",
        reservedById: user.id,
      }));

      setReservationComplete(true);
      setConfirmReservation(false);

      setReserveFeedback(
        "Your reservation was successful. You can now continue to the next step."
      );
    } catch (err) {
      setReserveFeedback(
        err.message || "Unable to reserve this item. Please try again."
      );
    } finally {
      setReservingItem(false);
    }
  };

  const continueAfterReservation = () => {
    if (!selectedItem || !reservationComplete) return;

    const isForSale =
      String(selectedItem.rawDestination || "").toLowerCase() === "sell";

    setSelectedItem(null);
    setReservationComplete(false);

    if (isForSale) {
      if (onPayments) onPayments();
    } else {
      if (onTracking) onTracking();
    }
  };

  const startConversation = async () => {
    if (!selectedItem) return;

    if (!user) {
      setMessageFeedback("Please sign in to message this member.");
      return;
    }

    if (!messageText.trim()) {
      setMessageFeedback("Please write a message before sending.");
      return;
    }

    if (!selectedItem.ownerId) {
      setMessageFeedback(
        "Seller information is unavailable for this item."
      );
      return;
    }

    if (Number(selectedItem.ownerId) === Number(user.id)) {
      setMessageFeedback("You cannot message yourself about your own item.");
      return;
    }

    setSendingMessage(true);
    setMessageFeedback("");

    try {
      await apiFetch("/conversations/", {
        method: "POST",
        body: {
          recipient_id: selectedItem.ownerId,
          item_id: selectedItem.id,
          content: messageText.trim(),
        },
      });

      setMessageFeedback("Your message has been sent successfully!");
      setMessageText("");

      if (onMessages) {
        setTimeout(() => onMessages(), 700);
      }
    } catch (err) {
      setMessageFeedback(
        err.message || "Unable to send your message. Please try again."
      );
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="explore-page">
      <section className="explore-search">
        <div className="explore-search-content">
          <h2>Browse community items</h2>

          <div className="search-fields">
            <input
              type="text"
              placeholder="Search items or materials"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
            >
              <option value="All">All destinations</option>
              <option value="Give away">Give away</option>
              <option value="Exchange">Exchange</option>
              <option value="Sell">Sell</option>
              <option value="Repair">Repair</option>
              <option value="Recycle">Recycle</option>
            </select>

            <input
              type="text"
              placeholder="Area"
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
            />
          </div>
        </div>
      </section>

      <main className="explore-content">
        <div className="material-filters">
          {materials.map((material) => (
            <button
              key={material}
              type="button"
              className={selectedMaterial === material ? "active" : ""}
              onClick={() => setSelectedMaterial(material)}
            >
              {material}
            </button>
          ))}
        </div>

        {error && (
          <div className="explore-error" role="alert">
            <p>{error}</p>

            <button type="button" onClick={loadItems}>
              Try again
            </button>
          </div>
        )}

        <div className="items-grid">
          {loading ? (
            <p className="no-results">Loading items...</p>
          ) : filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <article className="item-card" key={item.id}>
                <div className="item-image">
                  <span
                    className={`destination-tag ${item.destination
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {item.destination}
                  </span>

                  {item.status !== "available" && (
                    <span className="destination-tag reserved-tag">
                      Reserved
                    </span>
                  )}

                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <div className="item-image-placeholder">
                      <span>No photo uploaded</span>
                    </div>
                  )}
                </div>

                <div className="item-details">
                  <h3>{item.name}</h3>

                  <p className="item-description">
                    {item.description}
                  </p>

                  <div className="item-tags">
                    <span>{item.material}</span>
                    <span>{item.condition}</span>
                  </div>

                  <p>
                    {item.location} · by {item.owner}
                  </p>

                  {item.rawDestination === "sell" &&
                    item.price !== null &&
                    item.price !== undefined && (
                      <p className="explore-item-price">
                        KSh {Number(item.price).toLocaleString()}
                      </p>
                    )}

                  <button
                    className="view-item-btn"
                    type="button"
                    onClick={() => openItem(item)}
                  >
                    View item →
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="no-results">
              No items found. Try changing your search or filters.
            </p>
          )}
        </div>
      </main>

      <footer className="explore-footer">
        <p>ReuseHub: give unwanted items a new destination.</p>
      </footer>

      {selectedItem && (
        <div className="popup-overlay" onClick={closePopup}>
          <div
            className="item-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-popup"
              type="button"
              onClick={closePopup}
              aria-label="Close popup"
            >
              ×
            </button>

            {selectedItem.image ? (
              <img src={selectedItem.image} alt={selectedItem.name} />
            ) : (
              <div className="popup-image-placeholder">
                No photo uploaded
              </div>
            )}

            <div className="popup-details">
              <span className="popup-destination">
                {selectedItem.destination}
              </span>

              {selectedItem.status !== "available" && (
                <span className="popup-destination reserved-tag">
                  Reserved
                </span>
              )}

              <h2>{selectedItem.name}</h2>

              <p>{selectedItem.description}</p>

              <div className="item-tags">
                <span>{selectedItem.material}</span>
                <span>{selectedItem.condition}</span>
              </div>

              {selectedItem.rawDestination === "sell" && (
                <p>
                  Price: KSh{" "}
                  {Number(selectedItem.price || 0).toLocaleString()}
                </p>
              )}

              <p>Location: {selectedItem.location}</p>
              <p>Posted by: {selectedItem.owner}</p>

              {!reservationComplete && (
                <div className="seller-message-box">
                  <h3>Interested in this item?</h3>

                  <p>
                    Send a message directly to {selectedItem.owner}.
                  </p>

                  <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={`Hello ${selectedItem.owner}, I'm interested in your ${selectedItem.name}...`}
                    rows={4}
                    disabled={sendingMessage}
                  />

                  <button
                    type="button"
                    className="view-item-btn"
                    onClick={startConversation}
                    disabled={sendingMessage}
                  >
                    {sendingMessage
                      ? "Sending..."
                      : "Message Seller →"}
                  </button>

                  {messageFeedback && (
                    <p role="status" className="message-feedback">
                      {messageFeedback}
                    </p>
                  )}
                </div>
              )}

              <div className="reserve-item-box">
                {!reservationComplete ? (
                  <>
                    <h3>Want this item?</h3>

                    <p>
                      Reserve it before proceeding to the next step.
                    </p>

                    {selectedItem.status === "available" ? (
                      !confirmReservation ? (
                        <button
                          type="button"
                          className="view-item-btn reserve-item-btn"
                          onClick={() => {
                            setReserveFeedback("");
                            setConfirmReservation(true);
                          }}
                        >
                          Reserve Item →
                        </button>
                      ) : (
                        <div className="reservation-confirmation">
                          <h3>Confirm your reservation</h3>

                          <p>
                            Are you sure you want to reserve{" "}
                            <strong>{selectedItem.name}</strong>?
                            Once confirmed, other members will see
                            that this item is reserved.
                          </p>

                          <div className="reservation-confirmation-actions">
                            <button
                              type="button"
                              className="view-item-btn reserve-item-btn"
                              onClick={reserveItem}
                              disabled={reservingItem}
                            >
                              {reservingItem
                                ? "Confirming..."
                                : "Confirm Reservation"}
                            </button>

                            <button
                              type="button"
                              className="popup-close-btn"
                              onClick={() => setConfirmReservation(false)}
                              disabled={reservingItem}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )
                    ) : (
                      <p className="reserve-feedback">
                        This item is no longer available for reservation.
                      </p>
                    )}

                    {reserveFeedback && (
                      <p role="status" className="reserve-feedback">
                        {reserveFeedback}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="reservation-success">
                    <h3>Reservation successful!</h3>

                    <p>{reserveFeedback}</p>

                    <button
                      type="button"
                      className="view-item-btn reserve-item-btn"
                      onClick={continueAfterReservation}
                    >
                      {selectedItem.rawDestination === "sell"
                        ? "Continue to Payment →"
                        : "Continue to Tracking →"}
                    </button>
                  </div>
                )}
              </div>

              <button
                className="popup-close-btn"
                type="button"
                onClick={closePopup}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Explore;
