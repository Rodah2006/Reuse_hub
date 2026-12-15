
import { useCallback, useEffect, useState } from "react";
import "./MyHub.css";
import { apiFetch } from "../api";

function MyHub({ user, onExplore, onCollectors, onListItem, onMessages }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [newPhoto, setNewPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [editError, setEditError] = useState("");

  const [offersCollection, setOffersCollection] = useState(
    Boolean(user?.offers_collection ?? user?.profile?.offers_collection)
  );
  const [collectionArea, setCollectionArea] = useState(
    user?.area || user?.profile?.area || ""
  );
  const [collectionMaterials, setCollectionMaterials] = useState(
    user?.materials_collected ||
    user?.profile?.materials_collected ||
    ""
  );
  const [collectionSaving, setCollectionSaving] = useState(false);
  const [collectionMessage, setCollectionMessage] = useState("");
  const [collectionError, setCollectionError] = useState("");

  const accountType = user?.account_type || user?.profile?.account_type;
  const isHousehold = accountType === "household";

  useEffect(() => {
    setOffersCollection(
      Boolean(user?.offers_collection ?? user?.profile?.offers_collection)
    );
    setCollectionArea(user?.area || user?.profile?.area || "");
    setCollectionMaterials(
      user?.materials_collected ||
      user?.profile?.materials_collected ||
      ""
    );
  }, [user]);

  const saveCollectionPreferences = async (event) => {
    event.preventDefault();

    setCollectionSaving(true);
    setCollectionMessage("");
    setCollectionError("");

    try {
      await apiFetch("/profile/", {
        method: "PATCH",
        body: {
          offers_collection: offersCollection,
          area: collectionArea.trim(),
          materials_collected: collectionMaterials.trim(),
        },
      });

      setCollectionMessage(
        offersCollection
          ? "Your collection preferences have been saved. You can now appear on the Collectors page."
          : "Your collection preferences have been saved. Your individual collector listing is switched off."
      );
    } catch (err) {
      console.error("Could not save collection preferences:", err);
      setCollectionError(
        err.message || "Could not save your preferences. Please try again."
      );
    } finally {
      setCollectionSaving(false);
    }
  };

  const loadItems = useCallback(async () => {
    setLoading(true);

    try {
      const data = await apiFetch("/items/mine/");
      const results = Array.isArray(data)
        ? data
        : data.results || data.items || [];

      setItems(results);
    } catch (err) {
      console.error("My Hub listings:", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (!newPhoto) {
      setPhotoPreview(null);
      return;
    }

    const preview = URL.createObjectURL(newPhoto);
    setPhotoPreview(preview);

    return () => URL.revokeObjectURL(preview);
  }, [newPhoto]);

  const getStatus = (item) =>
    String(item.status || "available").toLowerCase();

  const activeCount = items.filter(
    (item) => getStatus(item) === "available"
  ).length;

  const reservedCount = items.filter(
    (item) => getStatus(item) === "reserved"
  ).length;

  const completedCount = items.filter(
    (item) => getStatus(item) === "completed"
  ).length;

  const getImage = (item) => {
    const photo = item.photo_url || item.photo;

    if (!photo || typeof photo !== "string") {
      return null;
    }

    if (photo.startsWith("http://") || photo.startsWith("https://")) {
      return photo;
    }

    return `http://localhost:8000${photo.startsWith("/") ? "" : "/"}${photo}`;
  };

  // Confirm actual handover. Do not automatically complete on reservation or payment.
  const markDone = async (item) => {
    if (getStatus(item) === "completed") return;

    const confirmed = window.confirm(
      item.status === "reserved"
        ? "Has this reserved item actually been handed over to the person who reserved it?"
        : "Has this item actually been given, exchanged, collected or handed over?"
    );

    if (!confirmed) return;

    setUpdatingId(item.id);

    try {
      const updated = await apiFetch(`/items/${item.id}/`, {
        method: "PATCH",
        body: { status: "completed" },
      });

      setItems((current) =>
        current.map((existing) =>
          existing.id === item.id
            ? { ...existing, ...updated }
            : existing
        )
      );
    } catch (err) {
      console.error("Could not complete item:", err);
      window.alert(
        err.message || "Could not update this listing. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm("Are you sure you want to remove this item?")) {
      return;
    }

    setUpdatingId(id);

    try {
      await apiFetch(`/items/${id}/`, {
        method: "DELETE",
      });

      setItems((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch (err) {
      console.error("Could not remove item:", err);
      window.alert(
        err.message || "Could not remove this listing. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const openEdit = (item) => {
    if (getStatus(item) !== "available") {
      window.alert("Only available listings can be edited.");
      return;
    }

    setEditingItem(item);
    setEditForm({
      name: item.name || "",
      category: item.category || "",
      condition: item.condition || "good",
      destination: item.destination || "give_away",
      price: item.price ?? "",
      area: item.area || "",
      description: item.description || "",
    });

    setNewPhoto(null);
    setEditError("");
  };

  const closeEdit = () => {
    setEditingItem(null);
    setNewPhoto(null);
    setPhotoPreview(null);
    setEditError("");
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setEditError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    setNewPhoto(file);
    setEditError("");
  };

  const saveEdit = async (event) => {
    event.preventDefault();

    if (!editingItem) return;

    if (
      editForm.destination === "sell" &&
      (!editForm.price || Number(editForm.price) <= 0)
    ) {
      setEditError("Please enter a price greater than zero.");
      return;
    }

    const formData = new FormData();

    formData.append("name", editForm.name.trim());
    formData.append("category", editForm.category);
    formData.append("condition", editForm.condition);
    formData.append("destination", editForm.destination);
    formData.append("area", editForm.area.trim());
    formData.append("description", editForm.description);

    if (editForm.destination === "sell") {
      formData.append("price", editForm.price);
    }

    if (newPhoto) {
      formData.append("photo", newPhoto);
    }

    setUpdatingId(editingItem.id);
    setEditError("");

    try {
      const updated = await apiFetch(`/items/${editingItem.id}/`, {
        method: "PATCH",
        body: formData,
      });

      setItems((current) =>
        current.map((item) =>
          item.id === editingItem.id
            ? { ...item, ...updated }
            : item
        )
      );

      closeEdit();
    } catch (err) {
      console.error("Could not edit listing:", err);
      setEditError(
        err.message || "Could not save your changes. Please try again."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const displayName =
    user?.first_name ||
    user?.username ||
    user?.name ||
    "there";

  return (
    <div className="myhub-page">
      <main className="myhub-content">

        <section className="myhub-welcome">
          <div>
            <p className="myhub-welcome-label">YOUR PERSONAL DASHBOARD</p>
            <h1>Welcome back, {displayName}!</h1>
            <p>
              Keep track of your listed items and see the difference
              you're making through reuse.
            </p>
          </div>

          <button
            className="myhub-primary-btn"
            onClick={onListItem}
            type="button"
          >
            + List an item
          </button>
        </section>

        <section className="myhub-stats">
          <div className="myhub-stat">
            <div className="stat-icon">♻</div>
            <div>
              <p>Active listings</p>
              <h2>{loading ? "—" : activeCount}</h2>
            </div>
          </div>

          <div className="myhub-stat">
            <div className="stat-icon">◷</div>
            <div>
              <p>Reserved</p>
              <h2>{loading ? "—" : reservedCount}</h2>
            </div>
          </div>

          <div className="myhub-stat">
            <div className="stat-icon">✓</div>
            <div>
              <p>Completed</p>
              <h2>{loading ? "—" : completedCount}</h2>
            </div>
          </div>

          <button
            className="myhub-stat stat-messages"
            onClick={onMessages}
            type="button"
          >
            <div className="stat-icon">✉</div>
            <div>
              <p>Messages</p>
              <h2>View</h2>
            </div>
          </button>
        </section>

        {isHousehold && (
          <section className="myhub-listings-panel myhub-collection-settings">
            <div className="myhub-section-heading">
              <div>
                <p className="myhub-section-label">COMMUNITY CONTRIBUTION</p>
                <h2>Collection preferences</h2>
              </div>
            </div>

            <p>
              Do you collect reusable materials from your community?
              Turn this on to let people find you on the Collectors page.
            </p>

            <form onSubmit={saveCollectionPreferences}>
              <label className="myhub-collection-toggle">
                <input
                  type="checkbox"
                  checked={offersCollection}
                  onChange={(event) => {
                    setOffersCollection(event.target.checked);
                    setCollectionMessage("");
                    setCollectionError("");
                  }}
                />
                <span>
                  <strong>Offer collection services</strong>
                  <small>
                    Allow other ReUseHub members to find you as an individual collector.
                  </small>
                </span>
              </label>

              {offersCollection && (
                <>
                  <label className="myhub-edit-label">
                    Collection area
                    <input
                      type="text"
                      value={collectionArea}
                      onChange={(event) => setCollectionArea(event.target.value)}
                      placeholder="e.g. Westlands, Nairobi"
                      required
                    />
                  </label>

                  <label className="myhub-edit-label">
                    Materials you collect
                    <input
                      type="text"
                      value={collectionMaterials}
                      onChange={(event) => setCollectionMaterials(event.target.value)}
                      placeholder="e.g. Plastic, Paper, Metal, Glass"
                      required
                    />
                    <small>Separate materials with commas.</small>
                  </label>
                </>
              )}

              {collectionError && (
                <p className="myhub-edit-error" role="alert">
                  {collectionError}
                </p>
              )}

              {collectionMessage && (
                <p className="myhub-collection-success" role="status">
                  {collectionMessage}
                </p>
              )}

              <button
                className="myhub-primary-btn"
                type="submit"
                disabled={collectionSaving}
              >
                {collectionSaving ? "Saving..." : "Save collection preferences"}
              </button>
            </form>
          </section>
        )}

        <div className="myhub-dashboard-grid">
          <section className="myhub-listings-panel">
            <div className="myhub-section-heading">
              <div>
                <p className="myhub-section-label">YOUR ACTIVITY</p>
                <h2>My listings</h2>
              </div>

              <button
                className="myhub-text-btn"
                onClick={onExplore}
                type="button"
              >
                Explore items →
              </button>
            </div>

            {loading ? (
              <div className="myhub-empty">
                <h3>Loading your listings...</h3>
              </div>
            ) : (
              <div className="myhub-listing-grid">
                {items.map((item) => {
                  const itemStatus = getStatus(item);
                  const completed = itemStatus === "completed";
                  const reserved = itemStatus === "reserved";
                  const image = getImage(item);

                  return (
                    <article className="myhub-item-card" key={item.id}>
                      <div className="myhub-item-image">
                        {image ? (
                          <img
                            src={image}
                            alt={item.name || "Listed item"}
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                              event.currentTarget.nextElementSibling.style.display = "flex";
                            }}
                          />
                        ) : null}

                        <div
                          className="myhub-image-placeholder"
                          style={{ display: image ? "none" : "flex" }}
                        >
                          <span>♻</span>
                          <p>No photo uploaded</p>
                        </div>

                        <span
                          className={`myhub-status ${
                            completed ? "completed" : reserved ? "reserved" : ""
                          }`}
                        >
                          {completed
                            ? "Completed"
                            : reserved
                            ? "Reserved"
                            : "Available"}
                        </span>
                      </div>

                      <div className="myhub-item-details">
                        <p className="myhub-item-category">
                          {item.category || "Other"}
                        </p>

                        <h3>{item.name}</h3>

                        {item.description && (
                          <p className="myhub-item-description">
                            {item.description}
                          </p>
                        )}

                        <div className="myhub-item-actions">
                          {!completed && !reserved && (
                            <button
                              className="myhub-edit-btn"
                              type="button"
                              disabled={updatingId === item.id}
                              onClick={() => openEdit(item)}
                            >
                              Edit listing
                            </button>
                          )}

                          {reserved && (
                            <span>
                              Reserved by a community member
                            </span>
                          )}

                          {!completed && (
                            <button
                              className="myhub-done-btn"
                              type="button"
                              disabled={updatingId === item.id}
                              onClick={() => markDone(item)}
                            >
                              {updatingId === item.id
                                ? "Saving..."
                                : reserved
                                ? "Confirm handover"
                                : "Mark as done"}
                            </button>
                          )}

                          {!reserved && (
                            <button
                              className="myhub-delete-btn"
                              type="button"
                              disabled={updatingId === item.id}
                              onClick={() => deleteItem(item.id)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {items.length === 0 && (
                  <div className="myhub-empty">
                    <span>♻</span>
                    <h3>No listings yet</h3>
                    <p>
                      Your listed items will appear here when you add them.
                    </p>
                    <button onClick={onListItem} type="button">
                      List your first item
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          <aside className="myhub-side-panel">
            <section className="myhub-activity-panel">
              <div className="myhub-section-heading">
                <div>
                  <p className="myhub-section-label">UPDATES</p>
                  <h2>Recent activity</h2>
                </div>
              </div>

              <div className="myhub-activity-item">
                <div className="activity-icon">✓</div>
                <div>
                  <h3>Your completed listings</h3>
                  <p>
                    You have {completedCount} completed item
                    {completedCount === 1 ? "" : "s"}.
                  </p>
                </div>
              </div>

              <div className="myhub-activity-item">
                <div className="activity-icon">◷</div>
                <div>
                  <h3>Reserved listings</h3>
                  <p>
                    You have {reservedCount} item
                    {reservedCount === 1 ? "" : "s"} reserved by community members.
                  </p>
                </div>
              </div>

              <div className="myhub-activity-item">
                <div className="activity-icon">✉</div>
                <div>
                  <h3>Community messages</h3>
                  <p>Open your messages to continue conversations.</p>
                </div>
              </div>
            </section>

            <section className="myhub-quick-access">
              <p className="myhub-section-label">QUICK ACCESS</p>
              <h2>Where would you like to go?</h2>

              <button onClick={onExplore} type="button">
                <span>⌕</span>
                <span>Explore items</span>
                <span className="quick-arrow">→</span>
              </button>

              <button onClick={onCollectors} type="button">
                <span>♧</span>
                <span>Find collectors</span>
                <span className="quick-arrow">→</span>
              </button>

              <button onClick={onMessages} type="button">
                <span>✉</span>
                <span>My messages</span>
                <span className="quick-arrow">→</span>
              </button>
            </section>
          </aside>
        </div>

        <section className="myhub-bottom-banner">
          <div>
            <h2>Every item deserves another chance.</h2>
            <p>
              Share, exchange and recycle. Small actions can make
              a meaningful difference in your community.
            </p>
          </div>

          <button onClick={onListItem} type="button">
            Share an item →
          </button>
        </section>
      </main>

      <footer className="myhub-footer">
        <p>ReUseHub — Give unwanted items a new destination.</p>
      </footer>

      {editingItem && (
        <div className="myhub-edit-overlay">
          <section
            className="myhub-edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="myhub-edit-title"
          >
            <div className="myhub-edit-heading">
              <div>
                <p className="myhub-section-label">UPDATE YOUR LISTING</p>
                <h2 id="myhub-edit-title">Edit listing</h2>
                <p>Make changes to your item or add a photo.</p>
              </div>

              <button
                className="myhub-edit-close"
                type="button"
                onClick={closeEdit}
                aria-label="Close edit form"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveEdit}>
              <label className="myhub-edit-label">
                Item name
                <input
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <label className="myhub-edit-label">
                Category
                <input
                  name="category"
                  value={editForm.category}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <div className="myhub-edit-fields">
                <label className="myhub-edit-label">
                  Condition
                  <select
                    name="condition"
                    value={editForm.condition}
                    onChange={handleEditChange}
                  >
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="broken">Broken</option>
                  </select>
                </label>

                <label className="myhub-edit-label">
                  Destination
                  <select
                    name="destination"
                    value={editForm.destination}
                    onChange={handleEditChange}
                  >
                    <option value="give_away">Give away</option>
                    <option value="sell">Sell</option>
                    <option value="recycle">Recycle</option>
                    <option value="repair">Repair</option>
                    <option value="exchange">Exchange</option>
                  </select>
                </label>
              </div>

              {editForm.destination === "sell" && (
                <label className="myhub-edit-label">
                  Price (KES)
                  <input
                    type="number"
                    name="price"
                    min="1"
                    step="0.01"
                    value={editForm.price}
                    onChange={handleEditChange}
                    required
                  />
                </label>
              )}

              <label className="myhub-edit-label">
                Area
                <input
                  name="area"
                  value={editForm.area}
                  onChange={handleEditChange}
                  required
                />
              </label>

              <label className="myhub-edit-label">
                Description
                <textarea
                  name="description"
                  rows="3"
                  value={editForm.description}
                  onChange={handleEditChange}
                />
              </label>

              <div className="myhub-edit-photo-section">
                <label className="myhub-edit-label">
                  Item photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                  />
                </label>

                <div className="myhub-edit-photo-preview">
                  {photoPreview ? (
                    <img src={photoPreview} alt="New item preview" />
                  ) : getImage(editingItem) ? (
                    <img src={getImage(editingItem)} alt="Current item" />
                  ) : (
                    <div className="myhub-image-placeholder">
                      <span>♻</span>
                      <p>No photo uploaded</p>
                    </div>
                  )}
                </div>

                <p className="myhub-edit-photo-note">
                  Choose a new photo to add or replace the current one.
                  Leave this empty to keep the existing photo.
                </p>
              </div>

              {editError && (
                <p className="myhub-edit-error" role="alert">
                  {editError}
                </p>
              )}

              <div className="myhub-edit-actions">
                <button
                  className="myhub-edit-cancel"
                  type="button"
                  onClick={closeEdit}
                  disabled={updatingId === editingItem.id}
                >
                  Cancel
                </button>

                <button
                  className="myhub-edit-save"
                  type="submit"
                  disabled={updatingId === editingItem.id}
                >
                  {updatingId === editingItem.id
                    ? "Saving changes..."
                    : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default MyHub;
