import { useState } from 'react';

interface CheckoutItem {
  name: string;
  unit_price: string;
  quantity: string;
}

interface CheckoutResult {
  id: string;
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  items: Array<{
    name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
  created_at: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function App() {
  const [apiKey, setApiKey] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [items, setItems] = useState<CheckoutItem[]>([
    { name: '', unit_price: '', quantity: '' },
  ]);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pastCheckouts, setPastCheckouts] = useState<CheckoutResult[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setLoginLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ api_key: apiKey }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Authentication failed');
      }

      const data: TokenResponse = await response.json();
      setAccessToken(data.access_token);
      setApiKey(''); // Clear the API key from state
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAccessToken(null);
    setResult(null);
    setPastCheckouts([]);
    setShowHistory(false);
    setError(null);
  };

  const fetchPastCheckouts = async () => {
    if (!accessToken) return;

    setHistoryLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/checkout?limit=20`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setAccessToken(null);
          throw new Error('Session expired. Please login again.');
        }
        throw new Error('Failed to fetch checkouts');
      }

      const data: CheckoutResult[] = await response.json();
      setPastCheckouts(data);
      setShowHistory(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setHistoryLoading(false);
    }
  };

  const addItem = () => {
    setItems([...items, { name: '', unit_price: '', quantity: '' }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof CheckoutItem, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = async () => {
    if (!accessToken) {
      setError('Please login first');
      return;
    }

    setError(null);
    setResult(null);

    // Filter out empty items and validate
    const validItems = items.filter(
      (item) => item.name.trim() || item.unit_price || item.quantity
    );

    // Validate each non-empty item
    const errors: string[] = [];
    validItems.forEach((item, index) => {
      const itemNum = index + 1;
      if (!item.name.trim()) {
        errors.push(`Item ${itemNum}: Name is required`);
      }
      if (!item.unit_price || parseFloat(item.unit_price) <= 0) {
        errors.push(`Item ${itemNum}: Price must be greater than 0`);
      }
      if (!item.quantity || parseInt(item.quantity, 10) <= 0) {
        errors.push(`Item ${itemNum}: Quantity must be at least 1`);
      }
    });

    if (validItems.length === 0) {
      setError('Please add at least one item');
      return;
    }

    if (errors.length > 0) {
      setError(errors.join('\n'));
      return;
    }

    setLoading(true);

    try {
      const payload = {
        items: validItems.map((item) => ({
          name: item.name.trim(),
          unit_price: parseFloat(item.unit_price),
          quantity: parseInt(item.quantity, 10),
        })),
      };

      const response = await fetch(`${API_BASE_URL}/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401) {
          setAccessToken(null); // Token expired, force re-login
          throw new Error('Session expired. Please login again.');
        }
        throw new Error(errorData.message || `Error: ${response.status}`);
      }

      const data: CheckoutResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="container">
      <div className="card">
        <h1>Simple Checkout</h1>

        {!accessToken ? (
          <div className="auth-section">
            <h2>Login</h2>
            <div className="form-group">
              <label htmlFor="apiKey">API Key</label>
              <input
                id="apiKey"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your API key"
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
            <button
              type="button"
              onClick={handleLogin}
              className="btn-submit"
              disabled={loginLoading || !apiKey}
            >
              {loginLoading ? 'Authenticating...' : 'Login'}
            </button>
          </div>
        ) : (
          <>
            <div className="auth-status">
              <span className="authenticated">Authenticated</span>
              <button type="button" onClick={handleLogout} className="btn-logout">
                Logout
              </button>
            </div>

            <div className="items-section">
              <h2>Items</h2>
              {items.map((item, index) => (
                <div key={index} className="item-row">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateItem(index, 'name', e.target.value)}
                    placeholder="Item name"
                    className="item-name"
                  />
                  <div className="input-currency">
                    <span className="currency-symbol">$</span>
                    <input
                      type="number"
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="item-price"
                    />
                  </div>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                    placeholder="Qty"
                    min="1"
                    className="item-quantity"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="btn-remove"
                    disabled={items.length === 1}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" onClick={addItem} className="btn-add">
                + Add Item
              </button>
            </div>

            <div className="button-group">
              <button
                type="button"
                onClick={handleSubmit}
                className="btn-submit"
                disabled={loading}
              >
                {loading ? 'Processing...' : 'Calculate Checkout'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (showHistory) {
                    setShowHistory(false);
                  } else {
                    fetchPastCheckouts();
                  }
                }}
                className="btn-history"
                disabled={historyLoading}
              >
                {historyLoading ? 'Loading...' : showHistory ? 'Hide History' : 'View Past Checkouts'}
              </button>
            </div>
          </>
        )}

        {error && <div className="error">{error}</div>}

        {result && (
          <div className="result">
            <h2>Checkout Result</h2>
            <div className="result-id">ID: {result.id}</div>
            <div className="result-items">
              {result.items.map((item, index) => (
                <div key={index} className="result-item">
                  <span>{item.name}</span>
                  <span>
                    {item.quantity} x {formatCurrency(item.unit_price)} ={' '}
                    {formatCurrency(item.line_total)}
                  </span>
                </div>
              ))}
            </div>
            <div className="result-totals">
              <div className="result-row">
                <span>Subtotal</span>
                <span>{formatCurrency(result.subtotal)}</span>
              </div>
              <div className="result-row">
                <span>Taxes (13%)</span>
                <span>{formatCurrency(result.taxes)}</span>
              </div>
              <div className="result-row">
                <span>Discount {result.discount > 0 ? '(10%)' : ''}</span>
                <span>-{formatCurrency(result.discount)}</span>
              </div>
              <div className="result-row total">
                <span>Total</span>
                <span>{formatCurrency(result.total)}</span>
              </div>
            </div>
            <div className="result-date">
              Created: {new Date(result.created_at).toLocaleString()}
            </div>
          </div>
        )}

        {showHistory && (
          <div className="history-section">
            <h2>Past Checkouts</h2>
            {pastCheckouts.length === 0 ? (
              <p className="no-checkouts">No past checkouts found.</p>
            ) : (
              <div className="checkout-list">
                {pastCheckouts.map((checkout) => (
                  <div key={checkout.id} className="checkout-card">
                    <div className="checkout-header">
                      <span className="checkout-total">{formatCurrency(checkout.total)}</span>
                      <span className="checkout-date">
                        {new Date(checkout.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="checkout-details">
                      <span>{checkout.items.length} item{checkout.items.length !== 1 ? 's' : ''}</span>
                      <span className="checkout-id">ID: {checkout.id.slice(0, 8)}...</span>
                    </div>
                    <div className="checkout-breakdown">
                      <span>Subtotal: {formatCurrency(checkout.subtotal)}</span>
                      <span>Tax: {formatCurrency(checkout.taxes)}</span>
                      {checkout.discount > 0 && (
                        <span>Discount: -{formatCurrency(checkout.discount)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
