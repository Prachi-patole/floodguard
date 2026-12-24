export const CATS = ['Road Waterlogging', 'Residential Area Flooding', 'Blocked Drainage', 'Overflowing Drain', 'Traffic Disruption', 'Other Flood-Related Issues'];
export const LEVELS = ['Low', 'Medium', 'High', 'Critical'];
export const color = { Submitted: 'gray', 'Under Review': 'orange', Verified: 'red', 'In Progress': 'blue', Resolved: 'green' };
export const options = list => list.map(x => <option key={x}>{x}</option>);
