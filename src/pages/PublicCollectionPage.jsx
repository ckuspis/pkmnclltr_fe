import { useState, useEffect, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { getPublicCollection, getPublicStats } from "../api";

function PublicCollectionPage() {
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cards, setCards] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const query = searchParams.get("q") || "";
  const sortBy = searchParams.get("sort") || "createdAt";
  const sortOrder = searchParams.get("order") || "desc";
  const [inputQuery, setInputQuery] = useState(query);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort: sortBy, order: sortOrder };
      if (query.trim()) params.q = query;
      const [collRes, statsRes] = await Promise.all([
        getPublicCollection(username, params),
        getPublicStats(username),
      ]);
      setCards(collRes.data.cards || []);
      setStats(statsRes.data);
      setNotFound(false);
    } catch (err) {
      if (err.response?.status === 404) {
        setNotFound(true);
      }
      console.error("Failed to load public collection:", err);
    } finally {
      setLoading(false);
    }
  }, [username, query, sortBy, sortOrder]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (inputQuery.trim()) newParams.set("q", inputQuery);
    else newParams.delete("q");
    setSearchParams(newParams);
  };

  const handleSortByChange = (value) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("sort", value);
    setSearchParams(newParams);
  };

  const handleSortOrderToggle = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("order", sortOrder === "asc" ? "desc" : "asc");
    setSearchParams(newParams);
  };

  if (notFound) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">&#128566;</div>
        <div className="empty-state-text">User "{username}" not found.</div>
      </div>
    );
  }

  return (
    <div className="collection-page">
      <div className="public-header">
        <h2>{stats?.displayName || username}'s Collection</h2>
      </div>

      {stats && (
        <div className="stats-bar">
          <div className="stat-item">
            <div className="stat-value">{stats.unique_cards}</div>
            <div className="stat-label">Unique Cards</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.total_cards}</div>
            <div className="stat-label">Total Cards</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.total_sets}</div>
            <div className="stat-label">Sets</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">${(stats.total_value || 0).toFixed(2)}</div>
            <div className="stat-label">Est. Value</div>
          </div>
        </div>
      )}

      <div className="collection-controls">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Filter collection..."
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
          />
          <button type="submit">Filter</button>
        </form>

        <div className="sort-controls">
          <select value={sortBy} onChange={(e) => handleSortByChange(e.target.value)}>
            <option value="createdAt">Date Added</option>
            <option value="name">Name</option>
            <option value="set_name">Set</option>
            <option value="rarity">Rarity</option>
            <option value="quantity">Quantity</option>
            <option value="price">Price</option>
          </select>
          <button className="sort-dir-btn" onClick={handleSortOrderToggle}
            title={sortOrder === "asc" ? "Ascending" : "Descending"}>
            {sortOrder === "asc" ? "\u2191" : "\u2193"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading collection...</div>
      ) : cards.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">&#128451;</div>
          <div className="empty-state-text">
            {query ? "No cards match your filter." : "This collection is empty."}
          </div>
        </div>
      ) : (
        <div className="collection-grid">
          {cards.map((card) => (
            <div key={card.id} className="collection-card">
              <div className="collection-card-image">
                <img src={card.imageSmall || ""} alt={card.name} loading="lazy"
                  onError={(e) => { e.target.style.display = "none"; }} />
                <div className="collection-card-qty">{card.quantity}x</div>
              </div>
              <div className="collection-card-info">
                <div className="collection-card-name">{card.name}</div>
                <div className="collection-card-meta">{card.setName || ""}</div>
                {card.priceMid != null && (
                  <div className="collection-card-price">${card.priceMid.toFixed(2)}</div>
                )}
                <div className="collection-card-tags">
                  <span className="tag tag-condition">{card.condition}</span>
                  {card.rarity && <span className="tag tag-rarity">{card.rarity}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PublicCollectionPage;
