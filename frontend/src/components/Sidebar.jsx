import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Package, ShoppingCart, Truck, LogOut } from 'lucide-react';


export default function Sidebar() {
    const { user, logout } = useAuth();
    const location = useLocation();

    const links = [
        { path: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
        { path: '/inventory', icon: <Package size={20} />, label: 'Inventory' },
        { path: '/orders', icon: <ShoppingCart size={20} />, label: 'Orders' },
        { path: '/suppliers', icon: <Truck size={20} />, label: 'Suppliers' },
    ];

    return (
        <aside className="h-screen w-64 bg-slate-800 flex flex-col justify-between shadow-lg fixed top-0 left-0 z-20">
            <div>
                <div className="flex items-center gap-2 px-6 py-6 text-2xl font-bold text-primary-400 tracking-tight">
                    <span className="text-3xl">📦</span> <span>Inventory SaaS</span>
                </div>
                <nav className="flex flex-col gap-1 mt-4">
                    {links.map((link) => (
                        <Link
                            key={link.path}
                            to={link.path}
                            className={`flex items-center gap-3 px-6 py-3 rounded-lg mx-2 text-base font-medium transition-colors duration-150 hover:bg-slate-700 hover:text-blue-400 ${location.pathname === link.path ? 'bg-slate-700 text-blue-400' : 'text-slate-200'}`}
                        >
                            {link.icon}
                            <span>{link.label}</span>
                        </Link>
                    ))}
                </nav>
            </div>
            <div className="flex items-center gap-3 px-6 py-5 border-t border-slate-700 bg-slate-900">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-lg font-bold text-white">
                    {user?.name?.charAt(0) || 'U'}
                </div>
                <div className="flex flex-col">
                    <span className="font-semibold text-slate-100 leading-tight">{user?.name}</span>
                    <span className="text-xs text-slate-400">{user?.tenant?.name}</span>
                </div>
                <button
                    onClick={logout}
                    className="ml-auto p-2 rounded-full hover:bg-slate-800 text-red-400 hover:text-red-500 transition-colors"
                    title="Logout"
                >
                    <LogOut size={18} />
                </button>
            </div>
        </aside>
    );
}
