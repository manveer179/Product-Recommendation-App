# main.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import json
from typing import List, Optional

app = FastAPI(title="Product Recommendation API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load and preprocess data
df = pd.read_csv('intern_data_ikarus.csv')

# Fill NaN values
df['description'] = df['description'].fillna('')
df['categories'] = df['categories'].fillna('[]')
df['price'] = pd.to_numeric(df['price'].replace('[\$,]', '', regex=True), errors='coerce')

# Create combined text for similarity
df['combined_text'] = (
    df['title'].fillna('') + ' ' +
    df['description'].fillna('') + ' ' +
    df['categories'].fillna('').str.replace('[\[\]\']', '', regex=True)
)

# TF-IDF Vectorizer
tfidf = TfidfVectorizer(stop_words='english', max_features=5000)
tfidf_matrix = tfidf.fit_transform(df['combined_text'])
cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)

class Product(BaseModel):
    title: str
    brand: str
    description: str
    price: Optional[float]
    categories: str
    images: str
    manufacturer: str
    package_dimensions: str
    country_of_origin: str
    material: str
    color: str
    uniq_id: str

class RecommendationRequest(BaseModel):
    product_id: Optional[str] = None
    category: Optional[str] = None
    search_term: Optional[str] = None
    limit: int = 10

def get_recommendations(product_id, cosine_sim=cosine_sim, limit=10):
    """Get product recommendations based on similarity"""
    if product_id not in df['uniq_id'].values:
        return []
    
    idx = df[df['uniq_id'] == product_id].index[0]
    sim_scores = list(enumerate(cosine_sim[idx]))
    sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
    sim_scores = sim_scores[1:limit+1]  # Skip the first one (itself)
    
    product_indices = [i[0] for i in sim_scores]
    return df.iloc[product_indices].to_dict('records')

def search_products(search_term, limit=10):
    """Search products by term"""
    if not search_term:
        return df.head(limit).to_dict('records')
    
    mask = (
        df['title'].str.contains(search_term, case=False, na=False) |
        df['description'].str.contains(search_term, case=False, na=False) |
        df['categories'].str.contains(search_term, case=False, na=False)
    )
    return df[mask].head(limit).to_dict('records')

def get_products_by_category(category, limit=10):
    """Get products by category"""
    mask = df['categories'].str.contains(category, case=False, na=False)
    return df[mask].head(limit).to_dict('records')

@app.get("/")
async def root():
    return {"message": "Product Recommendation API"}

@app.get("/products")
async def get_products(limit: int = 20, offset: int = 0):
    """Get all products with pagination"""
    products = df.iloc[offset:offset+limit].to_dict('records')
    return {
        "products": products,
        "total": len(df),
        "limit": limit,
        "offset": offset
    }

@app.get("/products/{product_id}")
async def get_product(product_id: str):
    """Get single product by ID"""
    product = df[df['uniq_id'] == product_id]
    if product.empty:
        raise HTTPException(status_code=404, detail="Product not found")
    return product.iloc[0].to_dict()

@app.post("/recommendations")
async def get_recommendations_endpoint(request: RecommendationRequest):
    """Get product recommendations"""
    if request.product_id:
        recommendations = get_recommendations(request.product_id, limit=request.limit)
    elif request.category:
        recommendations = get_products_by_category(request.category, limit=request.limit)
    elif request.search_term:
        recommendations = search_products(request.search_term, limit=request.limit)
    else:
        recommendations = df.head(request.limit).to_dict('records')
    
    return {"recommendations": recommendations}

@app.get("/categories")
async def get_categories():
    """Get all unique categories"""
    all_categories = []
    for cat_list in df['categories']:
        try:
            categories = eval(cat_list) if isinstance(cat_list, str) else cat_list
            all_categories.extend(categories)
        except:
            continue
    
    unique_categories = list(set(all_categories))
    return {"categories": sorted(unique_categories)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)