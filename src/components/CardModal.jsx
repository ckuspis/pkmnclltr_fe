import { useState } from "react";
import { addToCollection } from "../api";
import { useAuth } from "../AuthContext";

function CardModal({ card, onClose }) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState("NM");
  const [notes, setNotes] = useState("");
  const [adding, setAdding] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = async () => {
    setAdding(true);
    setError("");
    try {
      await addToCollection(card.id, quantity, condition, notes);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError("Failed to add card. Are you logged in?");
    } finally {
      setAdding(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const imageUrl = card.image ? `${card.image}/high.webp` : "";
  const typesArr = Array.isArray(card.types) ? card.types : [];

  // Extract TCGPlayer pricing (normal > holo > reverse fallback)
  const tcgplayer = card.pricing?.tcgplayer;
  const priceVariant = tcgplayer
    ? tcgplayer.normal || tcgplayer.holofoil || tcgplayer["reverse-holofoil"]
    : null;

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-body">
          <div className="modal-image">
            {imageUrl && <img src={imageUrl} alt={card.name} />}
          </div>
          <div className="modal-details">
            <div className="modal-name">{card.name}</div>
            <div className="modal-meta">
              {card.set?.name && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Set</span>
                  <span className="modal-meta-value">{card.set.name}</span>
                </div>
              )}
              {card.rarity && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Rarity</span>
                  <span className="modal-meta-value">{card.rarity}</span>
                </div>
              )}
              {card.category && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Category</span>
                  <span className="modal-meta-value">{card.category}</span>
                </div>
              )}
              {typesArr.length > 0 && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Type</span>
                  <span className="modal-meta-value">{typesArr.join(", ")}</span>
                </div>
              )}
              {card.hp && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">HP</span>
                  <span className="modal-meta-value">{card.hp}</span>
                </div>
              )}
              {card.stage && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Stage</span>
                  <span className="modal-meta-value">{card.stage}</span>
                </div>
              )}
              {priceVariant?.midPrice != null && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Price</span>
                  <span className="modal-meta-value">
                    ${priceVariant.midPrice.toFixed(2)}
                    {(priceVariant.lowPrice != null || priceVariant.highPrice != null) && (
                      <span style={{ color: "#999", fontWeight: 400 }}>
                        {" "}({priceVariant.lowPrice != null && `$${priceVariant.lowPrice.toFixed(2)}`}
                        {priceVariant.lowPrice != null && priceVariant.highPrice != null && " – "}
                        {priceVariant.highPrice != null && `$${priceVariant.highPrice.toFixed(2)}`})
                      </span>
                    )}
                  </span>
                </div>
              )}
              {priceVariant?.marketPrice != null && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Market</span>
                  <span className="modal-meta-value">${priceVariant.marketPrice.toFixed(2)}</span>
                </div>
              )}
            </div>

            {user ? (
              <div className="add-form">
                <div className="add-form-title">Add to Collection</div>
                <div className="add-form-row">
                  <div className="add-form-field">
                    <label>Quantity</label>
                    <input type="number" min="1" value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 1)} />
                  </div>
                  <div className="add-form-field">
                    <label>Condition</label>
                    <select value={condition} onChange={(e) => setCondition(e.target.value)}>
                      <option value="NM">Near Mint (NM)</option>
                      <option value="LP">Lightly Played (LP)</option>
                      <option value="MP">Moderately Played (MP)</option>
                      <option value="HP">Heavily Played (HP)</option>
                      <option value="DMG">Damaged (DMG)</option>
                    </select>
                  </div>
                </div>
                <div className="add-form-field">
                  <label>Notes (optional)</label>
                  <textarea placeholder="e.g. First edition, slight corner wear..."
                    value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <div className="add-form-actions">
                  <button className="btn-add" onClick={handleAdd} disabled={adding}>
                    {adding ? "Adding..." : "Add to Collection"}
                  </button>
                  <button className="btn-cancel" onClick={onClose}>Close</button>
                </div>
                {success && <div className="success-msg">Added to collection!</div>}
                {error && <div className="error-msg">{error}</div>}
              </div>
            ) : (
              <div className="add-form">
                <div className="login-prompt">
                  <a href="/login">Log in</a> to add cards to your collection.
                </div>
                <div className="add-form-actions">
                  <button className="btn-cancel" onClick={onClose}>Close</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CardModal;
