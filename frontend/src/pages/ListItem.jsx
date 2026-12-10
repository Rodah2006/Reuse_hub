
import { useEffect, useRef, useState } from "react";
import "./ListItem.css";

import homeimage from "../assets/images/listing-hero.png";
import { apiFetch } from "../api";

function ListItem({
  onHome,
  onExplore,
  onCollectors,
  onDashboard,
  onListItem,
  onLogout,
}) {
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Electronics (e-waste)");
  const [condition, setCondition] = useState("Good");
  const [destination, setDestination] = useState("Give away");
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPhotoReminder, setShowPhotoReminder] = useState(false);

  const photoInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const validateDetails = () => {
    if (!itemName.trim()) {
      setError("Please enter the name of your item.");
      return false;
    }

    if (!area.trim()) {
      setError("Please enter your area.");
      return false;
    }

    if (destination === "Sell" && (!price || Number(price) <= 0)) {
      setError("Please enter a selling price greater than zero.");
      return false;
    }

    return true;
  };

  const handlePhotoChange = (e) => {
    const selectedPhoto = e.target.files?.[0];

    if (!selectedPhoto) return;

    setPhoto(selectedPhoto);
    setPhotoPreview(URL.createObjectURL(selectedPhoto));
    setSubmitted(false);
    setError("");
    setShowPhotoReminder(false);
  };

  const submitItem = async () => {
    if (submitting) return;

    if (!validateDetails()) {
      setShowPhotoReminder(false);
      return;
    }

    setSubmitting(true);
    setSubmitted(false);
    setError("");

    const formData = new FormData();

    formData.append("name", itemName.trim());
    formData.append("category", category);
    formData.append("condition", condition.toLowerCase());

    const destinationValues = {
      "Give away": "give_away",
      Sell: "sell",
      Recycle: "recycle",
      Repair: "repair",
    };

    formData.append("destination", destinationValues[destination]);
    formData.append("area", area.trim());
    formData.append("description", description);

    if (destination === "Sell") {
      formData.append("price", price);
    }

    if (photo) {
      formData.append("photo", photo);
    }

    try {
      await apiFetch("/items/", {
        method: "POST",
        body: formData,
      });

      setSubmitted(true);
      setShowPhotoReminder(false);

      setItemName("");
      setCategory("Electronics (e-waste)");
      setCondition("Good");
      setDestination("Give away");
      setPrice("");
      setArea("");
      setDescription("");
      setPhoto(null);
      setPhotoPreview("");

      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err.message || "Unable to post your item. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (submitting) return;

    setSubmitted(false);
    setError("");

    if (!validateDetails()) {
      setShowPhotoReminder(false);
      return;
    }

    if (!photo) {
      setShowPhotoReminder(true);
      return;
    }

    setShowPhotoReminder(false);
    submitItem();
  };

  const destinations = [
    {
      name: "Give away",
      icon: "🎁",
      description: "Give it a new home",
    },
    {
      name: "Sell",
      icon: "🏷️",
      description: "Earn from your item",
    },
    {
      name: "Recycle",
      icon: "♻️",
      description: "Send it for recycling",
    },
    {
      name: "Repair",
      icon: "🛠️",
      description: "Give it another chance",
    },
  ];

  return (
    <div className="list-item-page">
      <main className="list-item-content">

        <section className="listing-hero">
          <div className="listing-hero-text">
            <span className="listing-eyebrow">
              REUSE MORE. WASTE LESS.
            </span>

            <h1>
              Your old things could mean something
              <span>new to someone </span>
            </h1>

            <p>
              From books and clothes to electronics and furniture, give your
              items another opportunity to be useful.
            </p>

            <div className="listing-hero-points">
              <span>♻ Give items a new life</span>
              <span>🌱 Reduce waste</span>
              <span>🤝 Support your community</span>
            </div>
          </div>

          <div className="listing-hero-image">
            <img
              src={homeimage}
              alt="Reusable household items ready for a new home"
            />
            <div className="listing-image-caption">
              Give useful things a second chance.
            </div>
          </div>
        </section>

        <section className="listing-form-card">
          <div className="listing-form-heading">
            <div className="listing-heading-icon">＋</div>

            <div>
              <span className="listing-step-label">CREATE A LISTING</span>
              <h2>List your item</h2>
              <p>Share something useful with your community.</p>
            </div>
          </div>

          <div className="listing-form-divider"></div>

          <form
            className="list-item-form"
            onSubmit={handleSubmit}
            noValidate
          >

            <div className="photo-upload-panel">
              <div className="form-section-title">
                <span className="section-icon">📷</span>
                <div>
                  <h3>Add item photos</h3>
                  <p>Show people what you're offering.</p>
                </div>
              </div>

              <label className="photo-upload-area" htmlFor="item-photo">
                {photoPreview ? (
                  <div className="photo-preview">
                    <img src={photoPreview} alt="Selected item preview" />
                    <span className="change-photo-label">
                      Choose a different photo
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="upload-icon">☁</span>
                    <strong>Upload a photo of your item</strong>
                    <span>Click here to choose an image</span>
                    <small>JPG, PNG or WEBP</small>
                  </>
                )}
              </label>

              <input
                ref={photoInputRef}
                id="item-photo"
                className="photo-file-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
              />

              {photo && (
                <p className="selected-photo-name">
                  ✓ {photo.name}
                </p>
              )}

              <div className="photo-tip">
                Clear photos make it easier for others to identify your item.
              </div>

              {showPhotoReminder && (
                <div className="photo-reminder" role="alert">
                  <div>
                    <strong>📷 No photo uploaded yet!</strong>
                    <p>
                      Adding a photo helps other community members
                      recognise your item. Would you like to add one?
                    </p>
                  </div>

                  <div className="photo-reminder-actions">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      Add a photo
                    </button>

                    <button
                      type="button"
                      onClick={submitItem}
                      disabled={submitting}
                    >
                      {submitting
                        ? "Posting..."
                        : "Continue without photo"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="item-details-panel">
              <div className="form-section-title details-title">
                <span className="section-icon">✎</span>
                <div>
                  <h3>Item details</h3>
                  <p>Tell people a little about your item.</p>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="item-name">Item name *</label>
                <input
                  id="item-name"
                  type="text"
                  placeholder="e.g. Old laptop or wooden bookshelf"
                  value={itemName}
                  onChange={(e) => {
                    setItemName(e.target.value);
                    setSubmitted(false);
                    setError("");
                  }}
                />
              </div>

              <div className="form-field">
                <label htmlFor="item-category">Category *</label>
                <select
                  id="item-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSubmitted(false);
                    setError("");
                  }}
                >
                  <option>Electronics (e-waste)</option>
                  <option>Books</option>
                  <option>Furniture</option>
                  <option>Clothes</option>
                  <option>Plastic</option>
                  <option>Paper</option>
                  <option>Metal</option>
                  <option>Glass</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="item-condition">Condition *</label>
                <select
                  id="item-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                >
                  <option>Good</option>
                  <option>Fair</option>
                  <option>Broken</option>
                </select>
              </div>

              {category === "Electronics (e-waste)" && (
                <div className="e-waste-tip">
                  <span>♻</span>
                  <div>
                    <strong>E-waste reminder</strong>
                    <p>
                      Consider repair or reuse first. Use a suitable
                      electronic waste collection service when needed.
                    </p>
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="item-area">Your area *</label>
                <input
                  id="item-area"
                  type="text"
                  placeholder="e.g. Westlands"
                  value={area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    setSubmitted(false);
                    setError("");
                  }}
                />
              </div>

              <div className="form-field">
                <label htmlFor="item-description">Description</label>
                <textarea
                  id="item-description"
                  placeholder="Describe the item, its condition and any useful details..."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setSubmitted(false);
                    setError("");
                  }}
                  rows="4"
                />
              </div>
            </div>

            <div className="destination-section">
              <div className="form-section-title">
                <span className="section-icon">🤝</span>
                <div>
                  <h3>What would you like to do with it?</h3>
                  <p>Choose how you want to offer your item.</p>
                </div>
              </div>

              <div className="destination-options">
                {destinations.map((option) => (
                  <button
                    type="button"
                    key={option.name}
                    className={
                      destination === option.name
                        ? "destination-card selected"
                        : "destination-card"
                    }
                    onClick={() => {
                      setDestination(option.name);
                      setSubmitted(false);
                      setError("");
                      setShowPhotoReminder(false);
                    }}
                    aria-pressed={destination === option.name}
                  >
                    <span className="destination-icon">{option.icon}</span>
                    <strong>{option.name}</strong>
                    <small>{option.description}</small>
                    {destination === option.name && (
                      <span className="destination-check">✓</span>
                    )}
                  </button>
                ))}
              </div>

              {destination === "Sell" && (
                <div className="form-field price-field">
                  <label htmlFor="item-price">Selling price (KSh) *</label>
                  <input
                    id="item-price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 500"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      setSubmitted(false);
                      setError("");
                    }}
                  />
                  <small>
                    Enter the amount you would like for this item.
                  </small>
                </div>
              )}
            </div>

            <div className="listing-submit-area">
              <p>
                By posting, you help useful items find a new destination.
              </p>

              <button
                type="submit"
                className="post-item-btn"
                disabled={submitting}
              >
                {submitting ? "Posting..." : "Post item"} <span>→</span>
              </button>

              {showPhotoReminder && (
  <div className="photo-reminder bottom-photo-reminder" role="alert">
    <strong>📷 No photo has been added!</strong>
    <p>
      You haven't uploaded an image. You can add a photo or continue
      without one.
    </p>

    <div className="photo-reminder-actions">
      <button
        type="button"
        onClick={() => photoInputRef.current?.click()}
      >
        Add a photo
      </button>

      <button
        type="button"
        onClick={submitItem}
        disabled={submitting}
      >
        Continue without photo
      </button>
    </div>
  </div>
)}

              {submitted && (
                <p className="success-message" role="status">
                  ✓ Your item has been saved successfully!
                </p>
              )}

              {error && (
                <p className="error-message" role="alert">
                  {error}
                </p>
              )}
            </div>
          </form>
        </section>

        <section className="listing-impact">
          <div className="impact-icon">🌍</div>
          <div>
            <h3>Small actions. Big impact.</h3>
            <p>
              Together, we can reduce waste and create a more
              sustainable community.
            </p>
          </div>
          <div className="impact-recycle">♻</div>
        </section>

      </main>

      <footer className="list-item-footer">
        <strong>ReUseHub</strong>
        <p>Give unwanted items a new destination.</p>
        <span>Reuse more. Waste less.</span>
      </footer>
    </div>
  );
}

export default ListItem;
