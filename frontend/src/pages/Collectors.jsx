
import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Collectors.css";

function Collectors({ onContact }) {
  const [material, setMaterial] = useState("All");
  const [area, setArea] = useState("");
  const [collectorType, setCollectorType] = useState("All");
  const [djangoCollectors, setDjangoCollectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingMockups, setUsingMockups] = useState(false);
  const [error, setError] = useState("");

  // Sample collectors used when Django has no collector records.
  const mockupCollectors = [
    {
      id: "demo-1",
      name: "GreenCycle Ltd",
      type: "Recycling centre",
      location: "CBD, Nairobi",
      materials: ["Electronics", "Metal"],
      source: "sample",
    },
    {
      id: "demo-2",
      name: "Kilimani Collectors",
      type: "Collector",
      location: "Kilimani",
      materials: ["Plastic", "Paper", "Glass"],
      source: "sample",
    },
    {
      id: "demo-3",
      name: "BookBridge",
      type: "Collector",
      location: "Westlands",
      materials: ["Books"],
      source: "sample",
    },
    {
      id: "demo-4",
      name: "Metal & More",
      type: "Recycling centre",
      location: "Industrial Area",
      materials: ["Metal"],
      source: "sample",
    },
  ];

  // Convert Django account types into readable labels.
  function getCollectorType(collector) {
    const accountType =
      collector.account_type ||
      collector.profile?.account_type ||
      "";

    if (accountType === "household") {
      return "Individual collector";
    }

    if (accountType === "recycling_centre") {
      return "Recycling centre";
    }

    if (accountType === "collector") {
      return "Collector";
    }

    return collector.type || collector.business_type || "Collector";
  }

  // Convert Django records into the format used by the cards.
  function normalizeCollector(collector, index) {
    const materialsValue =
      collector.materials_collected ??
      collector.profile?.materials_collected ??
      collector.materials ??
      [];

    const materials = Array.isArray(materialsValue)
      ? materials
      : typeof materialsValue === "string"
        ? materialsValue.split(",").map((item) => item.trim()).filter(Boolean)
        : [];

    const name =
      collector.business_name ||
      collector.name ||
      collector.username ||
      collector.user?.username ||
      `Collector ${index + 1}`;

    return {
      id: collector.id ?? `django-${index}`,
      name,
      type: getCollectorType(collector),
      location:
        collector.area ||
        collector.profile?.area ||
        collector.location ||
        "Location not provided",
      materials,
      contact:
        collector.contact ||
        collector.profile?.contact ||
        collector.phone ||
        "",
      source: "django",
    };
  }

  // Load collectors from Django.
  useEffect(() => {
    let active = true;

    async function loadCollectors() {
      try {
        setLoading(true);
        setError("");

        const data = await apiFetch("/collectors/");

        const records = Array.isArray(data)
          ? data
          : data?.results || data?.collectors || [];

        const normalized = records.map(normalizeCollector);

        if (!active) return;

        if (normalized.length > 0) {
          setDjangoCollectors(normalized);
          setUsingMockups(false);
        } else {
          setDjangoCollectors([]);
          setUsingMockups(true);
        }
      } catch (err) {
        if (!active) return;

        console.error("Could not load Django collectors:", err);
        setDjangoCollectors([]);
        setUsingMockups(true);
        setError(
          "Live collector information is temporarily unavailable. Showing sample listings."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCollectors();

    return () => {
      active = false;
    };
  }, []);

  // Use Django records when available; otherwise use samples.
  const collectors = usingMockups
    ? mockupCollectors
    : djangoCollectors;

  // Filter by material, area and collector type.
  const filteredCollectors = collectors.filter((collector) => {
    const matchesMaterial =
      material === "All" ||
      collector.materials.some(
        (item) => item.toLowerCase() === material.toLowerCase()
      );

    const matchesArea = collector.location
      .toLowerCase()
      .includes(area.toLowerCase());

    const matchesType =
      collectorType === "All" ||
      collector.type.toLowerCase() === collectorType.toLowerCase();

    return matchesMaterial && matchesArea && matchesType;
  });

  function handleContact(collector) {
    if (onContact) {
      onContact(collector);
    } else if (collector.contact) {
      alert(`Contact: ${collector.contact}`);
    } else {
      alert("Contact details are not available for this listing yet.");
    }
  }

  return (
    <div className="collectors-page">
      <main className="collectors-content">

        <h1>Find collectors and recycling centres</h1>

        <p className="collectors-intro">
          Give your unwanted items a new destination.
          Discover collectors and recycling partners who can give
          reusable materials a second life.
        </p>

        <div className="collector-search">
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
          >
            <option value="All">All materials</option>
            <option value="Electronics">Electronics</option>
            <option value="Plastic">Plastic</option>
            <option value="Paper">Paper</option>
            <option value="Metal">Metal</option>
            <option value="Glass">Glass</option>
            <option value="Books">Books</option>
          </select>

          <input
            type="text"
            placeholder="Search by area..."
            value={area}
            onChange={(e) => setArea(e.target.value)}
          />

          <select
            value={collectorType}
            onChange={(e) => setCollectorType(e.target.value)}
          >
            <option value="All">All collector types</option>
            <option value="Individual collector">Individuals</option>
            <option value="Collector">Collectors</option>
            <option value="Recycling centre">Recycling centres</option>
          </select>

          <button type="button">
            Search
          </button>
        </div>

        <div className="collectors-results-heading">
          <h2>Discover your local partners</h2>
          <span>{filteredCollectors.length} listings</span>
        </div>

        {error && (
          <p className="no-collectors">{error}</p>
        )}

        {loading ? (
          <p className="no-collectors">
            Finding recycling partners...
          </p>
        ) : (
          <>
            {usingMockups && (
              <p className="collector-source">
                Showing sample listings while live collector records are unavailable.
              </p>
            )}

            <div className="collectors-grid">
              {filteredCollectors.map((collector) => (
                <div className="collector-card" key={collector.id}>

                  <div className="collector-heading">
                    <h3>{collector.name}</h3>

                    {collector.source === "django" && (
                      <span className="verified">Registered</span>
                    )}

                    {collector.source === "sample" && (
                      <span className="verified">Sample</span>
                    )}
                  </div>

                  <p className="collector-type">
                    {collector.type} · {collector.location}
                  </p>

                  <div className="collector-materials">
                    {collector.materials.length > 0 ? (
                      collector.materials.map((item) => (
                        <span key={item}>{item}</span>
                      ))
                    ) : (
                      <span>Materials not specified</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="contact-btn"
                    onClick={() => handleContact(collector)}
                  >
                    Contact
                  </button>

                </div>
              ))}
            </div>

            {filteredCollectors.length === 0 && (
              <p className="no-collectors">
                No collectors match your search.
                Try another material or area.
              </p>
            )}
          </>
        )}

      </main>

      <footer className="collectors-footer">
        <p>ReuseHub: give unwanted items a new destination.</p>
      </footer>
    </div>
  );
}

export default Collectors;
