import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { searchCards, getSets, getRarities, getTypes, getCategories } from "../api";
import CardGrid from "../components/CardGrid";
import CardModal from "../components/CardModal";

function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Text input has its own local state; only committed to URL on form submit
  const [inputQuery, setInputQuery] = useState(searchParams.get("q") || "");

  const [results, setResults] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [sets, setSets] = useState([]);
  const [rarities, setRarities] = useState([]);
  const [types, setTypes] = useState([]);
  const [categories, setCategories] = useState([]);

  // Read committed filter values from URL params
  const query = searchParams.get("q") || "";
  const filterSet = searchParams.get("set") || "";
  const filterRarity = searchParams.get("rarity") || "";
  const filterType = searchParams.get("type") || "";
  const filterCategory = searchParams.get("category") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = 20;

  useEffect(() => {
    const loadFilters = async () => {
      const cached = sessionStorage.getItem("pokemon_filter_options");
      if (cached) {
        const { sets, rarities, types, categories } = JSON.parse(cached);
        setSets(sets);
        setRarities(rarities);
        setTypes(types);
        setCategories(categories);
        return;
      }
      try {
        const [setsRes, raritiesRes, typesRes, categoriesRes] = await Promise.all([
          getSets(), getRarities(), getTypes(), getCategories()
        ]);
        const sets = Array.isArray(setsRes.data) ? setsRes.data : [];
        const rarities = Array.isArray(raritiesRes.data) ? raritiesRes.data : [];
        const types = Array.isArray(typesRes.data) ? typesRes.data : [];
        const categories = Array.isArray(categoriesRes.data) ? categoriesRes.data : [];
        setSets(sets);
        setRarities(rarities);
        setTypes(types);
        setCategories(categories);
        sessionStorage.setItem("pokemon_filter_options", JSON.stringify({ sets, rarities, types, categories }));
      } catch (err) {
        console.error("Failed to load filters:", err);
      }
    };
    loadFilters();
  }, []);

  const doSearch = useCallback(async (q, set, rarity, type, category, searchPage) => {
    if (!q?.trim() && !set) return;
    setHasSearched(true);

    const cacheKey = "pokemon_search_" + new URLSearchParams(
      Object.entries({ q, set, rarity, type, category, page: searchPage })
        .filter(([, v]) => v)
    ).toString();

    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const { cards, totalCount } = JSON.parse(cached);
      setResults(cards);
      setTotalCount(totalCount);
      return;
    }

    setLoading(true);
    try {
      const res = await searchCards(
        q || undefined,
        set || undefined,
        rarity || undefined,
        type || undefined,
        category || undefined,
        searchPage,
        pageSize
      );
      const data = res.data;
      const cards = data.data || [];
      const totalCount = data.totalCount || 0;
      setResults(cards);
      setTotalCount(totalCount);
      sessionStorage.setItem(cacheKey, JSON.stringify({ cards, totalCount }));
    } catch (err) {
      console.error("Search failed:", err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  // Auto-run search on mount if URL already has params from a previous visit
  const initialSearchDone = useRef(false);
  useEffect(() => {
    if (initialSearchDone.current) return;
    initialSearchDone.current = true;
    const q = searchParams.get("q") || "";
    const set = searchParams.get("set") || "";
    const rarity = searchParams.get("rarity") || "";
    const type = searchParams.get("type") || "";
    const category = searchParams.get("category") || "";
    const p = parseInt(searchParams.get("page") || "1", 10);
    if (q || set || rarity || type || category) {
      doSearch(q, set, rarity, type, category, p);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (inputQuery.trim()) {
      newParams.set("q", inputQuery);
    } else {
      newParams.delete("q");
    }
    newParams.set("page", "1");
    setSearchParams(newParams);
    doSearch(inputQuery, filterSet, filterRarity, filterType, filterCategory, 1);
  };

  const handleFilterChange = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set("page", "1");
    setSearchParams(newParams);
  };

  const handlePageChange = (newPage) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("page", String(newPage));
    setSearchParams(newParams);
    doSearch(query, filterSet, filterRarity, filterType, filterCategory, newPage);
  };

  const clearFilters = () => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("set");
    newParams.delete("rarity");
    newParams.delete("type");
    newParams.delete("category");
    newParams.set("page", "1");
    setSearchParams(newParams);
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const hasFilters = filterSet || filterRarity || filterType || filterCategory;

  return (
    <div className="search-page">
      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search for a Pok&#233;mon card..."
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      <div className="filters">
        <select value={filterSet} onChange={(e) => handleFilterChange("set", e.target.value)}>
          <option value="">All Sets</option>
          {sets.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select value={filterRarity} onChange={(e) => handleFilterChange("rarity", e.target.value)}>
          <option value="">All Rarities</option>
          {rarities.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select value={filterType} onChange={(e) => handleFilterChange("type", e.target.value)}>
          <option value="">All Types</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={filterCategory} onChange={(e) => handleFilterChange("category", e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {hasFilters && (
          <button className="filter-clear" onClick={clearFilters}>Clear filters</button>
        )}
      </div>

      {hasSearched && !loading && (
        <div className="search-info">
          <span>{totalCount.toLocaleString()} cards found</span>
          {totalPages > 1 && <span>Page {page} of {totalPages}</span>}
        </div>
      )}

      {loading ? (
        <div className="loading">Searching...</div>
      ) : !hasSearched ? (
        <div className="empty-state">
          <div className="empty-state-icon">&#128269;</div>
          <div className="empty-state-text">Search for a card to get started</div>
        </div>
      ) : results.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">&#128532;</div>
          <div className="empty-state-text">No cards found. Try a different search.</div>
        </div>
      ) : (
        <>
          <CardGrid cards={results} onCardClick={setSelectedCard} />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {selectedCard && (
        <CardModal card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}
    </div>
  );
}

export default SearchPage;
