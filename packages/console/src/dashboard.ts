export function renderDashboardHtml(token: string, port: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TraceCloak — Local Redacted Audit Console</title>
  <style>
    :root {
      --bg: #0d1117;
      --card-bg: #161b22;
      --border: #30363d;
      --text: #c9d1d9;
      --text-muted: #8b949e;
      --primary: #58a6ff;
      --danger: #f85149;
      --warning: #d29922;
      --success: #3fb950;
      --badge-bg: #21262d;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      padding: 24px;
      line-height: 1.5;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand h1 {
      font-size: 20px;
      font-weight: 600;
      color: #fff;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      font-size: 12px;
      border-radius: 12px;
      background: var(--badge-bg);
      border: 1px solid var(--border);
      color: var(--text-muted);
    }
    .badge.success { color: var(--success); border-color: rgba(63, 185, 80, 0.3); }
    .badge.danger { color: var(--danger); border-color: rgba(248, 81, 73, 0.3); }
    .badge.warning { color: var(--warning); border-color: rgba(210, 153, 34, 0.3); }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .stat-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 16px;
    }
    .stat-card .label { font-size: 13px; color: var(--text-muted); }
    .stat-card .value { font-size: 28px; font-weight: 700; color: #fff; margin-top: 4px; }

    .controls {
      display: flex;
      gap: 12px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }
    .search-input {
      flex: 1;
      min-width: 250px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 12px;
      color: #fff;
      font-size: 14px;
    }
    select {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 8px 12px;
      color: #fff;
      font-size: 14px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
    }
    th, td {
      padding: 12px 16px;
      text-align: left;
      border-bottom: 1px solid var(--border);
      font-size: 13px;
    }
    th {
      background: #1c2128;
      color: var(--text-muted);
      font-weight: 600;
    }
    tr:hover { background: rgba(255, 255, 255, 0.02); }
    .code-preview {
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      background: #0d1117;
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid var(--border);
      color: var(--primary);
    }
    .zero-custody-notice {
      margin-top: 24px;
      padding: 12px;
      background: rgba(88, 166, 255, 0.05);
      border: 1px solid rgba(88, 166, 255, 0.2);
      border-radius: 6px;
      font-size: 12px;
      color: var(--text-muted);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#58a6ff" stroke-width="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
      <h1>TraceCloak Local Console</h1>
      <span class="badge success">127.0.0.1:${port}</span>
      <span class="badge">Session Token Protected</span>
    </div>
    <div>
      <span class="badge">Zero Custody Active</span>
    </div>
  </header>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="label">Total Redactions</div>
      <div class="value" id="stat-total">0</div>
    </div>
    <div class="stat-card">
      <div class="label">High Severity (Confirmed)</div>
      <div class="value" id="stat-high" style="color: var(--danger)">0</div>
    </div>
    <div class="stat-card">
      <div class="label">Categories Triggered</div>
      <div class="value" id="stat-categories">0</div>
    </div>
    <div class="stat-card">
      <div class="label">MCP Server Endpoint</div>
      <div class="value" style="font-size: 16px; color: var(--primary); margin-top: 10px;">POST /mcp</div>
    </div>
  </div>

  <div class="controls">
    <input type="text" id="search" class="search-input" placeholder="Search by rule, CWE, preview, or source...">
    <select id="filter-category">
      <option value="">All Categories</option>
      <option value="payment">Payment</option>
      <option value="cloud">Cloud</option>
      <option value="auth">Auth</option>
      <option value="database">Database</option>
      <option value="crypto">Crypto</option>
      <option value="entropy">Entropy</option>
    </select>
    <select id="filter-severity">
      <option value="">All Severities</option>
      <option value="high">High</option>
      <option value="medium">Medium</option>
      <option value="low">Low</option>
    </select>
  </div>

  <table>
    <thead>
      <tr>
        <th>Time</th>
        <th>Rule & CWE</th>
        <th>Category</th>
        <th>Confidence</th>
        <th>Source</th>
        <th>Redacted Preview</th>
      </tr>
    </thead>
    <tbody id="logs-body">
      <tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">No redacted events recorded in session yet.</td></tr>
    </tbody>
  </table>

  <div class="zero-custody-notice">
    <div><strong>Zero Custody Guarantee:</strong> This local console maintains zero persistence of raw credentials. Only masked strings and security metadata are buffered in local memory.</div>
    <div>Local MCP API: <code>127.0.0.1:${port}/mcp</code></div>
  </div>

  <script>
    const token = ${JSON.stringify(token)};

    async function fetchLogs() {
      const search = document.getElementById('search').value;
      const category = document.getElementById('filter-category').value;
      const severity = document.getElementById('filter-severity').value;

      const params = new URLSearchParams({ token });
      if (search) params.append('search', search);
      if (category) params.append('category', category);
      if (severity) params.append('severity', severity);

      try {
        const res = await fetch('/api/logs?' + params.toString(), {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!res.ok) return;
        const data = await res.json();
        renderTable(data.logs);
      } catch (e) {
        console.error('Fetch failed', e);
      }
    }

    async function fetchStats() {
      try {
        const res = await fetch('/api/stats?token=' + encodeURIComponent(token), {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!res.ok) return;
        const stats = await res.json();
        document.getElementById('stat-total').textContent = stats.total;
        document.getElementById('stat-high').textContent = stats.bySeverity['high'] || 0;
        document.getElementById('stat-categories').textContent = Object.keys(stats.byCategory).length;
      } catch (e) {}
    }

    function renderTable(logs) {
      const tbody = document.getElementById('logs-body');
      if (!logs || logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">No matching redacted events.</td></tr>';
        return;
      }

      tbody.innerHTML = logs.map(l => {
        const time = new Date(l.timestamp).toLocaleTimeString();
        const confBadge = l.confidence === 'confirmed' ? 'badge danger' : 'badge warning';
        return '<tr>' +
          '<td>' + time + '</td>' +
          '<td><strong>' + l.ruleName + '</strong> <span class="badge">' + l.cwe + '</span></td>' +
          '<td><span class="badge">' + l.category + '</span></td>' +
          '<td><span class="' + confBadge + '">' + l.confidence + '</span></td>' +
          '<td><code>' + l.source + '</code></td>' +
          '<td><span class="code-preview">' + escapeHtml(l.preview) + '</span></td>' +
        '</tr>';
      }).join('');
    }

    function escapeHtml(str) {
      return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    document.getElementById('search').addEventListener('input', fetchLogs);
    document.getElementById('filter-category').addEventListener('change', fetchLogs);
    document.getElementById('filter-severity').addEventListener('change', fetchLogs);

    fetchLogs();
    fetchStats();
    setInterval(() => { fetchLogs(); fetchStats(); }, 2000);
  </script>
</body>
</html>`;
}

