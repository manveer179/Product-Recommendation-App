// src/App.js
import React, { useState, useEffect } from 'react';
import React, { useState } from 'react';
import './App.css';
import ProductCard from './components/ProductCard';
import SearchBar from './components/SearchBar';
import CategoryFilter from './components/CategoryFilter';

const API_BASE = 'http://localhost:8000';

function App() {
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchInitialProducts();
    fetchCategories();
  }, []);

  const fetchInitialProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/products?limit=20`);
      const data = await response.json();
      setProducts(data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
    setLoading(false);
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/categories`);
      const data = await response.json();
      setCategories(data.categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSearch = async (searchTerm) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          search_term: searchTerm,
          limit: 20
        }),
      });
      const data = await response.json();
      setProducts(data.recommendations);
      setRecommendations([]);
      setSelectedProduct(null);
    } catch (error) {
      console.error('Error searching products:', error);
    }
    setLoading(false);
  };

  const handleCategorySelect = async (category) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: category,
          limit: 20
        }),
      });
      const data = await response.json();
      setProducts(data.recommendations);
      setRecommendations([]);
      setSelectedProduct(null);
    } catch (error) {
      console.error('Error fetching category products:', error);
    }
    setLoading(false);
  };

  const handleProductClick = async (product) => {
    setSelectedProduct(product);
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: product.uniq_id,
          limit: 8
        }),
      });
      const data = await response.json();
      setRecommendations(data.recommendations);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    }
    setLoading(false);
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🛍️ Product Recommender</h1>
        <p>Discover amazing products with AI-powered recommendations</p>
      </header>

      <div className="app-container">
        <div className="search-section">
          <SearchBar onSearch={handleSearch} />
          <CategoryFilter 
            categories={categories} 
            onCategorySelect={handleCategorySelect} 
          />
          <button 
            onClick={fetchInitialProducts}
            className="reset-btn"
          >
            Show All Products
          </button>
        </div>

        {loading && (
          <div className="loading">Loading products...</div>
        )}

        <div className="products-layout">
          <div className="main-products">
            <h2>Products</h2>
            <div className="products-grid">
              {products.map(product => (
                <ProductCard
                  key={product.uniq_id}
                  product={product}
                  onClick={() => handleProductClick(product)}
                  isSelected={selectedProduct?.uniq_id === product.uniq_id}
                />
              ))}
            </div>
          </div>

          {selectedProduct && (
            <div className="recommendations-sidebar">
              <h3>Recommended for you</h3>
              <div className="recommendations-list">
                {recommendations.map(product => (
                  <ProductCard
                    key={product.uniq_id}
                    product={product}
                    isSmall={true}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;


// src/components/ProductCard.js
import React from 'react';

const ProductCard = ({ product, onClick, isSelected, isSmall = false }) => {
  const formatPrice = (price) => {
    if (!price || isNaN(price)) return 'Price not available';
    return `$${parseFloat(price).toFixed(2)}`;
  };

  const getFirstImage = (imagesString) => {
    try {
      const images = eval(imagesString);
      return images && images.length > 0 ? images[0].trim() : '';
    } catch {
      return '';
    }
  };

  const truncateText = (text, maxLength) => {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  const cardClass = `product-card ${isSelected ? 'selected' : ''} ${isSmall ? 'small' : ''}`;

  return (
    <div className={cardClass} onClick={onClick}>
      <div className="product-image">
        <img 
          src={getFirstImage(product.images)} 
          alt={product.title}
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/150?text=No+Image';
          }}
        />
      </div>
      <div className="product-info">
        <h3 className="product-title">{truncateText(product.title, isSmall ? 50 : 80)}</h3>
        <p className="product-brand">{product.brand}</p>
        <p className="product-price">{formatPrice(product.price)}</p>
        <p className="product-category">
          {product.categories ? truncateText(product.categories, 60) : 'No category'}
        </p>
        {!isSmall && (
          <p className="product-description">
            {truncateText(product.description, 100)}
          </p>
        )}
      </div>
    </div>
  );
};


const SearchBar = ({ onSearch }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onSearch(searchTerm.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="search-bar">
      <input
        type="text"
        placeholder="Search for products..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="search-input"
      />
      <button type="submit" className="search-button">
        🔍 Search
      </button>
    </form>
  );
};
