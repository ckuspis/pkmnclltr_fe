import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { getCollection, getStats, updateCard, deleteCard } from "../api";
import { useAuth } from "../AuthContext";
import CardGrid from "../components/CardGrid";
import EditCardModal from "../components/EditCardModal";

function CollectionPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cards, setCards] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState(null);

  // Filters & sort from URL params
  const query = searchParams.get("q") || "";
  const sortBy = searchParams.get("sort") || "createdAt";
  const sortOrder = searchParams.get("order") || "desc";

  // Local state for text input; only committed to URL on form submit
  const [inputQuery, setInputQuery] = useState(query);

  const loadCollection = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort: sortBy, order: sortOrder };
      if (query.trim()) params.q = query;
      const [collRes, statsRes] = await Promise.all([
        getCollection(params),
        getStats()
      ]);
      setCards(collRes.data.cards || []);
      setStats(statsRes.data);
    } catch (err) {
      console.error("Failed to load collection:", err);
    } finally {
      setLoading(false);
    }
  }, [query, sortBy, sortOrder]);

  useEffect(() => {
    loadCollection();
  }, [loadCollection]);

  const handleSearch = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (inputQuery.trim()) {
      newParams.set("q", inputQuery);
    } else {
      newParams.delete("q");
    }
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

  const handleUpdate = async (id, data) => {
    try {
      await updateCard(id, data);
      await loadCollection();
      setSelectedCard(null);
    } catch (err) {
      console.error("Failed to update card:", err);
      throw err;
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCard(id);
      await loadCollection();
      setSelectedCard(null);
    } catch (err) {
      console.error("Failed to delete card:", err);
      throw err;
    }
  };

  return (
    <div className="collection-page">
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

      {user && (
        <div className="share-link">
          Share your collection: <a href={`/u/${user.username}/collection`}>/u/{user.username}/collection</a>
        </div>
      )}

      <div className="collection-controls">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Filter your collection..."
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
          <button
            className="sort-dir-btn"
            onClick={handleSortOrderToggle}
            title={sortOrder === "asc" ? "Ascending" : "Descending"}
          >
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
            {query ? "No cards match your filter." : "Your collection is empty. Search for cards to add some!"}
          </div>
        </div>
      ) : (
        <div className="collection-grid">
          {cards.map((card) => (
            <div key={card.id} className="collection-card" onClick={() => setSelectedCard(card)}>
              <div className="collection-card-image">
                <img
                  src={card.imageSmall || ""}
                  alt={card.name}
                  loading="lazy"
                  onError={(e) => { e.target.style.display = "none"; }}
                />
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

      {stats && stats.bySet && stats.bySet.length > 0 && (
        <div className="stats-section">
          <h3 className="stats-section-title">Cards by Set</h3>
          <div className="stats-table">
            {stats.bySet.map((s) => (
              <div key={s.set_id} className="stats-table-row">
                <span className="stats-table-name">{s.set_name}</span>
                <span className="stats-table-value">{s.total} cards</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats && stats.byRarity && stats.byRarity.length > 0 && (
        <div className="stats-section">
          <h3 className="stats-section-title">Cards by Rarity</h3>
          <div className="stats-table">
            {stats.byRarity.map((r) => (
              <div key={r.rarity} className="stats-table-row">
                <span className="stats-table-name">{r.rarity}</span>
                <span className="stats-table-value">{r.total} cards</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedCard && (
        <EditCardModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

export default CollectionPage;
