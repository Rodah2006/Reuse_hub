
import { useState } from "react";
import "./Register.css";

const API_URL = "http://127.0.0.1:8000/api";

function Register({ onLogin, onRegistrationSuccess }) {
  const materials = ["Plastic", "Paper", "Metal", "Glass", "E-waste"];

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    account_type: "household",
    area: "",
    contact: "",
  });

  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleMaterialChange = (material) => {
    setSelectedMaterials((previous) =>
      previous.includes(material)
        ? previous.filter((item) => item !== material)
        : [...previous, material]
    );
  };

  const getCookie = (name) => {
    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {
      const trimmed = cookie.trim();

      if (trimmed.startsWith(`${name}=`)) {
        return decodeURIComponent(
          trimmed.substring(name.length + 1)
        );
      }
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setMessage("");
    setMessageType("");
    setIsLoading(true);

    try {
      // Get CSRF security token
      const csrfResponse = await fetch(`${API_URL}/csrf/`, {
        method: "GET",
        credentials: "include",
      });

      if (!csrfResponse.ok) {
        throw new Error(
          `Could not prepare registration security token. HTTP ${csrfResponse.status}`
        );
      }

      const csrfToken = getCookie("csrftoken");

      if (!csrfToken) {
        throw new Error(
          "Security token missing. Please refresh the page and try again."
        );
      }

      // Send registration details
      const response = await fetch(`${API_URL}/register/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken,
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...formData,
          materials_collected: selectedMaterials.join(", "),
        }),
      });

      // Check response type before trying to parse JSON
      const contentType = response.headers.get("content-type") || "";

      let data;

      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const responseText = await response.text();

        console.error("Registration returned non-JSON:", responseText);

        throw new Error(
          `The server returned an HTML response instead of JSON (HTTP ${response.status}). Check the Django terminal for the error.`
        );
      }

      if (!response.ok) {
        const errorMessage =
          typeof data === "object" && data !== null
            ? Object.entries(data)
                .map(([field, errors]) => {
                  const readableErrors = Array.isArray(errors)
                    ? errors.join(" ")
                    : typeof errors === "object"
                      ? JSON.stringify(errors)
                      : String(errors);

                  return field === "detail"
                    ? readableErrors
                    : `${field}: ${readableErrors}`;
                })
                .join(" ")
            : "Registration failed. Please try again.";

        throw new Error(
          errorMessage || "Registration failed. Please try again."
        );
      }

      setMessageType("success");
      setMessage(
        "Your account has been created successfully! You can now log in."
      );

      setFormData({
        username: "",
        email: "",
        password: "",
        account_type: "household",
        area: "",
        contact: "",
      });

      setSelectedMaterials([]);
      setShowPassword(false);

      if (onRegistrationSuccess) {
        onRegistrationSuccess();
      }
    } catch (error) {
      console.error("Registration error:", error);

      setMessageType("error");
      setMessage(
        error.message || "Unable to connect to the server."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="register-page">
      <main className="register-main">
        <div className="register-layout">
          <section className="register-visual">
            <div className="register-visual-content">
              <span className="register-eyebrow">
                WELCOME TO REUSEHUB
              </span>

              <h1>
                Be the Change.
                <span>Give Items a New Life.</span>
              </h1>

              <p>
                Join a community that believes unwanted items still have
                value. Share, exchange and help create a cleaner environment.
              </p>

              <div className="register-benefits">
                <div>✓ Reduce unnecessary waste</div>
                <div>✓ Give useful items a second life</div>
                <div>✓ Connect with your community</div>
              </div>
            </div>
          </section>

          <section className="register-form-section">
            <form
              className="register-card"
              onSubmit={handleSubmit}
              noValidate={false}
            >
              <div className="register-heading">
                <span>JOIN OUR COMMUNITY</span>
                <h2>Create your account</h2>
                <p>
                  Start sharing, exchanging and making a difference.
                </p>
              </div>

              <div className="register-field">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  placeholder="e.g. amina_k"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  autoComplete="username"
                />
              </div>

              <div className="register-field">
                <label htmlFor="email">Email address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="you@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="register-field">
                <label htmlFor="password">Password</label>

                <div className="register-password-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    placeholder="At least 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    minLength={8}
                    required
                    autoComplete="new-password"
                  />

                  <button
                    type="button"
                    className="register-password-toggle"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>

              <div className="register-field">
                <label htmlFor="account-type">I am a</label>
                <select
                  id="account-type"
                  name="account_type"
                  value={formData.account_type}
                  onChange={handleChange}
                  required
                >
                  <option value="household">
                    Household / Individual
                  </option>
                  <option value="collector">Collector</option>
                  <option value="recycling_centre">
                    Recycling centre
                  </option>
                </select>
              </div>

              <div className="collector-notice">
                Collectors and recycling centres can provide their service
                area, contact details and materials collected.
              </div>

              <div className="register-field">
                <label htmlFor="area">Area served</label>
                <input
                  type="text"
                  id="area"
                  name="area"
                  placeholder="e.g. Nairobi"
                  value={formData.area}
                  onChange={handleChange}
                />
              </div>

              <div className="register-field">
                <label htmlFor="contact">Contact details</label>
                <input
                  type="text"
                  id="contact"
                  name="contact"
                  placeholder="e.g. Phone number"
                  value={formData.contact}
                  onChange={handleChange}
                />
              </div>

              <div className="register-field">
                <label>Materials collected</label>

                <div className="material-tags">
                  {materials.map((material) => (
                    <label
                      key={material}
                      className="material-choice"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMaterials.includes(material)}
                        onChange={() => handleMaterialChange(material)}
                      />
                      <span>{material}</span>
                    </label>
                  ))}
                </div>
              </div>

              {message && (
                <p
                  className={`register-message ${messageType}`}
                  role="alert"
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                className="register-submit"
                disabled={isLoading}
              >
                {isLoading ? "Creating account..." : "Create account"}
                {!isLoading && <span>→</span>}
              </button>

              <p className="login-prompt">
                Already have an account?{" "}
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    if (onLogin) onLogin();
                  }}
                >
                  Log in
                </a>
              </p>
            </form>
          </section>
        </div>
      </main>

      <footer className="register-footer">
        <p>ReuseHub: give unwanted items a new destination.</p>
      </footer>
    </div>
  );
}

export default Register;
