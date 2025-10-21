'use client'; // This is crucial for using hooks like useState and useEffect

import { useState, useEffect } from 'react';
import { databases } from '../lib/appwrite';
import { ID, Query } from 'appwrite';

// 1. Define the structure of a Product
interface Product {
  $id?: string; // Appwrite's unique ID, optional because it doesn't exist on new products
  name: string;
  price: number;
  description?: string;
  category?: string;
  inStock: boolean;
}

// This is our main component
export default function Home() {
  // State to hold the list of products fetched from Appwrite
  const [products, setProducts] = useState<Product[]>([]);

  // State for the "Add New Product" form fields
  const [newProduct, setNewProduct] = useState<Omit<Product, '$id'>>({
    name: '',
    price: 0,
    description: '',
    category: '',
    inStock: true,
  });
  
  // State to manage which product is currently being edited
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // State to show a loading message while fetching data
  const [isLoading, setIsLoading] = useState(true);

  // READ: Fetch products from Appwrite
  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const response = await databases.listDocuments(
        process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!,
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID!,
        [Query.orderDesc('$createdAt')] // Optional: show newest first
      );
      // The 'as any' is a simple way to cast the documents
      setProducts(response.documents as any);
    } catch (error) {
      console.error('Error fetching products:', error);
      alert('Failed to fetch products.');
    } finally {
      setIsLoading(false);
    }
  };

  // Run fetchProducts when the component first loads
  useEffect(() => {
    fetchProducts();
  }, []);

  // Handle input changes for the "new product" form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const isCheckbox = type === 'checkbox';
    
    setNewProduct(prev => ({
      ...prev,
      [name]: isCheckbox ? (e.target as HTMLInputElement).checked : (type === 'number' ? parseFloat(value) : value),
    }));
  };

  // CREATE: Add a new product to Appwrite
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || newProduct.price <= 0) {
      alert('Product name and a valid price are required.');
      return;
    }
    try {
      await databases.createDocument(
        process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!,
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID!,
        ID.unique(),
        {
          ...newProduct,
          price: Number(newProduct.price)
        }
      );
      alert('Product created successfully!');
      setNewProduct({ name: '', price: 0, description: '', category: '', inStock: true });
      fetchProducts();
    } catch (error) {
      console.error('Error creating product:', error);
      alert('Failed to create product.');
    }
  };

  // DELETE: Remove a product from Appwrite
  const handleDeleteProduct = async (productId: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await databases.deleteDocument(
          process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!,
          process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID!,
          productId
        );
        alert('Product deleted successfully!');
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Failed to delete product.');
      }
    }
  };

  // Handle input changes for the "editing product" form
  const handleUpdateInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingProduct) return;
    const { name, value, type } = e.target;
    const isCheckbox = type === 'checkbox';
    
    setEditingProduct(prev => ({
      ...prev!,
      [name]: isCheckbox ? (e.target as HTMLInputElement).checked : (type === 'number' ? parseFloat(value) : value),
    }));
  };

  // UPDATE: Modify a product in Appwrite
  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.$id) return;
    
    const { $id, ...dataToUpdate } = editingProduct;

    try {
      await databases.updateDocument(
        process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!,
        process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ID!,
        $id,
        {
          ...dataToUpdate,
          price: Number(dataToUpdate.price)
        }
      );
      alert('Product updated successfully!');
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      console.error('Error updating product:', error);
      alert('Failed to update product.');
    }
  };

  return (
    <main className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-3xl font-bold text-center mb-8 text-white">Product Management</h1>

      <div className="bg-gray-800 p-6 rounded-lg shadow-lg mb-8">
        {editingProduct ? (
          <form onSubmit={handleUpdateProduct}>
            <h2 className="text-2xl font-semibold mb-4 text-white">Edit Product</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" name="name" placeholder="Name" value={editingProduct.name} onChange={handleUpdateInputChange} className="input-style" required />
              <input type="number" step="0.01" name="price" placeholder="Price" value={editingProduct.price} onChange={handleUpdateInputChange} className="input-style" required />
              <input type="text" name="category" placeholder="Category" value={editingProduct.category || ''} onChange={handleUpdateInputChange} className="input-style" />
              <textarea name="description" placeholder="Description" value={editingProduct.description || ''} onChange={handleUpdateInputChange} className="input-style md:col-span-2" />
              <div className="flex items-center md:col-span-2">
                <input type="checkbox" id="editInStock" name="inStock" checked={editingProduct.inStock} onChange={handleUpdateInputChange} className="mr-2 h-4 w-4" />
                <label htmlFor="editInStock" className="text-gray-300">In Stock</label>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button type="button" onClick={() => setEditingProduct(null)} className="btn-secondary mr-2">Cancel</button>
              <button type="submit" className="btn-primary">Update Product</button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreateProduct}>
            <h2 className="text-2xl font-semibold mb-4 text-white">Add New Product</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" name="name" placeholder="Name" value={newProduct.name} onChange={handleInputChange} className="input-style" required />
              <input type="number" step="0.01" name="price" placeholder="Price" value={newProduct.price} onChange={handleInputChange} className="input-style" required />
              <input type="text" name="category" placeholder="Category" value={newProduct.category || ''} onChange={handleInputChange} className="input-style" />
              <textarea name="description" placeholder="Description" value={newProduct.description || ''} onChange={handleInputChange} className="input-style md:col-span-2" />
              <div className="flex items-center md:col-span-2">
                <input type="checkbox" id="inStock" name="inStock" checked={newProduct.inStock} onChange={handleInputChange} className="mr-2 h-4 w-4" />
                <label htmlFor="inStock" className="text-gray-300">In Stock</label>
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <button type="submit" className="btn-primary">Add Product</button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-gray-800 p-6 rounded-lg shadow-lg">
        <h2 className="text-2xl font-semibold mb-4 text-white">Product List</h2>
        {isLoading ? (
          <p className="text-center text-gray-400">Loading products...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div key={product.$id} className="bg-gray-700 p-4 rounded-lg shadow-md flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-bold text-white">{product.name}</h3>
                  <p className="text-lg text-green-400 font-semibold">${product.price}</p>
                  <p className="text-gray-300 mt-2">{product.description}</p>
                  <div className="mt-2">
                    {product.category && <span className="text-sm font-medium mr-2 px-2.5 py-0.5 rounded bg-blue-900 text-blue-300">{product.category}</span>}
                    <span className={`text-sm font-medium mr-2 px-2.5 py-0.5 rounded ${product.inStock ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                      {product.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-end mt-4">
                  <button onClick={() => setEditingProduct(product)} className="btn-secondary mr-2">Edit</button>
                  <button onClick={() => handleDeleteProduct(product.$id!)} className="btn-danger">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {!isLoading && products.length === 0 && (
          <p className="text-center text-gray-400">No products found. Add one above!</p>
        )}
      </div>
    </main>
  );
}