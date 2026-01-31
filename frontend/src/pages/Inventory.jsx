import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import Layout from '../components/Layout';
import { Package, Smartphone, Shirt, Plus, X } from 'lucide-react';

export default function Inventory() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '', category: 'General', description: '',
    variantName: 'Standard', sku: '', costPrice: 0, sellingPrice: 0, stock: 0
  });

  const fetchProducts = () => {
    api.get('/inventory').then(res => setProducts(res.data)).catch(console.error);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inventory', {
        name: newItem.name,
        category: newItem.category,
        description: newItem.description,
        variants: [{
          name: newItem.variantName,
          sku: newItem.sku,
          costPrice: Number(newItem.costPrice),
          sellingPrice: Number(newItem.sellingPrice),
          stock: Number(newItem.stock)
        }]
      });
      setShowForm(false);
      fetchProducts();
      setNewItem({
        name: '', category: 'General', description: '',
        variantName: 'Standard', sku: '', costPrice: 0, sellingPrice: 0, stock: 0
      });
    } catch (err) {
      alert('Failed to create product: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <Layout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <h1 className="text-3xl font-bold text-white">Inventory</h1>
        {(user?.role === 'Owner' || user?.role === 'Manager') && (
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition-all"
            onClick={() => setShowForm(!showForm)}
          >
            <Plus size={18} /> Add Product
          </button>
        )}
      </div>

      {/* New Product Form */}
      {(user?.role === 'Owner' || user?.role === 'Manager') && showForm && (
        <div className="bg-slate-800/90 backdrop-blur-md rounded-2xl shadow-lg p-6 mb-8 border border-slate-700 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">New Product</h2>
            <button
              onClick={() => setShowForm(false)}
              className="p-2 rounded-full hover:bg-slate-700 text-slate-300 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Product Name</label>
              <input
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.name} onChange={e => setNewItem({ ...newItem, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Category</label>
              <input
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.category} onChange={e => setNewItem({ ...newItem, category: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Description</label>
              <textarea
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={newItem.description} onChange={e => setNewItem({ ...newItem, description: e.target.value })}
              />
            </div>

            <h3 className="md:col-span-2 mt-4 border-b border-slate-700 pb-2 text-white font-semibold">Initial Variant</h3>

            <div>
              <label className="block text-slate-300 mb-1">Variant Name</label>
              <input
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.variantName} onChange={e => setNewItem({ ...newItem, variantName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">SKU</label>
              <input
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.sku} onChange={e => setNewItem({ ...newItem, sku: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Cost Price</label>
              <input
                type="number"
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.costPrice} onChange={e => setNewItem({ ...newItem, costPrice: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Selling Price</label>
              <input
                type="number"
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.sellingPrice} onChange={e => setNewItem({ ...newItem, sellingPrice: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Initial Stock</label>
              <input
                type="number"
                className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                required value={newItem.stock} onChange={e => setNewItem({ ...newItem, stock: e.target.value })}
              />
            </div>

            <div className="md:col-span-2 mt-4">
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition-all"
              >
                Create Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Products Grid */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
        {products.map(product => (
          <div
            key={product._id}
            className="bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-lg p-4 sm:p-6 flex flex-col gap-4 hover:scale-105 transition-transform min-w-0"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="p-2 rounded-lg text-white"
                  style={{ background: '#3b82f620', color: '#3b82f6' }}
                >
                  {product.category === 'Electronics' ? <Smartphone size={20} /> : <Shirt size={20} />}
                </div>
                <h3 className="text-white font-semibold">{product.name}</h3>
              </div>
              <span className="px-2 py-1 text-xs rounded-full font-medium" style={{ background: '#334155', color: '#94a3b8' }}>
                {product.category}
              </span>
            </div>

            {/* Variants Table */}
            <div className="overflow-x-auto">
              <table className="min-w-[400px] w-full text-sm text-slate-300">
                <thead>
                  <tr className="text-left border-b border-slate-700">
                    <th className="py-2 px-1">Variant</th>
                    <th className="py-2 px-1">SKU</th>
                    <th className="py-2 px-1">Stock</th>
                    <th className="py-2 px-1">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map(v => (
                    <tr key={v._id} className="border-b border-slate-700">
                      <td className="py-1 px-1">{v.name.replace(product.name, '').trim() || 'Standard'}</td>
                      <td className="py-1 px-1">{v.sku}</td>
                      <td className={`py-1 px-1 font-semibold ${v.stock < 10 ? 'text-red-500' : 'text-green-400'}`}>{v.stock}</td>
                      <td className="py-1 px-1">${v.sellingPrice}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
