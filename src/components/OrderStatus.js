import React from 'react';
import './OrderStatus.css';

function OrderStatus({ order }) {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    
    let date;
    if (dateString.includes('T')) {
      date = new Date(dateString);
    } else {
      date = new Date(dateString + 'T00:00:00Z');
    }
    
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      timeZone: 'UTC'
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'processing':
        return '⏳';
      case 'shipped':
        return '📦';
      case 'delivered':
        return '✅';
      default:
        return '📋';
    }
  };

  const getStatusLabel = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getTrackingUrl = () => {
    if (!order.trackingNumber || !order.carrier) return null;
    
    const carriers = {
      'UPS': `https://www.ups.com/track?tracknum=${order.trackingNumber}`,
      'FedEx': `https://www.fedex.com/fedextrack/?trknbr=${order.trackingNumber}`,
      'USPS': `https://tools.usps.com/go/TrackConfirmAction?tLabels=${order.trackingNumber}`
    };
    
    return carriers[order.carrier] || null;
  };

  const handleTrackPackage = () => {
    const url = getTrackingUrl();
    if (url) {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="order-status-card">
      <div className="order-header">
        <div className="order-number-section">
          <span className="order-label">Order</span>
          <span className="order-number">{order.orderNumber}</span>
        </div>
        <div className={`status-badge status-${order.status}`}>
          <span className="status-icon">{getStatusIcon(order.status)}</span>
          <span className="status-text">{getStatusLabel(order.status)}</span>
        </div>
      </div>

      <div className="order-details">
        <div className="detail-row">
          <span className="detail-label">Order Date:</span>
          <span className="detail-value">{formatDate(order.orderDate)}</span>
        </div>

        {order.trackingNumber && (
          <div className="detail-row">
            <span className="detail-label">Tracking:</span>
            <span className="detail-value tracking-number">
              {order.trackingNumber}
              {order.carrier && <span className="carrier"> ({order.carrier})</span>}
            </span>
          </div>
        )}

        {order.status === 'delivered' && order.deliveredDate ? (
          <div className="detail-row">
            <span className="detail-label">Delivered:</span>
            <span className="detail-value delivered">{formatDate(order.deliveredDate)}</span>
          </div>
        ) : order.estimatedDelivery ? (
          <div className="detail-row">
            <span className="detail-label">Est. Delivery:</span>
            <span className="detail-value">{formatDate(order.estimatedDelivery)}</span>
          </div>
        ) : null}
      </div>

      <div className="order-items">
        <div className="items-header">Items:</div>
        {order.items.map((item, index) => (
          <div key={index} className="order-item">
            <div className="item-with-image">
              <img 
                src={`${process.env.PUBLIC_URL}/images/parts/placeholder.jpg`}
                alt={item.name}
                className="item-image"
              />
              <div className="item-content">
                <div className="item-info">
                  <span className="item-name">{item.name}</span>
                  <span className="item-part-number">({item.partNumber})</span>
                </div>
                <div className="item-details">
                  <span className="item-quantity">Qty: {item.quantity}</span>
                  <span className="item-price">${item.price.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="order-total">
        <div className="total-row">
          <span>Subtotal:</span>
          <span>${order.subtotal.toFixed(2)}</span>
        </div>
        <div className="total-row">
          <span>Shipping:</span>
          <span>${order.shipping.toFixed(2)}</span>
        </div>
        <div className="total-row">
          <span>Tax:</span>
          <span>${order.tax.toFixed(2)}</span>
        </div>
        <div className="total-row total-final">
          <span>Total:</span>
          <span>${order.total.toFixed(2)}</span>
        </div>
      </div>

      {order.trackingNumber && (
        <div className="order-actions">
          <button className="btn-track" onClick={handleTrackPackage}>
            Track Package
          </button>
        </div>
      )}
    </div>
  );
}

export default OrderStatus;
