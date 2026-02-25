import "./RegionList.css";

export default function RegionList({
  regions,
  selectedRegionId,
  onSelect,
}) {
  return (
    <div className="region-list">
      <div className="region-list__header">Regions</div>
      <div className="region-list__list">
        {regions.map((region) => {
          const selected = region.id === selectedRegionId;

          return (
            <button
              key={region.id}
              type="button"
              onClick={() => onSelect(region.id)}
              className={`region-list__item${selected ? " region-list__item--selected" : ""}`}
            >
              <div className="region-list__name">{region.name || "(unnamed region)"}</div>
              <div className="region-list__meta">{region.side}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
