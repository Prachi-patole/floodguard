const GUIDE = {
  'During heavy rain': ['Follow official weather alerts.', 'Avoid travel unless necessary.', 'Stay away from electric poles and wires.'],
  'On waterlogged roads': ['Do not drive through water of unknown depth.', 'Watch for open manholes.', 'Turn back if the current is moving.'],
  'Be prepared': ['Keep a torch, drinking water, medicines and a power bank.', 'Store documents in waterproof bags.', 'Switch off power if water enters, only when safe.']
};
export default () => <><h1>Flood safety</h1>
  <div className="grid">{Object.entries(GUIDE).map(([t, l]) => <div className="card" key={t}><h3>{t}</h3><ul>{l.map(x => <li key={x}>{x}</li>)}</ul></div>)}</div>
  <div className="card">Emergency: <b>112</b>. BMC disaster helpline (Mumbai): <b>1916</b>. Official updates: <a href="https://mausam.imd.gov.in">IMD</a> and <a href="https://ndma.gov.in">NDMA</a>.</div></>;
