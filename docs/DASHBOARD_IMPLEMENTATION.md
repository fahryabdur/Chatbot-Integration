# 📊 Dashboard Implementation Guide - Admin Approval System

## 🎯 Overview

Dokumentasi ini menjelaskan cara mengimplementasikan dashboard untuk sistem approval admin yang menggunakan endpoint `/api/admin/approval` dengan fitur real-time monitoring push message status.

## 🚀 Features

- ✅ **Admin Approval** - Approve/reject winner dengan template message
- 📱 **Real-time Status** - Monitor status pengiriman push message
- 🔍 **Error Tracking** - Detail error handling dengan action items
- 📊 **Push Message History** - Riwayat semua push messages
- 🎯 **Winner Management** - Kelola data winner dan push count

## 📋 API Endpoints

### 1. Admin Approval

```http
POST /api/admin/approval
Content-Type: application/json

{
  "winnerId": 123
}
```

### 2. Get Push Message by ID

```http
GET /api/admin/push-message/{pushMessageId}
```

### 3. Get All Push Messages

```http
GET /api/admin/push-messages
```

### 4. Get Push Message Errors

```http
GET /api/admin/push-message-errors
```

## 🎨 Frontend Implementation

### 1. Approval Component

```jsx
import React, { useState } from 'react';
import { Button, Card, Alert, Spinner, Badge } from 'react-bootstrap';

const AdminApproval = ({ winner, onApprovalSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [approvalResult, setApprovalResult] = useState(null);
  const [error, setError] = useState(null);

  const handleApproval = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/admin/approval', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          winnerId: winner.id,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setApprovalResult(data.data);
        onApprovalSuccess && onApprovalSuccess(data.data);

        // Start monitoring push message status
        if (data.data.pushMessage) {
          monitorPushMessageStatus(data.data.pushMessage.id);
        }
      } else {
        setError(data.message || 'Gagal memproses approval');
      }
    } catch (err) {
      setError('Terjadi kesalahan sistem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="mb-3">
      <Card.Header>
        <h5>Admin Approval - Winner #{winner.id}</h5>
      </Card.Header>
      <Card.Body>
        {/* Winner Info */}
        <div className="mb-3">
          <p>
            <strong>Nama:</strong> {winner.user.fullname}
          </p>
          <p>
            <strong>HP:</strong> {winner.user.hp}
          </p>
          <p>
            <strong>Status:</strong>
            <Badge bg={winner.invalidReasonId ? 'danger' : 'success'}>
              {winner.invalidReasonId ? 'Invalid' : 'Valid'}
            </Badge>
          </p>
        </div>

        {/* Approval Button */}
        <Button
          variant="primary"
          onClick={handleApproval}
          disabled={loading || winner.push_count >= 1}
        >
          {loading ? (
            <>
              <Spinner size="sm" className="me-2" />
              Processing...
            </>
          ) : (
            'Approve Winner'
          )}
        </Button>

        {/* Error Display */}
        {error && (
          <Alert variant="danger" className="mt-3">
            {error}
          </Alert>
        )}

        {/* Approval Result */}
        {approvalResult && <ApprovalResult result={approvalResult} />}
      </Card.Body>
    </Card>
  );
};

export default AdminApproval;
```

### 2. Approval Result Component

```jsx
import React from 'react';
import { Alert, Badge, Card } from 'react-bootstrap';

const ApprovalResult = ({ result }) => {
  const { pushMessage } = result;

  const getStatusVariant = (status) => {
    switch (status) {
      case 0:
        return 'secondary';
      case 1:
        return 'success';
      case 2:
        return 'danger';
      default:
        return 'secondary';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
        return 'Created';
      case 1:
        return 'Success';
      case 2:
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  return (
    <Card className="mt-3">
      <Card.Header>
        <h6>Approval Result</h6>
      </Card.Header>
      <Card.Body>
        <div className="mb-2">
          <strong>Status:</strong>{' '}
          <Badge bg={getStatusVariant(pushMessage.status)}>
            {getStatusText(pushMessage.status)}
          </Badge>
        </div>

        <div className="mb-2">
          <strong>Template:</strong> {pushMessage.template_name}
        </div>

        <div className="mb-2">
          <strong>To:</strong> {pushMessage.to}
        </div>

        <div className="mb-2">
          <strong>Send Date:</strong> {pushMessage.sendDate}
        </div>

        {/* Error Details */}
        {pushMessage.status === 2 && pushMessage.error_details && (
          <Alert variant="danger" className="mt-3">
            <Alert.Heading>Error Details</Alert.Heading>
            <p>
              <strong>Type:</strong> {pushMessage.error_details.type}
            </p>
            <p>
              <strong>Description:</strong>{' '}
              {pushMessage.error_details.description}
            </p>
            <p>
              <strong>Action:</strong> {pushMessage.error_details.action}
            </p>
            <hr />
            <p className="mb-0">
              <strong>Technical Error:</strong> {pushMessage.error_message}
            </p>
          </Alert>
        )}

        {/* Success Message */}
        {pushMessage.status === 1 && (
          <Alert variant="success" className="mt-3">
            <Alert.Heading>Success!</Alert.Heading>
            <p className="mb-0">
              Push message berhasil dikirim ke {pushMessage.to}
            </p>
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default ApprovalResult;
```

### 3. Push Message Monitor Component

```jsx
import React, { useState, useEffect } from 'react';
import { Card, Badge, Button, Spinner } from 'react-bootstrap';

const PushMessageMonitor = ({ pushMessageId, onStatusChange }) => {
  const [pushMessage, setPushMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [polling, setPolling] = useState(true);

  const fetchPushMessage = async () => {
    try {
      const response = await fetch(`/api/admin/push-message/${pushMessageId}`);
      const data = await response.json();

      if (response.ok) {
        setPushMessage(data.data.data);
        setError(null);

        // Stop polling if message is delivered or failed
        if (data.data.data.status === 1 || data.data.data.status === 2) {
          setPolling(false);
          onStatusChange && onStatusChange(data.data.data);
        }
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Gagal mengambil status push message');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!pushMessageId) return;

    fetchPushMessage();

    // Polling every 2 seconds if still processing
    const interval = setInterval(() => {
      if (polling) {
        fetchPushMessage();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [pushMessageId, polling]);

  const getStatusVariant = (status) => {
    switch (status) {
      case 0:
        return 'warning';
      case 1:
        return 'success';
      case 2:
        return 'danger';
      default:
        return 'secondary';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
        return 'Processing';
      case 1:
        return 'Delivered';
      case 2:
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <Card className="mt-3">
        <Card.Body className="text-center">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading push message status...
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="mt-3">
        <Card.Body>
          <Alert variant="danger">{error}</Alert>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="mt-3">
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h6>Push Message Status</h6>
        {polling && (
          <Badge bg="info">
            <Spinner size="sm" className="me-1" />
            Monitoring
          </Badge>
        )}
      </Card.Header>
      <Card.Body>
        <div className="mb-2">
          <strong>Status:</strong>{' '}
          <Badge bg={getStatusVariant(pushMessage.status)}>
            {getStatusText(pushMessage.status)}
          </Badge>
        </div>

        <div className="mb-2">
          <strong>Template:</strong> {pushMessage.template_name}
        </div>

        <div className="mb-2">
          <strong>To:</strong> {pushMessage.to}
        </div>

        <div className="mb-2">
          <strong>Created:</strong>{' '}
          {new Date(pushMessage.created_at).toLocaleString()}
        </div>

        {pushMessage.updated_at && (
          <div className="mb-2">
            <strong>Last Updated:</strong>{' '}
            {new Date(pushMessage.updated_at).toLocaleString()}
          </div>
        )}

        {/* Error Details */}
        {pushMessage.status === 2 && pushMessage.error_details && (
          <div className="mt-3">
            <h6>Error Information</h6>
            <div className="alert alert-danger">
              <p>
                <strong>Type:</strong> {pushMessage.error_details.type}
              </p>
              <p>
                <strong>Description:</strong>{' '}
                {pushMessage.error_details.description}
              </p>
              <p>
                <strong>Action Required:</strong>{' '}
                {pushMessage.error_details.action}
              </p>
            </div>
          </div>
        )}

        {/* Manual Refresh Button */}
        <Button
          variant="outline-primary"
          size="sm"
          onClick={fetchPushMessage}
          className="mt-2"
        >
          Refresh Status
        </Button>
      </Card.Body>
    </Card>
  );
};

export default PushMessageMonitor;
```

### 4. Push Message History Component

```jsx
import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Alert } from 'react-bootstrap';

const PushMessageHistory = () => {
  const [pushMessages, setPushMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPushMessages = async () => {
    try {
      const response = await fetch('/api/admin/push-messages');
      const data = await response.json();

      if (response.ok) {
        setPushMessages(data.data.data);
        setError(null);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Gagal mengambil riwayat push messages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPushMessages();
  }, []);

  const getStatusVariant = (status) => {
    switch (status) {
      case 0:
        return 'warning';
      case 1:
        return 'success';
      case 2:
        return 'danger';
      default:
        return 'secondary';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 0:
        return 'Processing';
      case 1:
        return 'Delivered';
      case 2:
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <Card>
        <Card.Body className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading push message history...</p>
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Card.Body>
          <Alert variant="danger">{error}</Alert>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card>
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h5>Push Message History</h5>
        <Button variant="outline-primary" size="sm" onClick={fetchPushMessages}>
          Refresh
        </Button>
      </Card.Header>
      <Card.Body>
        <Table responsive striped hover>
          <thead>
            <tr>
              <th>ID</th>
              <th>Template</th>
              <th>To</th>
              <th>Status</th>
              <th>Winner ID</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pushMessages.map((message) => (
              <tr key={message.id}>
                <td>
                  <code>{message.id.substring(0, 8)}...</code>
                </td>
                <td>{message.template_name}</td>
                <td>{message.to}</td>
                <td>
                  <Badge bg={getStatusVariant(message.status)}>
                    {getStatusText(message.status)}
                  </Badge>
                </td>
                <td>{message.winnerId || '-'}</td>
                <td>{new Date(message.created_at).toLocaleString()}</td>
                <td>
                  <Button
                    variant="outline-info"
                    size="sm"
                    onClick={() =>
                      window.open(
                        `/api/admin/push-message/${message.id}`,
                        '_blank',
                      )
                    }
                  >
                    View Details
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>

        {pushMessages.length === 0 && (
          <div className="text-center py-4">
            <p className="text-muted">No push messages found</p>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default PushMessageHistory;
```

### 5. Error Dashboard Component

```jsx
import React, { useState, useEffect } from 'react';
import { Card, Table, Badge, Button, Alert } from 'react-bootstrap';

const ErrorDashboard = () => {
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchErrors = async () => {
    try {
      const response = await fetch('/api/admin/push-message-errors');
      const data = await response.json();

      if (response.ok) {
        setErrors(data.data.data);
        setError(null);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Gagal mengambil error logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchErrors();
  }, []);

  const getErrorTypeVariant = (errorMessage) => {
    if (errorMessage.includes('Insufficient whatsapp balance')) {
      return 'warning';
    } else if (errorMessage.includes('healthy ecosystem engagement')) {
      return 'info';
    } else if (errorMessage.includes('parameter text')) {
      return 'secondary';
    } else {
      return 'danger';
    }
  };

  const getErrorTypeText = (errorMessage) => {
    if (errorMessage.includes('Insufficient whatsapp balance')) {
      return 'Balance Issue';
    } else if (errorMessage.includes('healthy ecosystem engagement')) {
      return 'Ecosystem Policy';
    } else if (errorMessage.includes('parameter text')) {
      return 'Parameter Error';
    } else {
      return 'General Error';
    }
  };

  if (loading) {
    return (
      <Card>
        <Card.Body className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading error logs...</p>
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Card.Body>
          <Alert variant="danger">{error}</Alert>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card>
      <Card.Header className="d-flex justify-content-between align-items-center">
        <h5>Error Dashboard</h5>
        <Button variant="outline-primary" size="sm" onClick={fetchErrors}>
          Refresh
        </Button>
      </Card.Header>
      <Card.Body>
        <Table responsive striped hover>
          <thead>
            <tr>
              <th>ID</th>
              <th>Template</th>
              <th>To</th>
              <th>Error Type</th>
              <th>Error Message</th>
              <th>Winner ID</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {errors.map((error) => (
              <tr key={error.id}>
                <td>
                  <code>{error.id.substring(0, 8)}...</code>
                </td>
                <td>{error.template_name}</td>
                <td>{error.to}</td>
                <td>
                  <Badge bg={getErrorTypeVariant(error.error_message)}>
                    {getErrorTypeText(error.error_message)}
                  </Badge>
                </td>
                <td>
                  <div style={{ maxWidth: '300px', wordWrap: 'break-word' }}>
                    {error.error_message}
                  </div>
                </td>
                <td>{error.winnerId || '-'}</td>
                <td>{new Date(error.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </Table>

        {errors.length === 0 && (
          <div className="text-center py-4">
            <p className="text-muted">No errors found</p>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default ErrorDashboard;
```

## 🎯 Main Dashboard Page

```jsx
import React, { useState } from 'react';
import { Container, Row, Col, Tabs, Tab } from 'react-bootstrap';
import AdminApproval from './components/AdminApproval';
import PushMessageMonitor from './components/PushMessageMonitor';
import PushMessageHistory from './components/PushMessageHistory';
import ErrorDashboard from './components/ErrorDashboard';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('approval');
  const [currentPushMessage, setCurrentPushMessage] = useState(null);
  const [winners, setWinners] = useState([]);

  const handleApprovalSuccess = (result) => {
    setCurrentPushMessage(result.pushMessage);
    setActiveTab('monitor');
  };

  const handleStatusChange = (pushMessage) => {
    setCurrentPushMessage(pushMessage);
    // Optionally show notification
    if (pushMessage.status === 1) {
      alert('Push message berhasil dikirim!');
    } else if (pushMessage.status === 2) {
      alert('Push message gagal dikirim. Periksa error details.');
    }
  };

  return (
    <Container fluid className="py-4">
      <Row>
        <Col>
          <h2>Admin Dashboard - Winner Approval System</h2>

          <Tabs
            activeKey={activeTab}
            onSelect={(k) => setActiveTab(k)}
            className="mb-3"
          >
            <Tab eventKey="approval" title="Approval">
              <Row>
                <Col md={8}>
                  <AdminApproval
                    winner={winners[0]} // Example winner
                    onApprovalSuccess={handleApprovalSuccess}
                  />
                </Col>
                <Col md={4}>
                  {currentPushMessage && (
                    <PushMessageMonitor
                      pushMessageId={currentPushMessage.id}
                      onStatusChange={handleStatusChange}
                    />
                  )}
                </Col>
              </Row>
            </Tab>

            <Tab eventKey="history" title="Push Message History">
              <PushMessageHistory />
            </Tab>

            <Tab eventKey="errors" title="Error Dashboard">
              <ErrorDashboard />
            </Tab>
          </Tabs>
        </Col>
      </Row>
    </Container>
  );
};

export default AdminDashboard;
```

## 🔧 Error Handling & User Experience

### 1. Error Types & Actions

```javascript
const getErrorDetails = (errorMessage, errorCode) => {
  const errorMap = {
    'Insufficient whatsapp balance': {
      type: 'insufficient_balance',
      description: 'Saldo WhatsApp Business tidak mencukupi',
      action: 'Hubungi administrator untuk top up saldo',
      severity: 'high',
      autoRetry: false,
    },
    'healthy ecosystem engagement': {
      type: 'ecosystem_engagement',
      description: 'Melanggar kebijakan engagement ecosystem WhatsApp',
      action: 'Coba kirim ulang setelah beberapa saat',
      severity: 'medium',
      autoRetry: true,
    },
    'parameter text': {
      type: 'invalid_parameter',
      description: 'Parameter template tidak valid',
      action: 'Periksa format parameter template',
      severity: 'high',
      autoRetry: false,
    },
  };

  return (
    errorMap[errorMessage] || {
      type: 'general_error',
      description: 'Terjadi kesalahan umum',
      action: 'Coba kirim ulang atau hubungi administrator',
      severity: 'medium',
      autoRetry: true,
    }
  );
};
```

### 2. Real-time Notifications

```javascript
// WebSocket or Server-Sent Events for real-time updates
const usePushMessageUpdates = (pushMessageId) => {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!pushMessageId) return;

    const eventSource = new EventSource(
      `/api/admin/push-message/${pushMessageId}/stream`,
    );

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setStatus(data);
    };

    return () => eventSource.close();
  }, [pushMessageId]);

  return status;
};
```

### 3. Retry Mechanism

```javascript
const retryPushMessage = async (pushMessageId) => {
  try {
    const response = await fetch(
      `/api/admin/push-message/${pushMessageId}/retry`,
      {
        method: 'POST',
      },
    );

    if (response.ok) {
      // Start monitoring again
      setCurrentPushMessage({ id: pushMessageId, status: 0 });
    }
  } catch (error) {
    console.error('Retry failed:', error);
  }
};
```

## 📱 Mobile Responsive Design

```css
/* Responsive adjustments */
@media (max-width: 768px) {
  .approval-card {
    margin-bottom: 1rem;
  }

  .status-badge {
    font-size: 0.8rem;
  }

  .error-details {
    font-size: 0.9rem;
  }

  .table-responsive {
    font-size: 0.85rem;
  }
}
```

## 🚀 Deployment Checklist

- [ ] **Environment Variables**
  - [ ] API Base URL
  - [ ] Authentication tokens
  - [ ] WebSocket endpoints

- [ ] **Error Handling**
  - [ ] Network error handling
  - [ ] API error responses
  - [ ] User-friendly error messages

- [ ] **Performance**
  - [ ] Polling intervals optimized
  - [ ] Memory leaks prevented
  - [ ] Loading states implemented

- [ ] **Security**
  - [ ] API authentication
  - [ ] Input validation
  - [ ] XSS protection

## 📊 Analytics & Monitoring

```javascript
// Track approval actions
const trackApproval = (winnerId, result) => {
  analytics.track('admin_approval', {
    winnerId,
    success: result.pushMessage.status === 1,
    errorType: result.pushMessage.error_details?.type,
    timestamp: new Date().toISOString(),
  });
};

// Track error patterns
const trackError = (error) => {
  analytics.track('push_message_error', {
    errorType: error.type,
    errorMessage: error.message,
    frequency: 'daily',
  });
};
```

## 🎯 Best Practices

1. **User Experience**
   - Show loading states during API calls
   - Provide clear error messages with actionable steps
   - Implement real-time status updates
   - Use appropriate color coding for status

2. **Performance**
   - Implement polling with reasonable intervals
   - Use pagination for large data sets
   - Cache frequently accessed data
   - Optimize re-renders with React.memo

3. **Error Handling**
   - Graceful degradation for network issues
   - Retry mechanisms for transient errors
   - User-friendly error messages
   - Logging for debugging

4. **Security**
   - Validate all user inputs
   - Sanitize data before display
   - Use HTTPS for all API calls
   - Implement proper authentication

---

## 📞 Support

Untuk pertanyaan atau bantuan implementasi, silakan hubungi tim development atau buat issue di repository.

**Happy Coding! 🚀✨**
