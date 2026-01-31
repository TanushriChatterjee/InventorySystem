import { useState, useEffect } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { ShoppingCart } from "lucide-react";

export default function OrderEntry() {
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    api.get("/inventory").then((res) => setInventory(res.data));
  }, []);

  const addToCart = (variant, product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variant._id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant._id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [
        ...prev,
        {
          variantId: variant._id,
          name: `${product.name} - ${variant.name}`,
          price: variant.sellingPrice,
          quantity: 1,
        },
      ];
    });
  };

  const removeFromCart = (variantId) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === variantId);
      if (!existing) return prev;
      if (existing.quantity === 1) {
        return prev.filter((i) => i.variantId !== variantId);
      }
      return prev.map((i) =>
        i.variantId === variantId ? { ...i, quantity: i.quantity - 1 } : i,
      );
    });
  };

  const submitOrder = async () => {
    setLoading(true);
    setStatus(null);
    try {
      await api.post("/orders", {
        customerName: "Walk-in",
        items: cart.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      setStatus({ type: "success", msg: "Order processed successfully!" });
      setCart([]);
      // Refresh inventory
      api.get("/inventory").then((res) => setInventory(res.data));
    } catch (err) {
      setStatus({
        type: "error",
        msg: err.response?.data?.message || "Order failed",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <h1 className="text-3xl font-bold text-white">New Order (POS)</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {/* Inventory Section */}
        <div className="md:col-span-2 min-w-0">
          {inventory.map((p) => (
            <div key={p._id} className="mb-6">
              <h3 className="text-slate-400 font-semibold mb-2">{p.name}</h3>
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full">
                {p.variants.map((v) => {
                  const cartItem = cart.find((i) => i.variantId === v._id);
                  return (
                    <div
                      key={v._id}
                      className={`bg-slate-800/80 backdrop-blur-md border border-slate-700 rounded-2xl p-4 shadow flex flex-col justify-between min-h-[120px]`}
                    >
                      <div className="font-bold text-white mb-2 truncate">
                        {v.name}
                      </div>
                      <div className="flex justify-between items-center text-slate-200 text-sm mb-2">
                        <span>${v.sellingPrice}</span>
                        <span
                          className={
                            v.stock === 0
                              ? "text-red-400 font-semibold"
                              : v.stock < 10
                                ? "text-yellow-400 font-semibold"
                                : "text-green-400 font-semibold"
                          }
                        >
                          Qty: {v.stock}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-auto">
                        <button
                          className="px-3 py-1.5 bg-slate-700 text-white rounded disabled:opacity-50 transition"
                          onClick={() => removeFromCart(v._id)}
                          disabled={!cartItem}
                          aria-label={`Remove one ${v.name}`}
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-white select-none">
                          {cartItem ? cartItem.quantity : 0}
                        </span>
                        <button
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50 transition"
                          onClick={() => addToCart(v, p)}
                          disabled={
                            v.stock === 0 ||
                            (cartItem && cartItem.quantity >= v.stock)
                          }
                          aria-label={`Add one ${v.name}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Cart Section */}
        <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-lg p-4 sm:p-6 border border-slate-700 flex flex-col gap-4 min-w-0 max-h-[70vh] overflow-y-auto">
          <h2 className="text-xl font-bold text-white mb-4">Current Order</h2>

          {cart.length === 0 ? (
            <p className="text-slate-400">Cart is empty</p>
          ) : (
            <div className="flex flex-col gap-3">
              {cart.map((item) => (
                <div
                  key={item.variantId}
                  className="flex flex-wrap justify-between items-center text-slate-200 text-sm gap-2"
                >
                  <span className="flex-1 min-w-[120px] truncate">
                    {item.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      className="px-3 py-1.5 bg-slate-700 text-white rounded disabled:opacity-50 transition"
                      onClick={() => removeFromCart(item.variantId)}
                      disabled={item.quantity === 0}
                      aria-label={`Remove one ${item.name}`}
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-white select-none">
                      {item.quantity}
                    </span>
                    <button
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50 transition"
                      onClick={() => {
                        const prod = inventory
                          .flatMap((p) => p.variants)
                          .find((v) => v._id === item.variantId);
                        if (prod)
                          addToCart(prod, { name: item.name.split(" - ")[0] });
                      }}
                      disabled={(() => {
                        const prod = inventory
                          .flatMap((p) => p.variants)
                          .find((v) => v._id === item.variantId);
                        return !prod || item.quantity >= prod.stock;
                      })()}
                      aria-label={`Add one ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                  <span className="min-w-[50px] text-right">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}

              <hr className="my-4 border-slate-700" />

              <div className="flex justify-between font-bold text-lg text-white">
                <span>Total</span>
                <span>
                  $
                  {cart
                    .reduce((a, c) => a + c.price * c.quantity, 0)
                    .toFixed(2)}
                </span>
              </div>

              {(user?.role === "Owner" || user?.role === "Manager") && (
                <>
                  {status && (
                    <div
                      className={`mt-4 text-center rounded px-3 py-2 text-sm ${
                        status.type === "success"
                          ? "bg-green-900/30 text-green-400"
                          : "bg-red-900/30 text-red-400"
                      }`}
                    >
                      {status.msg}
                    </div>
                  )}
                  <button
                    onClick={submitOrder}
                    disabled={loading}
                    className="mt-4 w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow flex items-center justify-center gap-2 transition-all"
                  >
                    {loading ? (
                      "Processing..."
                    ) : (
                      <>
                        <ShoppingCart size={18} /> Checkout
                      </>
                    )}
                  </button>
                </>
              )}

              {user?.role === "Staff" && (
                <div className="mt-4 text-center text-slate-400 text-xs">
                  Staff cannot submit orders.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
