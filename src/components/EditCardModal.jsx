import { useState } from "react";

function EditCardModal({ card, onClose, onUpdate, onDelete }) {
  const [quantity, setQuantity] = useState(card.quantity);
  const [condition, setCondition] = useState(card.condition);
  const [notes, setNotes] = useState(card.notes || "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await onUpdate(card.id, { quantity, condition, notes });
    } catch {
      setError("Failed to update card.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    setError("");
    try {
      await onDelete(card.id);
    } catch {
      setError("Failed to delete card.");
    } finally {
      setDeleting(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const imageUrl = card.imageLarge || card.imageSmall || "";
  const typesArr = (() => {
    try {
      const parsed = typeof card.types === "string" ? JSON.parse(card.types) : card.types;
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  })();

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
              {card.setName && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Set</span>
                  <span className="modal-meta-value">{card.setName}</span>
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
              {card.priceMid != null && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Price</span>
                  <span className="modal-meta-value">
                    ${card.priceMid.toFixed(2)}
                    {(card.priceLow != null || card.priceHigh != null) && (
                      <span style={{ color: "#999", fontWeight: 400 }}>
                        {" "}({card.priceLow != null && `$${card.priceLow.toFixed(2)}`}
                        {card.priceLow != null && card.priceHigh != null && " – "}
                        {card.priceHigh != null && `$${card.priceHigh.toFixed(2)}`})
                      </span>
                    )}
                  </span>
                </div>
              )}
              {card.priceMarket != null && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Market</span>
                  <span className="modal-meta-value">${card.priceMarket.toFixed(2)}</span>
                </div>
              )}
              {card.priceMid != null && card.quantity > 1 && (
                <div className="modal-meta-row">
                  <span className="modal-meta-label">Total</span>
                  <span className="modal-meta-value">${(card.priceMid * card.quantity).toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="add-form">
              <div className="add-form-title">Edit Card</div>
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
                <label>Notes</label>
                <textarea
                  placeholder="Add notes about this card..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="add-form-actions">
                <button className="btn-add" onClick={handleSave} disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button className="btn-cancel" onClick={onClose}>Cancel</button>
              </div>

              <div className="delete-section">
                <button
                  className={`btn-delete ${confirmDelete ? "btn-delete-confirm" : ""}`}
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : confirmDelete ? "Click again to confirm" : "Remove from Collection"}
                </button>
                {confirmDelete && !deleting && (
                  <button className="btn-cancel" onClick={() => setConfirmDelete(false)}>
                    Nevermind
                  </button>
                )}
              </div>

              {error && <div className="error-msg">{error}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditCardModal;