const P = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1', file: 'M6 2h9l4 4v16H6zM9 12h7M9 16h7',
  plus: 'M12 5v14M5 12h14', alert: 'M12 3L2 21h20zM12 10v5M12 18v.5', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',
  drop: 'M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.500 7-12 7-12z', down: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', gear: 'M4 7h10M18 7h2M14 5v4M4 17h2M10 17h10M8 15v4'
};
export default ({ name }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;
