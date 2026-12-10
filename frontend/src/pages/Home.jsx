
import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import "./Home.css";

import homeimage from "../assets/images/homeimage.png";
import books from "../assets/images/books1.png";
import furniture from "../assets/images/furniture.png";
import clothes from "../assets/images/clothes1.png";
import plastic from "../assets/images/plastics1.png";
import paper from "../assets/images/paper.png";
import metal from "../assets/images/metal.png";
import glass from "../assets/images/glass.png";
import ewaste from "../assets/images/ewaste.png";

function Home({ onRegister, onExplore, onListItem, onCollectors }) {
  const [statistics, setStatistics] = useState({
    items_listed: 0,
    collectors_registered: 0,
    items_given_home: 0,
  });

  const [statisticsLoading, setStatisticsLoading] = useState(true);

  // FETCH LIVE HOME PAGE STATISTICS
  useEffect(() => {
    let isMounted = true;

    const fetchStatistics = async () => {
      try {
        // apiFetch already returns parsed JSON data.
        const data = await apiFetch("/home-statistics/");

        if (isMounted) {
          setStatistics({
            items_listed: data.items_listed ?? 0,
            collectors_registered: data.collectors_registered ?? 0,
            items_given_home: data.items_given_home ?? 0,
          });
        }
      } catch (error) {
        console.error("Home statistics error:", error);
      } finally {
        if (isMounted) {
          setStatisticsLoading(false);
        }
      }
    };

    fetchStatistics();

    return () => {
      isMounted = false;
    };
  }, []);

  const materials = [
    { name: "Books", image: books },
    { name: "Furniture", image: furniture },
    { name: "Clothes", image: clothes },
    { name: "Plastic", image: plastic },
    { name: "Paper", image: paper },
    { name: "Metal", image: metal },
    { name: "Glass", image: glass },
    { name: "E-waste", image: ewaste },
  ];

  return (
    <div className="home-page">

      {/* HERO SECTION */}
      <section className="hero-section">
        <div className="hero-content">

          <div className="hero-text">
            <span className="hero-label">
              REUSE <span>•</span> EXCHANGE <span>•</span> RECYCLE
            </span>

            <h1>
              Give unwanted items
              <span> a new destination.</span>
            </h1>

            <p>
              Have something you no longer need? Looking for materials to
              reuse? ReUseHub connects households, collectors and recycling
              centres in one community.
            </p>

            <button
              className="hero-explore-btn"
              onClick={onExplore}
              type="button"
            >
              Explore available items <span>→</span>
            </button>

            <div className="hero-note">
              <span className="hero-note-icon">♻</span>
              Give useful items another chance.
            </div>
          </div>

          <div className="hero-image">
            <img
              src={homeimage}
              alt="Reusable household items arranged for a new purpose"
              className="hero-photo"
            />

            <div className="hero-image-caption">
              <span className="caption-icon">✓</span>
              <span>Small actions. A more sustainable community.</span>
            </div>
          </div>

        </div>

        {/* USER ACTION CARDS */}
        <div className="action-cards">

          <div className="action-card">
            <div className="action-card-top">
              <div className="action-card-icon">♻</div>
              <span className="action-card-tag">FOR HOUSEHOLDS</span>
            </div>

            <h3>I have items to give</h3>

            <p>
              List things you no longer need and help them find a new home
              or a suitable recycling destination.
            </p>

            <div className="card-buttons">
              <button
                className="primary-btn"
                onClick={onListItem}
                type="button"
              >
                List an item <span>→</span>
              </button>

              <button
                className="outline-btn"
                onClick={onCollectors}
                type="button"
              >
                Find a collector
              </button>
            </div>
          </div>

          <div className="action-card">
            <div className="action-card-top">
              <div className="action-card-icon">⌕</div>
              <span className="action-card-tag">FOR COLLECTORS</span>
            </div>

            <h3>I collect or need materials</h3>

            <p>
              Discover materials listed by households and connect with
              people who have items available.
            </p>

            <div className="card-buttons">
              <button
                className="primary-btn"
                onClick={onExplore}
                type="button"
              >
                Browse items <span>→</span>
              </button>

              <button
                className="outline-btn"
                onClick={onRegister}
                type="button"
              >
                Register as a collector
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* LIVE DATABASE STATISTICS */}
      <section className="statistics-section">

        <div className="stat-item">
          <h2>
            {statisticsLoading ? "..." : statistics.items_listed}
          </h2>
          <p>Items listed</p>
        </div>

        <div className="stat-item">
          <h2>
            {statisticsLoading ? "..." : statistics.collectors_registered}
          </h2>
          <p>Collectors registered</p>
        </div>

        <div className="stat-item">
          <h2>
            {statisticsLoading ? "..." : statistics.items_given_home}
          </h2>
          <p>Items given a new home</p>
        </div>

      </section>

      {/* EXPLORE BY MATERIAL */}
      <section className="materials-section">
        <div className="section-heading">
          <span>FIND A NEW PURPOSE</span>
          <h2>Explore by Material</h2>
          <p>
            Discover items and materials available for reuse and recycling.
          </p>
        </div>

        <div className="materials-grid">
          {materials.map((material) => (
            <button
              className="material-card"
              key={material.name}
              onClick={onExplore}
              type="button"
              aria-label={`Explore ${material.name}`}
            >
              <div className="material-image-wrap">
                <img
                  src={material.image}
                  alt={material.name}
                  className="material-image"
                />
              </div>

              <span className="material-name">
                {material.name}
              </span>

              <span className="material-arrow">→</span>
            </button>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-section">
        <div className="section-heading">
          <span>THREE SIMPLE STEPS</span>
          <h2>How it works</h2>
          <p>
            Making it easier for useful things to find their next destination.
          </p>
        </div>

        <div className="steps-grid">

          <div className="step-card">
            <div className="step-number">01</div>
            <h3>List your item</h3>
            <p>Add a photo, category and your area.</p>
          </div>

          <div className="step-card">
            <div className="step-number">02</div>
            <h3>Pick a destination</h3>
            <p>Give away, sell, repair or recycle.</p>
          </div>

          <div className="step-card">
            <div className="step-number">03</div>
            <h3>Get matched</h3>
            <p>
              Connect with collectors and people interested in your materials.
            </p>
          </div>

        </div>
      </section>

      {/* COLLECTOR REGISTRATION */}
      <section className="collector-section">
        <div className="collector-content">
          <span className="collector-label">JOIN THE COMMUNITY</span>

          <h2>Collect or recycle for a living?</h2>

          <p>
            Register your materials and area so households can find you.
          </p>

          <button
            className="collector-btn"
            onClick={onRegister}
            type="button"
          >
            Register as a collector <span>→</span>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-brand">ReUseHub</div>
        <p>Give unwanted items a new destination.</p>
        <span>Reuse more. Waste less.</span>
      </footer>

    </div>
  );
}

export default Home;
