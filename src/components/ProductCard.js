import React, { useState } from 'react';
import './ProductCard.css';

function ProductCard({ product }) {
  const [isInCart, setIsInCart] = useState(false);
  const [showAllModels, setShowAllModels] = useState(false);

  const handleAddToCart = () => {
    setIsInCart(true);
  };

  const handleViewDetails = () => {
    window.open(`https://www.partselect.com/PS${product.partNumber.replace('PS', '')}.htm`, '_blank');
  };

  return (
    <div className="product-card">
      <div className="product-image">
        <img 
          src={product.imageUrl ? `${process.env.PUBLIC_URL}${product.imageUrl}` : `${process.env.PUBLIC_URL}/images/parts/placeholder.jpg`}
          alt={product.name}
        />
      </div>
      
      <div className="product-info">
        <div className="product-header">
          <span className="part-number">{product.partNumber}</span>
          {product.inStock && <span className="stock-badge">✓ In Stock</span>}
        </div>
        
        <h3 className="product-name">{product.name}</h3>
        
        <div className="product-price">
          <span className="price">${product.price.toFixed(2)}</span>
        </div>
        
        {product.installationDifficulty && (
          <div className="installation-badge">
            <span className={`difficulty ${product.installationDifficulty.toLowerCase()}`}>
              ⚙️ {product.installationDifficulty} Install
            </span>
            {product.estimatedTime && (
              <span className="time">({product.estimatedTime})</span>
            )}
          </div>
        )}
        
        {product.compatibleModels && product.compatibleModels.length > 0 && (
          <div className="compatibility-info">
            <small>
              Compatible with {showAllModels 
                ? product.compatibleModels.join(', ')
                : product.compatibleModels.slice(0, 2).join(', ')
              }
              {product.compatibleModels.length > 2 && !showAllModels && (
                <>
                  {' '}
                  <button 
                    className="show-more-btn"
                    onClick={() => setShowAllModels(true)}
                  >
                    +{product.compatibleModels.length - 2} more
                  </button>
                </>
              )}
              {showAllModels && (
                <>
                  {' '}
                  <button 
                    className="show-more-btn"
                    onClick={() => setShowAllModels(false)}
                  >
                    show less
                  </button>
                </>
              )}
            </small>
          </div>
        )}
        
        <div className="product-actions">
          <button 
            className={`btn-add-cart ${isInCart ? 'in-cart' : ''}`}
            onClick={handleAddToCart}
            disabled={isInCart}
          >
            {isInCart ? '✓ In Cart' : 'Add to Cart'}
          </button>
          <button className="btn-details" onClick={handleViewDetails}>
            View Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
