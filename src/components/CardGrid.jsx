function CardGrid({ cards, onCardClick }) {
  return (
    <div className="card-grid">
      {cards.map((card) => (
        <div key={card.id} className="card-item" onClick={() => onCardClick(card)}>
          <img
            src={card.image ? `${card.image}/low.webp` : ""}
            alt={card.name}
            loading="lazy"
            onError={(e) => { e.target.style.display = "none"; }}
          />
          <div className="card-item-info">
            <div className="card-item-name">{card.name}</div>
            <div className="card-item-meta">
              {card.set?.name || card.setName || ""}{" "}
              {card.rarity && `\u00B7 ${card.rarity}`}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default CardGrid;