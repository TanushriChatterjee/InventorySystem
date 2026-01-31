import { useState, useEffect } from 'react';
import api from '../api/axios';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { Download, Plus, Truck, FileText, X } from 'lucide-react';

export default function Suppliers() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [pos, setPos] = useState([]);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showPOForm, setShowPOForm] = useState(false);

  // Form States
  const [newSupplier, setNewSupplier] = useState({ name: '', contact: '', email: '' });
  const [newPO, setNewPO] = useState({ supplierId: '', items: [] });
  const [inventory, setInventory] = useState([]);
  const [poItem, setPoItem] = useState({ variantId: '', quantity: 1, unitCost: 0 });

  const fetchAll = () => {
    api.get('/suppliers/suppliers').then(res => setSuppliers(res.data));
    api.get('/suppliers/po').then(res => setPos(res.data));
  };

  useEffect(() => {
    fetchAll();
    api.get('/inventory').then(res => setInventory(res.data));
  }, []);

  const receivePO = async (id) => {
    try {
      await api.post(`/suppliers/po/${id}/receive`);
      fetchAll();
    } catch (err) {
      console.error(err);
      alert('Failed to receive PO');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    try {
      await api.post('/suppliers/suppliers', newSupplier);
      setShowSupplierForm(false);
      fetchAll();
      setNewSupplier({ name: '', contact: '', email: '' });
    } catch (err) {
      alert('Error creating supplier');
    }
  };

  const addPoItem = () => {
    if (!poItem.variantId) return;
    setNewPO(prev => ({ ...prev, items: [...prev.items, poItem] }));
    setPoItem({ variantId: '', quantity: 1, unitCost: 0 });
  };

  const handleCreatePO = async () => {
    if (!newPO.supplierId || newPO.items.length === 0) return;
    try {
      await api.post('/suppliers/po', newPO);
      setShowPOForm(false);
      fetchAll();
      setNewPO({ supplierId: '', items: [] });
    } catch (err) {
      alert('Error creating PO');
    }
  };

  return (
    <Layout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <h1 className="text-3xl font-bold text-white">Suppliers & Purchase Orders</h1>
        {(user?.role === 'Owner' || user?.role === 'Manager') && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowSupplierForm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition-colors"
            >
              <Plus size={16} /> New Supplier
            </button>
            <button
              onClick={() => setShowPOForm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition-colors"
            >
              <FileText size={16} /> New PO
            </button>
          </div>
        )}
      </div>

      {/* Supplier Form */}
      {showSupplierForm && (user?.role === 'Owner' || user?.role === 'Manager') && (
        <div className="glass-panel p-6 mb-6 border border-slate-700 rounded-xl shadow-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-white">Add Supplier</h3>
            <button onClick={() => setShowSupplierForm(false)} className="p-2 rounded-full hover:bg-slate-700 text-slate-300 transition-colors">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreateSupplier} className="grid gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Name</label>
              <input
                className="input-field"
                placeholder="Name"
                required
                value={newSupplier.name}
                onChange={e => setNewSupplier({ ...newSupplier, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Email</label>
              <input
                className="input-field"
                placeholder="Email"
                value={newSupplier.email}
                onChange={e => setNewSupplier({ ...newSupplier, email: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">Save Supplier</button>
          </form>
        </div>
      )}

      {/* PO Form */}
      {showPOForm && (user?.role === 'Owner' || user?.role === 'Manager') && (
        <div className="glass-panel p-6 mb-6 border border-slate-700 rounded-xl shadow-md">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-white">Create Purchase Order</h3>
            <button onClick={() => setShowPOForm(false)} className="p-2 rounded-full hover:bg-slate-700 text-slate-300 transition-colors">
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Supplier</label>
              <select
                className="input-field"
                value={newPO.supplierId}
                onChange={e => setNewPO({ ...newPO, supplierId: e.target.value })}
              >
                <option value="">Select Supplier...</option>
                {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>

            {/* Add Items */}
            <div className="border border-slate-700 p-4 rounded-lg grid gap-3">
              <h4 className="text-white font-semibold mb-2">Add Items</h4>
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">Product Variant</label>
                  <select
                    className="input-field w-full"
                    value={poItem.variantId}
                    onChange={e => setPoItem({ ...poItem, variantId: e.target.value })}
                  >
                    <option value="">Select Product...</option>
                    {inventory.flatMap(p => p.variants.map(v => (
                      <option key={v._id} value={v._id}>{p.name} - {v.name}</option>
                    )))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Qty</label>
                  <input
                    type="number"
                    placeholder="Qty"
                    className="input-field w-full"
                    value={poItem.quantity === 0 ? '' : poItem.quantity}
                    min={1}
                    onChange={e => {
                      const val = e.target.value;
                      setPoItem({ ...poItem, quantity: val === '' ? 0 : Number(val) });
                    }}
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Unit Cost</label>
                  <input
                    type="number"
                    placeholder="Unit Cost"
                    className="input-field w-full"
                    value={poItem.unitCost === 0 ? '' : poItem.unitCost}
                    min={0}
                    step={0.01}
                    onChange={e => {
                      const val = e.target.value;
                      setPoItem({ ...poItem, unitCost: val === '' ? 0 : Number(val) });
                    }}
                  />
                </div>
                <div>
                  <button className="btn btn-primary w-full" type="button" onClick={addPoItem} style={{height:'38px'}}>Add</button>
                </div>
              </div>
              {newPO.items.length > 0 && (
                <ul className="text-slate-200 text-sm mt-2 space-y-1">
                  {newPO.items.map((item, idx) => {
                    const product = inventory.flatMap(p => p.variants).find(v => v._id === item.variantId);
                    return (
                      <li key={idx}>
                        {product ? product.name : item.variantId} — Qty: {item.quantity}, ${item.unitCost}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <button
              className="btn btn-primary"
              onClick={handleCreatePO}
              disabled={!newPO.supplierId || newPO.items.length === 0}
            >
              Submit PO
            </button>
          </div>
        </div>
      )}

      {/* Suppliers & PO Tables */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {/* Suppliers */}
        <div className="glass-panel p-4 sm:p-6 rounded-xl shadow-md border border-slate-700 min-w-0">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><Truck size={18} /> Suppliers</h2>
          <ul className="space-y-2">
            {suppliers.map(s => (
              <li key={s._id} className="p-2 bg-slate-800/50 rounded flex flex-col">
                <span className="font-semibold text-white">{s.name}</span>
                <span className="text-slate-400 text-sm">{s.email}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Purchase Orders */}
        <div className="glass-panel p-4 sm:p-6 rounded-xl shadow-md border border-slate-700 md:col-span-2 min-w-0 overflow-x-auto">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><FileText size={18} /> Purchase Orders</h2>
          <div className="overflow-x-auto">
            <table className="min-w-[600px] w-full text-left text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-slate-700">
                  <th className="px-4 py-2">PO #</th>
                  <th className="px-4 py-2">Supplier</th>
                  <th className="px-4 py-2">Amount</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {pos.map(po => (
                  <tr key={po._id} className="border-b border-slate-700 text-slate-200">
                    <td className="px-4 py-2">{po.orderNumber}</td>
                    <td className="px-4 py-2">{po.supplierId?.name}</td>
                    <td className="px-4 py-2">${po.totalAmount}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-sm ${po.status === 'Received' ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                        {po.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {po.status !== 'Received' && (
                        <button
                          onClick={() => receivePO(po._id)}
                          className="flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                        >
                          <Download size={14} /> Receive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
